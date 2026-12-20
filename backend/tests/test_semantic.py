from app.compiler.diagnostics import DiagnosticBag
from app.compiler.lexer import Lexer
from app.compiler.parser import Parser
from app.compiler.semantic import SemanticAnalyzer
from app.compiler.symbol_table import VAR_BASE, SymbolTable


def analyze(src: str):
    bag = DiagnosticBag()
    program = Parser(Lexer(src, bag).tokenize(), bag).parse()
    symbols = SymbolTable()
    if program:
        SemanticAnalyzer(bag, symbols).analyze(program)
    return bag, symbols, program


def test_address_allocation():
    bag, symbols, _ = analyze("var a, b, c;\na = 1; b = 2; c = 3;")
    assert not bag.has_errors
    assert symbols.get("a").address == VAR_BASE
    assert symbols.get("b").address == VAR_BASE + 1
    assert symbols.get("c").address == VAR_BASE + 2


def test_duplicate_and_undeclared():
    bag, _, _ = analyze("var a;\nvar a;\nb = 1;")
    messages = " ".join(d.message for d in bag.items)
    assert "Duplicate" in messages
    assert "Undeclared" in messages


def test_use_before_init():
    bag, _, _ = analyze("var a, b;\nb = a;")
    assert any("initialized" in d.message for d in bag.items)


def test_too_many_variables():
    names = ",".join(f"v{i}" for i in range(9))
    bag, _, _ = analyze(f"var {names};\nv0 = 1;")
    assert any("8" in d.message for d in bag.items)
