# CSA requirements checklist

> Historical academic/project note from the supplied archive. It may describe an earlier snapshot; current release checks are recorded in [RELEASE_VALIDATION.md](RELEASE_VALIDATION.md).

Course: Computer System Architecture · 24M11CA115 · PBL · Intel 8085 · session 2026–2027.

Evaluation arc: Problem → Architecture study → Design → Implementation → Simulation → Testing → Analysis → Conclusion.

| Requirement | Implementation | Files | Demonstrate | Test | Status | Limitation |
|---|---|---|---|---|---|---|
| Processor organization | Acc + GPR + PC/SP + flags + 64 KB | `frontend/src/simulator/cpu.ts`, `pages/Architecture.tsx` | Architecture page + CPU inspector | cpu tests | Implemented | No pin-accurate bus |
| Register operations | MOV/MVI/LDA/STA | code generator + assembler | Demo 1 | pytest + vitest | Implemented | — |
| Accumulator arithmetic | ADD/SUB/ANA/ORA/XRA in A | `code_generator.py`, CPU ALU | ADD B explanation | T1 | Implemented | MUL is software |
| Memory addressing | 16-bit little-endian, vars 2050H | `memory_allocator.py` | Memory tab 2050H | `test_academic_csa.py` | Implemented | 8 variables max |
| Instruction formats | 1/2/3-byte from ISA | `shared/isa-spec.json`, Analysis tab | `MVI=3E 05`, `STA=32 50 20` | assembler tests | Implemented | — |
| ALU operations | Add/sub/logic/cmp | CPU `add`/`sub`/`ana` | Step ADD/CMP | cpu tests | Implemented | No DAA in compiler output |
| Processor flags | S Z AC P CY | CPU + Flags panel | CMP then JC/JNC | flag tests | Implemented | No undocumented flags |
| Conditional branching | CMP + JC/JNZ etc. | codegen if/while | T2 largest-of-two | T2 pytest | Implemented | Taken/not-taken not counted separately |
| Instruction sequencing | PC fetch-decode-execute | worker `stepOnce` | Step + trace | breakpoints tests | Implemented | — |
| Program Counter | PC in inspector + highlight | Debugger + Monaco | Watch PC on Step | — | Implemented; UI highlight **browser** | — |
| Stack Pointer | SP default FFFFH, PUSH/CALL | CPU + playground | Stack example | cpu tests | Implemented | Mini8085C does not emit CALL |
| Machine-code representation | Listing + BIN/HEX | Machine Code panel | Demo 1 bytes | `test_hex.py` | Implemented | — |
| T-states | Per-opcode from ISA | Metrics + Analysis | T1 191 T-states | measured pytest path | Implemented | Estimated µs uses configured MHz |
| Instruction-level analysis | Static listing mix + runtime | `programAnalysis.ts` | Analysis tab | `programAnalysis.test.ts` | Implemented | Branch taken/not-taken not tracked |
| ≥5 test programs | T1–T5 + original examples | `examples/mini8085c/` | Tests page + pytest | `test_academic_csa.py` | Implemented | SIM8085 not auto-run |
| Error handling | Line/column diagnostics | lexer/parser/semantic | T6 | T6 pytest | Implemented | — |
