from __future__ import annotations

from .ast_nodes import (
    Assign,
    Binary,
    Block,
    Expr,
    If,
    Literal,
    Program,
    Stmt,
    VarDecl,
    Variable,
    While,
)
from .diagnostics import DiagnosticBag
from .lexer import Token, parse_int_literal


class ParseError(Exception):
    pass


class Parser:
    """Recursive-descent parser for Mini8085C."""

    def __init__(self, tokens: list[Token], diagnostics: DiagnosticBag) -> None:
        self.tokens = tokens
        self.diagnostics = diagnostics
        self.i = 0

    def parse(self) -> Program | None:
        decls: list[VarDecl] = []
        stmts: list[Stmt] = []
        start = self._current()
        try:
            while self._check("VAR"):
                decls.append(self._declaration())
            while not self._check("EOF"):
                stmts.append(self._statement())
        except ParseError:
            return None
        if self.diagnostics.has_errors:
            return None
        return Program(start.line, start.column, decls, stmts)

    def _current(self) -> Token:
        return self.tokens[self.i]

    def _check(self, typ: str) -> bool:
        return self._current().type == typ

    def _match(self, *types: str) -> Token | None:
        if self._current().type in types:
            tok = self._current()
            self.i += 1
            return tok
        return None

    def _consume(self, typ: str, message: str) -> Token:
        if self._check(typ):
            tok = self._current()
            self.i += 1
            return tok
        tok = self._current()
        self.diagnostics.error(message, tok.line, tok.column)
        raise ParseError(message)

    def _declaration(self) -> VarDecl:
        var_tok = self._consume("VAR", "Expected 'var'")
        names: list[str] = []
        ident = self._consume("IDENT", "Expected variable name after 'var'")
        names.append(ident.value)
        while self._match("COMMA"):
            ident = self._consume("IDENT", "Expected variable name after ','")
            names.append(ident.value)
        self._consume("SEMI", "Expected ';' after variable declaration")
        return VarDecl(var_tok.line, var_tok.column, names)

    def _statement(self) -> Stmt:
        if self._check("IF"):
            return self._if()
        if self._check("WHILE"):
            return self._while()
        if self._check("LBRACE"):
            return self._block()
        if self._check("VAR"):
            tok = self._current()
            self.diagnostics.error("Declarations must appear before statements", tok.line, tok.column)
            raise ParseError("late decl")
        return self._assignment()

    def _block(self) -> Block:
        lbrace = self._consume("LBRACE", "Expected '{'")
        body: list[Stmt] = []
        while not self._check("RBRACE") and not self._check("EOF"):
            body.append(self._statement())
        self._consume("RBRACE", "Expected '}'")
        return Block(lbrace.line, lbrace.column, body)

    def _assignment(self) -> Assign:
        ident = self._consume("IDENT", "Expected statement")
        self._consume("ASSIGN", f"Expected '=' after '{ident.value}'")
        expr = self._expression()
        self._consume("SEMI", "Expected ';' after assignment")
        return Assign(ident.line, ident.column, ident.value, expr)

    def _if(self) -> If:
        tok = self._consume("IF", "Expected 'if'")
        self._consume("LPAREN", "Expected '(' after 'if'")
        cond = self._expression()
        self._consume("RPAREN", "Expected ')' after condition")
        then = self._statement()
        els = self._statement() if self._match("ELSE") else None
        return If(tok.line, tok.column, cond, then, els)

    def _while(self) -> While:
        tok = self._consume("WHILE", "Expected 'while'")
        self._consume("LPAREN", "Expected '(' after 'while'")
        cond = self._expression()
        self._consume("RPAREN", "Expected ')' after condition")
        body = self._statement()
        return While(tok.line, tok.column, cond, body)

    def _expression(self) -> Expr:
        return self._bit_or()

    def _bit_or(self) -> Expr:
        node = self._bit_xor()
        while True:
            op = self._match("PIPE")
            if not op:
                return node
            node = Binary(op.line, op.column, "|", node, self._bit_xor())

    def _bit_xor(self) -> Expr:
        node = self._bit_and()
        while True:
            op = self._match("CARET")
            if not op:
                return node
            node = Binary(op.line, op.column, "^", node, self._bit_and())

    def _bit_and(self) -> Expr:
        node = self._equality()
        while True:
            op = self._match("AMP")
            if not op:
                return node
            node = Binary(op.line, op.column, "&", node, self._equality())

    def _equality(self) -> Expr:
        node = self._relational()
        while True:
            op = self._match("EQEQ", "NEQ")
            if not op:
                return node
            node = Binary(op.line, op.column, op.value, node, self._relational())

    def _relational(self) -> Expr:
        node = self._additive()
        while True:
            op = self._match("LT", "GT")
            if not op:
                return node
            node = Binary(op.line, op.column, op.value, node, self._additive())

    def _additive(self) -> Expr:
        node = self._multiplicative()
        while True:
            op = self._match("PLUS", "MINUS")
            if not op:
                return node
            node = Binary(op.line, op.column, op.value, node, self._multiplicative())

    def _multiplicative(self) -> Expr:
        node = self._primary()
        while True:
            op = self._match("STAR")
            if not op:
                return node
            node = Binary(op.line, op.column, "*", node, self._primary())

    def _primary(self) -> Expr:
        if tok := self._match("NUMBER"):
            value = parse_int_literal(tok.value)
            if value is None:
                self.diagnostics.error(f"Invalid literal '{tok.value}'", tok.line, tok.column)
                raise ParseError("literal")
            if value < 0 or value > 255:
                self.diagnostics.error(
                    f"Literal {tok.value} is outside the unsigned 8-bit range 0..255",
                    tok.line,
                    tok.column,
                )
                raise ParseError("range")
            return Literal(tok.line, tok.column, value, tok.value)
        if tok := self._match("IDENT"):
            return Variable(tok.line, tok.column, tok.value)
        if self._match("LPAREN"):
            expr = self._expression()
            self._consume("RPAREN", "Expected ')'")
            return expr
        tok = self._current()
        self.diagnostics.error("Expected expression", tok.line, tok.column)
        raise ParseError("expr")
