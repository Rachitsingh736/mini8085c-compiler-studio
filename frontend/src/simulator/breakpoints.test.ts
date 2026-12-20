import { describe, expect, it } from "vitest";
import { shouldBreakBefore, skipAfterStop } from "./breakpoints";
import { canUseAssembledProgram } from "./revisions";

describe("breakpoints", () => {
  it("Run stops before a breakpoint", () => {
    expect(shouldBreakBefore(0, new Set([0]), false, false)).toBe(true);
  });

  it("Step executes even at a breakpoint", () => {
    expect(shouldBreakBefore(0, new Set([0]), false, true)).toBe(false);
  });

  it("Continue skips the current breakpoint once", () => {
    expect(shouldBreakBefore(16, new Set([16]), true, false)).toBe(false);
    expect(skipAfterStop(16, new Set([16]))).toBe(true);
  });

  it("returning later still breaks", () => {
    expect(shouldBreakBefore(16, new Set([16]), false, false)).toBe(true);
  });
});

describe("stale compilation", () => {
  it("blocks run of Program A after source becomes Program B", () => {
    const r = canUseAssembledProgram({
      assembleSuccess: true,
      sourceStale: true,
      playgroundStale: false,
      mode: "mini",
    });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/recompile/i);
  });

  it("preserves playground independence from Mini8085C compile", () => {
    const r = canUseAssembledProgram({
      assembleSuccess: true,
      sourceStale: true,
      playgroundStale: false,
      mode: "playground",
    });
    expect(r.ok).toBe(true);
  });
});
