from __future__ import annotations

from .symbol_table import TEMP_BASE, VAR_BASE


class MemoryAllocator:
    def __init__(self, program_origin: int = 0x0000) -> None:
        self.program_origin = program_origin
        self.var_base = VAR_BASE
        self.temp_base = TEMP_BASE
        self._next_temp = 0
        self.temps_used = 0

    def alloc_temp(self) -> int:
        addr = self.temp_base + self._next_temp
        self._next_temp += 1
        self.temps_used = max(self.temps_used, self._next_temp)
        return addr

    def reset_temps(self) -> None:
        self._next_temp = 0

    def check_overlap(self, code_end: int) -> str | None:
        if code_end > self.var_base:
            return (
                f"Generated code occupies 0000H–{code_end - 1:04X}H and overlaps "
                f"variable storage at {self.var_base:04X}H"
            )
        return None
