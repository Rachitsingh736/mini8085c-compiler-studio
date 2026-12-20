# Results and analysis

> Historical academic/project note from the supplied archive. It may describe an earlier snapshot; current release checks are recorded in [RELEASE_VALIDATION.md](RELEASE_VALIDATION.md).

Measured 2026-11-19 by `CompilationService.execute_compiled` (Python CPU). Actual values are **not** copied from the expected column; they were printed from the CPU state.

| ID | Name | Inputs | Expected | Actual (CPU = interpreter) | Static bytes | Static insns | Executed | T-states | Status |
|---|---|---|---|---|---|---|---|---|---|
| T1 | Add/sub | 5, 3 | c=8, d=2 | a=5 b=3 c=8 d=2; 2050H=05 03 08 02 | 45 | 19 | 19 | 191 | Pass |
| T2 | Largest of two | 9, 14 | max=14 | max=14 | 62 | 25 | 20 | 189 | Pass |
| T3 | Sum 1..N | N=5 | sum=15 | n=5 i=6 sum=15 | 92 | 40 | 179 | 1659 | Pass |
| T4 | Multiply | 4×3 | p=12 | p=12 | 64 | 26 | 56 | 540 | Pass |
| T5 | Largest of three | 7,19,12 | max=19 | max=19 | 157 | 63 | 36 | 337 | Pass |
| T6 | Errors | undeclared; missing `;` | no image | compile failed | — | — | — | — | Pass |
| LED | OUT 03H | 55H | 3E 55 D3 03 76 | same bytes; port 03H=55H | 5 | 3 | 3 | (ISA T-states) | Pass |

## Interpretation (viva)

- **T1** is a straight-line program: executed instructions equal the static listing (19). Memory at 2050H is the symbol table order a,b,c,d.
- **T2** executes 20 of 25 listing rows because the `else` path is taken (`14 > 9`). Static size is not runtime cost.
- **T3** shows looping: 40 encoded instructions run 179 times; T-states 1659 at the configured ISA timings.
- **T4** has no MUL opcode; `a * b` becomes a counted add loop (56 executed steps for 4×3).
- **T5** is larger statically (nested if) but only one comparison spine runs (36 steps).

Estimated wall time is **not** reported as hardware time. Metrics convert T-states using the UI clock (default 3.072 MHz): time ≈ T-states / (f × 10⁶) seconds.

External SIM8085 was **not** executed in this session.
