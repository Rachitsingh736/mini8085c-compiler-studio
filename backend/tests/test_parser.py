from app.compiler.ast_nodes import Assign, Binary, If, Literal, Program, While
from app.compiler.diagnostics import DiagnosticBag
from app.compiler.lexer import Lexer
from app.compiler.parser import Parser


def parse(src: str):
    bag = DiagnosticBag()
    tokens = Lexer(src, bag).tokenize()
    program = Parser(tokens, bag).parse()
    return program, bag


def test_precedence_mul_over_add():
    program, bag = parse("var a, b, c;\na = b + c * 2;")
    assert program
    assert not bag.has_errors
    expr = program.statements[0].expr
    assert isinstance(expr, Binary)
    assert expr.op == "+"
    assert isinstance(expr.right, Binary)
    assert expr.right.op == "*"


def test_and_binds_tighter_than_or():
    program, bag = parse("var a, b, c;\na = b | c & 1;")
    expr = program.statements[0].expr
    assert expr.op == "|"
    assert expr.right.op == "&"


def test_if_while_ast():
    src = """
    var a, b;
    a = 1;
    if (a > 0) { b = 1; } else { b = 0; }
    while (a > 0) { a = a - 1; }
    """
    program, bag = parse(src)
    assert isinstance(program, Program)
    assert isinstance(program.statements[1], If)
    assert isinstance(program.statements[2], While)
    assert program.statements[1].else_branch is not None


def test_literal_out_of_range():
    program, bag = parse("var a;\na = 256;")
    assert bag.has_errors
