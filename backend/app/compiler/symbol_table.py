from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

VAR_BASE = 0x2050
MAX_VARS = 8
TEMP_BASE = 0x2058


@dataclass
class Symbol:
    name: str
    address: int
    kind: str
    initialized: bool = False

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["address_hex"] = f"{self.address:04X}H"
        return data


class SymbolTable:
    def __init__(self) -> None:
        self.symbols: dict[str, Symbol] = {}
        self.order: list[str] = []

    def declare(self, name: str) -> Symbol:
        addr = VAR_BASE + len(self.order)
        sym = Symbol(name, addr, "variable")
        self.symbols[name] = sym
        self.order.append(name)
        return sym

    def get(self, name: str) -> Symbol | None:
        return self.symbols.get(name)

    def count(self) -> int:
        return len(self.order)

    def to_list(self) -> list[dict[str, Any]]:
        return [self.symbols[n].to_dict() for n in self.order]
