# Final report outline (student-authored)

Drafting aid only. Write the report in your own words. Do not paste this file as the submission PDF.

Suggested filename once faculty confirm the group number:

`GroupNo_Mini8085C_FinalProject.pdf`

1. Title page — Mini8085C, CSA 24M11CA115, 2026–2027, member names from the synopsis.
2. Abstract — compiler + assembler + supported-instruction simulator for 8085 PBL.
3. Introduction — gap between high-level code and machine execution.
4. Problem statement — need an inspectable path from C-like source to memory/flags.
5. Objectives — language, codegen, assemble, simulate, test ≥5 programs.
6. Background — 8085 organization (use Architecture page + textbooks you actually cited).
7. Scope — eight variables, documented opcodes, not a commercial IDE.
8. System design — `docs/ARCHITECTURE.md`, pipeline figure.
9. Instruction set — `docs/ISA.md`, table from `isa-spec.json`.
10. Methodology — lexer → … → worker; revision gating for Load/Run.
11. Simulation — screenshots **you** capture: tokens, listing, 2050H, LEDs.
12. Testing — copy measured table from `RESULTS_ANALYSIS.md` after you re-run `pytest`.
13. Results — T-state discussion (loops vs straight-line).
14. Limitations — `LIMITATIONS.md`.
15. Future scope — functions, MUL hardware lecture, SIM8085 logbook.
16. Conclusion.
17. Individual contributions — `CONTRIBUTIONS.md` plus what each of you actually did.
18. References — Intel 8085 manuals, course notes, SIM8085 if used; no fake papers.

**Evidence checklist:** pytest log, T1 memory screenshot, LED 55H, T6 diagnostics, ISA table screenshot. Capture these yourselves.
