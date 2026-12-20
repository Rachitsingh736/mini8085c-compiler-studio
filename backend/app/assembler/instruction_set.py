from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

SPEC_PATH = Path(__file__).resolve().parents[3] / "shared" / "isa-spec.json"

REG8 = {"B": 0, "C": 1, "D": 2, "E": 3, "H": 4, "L": 5, "M": 6, "A": 7}
PAIRS = {"B": 0, "BC": 0, "D": 1, "DE": 1, "H": 2, "HL": 2, "SP": 3}
PUSH_PAIRS = {"B": 0, "BC": 0, "D": 1, "DE": 1, "H": 2, "HL": 2, "PSW": 3, "A": 3}


@lru_cache(maxsize=1)
def load_spec() -> dict[str, Any]:
    return json.loads(SPEC_PATH.read_text())


@lru_cache(maxsize=1)
def by_opcode() -> dict[int, dict[str, Any]]:
    return {item["opcode"]: item for item in load_spec()["instructions"]}


@lru_cache(maxsize=1)
def by_mnemonic() -> dict[str, dict[str, Any]]:
    table = {}
    for item in load_spec()["instructions"]:
        table[item["mnemonic"].upper()] = item
    return table


def lookup_mnemonic(name: str) -> dict[str, Any] | None:
    return by_mnemonic().get(name.upper())


def lookup_opcode(op: int) -> dict[str, Any] | None:
    return by_opcode().get(op)


def supported_mnemonics() -> list[str]:
    return sorted({item["mnemonic"] for item in load_spec()["instructions"]})
