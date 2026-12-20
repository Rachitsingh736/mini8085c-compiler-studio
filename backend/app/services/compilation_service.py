from __future__ import annotations

from typing import Any

from ..assembler.assembler import Assembler
from ..compiler.code_generator import CodeGenerator
from ..compiler.diagnostics import DiagnosticBag
from ..compiler.interpreter import InterpreterError, ReferenceInterpreter
from ..compiler.lexer import Lexer
from ..compiler.memory_allocator import MemoryAllocator
from ..compiler.parser import Parser
from ..compiler.semantic import SemanticAnalyzer
from ..compiler.symbol_table import SymbolTable
from ..simulator.cpu import Cpu, CpuError
from .statistics_service import assembly_stats, source_lines, token_count


def listing_image(assemble: dict[str, Any]) -> dict[int, int]:
    image: dict[int, int] = {}
    for entry in assemble.get("listing", []):
        for i, b in enumerate(entry["bytes"]):
            image[entry["address"] + i] = b
    if assemble.get("image"):
        for k, v in assemble["image"].items():
            image[int(k)] = int(v)
    return image


class CompilationService:
    def compile_source(self, source: str) -> dict[str, Any]:
        diagnostics = DiagnosticBag()
        lexer = Lexer(source, diagnostics)
        tokens = lexer.tokenize()
        parser = Parser(tokens, diagnostics)
        program = parser.parse()
        symbols = SymbolTable()
        ast_dict = program.to_dict() if program else None
        assembly = ""
        source_map: list[dict] = []
        temps_used = 0
        if program and not diagnostics.has_errors:
            SemanticAnalyzer(diagnostics, symbols).analyze(program)
        if program and not diagnostics.has_errors:
            allocator = MemoryAllocator()
            gen = CodeGenerator(symbols, allocator)
            assembly = gen.generate(program)
            source_map = gen.source_map
            temps_used = allocator.temps_used
        result: dict[str, Any] = {
            "success": bool(program) and not diagnostics.has_errors and bool(assembly),
            "tokens": [t.to_dict() for t in tokens if t.type != "EOF"],
            "ast": ast_dict,
            "symbols": symbols.to_list(),
            "assembly": assembly,
            "source_map": source_map,
            "diagnostics": diagnostics.to_list(),
            "stats": {
                "source_lines": source_lines(source),
                "token_count": token_count(tokens),
                "variables_allocated": symbols.count(),
                "temps_used": temps_used,
                **assembly_stats(assembly),
            },
        }
        if result["success"]:
            assembled = Assembler().assemble(assembly, source_map)
            result["assemble"] = assembled.to_dict()
            if not assembled.success:
                result["success"] = False
                result["diagnostics"].extend(assembled.diagnostics)
            else:
                overlap = MemoryAllocator().check_overlap(assembled.end_address)
                if overlap:
                    result["success"] = False
                    result["diagnostics"].append(
                        {
                            "severity": "error",
                            "message": overlap,
                            "line": 1,
                            "column": 1,
                            "phase": "compiler",
                        }
                    )
        return result

    def assemble_source(self, assembly: str) -> dict[str, Any]:
        return Assembler().assemble(assembly).to_dict()

    def execute_compiled(self, source: str, max_instructions: int = 1_000_000) -> dict[str, Any]:
        compiled = self.compile_source(source)
        if not compiled["success"]:
            return {"success": False, "compile": compiled}
        asm = compiled["assemble"]
        cpu = Cpu()
        cpu.load(listing_image(asm), asm["origin"])
        try:
            cpu.run(max_instructions)
        except CpuError as exc:
            return {"success": False, "error": str(exc), "compile": compiled, "cpu": cpu.state_dict()}

        diagnostics = DiagnosticBag()
        tokens = Lexer(source, diagnostics).tokenize()
        program = Parser(tokens, diagnostics).parse()
        symbols = SymbolTable()
        interp_vars = None
        if program:
            SemanticAnalyzer(diagnostics, symbols).analyze(program)
            try:
                interp_vars = ReferenceInterpreter(symbols).run(program)
            except InterpreterError as exc:
                return {"success": False, "error": str(exc), "compile": compiled}
        cpu_vars = {sym["name"]: cpu.memory[sym["address"]] for sym in compiled["symbols"]}
        match = interp_vars == cpu_vars
        return {
            "success": match,
            "compile": compiled,
            "cpu": cpu.state_dict(),
            "variables_cpu": cpu_vars,
            "variables_interpreter": interp_vars,
            "match": match,
        }
