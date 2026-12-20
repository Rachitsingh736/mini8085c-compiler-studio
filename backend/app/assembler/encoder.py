from __future__ import annotations

import re

from .instruction_set import lookup_mnemonic

def parse_number(text: str) -> int | None:
    s = text.strip().replace(" ", "")
    if not s:
        return None
    try:
        if re.fullmatch(r"[01]+[Bb]", s):
            return int(s[:-1], 2)
        if re.fullmatch(r"0[bB][01]+", s):
            return int(s, 2)
        if re.fullmatch(r"0[xX][0-9A-Fa-f]+", s):
            return int(s, 16)
        if re.fullmatch(r"[0-9A-Fa-f]+[hH]", s):
            return int(s[:-1], 16)
        if s.isdigit():
            return int(s, 10)
    except ValueError:
        return None
    return None


def split_operands(text: str) -> list[str]:
    if not text.strip():
        return []
    return [p.strip() for p in text.split(",") if p.strip()]


def encode_instruction(mnemonic: str, operands: list[str], resolve_label) -> list[int]:
    mnem = mnemonic.upper()
    ops = [o.strip().upper() for o in operands]

    if mnem == "MOV" and len(ops) == 2:
        spec = lookup_mnemonic(f"MOV {ops[0]},{ops[1]}")
        if not spec:
            raise ValueError(f"Unsupported MOV operands {ops}")
        return [spec["opcode"]]

    if mnem == "MVI" and len(ops) == 2:
        spec = lookup_mnemonic(f"MVI {ops[0]}")
        if not spec:
            raise ValueError(f"Unsupported MVI destination {ops[0]}")
        imm = parse_number(operands[1])
        if imm is None:
            raise ValueError(f"Invalid immediate '{operands[1]}'")
        if not 0 <= imm <= 255:
            raise ValueError(f"Immediate {imm} out of 8-bit range")
        return [spec["opcode"], imm]

    if mnem == "LXI" and len(ops) == 2:
        dest = ops[0]
        spec = lookup_mnemonic(f"LXI {dest}")
        if not spec:
            raise ValueError(f"Unsupported LXI pair {dest}")
        addr = _word(operands[1], resolve_label)
        return [spec["opcode"], addr & 0xFF, (addr >> 8) & 0xFF]

    if mnem in {"LDA", "STA", "LHLD", "SHLD", "JMP", "JNZ", "JZ", "JNC", "JC", "JPO", "JPE", "JP", "JM",
                "CALL", "CNZ", "CZ", "CNC", "CC", "CPO", "CPE", "CP", "CM"} and len(ops) == 1:
        spec = lookup_mnemonic(mnem)
        addr = _word(operands[0], resolve_label)
        return [spec["opcode"], addr & 0xFF, (addr >> 8) & 0xFF]

    if mnem in {"IN", "OUT"} and len(ops) == 1:
        spec = lookup_mnemonic(mnem)
        port = parse_number(operands[0])
        if port is None or not 0 <= port <= 255:
            raise ValueError(f"Invalid port '{operands[0]}'")
        return [spec["opcode"], port]

    if mnem in {"ADI", "ACI", "SUI", "SBI", "ANI", "XRI", "ORI", "CPI"} and len(ops) == 1:
        spec = lookup_mnemonic(mnem)
        imm = parse_number(operands[0])
        if imm is None or not 0 <= imm <= 255:
            raise ValueError(f"Invalid immediate '{operands[0]}'")
        return [spec["opcode"], imm]

    if mnem == "RST" and len(ops) == 1:
        n = parse_number(operands[0])
        if n is None or n not in range(8):
            raise ValueError("RST n requires 0..7")
        spec = lookup_mnemonic(f"RST {n}")
        return [spec["opcode"]]

    if len(ops) == 1 and mnem in {
        "ADD", "ADC", "SUB", "SBB", "ANA", "XRA", "ORA", "CMP",
        "INR", "DCR", "INX", "DCX", "DAD", "PUSH", "POP", "LDAX", "STAX",
    }:
        spec = lookup_mnemonic(f"{mnem} {ops[0]}")
        if not spec:
            raise ValueError(f"Unsupported instruction {mnem} {ops[0]}")
        return [spec["opcode"]]

    if not ops:
        spec = lookup_mnemonic(mnem)
        if not spec:
            raise ValueError(f"Unsupported instruction '{mnem}'")
        if spec["size"] != 1:
            raise ValueError(f"{mnem} requires operands")
        return [spec["opcode"]]

    raise ValueError(f"Cannot encode {mnem} {operands}")


def instruction_size(mnemonic: str, operands: list[str]) -> int:
    mnem = mnemonic.upper()
    ops = [o.strip().upper() for o in operands]
    if mnem == "MOV" and len(ops) == 2:
        spec = lookup_mnemonic(f"MOV {ops[0]},{ops[1]}")
    elif mnem == "MVI" and len(ops) == 2:
        spec = lookup_mnemonic(f"MVI {ops[0]}")
    elif mnem == "LXI" and len(ops) == 2:
        spec = lookup_mnemonic(f"LXI {ops[0]}")
    elif mnem == "RST" and len(ops) == 1:
        spec = lookup_mnemonic(f"RST {parse_number(operands[0])}")
    elif len(ops) == 1 and mnem in {
        "ADD", "ADC", "SUB", "SBB", "ANA", "XRA", "ORA", "CMP",
        "INR", "DCR", "INX", "DCX", "DAD", "PUSH", "POP", "LDAX", "STAX",
    }:
        spec = lookup_mnemonic(f"{mnem} {ops[0]}")
    else:
        spec = lookup_mnemonic(mnem)
    if not spec:
        raise ValueError(f"Unknown instruction {mnemonic}")
    return spec["size"]


def _word(text: str, resolve_label) -> int:
    n = parse_number(text)
    if n is not None:
        if not 0 <= n <= 0xFFFF:
            raise ValueError(f"Address {n} out of 16-bit range")
        return n
    return resolve_label(text)
