from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any

from .encoder import encode_instruction, instruction_size, parse_number, split_operands
from .labels import LabelError, LabelTable

COMMENT_RE = re.compile(r";.*$")
LABEL_RE = re.compile(r"^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$")


@dataclass
class ParsedLine:
    line_no: int
    raw: str
    label: str | None
    mnemonic: str | None
    operands: list[str]
    is_directive: bool
    size: int = 0
    address: int = 0


@dataclass
class ListingEntry:
    address: int
    bytes: list[int]
    assembly: str
    source_line: int
    size: int
    source_map_line: int | None = None


@dataclass
class AssembleResult:
    success: bool
    origin: int
    bytes: list[int]
    image: dict[int, int]
    listing: list[ListingEntry]
    labels: dict[str, int]
    diagnostics: list[dict[str, Any]] = field(default_factory=list)
    end_address: int = 0

    def to_dict(self) -> dict[str, Any]:
        return {
            "success": self.success,
            "origin": self.origin,
            "origin_hex": f"{self.origin:04X}H",
            "bytes": self.bytes,
            "bytes_hex": [f"{b:02X}" for b in self.bytes],
            "machine_code_hex": " ".join(f"{b:02X}" for b in self.bytes),
            "listing": [
                {
                    "address": e.address,
                    "address_hex": f"{e.address:04X}H",
                    "bytes": e.bytes,
                    "bytes_hex": " ".join(f"{b:02X}" for b in e.bytes),
                    "assembly": e.assembly,
                    "size": e.size,
                    "source_line": e.source_line,
                    "source_map_line": e.source_map_line,
                }
                for e in self.listing
            ],
            "labels": {k: {"address": v, "address_hex": f"{v:04X}H"} for k, v in self.labels.items()},
            "diagnostics": self.diagnostics,
            "end_address": self.end_address,
            "program_size": len(self.bytes),
            "image": {str(k): v for k, v in self.image.items()},
        }


class Assembler:
    def assemble(self, source: str, source_map: list[dict] | None = None) -> AssembleResult:
        diagnostics: list[dict[str, Any]] = []
        try:
            lines = self._parse_lines(source)
            labels = LabelTable()
            origin = 0x0000
            pc = origin
            occupied: dict[int, int] = {}

            for parsed in lines:
                if parsed.mnemonic is None and parsed.label:
                    labels.define(parsed.label, pc, parsed.line_no)
                    parsed.address = pc
                    continue
                if parsed.mnemonic == "ORG":
                    if parsed.label:
                        labels.define(parsed.label, pc, parsed.line_no)
                    val = parse_number(parsed.operands[0] if parsed.operands else "")
                    if val is None:
                        raise LabelError("ORG requires an address", parsed.line_no)
                    pc = val
                    origin = min(origin, val) if parsed.line_no > 1 and origin != 0 else val
                    parsed.address = pc
                    continue
                if parsed.mnemonic == "END":
                    parsed.address = pc
                    if parsed.label:
                        labels.define(parsed.label, pc, parsed.line_no)
                    continue
                if parsed.mnemonic == "DB":
                    parsed.size = len(parsed.operands) or 1
                else:
                    parsed.size = instruction_size(parsed.mnemonic, parsed.operands)
                if parsed.label:
                    labels.define(parsed.label, pc, parsed.line_no)
                parsed.address = pc
                for offset in range(parsed.size):
                    addr = (pc + offset) & 0xFFFF
                    if addr in occupied:
                        raise LabelError(f"Address overlap at {addr:04X}H", parsed.line_no)
                    occupied[addr] = parsed.line_no
                pc = (pc + parsed.size) & 0xFFFF

            listing: list[ListingEntry] = []
            image: dict[int, int] = {}
            min_addr = None
            max_addr = None
            map_i = 0

            def resolve(name: str, line_no: int = 0):
                return labels.resolve(name, line_no)

            for parsed in lines:
                if parsed.mnemonic in {None, "ORG", "END"}:
                    continue
                try:
                    if parsed.mnemonic == "DB":
                        data = []
                        for op in parsed.operands:
                            n = parse_number(op)
                            if n is None:
                                n = labels.resolve(op, parsed.line_no) & 0xFF
                            if not 0 <= n <= 255:
                                raise ValueError(f"DB operand '{op}' is not an 8-bit value")
                            data.append(n)
                        encoded = data
                    else:
                        encoded = encode_instruction(
                            parsed.mnemonic,
                            parsed.operands,
                            lambda n, ln=parsed.line_no: resolve(n, ln),
                        )
                except (ValueError, LabelError) as exc:
                    line = getattr(exc, "line", parsed.line_no)
                    diagnostics.append(
                        {"severity": "error", "message": str(exc), "line": line, "column": 1, "phase": "assembler"}
                    )
                    continue
                if len(encoded) != parsed.size and parsed.mnemonic != "DB":
                    diagnostics.append(
                        {
                            "severity": "error",
                            "message": f"Size mismatch for {parsed.mnemonic}",
                            "line": parsed.line_no,
                            "column": 1,
                            "phase": "assembler",
                        }
                    )
                    continue
                for i, byte in enumerate(encoded):
                    addr = (parsed.address + i) & 0xFFFF
                    image[addr] = byte
                    min_addr = addr if min_addr is None else min(min_addr, addr)
                    max_addr = addr if max_addr is None else max(max_addr, addr)
                asm_text = parsed.raw.strip()
                src_map_line = None
                if source_map and map_i < len(source_map):
                    candidate = source_map[map_i].get("assembly") or ""
                    instr = asm_text.split(":", 1)[-1].strip()
                    if candidate and (candidate in instr or instr in candidate or instr.endswith(candidate)):
                        src_map_line = source_map[map_i].get("source_line")
                        map_i += 1
                listing.append(
                    ListingEntry(
                        parsed.address,
                        encoded,
                        asm_text,
                        parsed.line_no,
                        len(encoded),
                        src_map_line,
                    )
                )

            if diagnostics:
                return AssembleResult(False, origin, [], {}, [], dict(labels.addresses), diagnostics)

            origin = min_addr if min_addr is not None else 0
            end = (max_addr + 1) if max_addr is not None else origin
            blob = [image.get(a, 0) for a in range(origin, end)] if max_addr is not None else []
            return AssembleResult(
                True,
                origin,
                blob,
                image,
                listing,
                dict(labels.addresses),
                [],
                end,
            )
        except LabelError as exc:
            diagnostics.append(
                {"severity": "error", "message": str(exc), "line": exc.line, "column": 1, "phase": "assembler"}
            )
            return AssembleResult(False, 0, [], {}, [], {}, diagnostics)
        except ValueError as exc:
            diagnostics.append(
                {"severity": "error", "message": str(exc), "line": 1, "column": 1, "phase": "assembler"}
            )
            return AssembleResult(False, 0, [], {}, [], {}, diagnostics)

    def _parse_lines(self, source: str) -> list[ParsedLine]:
        parsed: list[ParsedLine] = []
        for line_no, raw in enumerate(source.splitlines(), start=1):
            stripped = COMMENT_RE.sub("", raw).strip()
            if not stripped:
                continue
            label = None
            rest = stripped
            m = LABEL_RE.match(stripped)
            if m:
                label, rest = m.group(1), m.group(2).strip()
            if not rest:
                parsed.append(ParsedLine(line_no, raw, label, None, [], False))
                continue
            parts = rest.split(None, 1)
            mnemonic = parts[0].upper()
            operand_text = parts[1] if len(parts) > 1 else ""
            operands = split_operands(operand_text)
            directive = mnemonic in {"ORG", "END", "DB", "DS"}
            parsed.append(ParsedLine(line_no, raw, label, mnemonic, operands, directive))
        return parsed
