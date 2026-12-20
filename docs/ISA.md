# Supported 8085 instructions

Canonical specification: `shared/isa-spec.json` (246 official documented instructions).

The assembler and both CPU implementations (Python test CPU, TypeScript worker CPU) load this table.

Unsupported opcodes raise an execution error. They do not act as NOP.

Compiler-generated subset includes: `MVI`, `MOV`, `LDA`, `STA`, `ADD`, `SUB`, `ANA`, `ORA`, `XRA`, `CMP`, `DCR`, `JMP`, `JZ`, `JNZ`, `JC`, `JNC`, `HLT`.

Playground extras include: `NOP`, `INR`, `LXI`, `INX`, `DCX`, `IN`, `OUT`, `CALL`, `RET`, `PUSH`, `POP`, `EI`, `DI`, `RIM`, `SIM`, `RST`, plus the remaining documented 8085 data-transfer, arithmetic, logical, rotate, and conditional call/return instructions.

PSW packing used here: `S Z 0 AC 0 P 1 CY`. Undocumented V/K bits are not simulated.
