from __future__ import annotations

from .ast_nodes import Assign, Binary, Block, Expr, If, Literal, Program, Stmt, Variable, While
from .diagnostics import DiagnosticBag
from .symbol_table import MAX_VARS, SymbolTable


class SemanticAnalyzer:
    def __init__(self, diagnostics: DiagnosticBag, symbols: SymbolTable) -> None:
        self.diagnostics = diagnostics
        self.symbols = symbols

    def analyze(self, program: Program) -> None:
        seen: set[str] = set()
        for decl in program.declarations:
            for name in decl.names:
                if name in seen:
                    self.diagnostics.error(f"Duplicate variable '{name}'", decl.line, decl.column)
                    continue
                seen.add(name)
                if self.symbols.count() >= MAX_VARS:
                    self.diagnostics.error(
                        f"At most {MAX_VARS} variables are allowed (memory 2050H–2057H)",
                        decl.line,
                        decl.column,
                    )
                    continue
                self.symbols.declare(name)
        assigned: set[str] = set()
        for stmt in program.statements:
            self._stmt(stmt, assigned)

    def _stmt(self, stmt: Stmt, assigned: set[str]) -> None:
        if isinstance(stmt, Assign):
            if self.symbols.get(stmt.name) is None:
                self.diagnostics.error(f"Undeclared variable '{stmt.name}'", stmt.line, stmt.column)
            self._expr(stmt.expr, assigned)
            assigned.add(stmt.name)
            sym = self.symbols.get(stmt.name)
            if sym:
                sym.initialized = True
        elif isinstance(stmt, If):
            self._expr(stmt.condition, assigned)
            then_set = set(assigned)
            self._stmt(stmt.then_branch, then_set)
            if stmt.else_branch:
                else_set = set(assigned)
                self._stmt(stmt.else_branch, else_set)
                assigned.clear()
                assigned.update(then_set & else_set)
            # if without else does not make assignments definite
        elif isinstance(stmt, While):
            self._expr(stmt.condition, assigned)
            body_set = set(assigned)
            self._stmt(stmt.body, body_set)
        elif isinstance(stmt, Block):
            for inner in stmt.statements:
                self._stmt(inner, assigned)

    def _expr(self, expr: Expr, assigned: set[str]) -> None:
        if isinstance(expr, Variable):
            if self.symbols.get(expr.name) is None:
                self.diagnostics.error(f"Undeclared variable '{expr.name}'", expr.line, expr.column)
            elif expr.name not in assigned:
                self.diagnostics.error(
                    f"Variable '{expr.name}' may be used before it is initialized",
                    expr.line,
                    expr.column,
                )
        elif isinstance(expr, Binary):
            self._expr(expr.left, assigned)
            self._expr(expr.right, assigned)
        elif isinstance(expr, Literal):
            if expr.value < 0 or expr.value > 255:
                self.diagnostics.error("Literal out of 8-bit range", expr.line, expr.column)
