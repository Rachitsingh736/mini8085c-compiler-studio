# Viva preparation

Short answers tied to this implementation.

1. **What is Mini8085C?** A tiny unsigned 8-bit language compiled to 8085 assembly (`docs/LANGUAGE.md`).
2. **Why a compiler?** Students write `c = a + b` instead of `LDA/ADD/STA`. The CPU still only understands opcodes.
3. **Compiler vs assembler vs simulator?** Compiler: Mini8085C → asm text. Assembler: asm → bytes (`3E 05`). Simulator: fetch those bytes. Three programs.
4. **Why 8085?** Course architecture; accumulator machine; documented instruction formats.
5. **8-bit processor?** Data path 8 bits; address 16 bits; wrap 00H–FFH.
6. **A,B,C,D,E,H,L?** A accumulator; others GPR; pairs BC DE HL.
7. **Accumulator?** Destination of ADD/SUB/ANA/… in this ISA.
8. **PC?** Address of the next opcode. Highlighted in the debugger.
9. **SP?** Stack pointer, reset to FFFFH in this CPU.
10. **Flag?** PSW bits S Z AC P CY (`psw_layout` in `isa-spec.json`).
11. **Why Carry for unsigned compare?** CMP does A−r; CY=1 means borrow, i.e. A < r unsigned. Compiler uses JC/JNC.
12. **Lexer?** `lexer.py` scans identifiers, numbers, operators, comments with line/column.
13. **Recursive descent?** Each grammar rule is a function in `parser.py` (`parse_expression`, `parse_if`, …).
14. **AST?** `ast_nodes.py` trees shown on the AST tab after Compile.
15. **Symbol table?** Name → 2050H+offset (`symbol_table.py`).
16. **Why 2050H?** Synopsis memory map; keeps variables out of reset/program space at 0000H.
17. **Translation?** `a = 5` → `MVI A,05H` / `STA 2050H` (`code_generator.py`).
18. **Opcode?** First byte of an instruction, e.g. HLT = 76H.
19. **1/2/3-byte?** HLT 1; MVI 2; STA 3. Analysis tab counts them from the listing.
20. **Multiplication?** No MUL. Loop: add A, decrement counter (`04_multiplication` / T4). T4: 56 executed steps for 4×3.
21. **If/else?** CMP, Jcc around then/else, JMP around else (`16_csa_t2`).
22. **While?** Label, condition, body, JMP back (`17_csa_t3`). T3: 179 executed vs 40 static.
23. **Fetch-decode-execute?** Worker `stepOnce` reads `memory[pc]`, looks up ISA, runs the handler, adds T-states.
24. **T-states?** Table in `isa-spec.json`. Sum is `cpu.tstates`. T1 measured **191**.
25. **Validation?** Interpreter vs CPU `match`; pytest T1–T6; encodings vs ISA. SIM8085 is extra and optional.
26. **Limitations?** See `LIMITATIONS.md`. Never say “complete 8085 emulator.”

### Demo talking points

- MVI A,05H loads immediate into A (2 bytes: 3E 05).
- STA 2050H stores A; address little-endian 50 20.
- LDA / MOV B,A / ADD B / STA for `c = a + b`.
