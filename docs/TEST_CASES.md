# Test cases

## CSA academic programs (pytest `test_academic_csa.py`)

| ID | Program | Inputs | Expected | How validated |
|---|---|---|---|---|
| T1 | `15_csa_t1_add_sub.mini` | a=5, b=3 | c=08H, d=02H; mem 2050–2053 = 05 03 08 02 | CPU + interpreter `match` |
| T2 | `16_csa_t2_largest_two.mini` | a=9, b=14 | max=0EH | CPU + interpreter |
| T3 | `17_csa_t3_sum_1_to_n.mini` | N=5 | sum=0FH | CPU + interpreter |
| T4 | `18_csa_t4_multiply.mini` | a=4, b=3 | p=0CH | CPU + interpreter |
| T5 | `19_csa_t5_largest_three.mini` | 7, 19, 12 | max=13H | CPU + interpreter |
| T6a | `12_undeclared_variable_error.mini` | — | compile error, no successful assemble | diagnostics |
| T6b | `20_missing_semicolon.mini` | — | compile error | diagnostics |
| LED | playground `MVI A,55H` `OUT 03H` `HLT` | — | bytes `3E 55 D3 03 76`, port 03H=55H | assembler + CPU |

## Additional automated suites

- `backend/tests/test_e2e.py` — original examples 01–10, 13, 14 vs interpreter
- Assembler, lexer, parser, semantic, hex, source-map, start-script policy
- Frontend: CPU encodings, LED, stale-source gates, Load/Run enablement, listing analysis

## Not automated here

- Full toolbar click-through in a browser (Playwright not in `package.json`)
- External SIM8085 (see `SIM8085_VALIDATION.md`)
