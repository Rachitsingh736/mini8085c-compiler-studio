from __future__ import annotations


class LabelError(Exception):
    def __init__(self, message: str, line: int) -> None:
        super().__init__(message)
        self.line = line


class LabelTable:
    def __init__(self) -> None:
        self.addresses: dict[str, int] = {}
        self.defined_at: dict[str, int] = {}

    def define(self, name: str, address: int, line: int) -> None:
        key = name.upper()
        if key in self.addresses:
            raise LabelError(f"Duplicate label '{name}'", line)
        self.addresses[key] = address
        self.defined_at[key] = line

    def resolve(self, name: str, line: int) -> int:
        key = name.upper()
        if key not in self.addresses:
            raise LabelError(f"Undefined label '{name}'", line)
        return self.addresses[key]
