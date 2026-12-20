/** Pure breakpoint / continue semantics used by the worker. */

export function shouldBreakBefore(
  pc: number,
  breakpoints: Set<number>,
  skipOnce: boolean,
  forceExecute: boolean,
): boolean {
  if (forceExecute) return false;
  if (skipOnce) return false;
  return breakpoints.has(pc);
}

export function skipAfterStop(pc: number, breakpoints: Set<number>): boolean {
  return breakpoints.has(pc);
}
