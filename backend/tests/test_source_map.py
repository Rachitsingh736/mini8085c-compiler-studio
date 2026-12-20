from app.services.compilation_service import CompilationService


def test_duplicate_immediates_map_to_distinct_source_lines():
    src = "var a, b;\na = 1;\nb = 1;\n"
    compiled = CompilationService().compile_source(src)
    assert compiled["success"]
    listing = compiled["assemble"]["listing"]
    mapped = [e for e in listing if e.get("source_map_line") in {2, 3}]
    lines = {e["source_map_line"] for e in mapped}
    assert 2 in lines
    assert 3 in lines


def test_undeclared_does_not_assemble():
    compiled = CompilationService().compile_source("var a;\nb = 5;")
    assert not compiled["success"]
    assert compiled.get("assemble") is None or not compiled.get("assemble", {}).get("success", False)
