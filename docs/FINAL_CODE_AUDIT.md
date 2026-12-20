# Final code audit

> Historical academic/project note from the supplied archive. It may describe an earlier snapshot; current release checks are recorded in [RELEASE_VALIDATION.md](RELEASE_VALIDATION.md).

Date: 23 November 2026. This file records what was inspected and what the test commands actually printed. Items that were not executed in a browser are marked that way.

## Commands run after the P0 edits

| Command | Result |
| --- | --- |
| `cd backend && python3 -m pytest -q` | 51 passed |
| `cd frontend && npm run typecheck` | passed (`tsc --noEmit`) |
| `cd frontend && npm run lint` | clean after the unused-helper removal (no eslint problems) |
| `cd frontend && npm test` | 41 passed (6 files) |
| `cd frontend && npm run build` | passed (`vite build`, 2241 modules). The main chunk is about 1.18 MB (327 KB gzip) because Monaco and Three.js share one bundle. |
| Playwright | not installed and not run |
| Browser walkthrough of this edit set | not done in this session |

The previous baseline cited in the project notes was 49 backend tests and 40 frontend tests. The two new backend tests are the EOF number and missing-semicolon cases. The extra frontend test restores a CPU snapshot after `MVI A` / `STA`.

## Confirmed bug: lexer EOF

Reproduced before the fix: `CompilationService.compile_source("var a; a = 5")` raised `IndexError` inside `Lexer._number`. Cause: in Python, `"" in "hH"` and `"" in "xX"` are true, so a missing character at end of input was treated as a hex suffix and `_advance()` indexed past the string.

Fix: `_advance()` returns `""` at EOF, and suffix tests use tuples `("h", "H")` and `("x", "X")` so the empty string does not match. `var a; a = 5` now returns a compiler diagnostic (`success` is false) instead of an exception. `a = 0` at EOF stays a decimal number. Covered by `backend/tests/test_lexer.py`.

## Feature classification

### Working and verified by automated tests

- Mini8085C compile of the academic samples, including a missing final semicolon as a diagnostic (`test_lexer.py`, existing academic tests still in the 51).
- Two-pass assembler and Python reference CPU paths exercised by the existing backend suite.
- TypeScript `Cpu8085` load/step for the addition-style image, manual `applyRegister` / flags, and snapshot restore of A, PC, instruction count, T-states, and byte 2050H (`cpu.mutate.test.ts`).
- Revision rules that keep Run disabled until the current assembly is loaded (`revisions.test.ts`).

### Working in code, not re-checked in the browser this session

- Step Back copies a full `CpuSnap` (registers, flags, PC, SP, halt, instruction and T-state counts, memory read/write counts, I/O count, interrupt enable and masks, port maps, last instruction, last I/O, last write, and a full 64 KB memory copy) and `restore()` writes those fields back. History length stays capped at 32 full snapshots in the worker. A unit test covers registers, counters, and one memory byte. Port restore and HLT restore are implemented in `restore()` and were not given a separate test in this pass.
- Step Over stores the return address in `tempBreak`, not in the user breakpoint set. The temporary stop is cleared when it hits, and also on pause, stop, and abandon. Nested calls keep only the outer return address. This was read in `worker.ts` and was not executed as an automated worker test.
- CPU control modal parses every filled field, rejects an invalid field before any write, rejects editing `BC` together with `B` or `C` (same for DE and HL), then sends one `setRegisters` message. Not clicked in the browser.
- New File and Open File ask before discarding unsaved text, then post `abandon`, which resets the worker CPU and bumps the run generation. The UI sets execution state back to idle when the `abandoned` message arrives.
- LED sample load asks before replacing playground text that is neither the current generated assembly nor the default sample.
- Memory editor: Escape sets a cancel flag before blur, so the cell is not written. Program bytes stay locked unless “edit code” is on; a confirm dialog is required to overwrite a program byte, and the worker still refuses program bytes unless `force` is set.
- ALU lab: ADC and SBB pass the current carry into `add8` / `sub8`. INR and DCR save and restore CY. CMP still leaves the displayed result equal to operand A. This matches the CPU helpers; it was not clicked in the browser.
- Problem-list click sets the editor mode and asks Monaco to `setPosition` / `revealPositionInCenter` on that line and column.
- Theme gallery (`/themes`) applies one of 20 presets by writing the existing CSS variables and storing `mini8085c.themeId`. Monaco, after mount, defines theme `mini8085c` from those colors (background, foreground, line number, line highlight, selection). Switching theme does not call CPU reset. Contrast was not measured with a tool. There is no custom color picker yet.

### Partially implemented

- Register inspector: the modal and the existing inline editors can change A–L, pairs, PC, and SP through the worker. There is no separate clickable bit strip and no saved custom preset beyond “all zero” and “restore loaded image” (reset).
- 3D view (`CpuScene3D.tsx`) is a React Three Fiber package model: six boxes, orbit controls, theme background and accent colors, and a text overlay of A, B, and PC taken from the worker snapshot. A block turns amber only when that register is in `changedRegs`, or when the last mnemonic is an ALU opcode. The 2D map remains one click away, and a render error falls back to it. This was typechecked. It was not opened in a browser, so WebGL startup on this machine is unverified. It is not a die-level model and it does not invent bus cycles.
- Instruction reference page can assemble one instruction through `/api/assemble`. It is not a full per-opcode proof of flags, T-states, and both simulators.
- Hardware lab (LED port 03H, switches 01H, seven-segment 04H) remains the earlier educational mapping. This session did not re-run it.

### Confirmed broken

- None reproduced after the lexer fix and the 51 / 41 test runs. Browser-only regressions are possible and are not claimed absent.

### Not implemented

- Exploded view, camera presets, per-component labels in the 3D scene, and a separate microarchitecture bus diagram. The 3D tab is the package model described above, plus the existing 2D map.
- Machine-cycle waveform viewer and pin-accurate ALE / RD / WR timing. The ISA metadata is not a full bus-cycle trace, so those signals are not drawn.
- Step Out, run-to-cursor, and conditional breakpoints.
- Playwright end-to-end suite.
- Import/export of a custom theme file.
- A claim that all 246 `shared/isa-spec.json` entries have been proven correct. An existing test only checks that `step()` does not throw an unimplemented-group error.

## Priority still open

P0 items above are in the tree and covered to the extent the test column says. P1 themes exist as presets plus Monaco colors. P2 machine-cycle drawings are not in the tree. P3 is a small WebGL model synced to worker fields; do not demonstrate pin timing or a silicon die. Dependencies added: `three@0.170.0`, `@react-three/fiber@8.17.10`, `@react-three/drei@9.117.3`, `@types/three@0.170.0`. `npm audit fix --force` was not run.
