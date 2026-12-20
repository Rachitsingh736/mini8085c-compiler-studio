from __future__ import annotations

from dataclasses import dataclass

from .ast_nodes import Assign, Binary, Block, Expr, If, Literal, Program, Stmt, Variable, While
from .memory_allocator import MemoryAllocator
from .symbol_table import SymbolTable


@dataclass
class AsmLine:
    text: str
    source_line: int | None = None
    label: str | None = None


class CodeGenerator:
    def __init__(self, symbols: SymbolTable, allocator: MemoryAllocator) -> None:
        self.symbols = symbols
        self.allocator = allocator
        self.lines: list[AsmLine] = []
        self._label_id = 0
        self.source_map: list[dict] = []

    def generate(self, program: Program) -> str:
        self.emit("; Mini8085C generated 8085 assembly", None)
        self.emit("; Program origin 0000H, variables 2050H", None)
        self.emit("        ORG 0000H", None)
        for stmt in program.statements:
            self.allocator.reset_temps()
            self._stmt(stmt)
        self.emit("        HLT", program.statements[-1].line if program.statements else 1)
        self.emit("        END", None)
        return "\n".join(line.text for line in self.lines) + "\n"

    def emit(self, text: str, source_line: int | None) -> None:
        self.lines.append(AsmLine(text, source_line))
        stripped = text.strip()
        if source_line is None or stripped.startswith(";"):
            return
        instruction = stripped.split(":", 1)[-1].strip() if ":" in stripped else stripped
        if not instruction or instruction.endswith(":") or instruction.upper() in {"ORG", "END"} or instruction.upper().startswith("ORG "):
            return
        self.source_map.append(
            {
                "assembly": instruction,
                "source_line": source_line,
                "emit_index": len(self.source_map),
            }
        )

    def _label(self, prefix: str) -> str:
        self._label_id += 1
        return f"{prefix}_{self._label_id}"

    def _addr(self, name: str) -> str:
        return f"{self.symbols.symbols[name].address:04X}H"

    def _stmt(self, stmt: Stmt) -> None:
        if isinstance(stmt, Assign):
            self.emit(f"; {stmt.name} = ... (source line {stmt.line})", stmt.line)
            self._eval_to_a(stmt.expr, stmt.line)
            self.emit(f"        STA {self._addr(stmt.name)}", stmt.line)
        elif isinstance(stmt, If):
            else_l = self._label("ELSE")
            end_l = self._label("ENDIF")
            self.emit("; if", stmt.line)
            self._eval_to_a(stmt.condition, stmt.line)
            self.emit("        MVI B,00H", stmt.line)
            self.emit("        CMP B", stmt.line)
            self.emit(f"        JZ {else_l if stmt.else_branch else end_l}", stmt.line)
            self._stmt(stmt.then_branch)
            if stmt.else_branch:
                self.emit(f"        JMP {end_l}", stmt.line)
                self.emit(f"{else_l}:", stmt.line)
                self._stmt(stmt.else_branch)
            self.emit(f"{end_l}:", stmt.line)
        elif isinstance(stmt, While):
            start_l = self._label("WHILE")
            end_l = self._label("ENDWHILE")
            self.emit(f"{start_l}:", stmt.line)
            self.emit("; while", stmt.line)
            self.allocator.reset_temps()
            self._eval_to_a(stmt.condition, stmt.line)
            self.emit("        MVI B,00H", stmt.line)
            self.emit("        CMP B", stmt.line)
            self.emit(f"        JZ {end_l}", stmt.line)
            self._stmt(stmt.body)
            self.emit(f"        JMP {start_l}", stmt.line)
            self.emit(f"{end_l}:", stmt.line)
        elif isinstance(stmt, Block):
            for inner in stmt.statements:
                self.allocator.reset_temps()
                self._stmt(inner)

    def _eval_to_a(self, expr: Expr, source_line: int) -> None:
        if isinstance(expr, Literal):
            self.emit(f"        MVI A,{expr.value:02X}H", source_line)
            return
        if isinstance(expr, Variable):
            self.emit(f"        LDA {self._addr(expr.name)}", source_line)
            return
        if isinstance(expr, Binary):
            if expr.op == "*":
                self._multiply(expr, source_line)
                return
            left_temp = self.allocator.alloc_temp()
            self._eval_to_a(expr.left, source_line)
            self.emit(f"        STA {left_temp:04X}H", source_line)
            self._eval_to_a(expr.right, source_line)
            self.emit("        MOV B,A", source_line)
            self.emit(f"        LDA {left_temp:04X}H", source_line)
            if expr.op == "+":
                self.emit("        ADD B", source_line)
            elif expr.op == "-":
                self.emit("        SUB B", source_line)
            elif expr.op == "&":
                self.emit("        ANA B", source_line)
            elif expr.op == "|":
                self.emit("        ORA B", source_line)
            elif expr.op == "^":
                self.emit("        XRA B", source_line)
            elif expr.op in {"==", "!=", "<", ">"}:
                self._compare(expr.op, source_line)
            else:
                raise ValueError(f"Unsupported operator {expr.op}")

    def _compare(self, op: str, source_line: int) -> None:
        true_l = self._label("CMP_TRUE")
        end_l = self._label("CMP_END")
        self.emit("        CMP B", source_line)
        if op == "==":
            self.emit(f"        JZ {true_l}", source_line)
        elif op == "!=":
            self.emit(f"        JNZ {true_l}", source_line)
        elif op == "<":
            self.emit(f"        JC {true_l}", source_line)
        elif op == ">":
            # A > B: CY=0 and Z=0
            false_l = self._label("CMP_FALSE")
            self.emit(f"        JZ {false_l}", source_line)
            self.emit(f"        JC {false_l}", source_line)
            self.emit("        MVI A,01H", source_line)
            self.emit(f"        JMP {end_l}", source_line)
            self.emit(f"{false_l}:", source_line)
            self.emit("        MVI A,00H", source_line)
            self.emit(f"        JMP {end_l}", source_line)
            self.emit(f"{end_l}:", source_line)
            return
        self.emit("        MVI A,00H", source_line)
        self.emit(f"        JMP {end_l}", source_line)
        self.emit(f"{true_l}:", source_line)
        self.emit("        MVI A,01H", source_line)
        self.emit(f"{end_l}:", source_line)

    def _multiply(self, expr: Binary, source_line: int) -> None:
        """Repeated addition. Zero multiplier yields zero."""
        multiplicand = self.allocator.alloc_temp()
        multiplier = self.allocator.alloc_temp()
        product = self.allocator.alloc_temp()
        loop = self._label("MUL_LOOP")
        done = self._label("MUL_DONE")
        self._eval_to_a(expr.left, source_line)
        self.emit(f"        STA {multiplicand:04X}H", source_line)
        self._eval_to_a(expr.right, source_line)
        self.emit(f"        STA {multiplier:04X}H", source_line)
        self.emit("        MVI A,00H", source_line)
        self.emit(f"        STA {product:04X}H", source_line)
        self.emit(f"{loop}:", source_line)
        self.emit(f"        LDA {multiplier:04X}H", source_line)
        self.emit("        MVI B,00H", source_line)
        self.emit("        CMP B", source_line)
        self.emit(f"        JZ {done}", source_line)
        self.emit(f"        LDA {product:04X}H", source_line)
        self.emit("        MOV B,A", source_line)
        self.emit(f"        LDA {multiplicand:04X}H", source_line)
        self.emit("        ADD B", source_line)
        self.emit(f"        STA {product:04X}H", source_line)
        self.emit(f"        LDA {multiplier:04X}H", source_line)
        self.emit("        DCR A", source_line)
        self.emit(f"        STA {multiplier:04X}H", source_line)
        self.emit(f"        JMP {loop}", source_line)
        self.emit(f"{done}:", source_line)
        self.emit(f"        LDA {product:04X}H", source_line)
