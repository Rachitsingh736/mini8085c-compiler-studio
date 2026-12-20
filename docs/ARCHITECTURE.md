# Architecture

```
Mini8085C source
    → lexer → recursive-descent parser → AST
    → semantic analysis + symbol table (2050H)
    → 8085 assembly generator
    → two-pass assembler (shared/isa-spec.json)
    → machine bytes + listing + source map
TypeScript Web Worker CPU
    → registers, flags, 64KB memory, I/O, LED port 03H
    → debugger (run / pause / step / breakpoints)
```

The Python CPU in `backend/app/simulator/cpu.py` is an independent implementation of the same ISA used by pytest. The UI never invents register or memory values.

Startup: `./start.sh` probes `/api/health` before binding port 8010, and refuses to kill unrelated processes.

IDE extras used in viva: Instruction Analysis tab (static listing vs runtime T-states), Architecture explorer, ISA table, Compare page (two `/api/execute` runs).
