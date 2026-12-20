from app.compiler.diagnostics import DiagnosticBag
from app.compiler.lexer import Lexer, parse_int_literal


def lex(src: str):
    bag = DiagnosticBag()
    tokens = Lexer(src, bag).tokenize()
    return tokens, bag


def test_tokens_and_positions():
    tokens, bag = lex("var a;\na = 5;")
    assert not bag.has_errors
    types = [t.type for t in tokens if t.type != "EOF"]
    assert types == ["VAR", "IDENT", "SEMI", "IDENT", "ASSIGN", "NUMBER", "SEMI"]
    assign = next(t for t in tokens if t.type == "ASSIGN")
    assert assign.line == 2
    assert assign.column == 3


def test_hex_and_comments():
    tokens, bag = lex("a = 0x2A; // c\nb = 0FH; /* x */")
    assert not bag.has_errors
    nums = [t.value for t in tokens if t.type == "NUMBER"]
    assert nums == ["0x2A", "0FH"]
    assert parse_int_literal("0x2A") == 42
    assert parse_int_literal("0FH") == 15


def test_rejects_c_operators():
    _, bag = lex("a = b && c;")
    assert bag.has_errors


def test_number_at_eof_does_not_crash():
    tokens, bag = lex("var a; a = 5")
    assert tokens[-1].type == "EOF"
    assert any(t.type == "NUMBER" and t.value == "5" for t in tokens)
    assert not bag.has_errors
    zero, bag0 = lex("a = 0")
    assert not bag0.has_errors
    assert any(t.type == "NUMBER" and t.value == "0" for t in zero)


def test_missing_semicolon_is_a_diagnostic_not_a_crash():
    from app.services.compilation_service import CompilationService

    result = CompilationService().compile_source("var a; a = 5")
    assert result["success"] is False
    assert any(";" in d["message"] or "Expected" in d["message"] for d in result["diagnostics"])
