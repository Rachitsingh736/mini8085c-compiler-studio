from pathlib import Path

from app.services.compilation_service import CompilationService, listing_image
from app.simulator.cpu import Cpu

ROOT = Path(__file__).resolve().parents[2]
EX = ROOT / "examples" / "mini8085c"
SVC = CompilationService()


def _run(name: str):
    src = (EX / name).read_text()
    result = SVC.execute_compiled(src)
    assert result["success"], (name, result.get("error"), result.get("compile", {}).get("diagnostics"))
    assert result["match"], (name, result["variables_cpu"], result["variables_interpreter"])
    return result


def test_t1_addition_subtraction_memory():
    result = _run("15_csa_t1_add_sub.mini")
    assert result["variables_cpu"] == {"a": 5, "b": 3, "c": 8, "d": 2}
    compiled = result["compile"]
    cpu = Cpu()
    cpu.load(listing_image(compiled["assemble"]), 0)
    cpu.run()
    assert cpu.memory[0x2050] == 0x05
    assert cpu.memory[0x2051] == 0x03
    assert cpu.memory[0x2052] == 0x08
    assert cpu.memory[0x2053] == 0x02


def test_t2_largest_of_two():
    result = _run("16_csa_t2_largest_two.mini")
    assert result["variables_cpu"]["max"] == 0x0E


def test_t3_sum_1_to_n():
    result = _run("17_csa_t3_sum_1_to_n.mini")
    assert result["variables_cpu"]["sum"] == 0x0F
    assert result["variables_cpu"]["n"] == 5


def test_t4_multiplication():
    result = _run("18_csa_t4_multiply.mini")
    assert result["variables_cpu"]["p"] == 0x0C


def test_t5_largest_of_three():
    result = _run("19_csa_t5_largest_three.mini")
    assert result["variables_cpu"]["max"] == 0x13


def test_t6_undeclared_and_missing_semicolon():
    undeclared = SVC.compile_source((EX / "12_undeclared_variable_error.mini").read_text())
    assert not undeclared["success"]
    assert undeclared.get("assemble") is None or not undeclared.get("assemble", {}).get("success", False)
    assert any(d["line"] >= 1 for d in undeclared["diagnostics"])

    missing = SVC.compile_source((EX / "20_missing_semicolon.mini").read_text())
    assert not missing["success"]
    assert missing.get("assemble") is None or not missing.get("assemble", {}).get("success", False)
    assert any(";" in d["message"] or "Expected" in d["message"] for d in missing["diagnostics"])


def test_led_machine_bytes():
    assembled = SVC.assemble_source("        ORG 0000H\n        MVI A,55H\n        OUT 03H\n        HLT\n        END\n")
    assert assembled["success"]
    assert assembled["bytes"] == [0x3E, 0x55, 0xD3, 0x03, 0x76]
    cpu = Cpu()
    cpu.load(listing_image(assembled), 0)
    cpu.run()
    assert cpu.ports_out.get(3) == 0x55
