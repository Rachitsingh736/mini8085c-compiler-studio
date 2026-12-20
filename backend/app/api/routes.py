from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, HTTPException

from ..assembler.instruction_set import load_spec, supported_mnemonics
from ..services.compilation_service import CompilationService, listing_image
from .schemas import AssemblyPayload, ExecutePayload, SourcePayload

router = APIRouter()
service = CompilationService()
ROOT = Path(__file__).resolve().parents[3]


@router.get("/health")
def health() -> dict:
    return {"ok": True, "name": "Mini8085C Compiler Studio"}


@router.post("/compile")
def compile_source(payload: SourcePayload) -> dict:
    return service.compile_source(payload.source)


@router.post("/assemble")
def assemble(payload: AssemblyPayload) -> dict:
    return service.assemble_source(payload.assembly)


@router.post("/execute")
def execute(payload: ExecutePayload) -> dict:
    return service.execute_compiled(payload.source, payload.max_instructions)


@router.get("/isa")
def isa() -> dict:
    spec = load_spec()
    return {
        "name": spec["name"],
        "note": spec["note"],
        "flags": spec["flags"],
        "psw_layout": spec["psw_layout"],
        "unsupported_policy": spec["unsupported_policy"],
        "mnemonics": supported_mnemonics(),
        "instruction_count": len(spec["instructions"]),
        "instructions": spec["instructions"],
    }


@router.get("/examples")
def examples() -> dict:
    mini = []
    asm = []
    for path in sorted((ROOT / "examples" / "mini8085c").glob("*.mini")):
        mini.append({"id": path.stem, "name": path.stem.replace("_", " "), "source": path.read_text(), "kind": "mini"})
    for path in sorted((ROOT / "examples" / "asm").glob("*.asm")):
        asm.append({"id": path.stem, "name": path.stem.replace("_", " "), "source": path.read_text(), "kind": "asm"})
    return {"mini": mini, "asm": asm}


@router.get("/examples/{kind}/{example_id}")
def example(kind: str, example_id: str) -> dict:
    folder = "mini8085c" if kind == "mini" else "asm"
    ext = "mini" if kind == "mini" else "asm"
    path = ROOT / "examples" / folder / f"{example_id}.{ext}"
    if not path.exists():
        raise HTTPException(404, "Example not found")
    return {"id": example_id, "kind": kind, "source": path.read_text()}


@router.post("/hex")
def intel_hex(payload: AssemblyPayload) -> dict:
    assembled = service.assemble_source(payload.assembly)
    if not assembled["success"]:
        return assembled
    image = listing_image(assembled)
    return {"success": True, "hex": to_intel_hex(image), "assemble": assembled}


def to_intel_hex(image: dict[int, int]) -> str:
    if not image:
        return ":00000001FF\n"
    addrs = sorted(image)
    lines = []
    i = 0
    while i < len(addrs):
        start = addrs[i]
        chunk = [image[start]]
        i += 1
        while i < len(addrs) and addrs[i] == start + len(chunk) and len(chunk) < 16:
            chunk.append(image[addrs[i]])
            i += 1
        reclen = len(chunk)
        addr = start
        record = [reclen, (addr >> 8) & 0xFF, addr & 0xFF, 0x00, *chunk]
        checksum = ((~sum(record) + 1) & 0xFF)
        lines.append(":" + "".join(f"{b:02X}" for b in record) + f"{checksum:02X}")
    lines.append(":00000001FF")
    return "\n".join(lines) + "\n"
