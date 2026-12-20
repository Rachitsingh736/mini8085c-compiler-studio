from __future__ import annotations

import re

from ..compiler.lexer import Token


def source_lines(source: str) -> int:
    return len([ln for ln in source.splitlines() if ln.strip() and not ln.strip().startswith((";", "//", "#"))])


def token_count(tokens: list[Token]) -> int:
    return sum(1 for t in tokens if t.type != "EOF")


def assembly_stats(assembly: str) -> dict:
    lines = [ln for ln in assembly.splitlines() if ln.strip() and not ln.strip().startswith(";")]
    text = "\n".join(lines)
    return {
        "assembly_instruction_count": len(lines),
        "static_lda": len(re.findall(r"\bLDA\b", text, re.I)),
        "static_sta": len(re.findall(r"\bSTA\b", text, re.I)),
        "static_jumps": len(re.findall(r"\bJ(?:MP|Z|NZ|C|NC|P|M|PE|PO)\b", text, re.I)),
        "generated_labels": len(re.findall(r"^[A-Za-z_][A-Za-z0-9_]*:", assembly, re.M)),
    }
