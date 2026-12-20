from __future__ import annotations

from .ast_nodes import Assign, Binary, Block, Expr, If, Literal, Program, Stmt, Variable, While
from .symbol_table import VAR_BASE, SymbolTable


class InterpreterError(Exception):
    pass


class ReferenceInterpreter:
    """Independent Mini8085C semantics: unsigned 8-bit wraparound."""

    def __init__(self, symbols: SymbolTable, max_steps: int = 1_000_000) -> None:
        self.symbols = symbols
        self.max_steps = max_steps
        self.steps = 0
        self.memory = [0] * 256  # only variable bytes are modeled here

    def run(self, program: Program) -> dict[str, int]:
        for stmt in program.statements:
            self._stmt(stmt)
        result: dict[str, int] = {}
        for name in self.symbols.order:
            result[name] = self._load(name)
        return result

    def variable_memory(self) -> dict[str, int]:
        data = {}
        for name, sym in self.symbols.symbols.items():
            data[f"{sym.address:04X}H"] = self._load(name)
        return data

    def _tick(self) -> None:
        self.steps += 1
        if self.steps > self.max_steps:
            raise InterpreterError("Reference interpreter exceeded step limit")

    def _addr(self, name: str) -> int:
        return self.symbols.symbols[name].address - VAR_BASE

    def _load(self, name: str) -> int:
        return self.memory[self._addr(name)] & 0xFF

    def _store(self, name: str, value: int) -> None:
        self.memory[self._addr(name)] = value & 0xFF

    def _stmt(self, stmt: Stmt) -> None:
        self._tick()
        if isinstance(stmt, Assign):
            self._store(stmt.name, self._eval(stmt.expr))
        elif isinstance(stmt, If):
            if self._eval(stmt.condition) != 0:
                self._stmt(stmt.then_branch)
            elif stmt.else_branch:
                self._stmt(stmt.else_branch)
        elif isinstance(stmt, While):
            while self._eval(stmt.condition) != 0:
                self._stmt(stmt.body)
        elif isinstance(stmt, Block):
            for inner in stmt.statements:
                self._stmt(inner)

    def _eval(self, expr: Expr) -> int:
        self._tick()
        if isinstance(expr, Literal):
            return expr.value & 0xFF
        if isinstance(expr, Variable):
            return self._load(expr.name)
        if isinstance(expr, Binary):
            a = self._eval(expr.left) & 0xFF
            b = self._eval(expr.right) & 0xFF
            if expr.op == "+":
                return (a + b) & 0xFF
            if expr.op == "-":
                return (a - b) & 0xFF
            if expr.op == "*":
                return (a * b) & 0xFF
            if expr.op == "&":
                return a & b
            if expr.op == "|":
                return a | b
            if expr.op == "^":
                return a ^ b
            if expr.op == "==":
                return 1 if a == b else 0
            if expr.op == "!=":
                return 1 if a != b else 0
            if expr.op == "<":
                return 1 if a < b else 0
            if expr.op == ">":
                return 1 if a > b else 0
            raise InterpreterError(f"Unsupported operator {expr.op}")
        raise InterpreterError("Unknown expression")
