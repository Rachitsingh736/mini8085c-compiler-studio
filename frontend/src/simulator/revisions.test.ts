import { describe, expect, it } from "vitest";
import { canUseAssembledProgram, deriveControls, isTextStale } from "./revisions";
import { shouldBreakBefore, skipAfterStop } from "./breakpoints";
import { Cpu8085 } from "./cpu";

const ADD_SRC = "var a, b, c;\na = 5;\nb = 3;\nc = a + b;\n";

function mini(partial: Partial<Parameters<typeof deriveControls>[0]> = {}) {
  return deriveControls({
    assembleSuccess: false,
    compiledMini: null,
    miniSource: ADD_SRC,
    assembledPlayground: null,
    playgroundSource: "HLT",
    assembledFrom: null,
    mode: "mini",
    loaded: false,
    execState: "idle",
    ...partial,
  });
}

describe("stale compilation gates", () => {
  it("blocks run after Mini8085C source changes", () => {
    const gate = canUseAssembledProgram({
      assembleSuccess: true,
      sourceStale: true,
      playgroundStale: false,
      mode: "mini",
    });
    expect(gate.ok).toBe(false);
    expect(gate.reason).toMatch(/recompile/i);
  });

  it("keeps playground independent of Mini8085C staleness", () => {
    const gate = canUseAssembledProgram({
      assembleSuccess: true,
      sourceStale: true,
      playgroundStale: false,
      mode: "playground",
    });
    expect(gate.ok).toBe(true);
  });

  it("requires reassembly after playground edits", () => {
    const gate = canUseAssembledProgram({
      assembleSuccess: true,
      sourceStale: false,
      playgroundStale: true,
      mode: "playground",
    });
    expect(gate.ok).toBe(false);
  });
});

describe("Compile → Load → Run controls", () => {
  it("does not treat identical Monaco onChange text as a modification", () => {
    expect(isTextStale(ADD_SRC, ADD_SRC)).toBe(false);
  });

  it("starts idle with Load and Run disabled", () => {
    const c = mini();
    expect(c.canLoad).toBe(false);
    expect(c.canRun).toBe(false);
    expect(c.canStep).toBe(false);
    expect(c.statusMessage).toMatch(/recompile/i);
  });

  it("enables Load after a successful compile of the current source, not Run", () => {
    const c = mini({
      assembleSuccess: true,
      compiledMini: ADD_SRC,
      assembledFrom: "mini",
      execState: "assembled",
    });
    expect(c.sourceStale).toBe(false);
    expect(c.statusMessage).toBe("");
    expect(c.canLoad).toBe(true);
    expect(c.canRun).toBe(false);
    expect(c.canStep).toBe(false);
    expect(c.runTitle).toMatch(/Load/i);
  });

  it("enables Run and Step after the image is loaded", () => {
    const c = mini({
      assembleSuccess: true,
      compiledMini: ADD_SRC,
      assembledFrom: "mini",
      loaded: true,
      execState: "loaded",
    });
    expect(c.canLoad).toBe(true);
    expect(c.canRun).toBe(true);
    expect(c.canStep).toBe(true);
    expect(c.canPause).toBe(false);
    expect(c.canReset).toBe(true);
  });

  it("disables Run while running and enables Pause", () => {
    const c = mini({
      assembleSuccess: true,
      compiledMini: ADD_SRC,
      assembledFrom: "mini",
      loaded: true,
      execState: "running",
    });
    expect(c.canRun).toBe(false);
    expect(c.canStep).toBe(false);
    expect(c.canPause).toBe(true);
    expect(c.canLoad).toBe(false);
  });

  it("allows Continue and Step when paused or at a breakpoint", () => {
    for (const execState of ["paused", "breakpoint"] as const) {
      const c = mini({
        assembleSuccess: true,
        compiledMini: ADD_SRC,
        assembledFrom: "mini",
        loaded: true,
        execState,
      });
      expect(c.canRun).toBe(true);
      expect(c.canStep).toBe(true);
      expect(c.canPause).toBe(false);
    }
  });

  it("disables Run after halt until Reset", () => {
    const c = mini({
      assembleSuccess: true,
      compiledMini: ADD_SRC,
      assembledFrom: "mini",
      loaded: true,
      execState: "halted",
    });
    expect(c.canRun).toBe(false);
    expect(c.canStep).toBe(false);
    expect(c.canReset).toBe(true);
    expect(c.runTitle).toMatch(/halted/i);
  });

  it("blocks Load/Run after the source is edited, then restores them after recompile+load", () => {
    const edited = ADD_SRC.replace("5", "9");
    const afterEdit = mini({
      assembleSuccess: true,
      compiledMini: ADD_SRC,
      miniSource: edited,
      assembledFrom: "mini",
      loaded: true,
      execState: "loaded",
    });
    expect(afterEdit.sourceStale).toBe(true);
    expect(afterEdit.statusMessage).toMatch(/recompile/i);
    expect(afterEdit.canLoad).toBe(false);
    expect(afterEdit.canRun).toBe(false);

    const afterRecompile = mini({
      assembleSuccess: true,
      compiledMini: edited,
      miniSource: edited,
      assembledFrom: "mini",
      loaded: false,
      execState: "assembled",
    });
    expect(afterRecompile.sourceStale).toBe(false);
    expect(afterRecompile.statusMessage).toBe("");
    expect(afterRecompile.canLoad).toBe(true);
    expect(afterRecompile.canRun).toBe(false);

    const afterReload = mini({
      assembleSuccess: true,
      compiledMini: edited,
      miniSource: edited,
      assembledFrom: "mini",
      loaded: true,
      execState: "loaded",
    });
    expect(afterReload.canRun).toBe(true);
  });

  it("reset remains available for a loaded program and does not mark source stale", () => {
    const c = mini({
      assembleSuccess: true,
      compiledMini: ADD_SRC,
      assembledFrom: "mini",
      loaded: true,
      execState: "loaded",
    });
    expect(c.sourceStale).toBe(false);
    expect(c.canReset).toBe(true);
  });
});

describe("breakpoint step vs run", () => {
  const bp = new Set([0x0000]);

  it("Run stops before the breakpoint instruction", () => {
    expect(shouldBreakBefore(0, bp, false, false)).toBe(true);
  });

  it("Step executes even when paused at a breakpoint", () => {
    expect(shouldBreakBefore(0, bp, true, true)).toBe(false);
  });

  it("Continue skips the current breakpoint once", () => {
    expect(shouldBreakBefore(0, bp, true, false)).toBe(false);
    expect(skipAfterStop(0, bp)).toBe(true);
  });
});

describe("addition program image", () => {
  it("stores 05 03 08 at 2050H after MVI/STA sequence", () => {
    const cpu = new Cpu8085();
    const image: Record<number, number> = {
      0: 0x3e, 1: 0x05, 2: 0x32, 3: 0x50, 4: 0x20,
      5: 0x3e, 6: 0x03, 7: 0x32, 8: 0x51, 9: 0x20,
      10: 0x3a, 11: 0x50, 12: 0x20, 13: 0x47,
      14: 0x3a, 15: 0x51, 16: 0x20, 17: 0x80,
      18: 0x32, 19: 0x52, 20: 0x20, 21: 0x76,
    };
    cpu.load(image, 0);
    cpu.run();
    expect(cpu.memory[0x2050]).toBe(0x05);
    expect(cpu.memory[0x2051]).toBe(0x03);
    expect(cpu.memory[0x2052]).toBe(0x08);
  });
});
