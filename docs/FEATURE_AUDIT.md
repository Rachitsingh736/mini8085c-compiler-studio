# Feature audit (workspace as inspected)

> Historical academic/project note from the supplied archive. It may describe an earlier snapshot; current release checks are recorded in [RELEASE_VALIDATION.md](RELEASE_VALIDATION.md).

PDFs `CSA Notice.pdf` and `Mini8085C Compiler Synopsis.pdf` were **not** in this workspace. Classification uses the CSA criteria in the improvement prompt plus the code that is actually present.

| Feature | Status |
|---|---|
| Mini8085C lexer/parser/semantics/codegen | Implemented and tested (`backend/tests`) |
| Two-pass assembler + `isa-spec.json` | Implemented and tested |
| Python CPU vs interpreter | Implemented and tested (`match` on examples) |
| TypeScript worker CPU, Run/Pause/Step/Reset | Implemented; worker logic unit-tested; full UI Run **needs browser confirmation** |
| Compile/Load/Run button gating | Implemented and unit-tested (`revisions.test.ts`); browser confirmation remaining |
| Generated vs playground assembly | Implemented; preservation unit-tested as a gate, not as a React mount test |
| Memory / registers / flags / machine code | Implemented; values from CPU/assembler |
| LED port 03H | Implemented and tested (`3E 55 D3 03 76`, port 55H) |
| Breakpoints | Helper semantics tested; gutter UI **not verified in browser this pass** |
| Instruction analysis | Implemented (listing-based static + runtime CPU counters) |
| Architecture explorer / ISA table / compare | Implemented; compare needs live backend |
| Interrupts | Worker actions exist; **not a complete 8085 interrupt model — limitation** |
| Light/dark theme | Implemented; **manual contrast check remaining** |
| Playwright E2E | **Not implemented** |
| External SIM8085 campaign | Procedure documented; **results not recorded here** |
| Group of 3–4 members | **Out of scope to invent names** — synopsis has two |
