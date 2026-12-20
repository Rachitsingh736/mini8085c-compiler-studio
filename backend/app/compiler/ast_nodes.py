from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class Node:
    line: int
    column: int

    def to_dict(self) -> dict[str, Any]:
        raise NotImplementedError


@dataclass
class Program(Node):
    declarations: list[VarDecl]
    statements: list[Stmt]

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": "Program",
            "line": self.line,
            "column": self.column,
            "declarations": [d.to_dict() for d in self.declarations],
            "statements": [s.to_dict() for s in self.statements],
        }


@dataclass
class VarDecl(Node):
    names: list[str]

    def to_dict(self) -> dict[str, Any]:
        return {"type": "VarDecl", "names": self.names, "line": self.line, "column": self.column}


@dataclass
class Stmt(Node):
    pass


@dataclass
class Assign(Stmt):
    name: str
    expr: Expr

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": "Assign",
            "name": self.name,
            "expr": self.expr.to_dict(),
            "line": self.line,
            "column": self.column,
        }


@dataclass
class If(Stmt):
    condition: Expr
    then_branch: Stmt
    else_branch: Stmt | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": "If",
            "condition": self.condition.to_dict(),
            "then": self.then_branch.to_dict(),
            "else": self.else_branch.to_dict() if self.else_branch else None,
            "line": self.line,
            "column": self.column,
        }


@dataclass
class While(Stmt):
    condition: Expr
    body: Stmt

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": "While",
            "condition": self.condition.to_dict(),
            "body": self.body.to_dict(),
            "line": self.line,
            "column": self.column,
        }


@dataclass
class Block(Stmt):
    statements: list[Stmt] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": "Block",
            "statements": [s.to_dict() for s in self.statements],
            "line": self.line,
            "column": self.column,
        }


@dataclass
class Expr(Node):
    pass


@dataclass
class Binary(Expr):
    op: str
    left: Expr
    right: Expr

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": "Binary",
            "op": self.op,
            "left": self.left.to_dict(),
            "right": self.right.to_dict(),
            "line": self.line,
            "column": self.column,
        }


@dataclass
class Variable(Expr):
    name: str

    def to_dict(self) -> dict[str, Any]:
        return {"type": "Variable", "name": self.name, "line": self.line, "column": self.column}


@dataclass
class Literal(Expr):
    value: int
    raw: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": "Literal",
            "value": self.value,
            "raw": self.raw,
            "line": self.line,
            "column": self.column,
        }
