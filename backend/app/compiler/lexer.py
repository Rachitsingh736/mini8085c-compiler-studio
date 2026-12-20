from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

from .diagnostics import DiagnosticBag

KEYWORDS = {"var": "VAR", "if": "IF", "else": "ELSE", "while": "WHILE"}


@dataclass
class Token:
    type: str
    value: str
    line: int
    column: int
    length: int

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class Lexer:
    def __init__(self, source: str, diagnostics: DiagnosticBag | None = None) -> None:
        self.source = source
        self.pos = 0
        self.line = 1
        self.column = 1
        self.diagnostics = diagnostics or DiagnosticBag()

    def tokenize(self) -> list[Token]:
        tokens: list[Token] = []
        while True:
            tok = self._next()
            tokens.append(tok)
            if tok.type == "EOF":
                break
        return tokens

    def _peek(self, n: int = 0) -> str:
        i = self.pos + n
        return self.source[i] if i < len(self.source) else ""

    def _advance(self) -> str:
        if self.pos >= len(self.source):
            return ""
        ch = self.source[self.pos]
        self.pos += 1
        if ch == "\n":
            self.line += 1
            self.column = 1
        else:
            self.column += 1
        return ch

    def _make(self, typ: str, value: str, line: int, column: int) -> Token:
        return Token(typ, value, line, column, len(value))

    def _next(self) -> Token:
        while True:
            if self.pos >= len(self.source):
                return self._make("EOF", "", self.line, self.column)
            ch = self._peek()
            if ch in " \t\r":
                self._advance()
                continue
            if ch == "\n":
                self._advance()
                continue
            if ch == "/" and self._peek(1) == "/":
                while self._peek() and self._peek() != "\n":
                    self._advance()
                continue
            if ch == "#":
                while self._peek() and self._peek() != "\n":
                    self._advance()
                continue
            if ch == "/" and self._peek(1) == "*":
                start_line, start_col = self.line, self.column
                self._advance()
                self._advance()
                closed = False
                while self._peek():
                    if self._peek() == "*" and self._peek(1) == "/":
                        self._advance()
                        self._advance()
                        closed = True
                        break
                    self._advance()
                if not closed:
                    self.diagnostics.error("Unterminated block comment", start_line, start_col)
                continue
            break

        line, col = self.line, self.column
        ch = self._peek()

        two = {
            "==": "EQEQ",
            "!=": "NEQ",
            "<=": "UNSUPPORTED",
            ">=": "UNSUPPORTED",
            "&&": "UNSUPPORTED",
            "||": "UNSUPPORTED",
        }
        pair = ch + self._peek(1)
        if pair in two:
            self._advance()
            self._advance()
            if two[pair] == "UNSUPPORTED":
                self.diagnostics.error(f"Operator '{pair}' is not supported in Mini8085C", line, col)
                return self._make("ERROR", pair, line, col)
            return self._make(two[pair], pair, line, col)

        singles = {
            "+": "PLUS",
            "-": "MINUS",
            "*": "STAR",
            "&": "AMP",
            "|": "PIPE",
            "^": "CARET",
            "=": "ASSIGN",
            "<": "LT",
            ">": "GT",
            "(": "LPAREN",
            ")": "RPAREN",
            "{": "LBRACE",
            "}": "RBRACE",
            ";": "SEMI",
            ",": "COMMA",
        }
        if ch in singles:
            self._advance()
            return self._make(singles[ch], ch, line, col)

        if ch.isalpha() or ch == "_":
            ident = ""
            while self._peek().isalnum() or self._peek() == "_":
                ident += self._advance()
            if ident.lower() in {"int", "void", "return", "for", "do", "switch", "case", "break", "continue", "true", "false"}:
                self.diagnostics.error(
                    f"Keyword '{ident}' is not part of Mini8085C. Use unsigned 8-bit variables, if, while, and assignments only.",
                    line,
                    col,
                )
                return self._make("ERROR", ident, line, col)
            typ = KEYWORDS.get(ident, "IDENT")
            return self._make(typ, ident, line, col)

        if ch.isdigit() or (ch == "0" and self._peek(1) in ("x", "X")):
            return self._number(line, col)

        self.diagnostics.error(f"Unexpected character '{ch}'", line, col)
        self._advance()
        return self._make("ERROR", ch, line, col)

    def _number(self, line: int, col: int) -> Token:
        raw = ""
        if self._peek() == "0" and self._peek(1) in ("x", "X"):
            raw += self._advance()
            raw += self._advance()
            if not self._peek() or self._peek() not in "0123456789abcdefABCDEF":
                self.diagnostics.error("Invalid hexadecimal literal", line, col)
                return self._make("ERROR", raw, line, col)
            while self._peek() and self._peek() in "0123456789abcdefABCDEF":
                raw += self._advance()
            if self._peek() in ("h", "H"):
                raw += self._advance()
            return self._make("NUMBER", raw, line, col)

        while self._peek().isdigit():
            raw += self._advance()
        nxt = self._peek()
        # Empty string is a substring of every Python str, so `"" in "hH"` is True.
        # Only test membership when a real character remains.
        if nxt and nxt in "xXabcdefABCDEF":
            while self._peek() and self._peek() in "0123456789abcdefABCDEF":
                raw += self._advance()
            suffix = self._peek()
            if suffix in ("h", "H"):
                raw += self._advance()
                return self._make("NUMBER", raw, line, col)
            self.diagnostics.error(f"Invalid numeric literal '{raw}'", line, col)
            return self._make("ERROR", raw, line, col)
        if nxt in ("h", "H"):
            raw += self._advance()
            return self._make("NUMBER", raw, line, col)
        return self._make("NUMBER", raw, line, col)


def parse_int_literal(text: str) -> int | None:
    s = text.strip()
    try:
        if s.lower().startswith("0x"):
            return int(s[2:].rstrip("hH"), 16)
        if s.lower().endswith("h"):
            return int(s[:-1], 16)
        return int(s, 10)
    except ValueError:
        return None
