from pathlib import Path

from app.services.compilation_service import CompilationService

ROOT = Path(__file__).resolve().parents[2]
EX = ROOT / "examples" / "mini8085c"
SVC = CompilationService()

CASES = {
    "01_addition_subtraction": {"a": 25, "b": 7, "sum": 32, "diff": 18},
    "02_largest_of_two": {"a": 18, "b": 42, "max": 42},
    "03_sum_1_to_n": {"n": 10, "i": 11, "sum": 55},
    "04_multiplication": {"a": 6, "b": 7, "product": 42},
    "05_largest_of_three": {"a": 9, "b": 21, "c": 14, "max": 21},
    "06_nested_if_else": {"score": 75, "grade": 2},
    "07_nested_while": {"n": 3, "m": 4, "i": 3, "j": 4, "total": 12},
    "08_bitwise": {"a": 0x3C, "b": 0x0F, "band": 0x0C, "bor": 0x3F, "bxor": 0x33},
    "09_overflow_underflow": {"a": 250, "b": 10, "overflow": 4, "underflow": 254},
    "10_parentheses": {"a": 2, "b": 3, "c": 4, "result": 18},
    "13_zero_multiply": {"a": 9, "b": 0, "product": 0},
    "14_equality": {"a": 5, "b": 8, "eq": 0, "ne": 1, "lt": 1, "gt": 0},
}


def test_all_examples_match_interpreter():
    for name, expected in CASES.items():
        src = (EX / f"{name}.mini").read_text()
        result = SVC.execute_compiled(src)
        assert result["success"], (name, result.get("error"), result.get("compile", {}).get("diagnostics"))
        assert result["match"], (name, result["variables_cpu"], result["variables_interpreter"])
        for var, value in expected.items():
            assert result["variables_cpu"][var] == value, (name, var, result["variables_cpu"])


def test_duplicate_error():
    src = (EX / "11_duplicate_variable_error.mini").read_text()
    compiled = SVC.compile_source(src)
    assert not compiled["success"]
    assert any("Duplicate" in d["message"] for d in compiled["diagnostics"])


def test_undeclared_error():
    src = (EX / "12_undeclared_variable_error.mini").read_text()
    compiled = SVC.compile_source(src)
    assert not compiled["success"]
    assert any("Undeclared" in d["message"] for d in compiled["diagnostics"])


def test_synopsis_memory_layout():
    src = "var a, b, c;\na = 5;\nb = 3;\nc = a + b;"
    result = SVC.execute_compiled(src)
    assert result["success"]
    cpu = result["cpu"]
    mem = result["compile"]["assemble"]
    image_cpu = CompilationService()
    # memory from execution
    compiled = SVC.compile_source(src)
    from app.simulator.cpu import Cpu
    from app.services.compilation_service import listing_image

    cpu_obj = Cpu()
    cpu_obj.load(listing_image(compiled["assemble"]), 0)
    cpu_obj.run()
    assert cpu_obj.memory[0x2050] == 5
    assert cpu_obj.memory[0x2051] == 3
    assert cpu_obj.memory[0x2052] == 8
