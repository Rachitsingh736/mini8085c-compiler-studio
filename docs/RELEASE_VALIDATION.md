# Release validation — 20 December 2026

This public-repository package is based on the supplied Mini8085C 5.zip (the latest archive available in this conversation). Application code, the shared ISA specification, examples and test source files have been preserved; the release work adds repository documentation, screenshots, ignore rules and CI configuration. Generated dependencies/build output, cache files and local PID files are omitted.

## Reproduced checks

Environment: Linux, Python 3.12.16, Node.js 24.24.0, npm 11.21.3. Backend dependencies used in the check included FastAPI 0.141.1, Pydantic 2.13.4, Uvicorn 0.52.1 and pytest 9.2.0. Frontend dependencies were installed from the supplied lockfile with npm ci.

| Check | Observed result |
| --- | --- |
| Backend: python -m pytest -q | 52 passed; one dependency deprecation warning |
| Frontend: npm ci | Completed, 398 packages installed; dependency deprecation advisories |
| Frontend: npm run typecheck | Exit 0 |
| Frontend: npm run lint | Exit 0 |
| Frontend: npm test | 59 passed across 9 test files |
| Frontend: npm run build | Built successfully; large JavaScript bundle advisory (~1.24 MB minified) |
| FastAPI smoke checks | Health, ISA (246 entries), example list, compile, execute, assemble and Intel HEX passed |
| 20 Mini8085C sample files | 17 valid programs executed successfully with CPU/interpreter agreement; 3 deliberate invalid programs failed compilation as expected |
| LED example | Bytes 3E 55 D3 03 76; Python CPU output port 03H = 55H |
| Local development server | Vite started; GET /api/health via the Vite proxy returned HTTP 200 |
| Full browser click-through / WebGL | Not verified: the local Chromium executable failed to launch because its browser binary was missing |
| GitHub Actions | Workflow included, not run on a remote repository |
| External SIM8085 | Not run in this release pass |

A successful build and passing tests are not a guarantee that every UI interaction, opcode, browser or edge case is correct. Some original notes in the docs directory predate this release and are retained as historical academic documentation.

## Recommended final manual checklist

Run both local servers using the README. Before sharing a public repo or recording a demo:

1. Check that Monaco loads, then compile and load the addition/subtraction example. Run it and check 2050H–2053H.
2. Edit source, recompile and reload. Confirm Run does not execute an unrelated stale playground image.
3. Open the assembly Playground. Assemble and run the alternating LED example; confirm output 55H.
4. Pause and step; verify register/flag changes, breakpoint behavior, stack and Step Back.
5. In CPU Architecture, switch Internal, Exploded, Data Flow and 2D modes. Verify the shown state corresponds to the executed instruction.
6. Try a different theme, then return to the original without resetting CPU state.
7. Confirm invalid input is diagnosed. Verify exports open correctly.
8. Review public files and screenshots, coordinate with the other project member, choose a license together if desired, and check the remote CI status after pushing.

Use the original screenshots in this repository as evidence of earlier runs, not as a replacement for this manual checklist.
