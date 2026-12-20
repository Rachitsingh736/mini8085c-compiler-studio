from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


@dataclass
class Diagnostic:
    severity: str
    message: str
    line: int
    column: int
    end_line: int | None = None
    end_column: int | None = None
    phase: str = "compiler"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class DiagnosticBag:
    def __init__(self) -> None:
        self.items: list[Diagnostic] = []

    def error(self, message: str, line: int, column: int, phase: str = "compiler") -> None:
        self.items.append(Diagnostic("error", message, line, column, phase=phase))

    def warning(self, message: str, line: int, column: int, phase: str = "compiler") -> None:
        self.items.append(Diagnostic("warning", message, line, column, phase=phase))

    @property
    def has_errors(self) -> bool:
        return any(d.severity == "error" for d in self.items)

    def to_list(self) -> list[dict[str, Any]]:
        return [d.to_dict() for d in self.items]
