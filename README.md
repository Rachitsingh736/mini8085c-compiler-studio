# Mini8085C Compiler Studio

**Code. Compile. Execute. Explore.**

A full-stack educational compiler and 8085 assembly simulation workbench for Computer System Architecture. Write a program in a small C-like language, compile it into 8085 assembly, assemble real instruction bytes, and inspect what happens as a simulated processor executes them.

![Mini8085C workbench with the LED panel](docs/screenshots/workbench.png)

## Why Mini8085C?

Microprocessor programming is often taught separately from compiler design. Mini8085C brings the two together: the same program can be explored as source code, compiler tokens, a syntax tree, assembly, machine code and changing CPU state.

## Features

| Area | Capabilities |
| --- | --- |
| Compiler | Custom unsigned 8-bit language; lexer, recursive-descent parser, AST, semantic analysis, symbol table and 8085 code generation |
| Assembly | Two-pass assembler with labels, machine-code listings, raw binary and Intel HEX export |
| Simulation | TypeScript 8085 CPU in a Web Worker, plus an independent Python reference implementation |
| CPU inspector | Accumulator, general-purpose registers, register pairs, PC, SP, PSW and S/Z/AC/P/CY flags; manual editing when permitted |
| Debugging | Run, pause, step, step over, bounded step back, reset, breakpoints and execution trace |
| Memory & I/O | 64 KiB address space, stack inspection, LED array at port 03H, virtual switches at 01H and seven-segment output at 04H |
| Visualization | Conceptual 2D/3D processor architecture, component selection, exploded view and data-flow visualization |
| Analysis | Assembled image size, instruction mix, executed instruction counts, T-states and side-by-side program measurements |
| Learning | ALU lab, 246 documented opcode entries in the shared ISA table, 32 example files (including 3 deliberate error examples), compiler pipeline and 20 theme presets |

The 3D model explains processor organization; it is not a transistor-level or pin-timing emulation. See [scope and limitations](docs/LIMITATIONS.md).

## System architecture

```mermaid
flowchart TD
    A["React / TypeScript · Monaco editor"] -->|"HTTP / JSON"| B["FastAPI"]
    B --> C["Lexer → Parser → AST"]
    C --> D["Semantic analysis + symbol table"]
    D --> E["8085 assembly generator"]
    E --> F["Two-pass assembler"]
    G["Shared ISA specification"] --> F
    F -->|"Machine bytes + listing + source map"| A
    A --> H["TypeScript Web Worker CPU"]
    G --> H
    G --> I["Python reference CPU"]
    B --> I
    H --> J["Registers · flags · memory · virtual I/O"]
    H --> K["Debugger · metrics · conceptual 3D architecture"]
```

There is no database or cloud service required for local execution. The frontend accesses the backend through Vite's `/api` proxy. Editor preferences are stored locally in the browser. Initial dependency installation and some externally loaded editor/font assets need an internet connection.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Monaco Editor |
| Backend | Python, FastAPI, Pydantic, Uvicorn |
| Visualizations | Three.js, React Three Fiber, Drei |
| Connectivity | REST API, HTTP, JSON, Vite proxy |
| Testing | pytest, Vitest, TypeScript, ESLint |
| Shared instruction data | JSON ISA specification |

## Getting started

Use Python 3.12 and Node.js 22 or 24 with npm. Install Git for cloning and version control. On a desktop, a modern browser with WebGL support is recommended. These are suggested development versions; the release checks were run with Python 3.12 and Node.js 24.

Clone this repository (or download and extract its source ZIP), then open the folder containing this README in VS Code or Cursor. Keep both terminals running during use.

### Windows (PowerShell)

**Terminal 1 — backend, from the repository root:**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8010 --reload
```

**Terminal 2 — frontend, from the repository root:**

```powershell
cd frontend
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
```

### macOS / Linux

**Terminal 1 — backend, from the repository root:**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8010 --reload
```

**Terminal 2 — frontend, from the repository root:**

```bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
```

Alternatively, on macOS/Linux with `curl` and `lsof` installed, activate the Python environment, install the requirements and run `bash start.sh` from the repository root.

| Service | URL |
| --- | --- |
| Compiler Studio | http://127.0.0.1:5173 |
| Backend health | http://127.0.0.1:8010/api/health |
| Interactive API documentation | http://127.0.0.1:8010/docs |

The Vite proxy uses port **8010**. If that port is occupied, free it or update the proxy to match a new backend port. A static-only GitHub Pages deployment will not provide the Python API. These URLs are local and are not public demo links.

## Quick demo

### 1. Mini8085C source → CPU memory

In **Studio → Source**, enter:

```c
var a, b, sum, diff;
a = 25;
b = 7;
sum = a + b;
diff = a - b;
```

Click **Compile → Load → Run**. The CPU stores the results in RAM:

| Variable | Address | Decimal | Hex |
| --- | --- | ---: | --- |
| a | 2050H | 25 | 19H |
| b | 2051H | 7 | 07H |
| sum | 2052H | 32 | 20H |
| diff | 2053H | 18 | 12H |

Visit the **Pipeline** page to explore the compiler's actual tokens, AST, symbols and generated assembly.

![Compiler pipeline showing tokens, AST, symbols and assembly](docs/screenshots/compiler-pipeline.png)

### 2. Assembly → LED output

Open **Playground**, enter the following and choose **Assemble → Load → Run**.

```asm
MVI A,55H
OUT 03H
HLT
```

Machine code: `3E 55 D3 03 76`. Port 03H receives 55H, or `01010101` in binary. LEDs D6, D4, D2 and D0 turn on.

![Original project screenshot of halted CPU with alternating LEDs illuminated](docs/screenshots/led-output.png)

The screenshots above were supplied from the team's previous local project run. They are not mockups. For a fresh architecture demo, load a program and open **CPU → Internal / Exploded / Data Flow**, then use Step.

## REST API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check backend connection |
| POST | `/api/compile` | Compile Mini8085C source |
| POST | `/api/assemble` | Assemble 8085 assembly |
| POST | `/api/execute` | Execute a Mini8085C program using the Python CPU |
| GET | `/api/isa` | Read shared instruction metadata |
| GET | `/api/examples` | List sample programs |
| GET | `/api/examples/{kind}/{example_id}` | Retrieve an example |
| POST | `/api/hex` | Export Intel HEX from assembly |

Example request body for `POST /api/compile`:

```json
{"source":"var a, b, c; a = 5; b = 3; c = a + b;"}
```

Use the interactive API documentation at the local backend URL to explore responses and diagnostics.

## Repository layout

```text
Mini8085C/
├── backend/
│   ├── app/
│   │   ├── compiler/      # Language front end, code generation, interpreter
│   │   ├── assembler/     # Two-pass assembler
│   │   ├── simulator/     # Python reference CPU
│   │   ├── api/           # FastAPI endpoints and request models
│   │   └── services/      # Compilation and statistics
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/    # Workbench, hardware and architecture UI
│   │   ├── simulator/     # TypeScript CPU and Web Worker
│   │   ├── pages/         # Studio, Pipeline, ALU, ISA, etc.
│   │   ├── hooks/         # Studio state and coordination
│   │   └── services/      # REST client and exports
│   ├── package.json
│   └── package-lock.json
├── shared/                # ISA data used by both implementations
├── examples/              # Mini8085C and assembly samples
├── docs/                  # Technical notes, validation and screenshots
├── .github/workflows/     # Automated checks
├── .gitignore
└── start.sh
```

## Tests and validation

The release preparation on December 20, 2026 reproduced these results:

| Check | Result |
| --- | --- |
| Backend pytest suite | 52 passed |
| Frontend Vitest suite | 59 passed (9 files) |
| TypeScript and ESLint | Passed |
| Vite production build | Passed (large-bundle advisory) |
| Example execution | 17 valid Mini8085C examples matched the interpreter; 3 deliberate errors were rejected |
| LED/API smoke tests | Passed |

Run the tests locally after installing dependencies:

```bash
# Terminal at the repository root, with the Python environment activated
cd backend
python -m pytest -q

# Separate terminal at the repository root
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

A GitHub Actions workflow is included to rerun these checks after pushing the source. No remote CI run has been claimed. Automated tests do not prove complete 8085 instruction correctness or production readiness. See [release checks](docs/RELEASE_VALIDATION.md).

## Documentation

- [Language specification](docs/LANGUAGE.md)
- [Compiler pipeline](docs/COMPILER_PIPELINE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Instruction set](docs/ISA.md)
- [Test cases](docs/TEST_CASES.md)
- [Advanced lab](docs/ADVANCED_LAB.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Limitations](docs/LIMITATIONS.md)
- [Release validation](docs/RELEASE_VALIDATION.md)

## Project team

**Rachit Kumar Singh** · **Himanshu Prakash**

Academic project in Computer System Architecture. ChatGPT and Cursor AI were used as development and documentation assistance; the repository is presented as a learning project.

This repository is not affiliated with Intel. No open-source license has been selected in this release; the team should agree on licensing before adding one.
