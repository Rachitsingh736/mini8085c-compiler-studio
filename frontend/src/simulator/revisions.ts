export type EditorKind = "mini" | "generated" | "playground";

export type ExecPhase =
  | "idle"
  | "compiling"
  | "compiled"
  | "assembled"
  | "loaded"
  | "running"
  | "paused"
  | "breakpoint"
  | "halted"
  | "error";

export function isTextStale(current: string, snapshot: string | null): boolean {
  return snapshot === null || current !== snapshot;
}

export function canUseAssembledProgram(opts: {
  assembleSuccess: boolean;
  sourceStale: boolean;
  playgroundStale: boolean;
  mode: EditorKind;
}): { ok: boolean; reason: string } {
  if (!opts.assembleSuccess) {
    return { ok: false, reason: "No successful assembly is available." };
  }
  if (opts.mode === "playground") {
    if (opts.playgroundStale) {
      return { ok: false, reason: "Assembly playground changed. Reassemble before load or run." };
    }
    return { ok: true, reason: "" };
  }
  if (opts.sourceStale) {
    return { ok: false, reason: "Source modified — recompile required." };
  }
  return { ok: true, reason: "" };
}

export type StudioControls = {
  sourceStale: boolean;
  playgroundStale: boolean;
  machineCurrent: boolean;
  canLoad: boolean;
  canRun: boolean;
  canStep: boolean;
  canPause: boolean;
  canStop: boolean;
  canReset: boolean;
  statusMessage: string;
  loadTitle: string;
  runTitle: string;
  stepTitle: string;
};

export function deriveControls(input: {
  assembleSuccess: boolean;
  compiledMini: string | null;
  miniSource: string;
  assembledPlayground: string | null;
  playgroundSource: string;
  assembledFrom: "mini" | "playground" | null;
  mode: EditorKind;
  loaded: boolean;
  execState: ExecPhase;
}): StudioControls {
  const sourceStale = isTextStale(input.miniSource, input.compiledMini);
  const playgroundStale = isTextStale(input.playgroundSource, input.assembledPlayground);
  const gate = canUseAssembledProgram({
    assembleSuccess: input.assembleSuccess,
    sourceStale: input.assembledFrom !== "mini" || sourceStale,
    playgroundStale,
    mode: input.mode === "playground" ? "playground" : "mini",
  });
  const machineCurrent = gate.ok;
  const compiling = input.execState === "compiling";
  const running = input.execState === "running";
  const halted = input.execState === "halted";
  const hasCpuSession = ["loaded", "running", "paused", "breakpoint", "halted", "error"].includes(input.execState) && input.loaded;

  let loadTitle = "Load assembled image into the simulator";
  let runTitle = "Run / Continue (F5)";
  let stepTitle = "Step one instruction (F10)";
  let statusMessage = "";

  if (input.mode === "playground") {
    if (playgroundStale) statusMessage = "Assembly playground modified — reassemble required";
  } else if (sourceStale) {
    statusMessage = "Source modified — recompile required";
  }

  const canLoad = machineCurrent && !compiling && !running;
  if (!canLoad) {
    if (compiling) loadTitle = "Wait for compilation to finish";
    else if (running) loadTitle = "Pause execution before loading a new image";
    else loadTitle = gate.reason || "No current machine code to load";
  }

  const canRun = machineCurrent && input.loaded && !running && !compiling && !halted;
  if (!canRun) {
    if (running) runTitle = "Already running";
    else if (halted) runTitle = "CPU halted. Reset, then Run";
    else if (!machineCurrent) runTitle = gate.reason || "Compile or assemble before Run";
    else if (!input.loaded) runTitle = "Load the program into CPU memory before Run";
    else runTitle = "Run is not available in this state";
  }

  const canStep = machineCurrent && input.loaded && !running && !compiling && !halted;
  if (!canStep) {
    if (running) stepTitle = "Pause before stepping";
    else if (halted) stepTitle = "CPU halted. Reset, then Step";
    else if (!machineCurrent) stepTitle = gate.reason || "Compile or assemble before Step";
    else if (!input.loaded) stepTitle = "Load the program into CPU memory before Step";
  }

  return {
    sourceStale,
    playgroundStale,
    machineCurrent,
    canLoad,
    canRun,
    canStep,
    canPause: running,
    canStop: input.execState !== "idle" && !compiling,
    canReset: Boolean(hasCpuSession || input.loaded) && !compiling,
    statusMessage,
    loadTitle,
    runTitle,
    stepTitle,
  };
}
