# Compiler pipeline

```
Source
  → Lexer (tokens + line/column)
  → Recursive-descent Parser (AST)
  → Semantic analysis (declarations, types)
  → Symbol table (2050H … 2057H)
  → Code generator (8085 assembly + source_map emit index)
  → Two-pass assembler (labels, encodings from isa-spec.json)
  → Machine image
  → CPU (Python for pytest, TypeScript worker for the IDE)
```

Modules:

- `backend/app/compiler/lexer.py`
- `backend/app/compiler/parser.py`
- `backend/app/compiler/ast_nodes.py`
- `backend/app/compiler/semantic.py`
- `backend/app/compiler/symbol_table.py`
- `backend/app/compiler/memory_allocator.py`
- `backend/app/compiler/code_generator.py`
- `backend/app/compiler/interpreter.py` (reference semantics)
- `backend/app/assembler/assembler.py`
- `backend/app/simulator/cpu.py`

The IDE Pipeline page shows **tokens, AST, symbols, and assembly returned by `/api/compile`**, not mocked diagrams.
