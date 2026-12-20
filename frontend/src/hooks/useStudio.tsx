import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { assembleSource, compileSource, downloadBlob, healthCheck } from "../services/api";
import { binaryBytes, exportBaseName, imageFromAssemble, intelHex } from "../services/exportProgram";
import { deriveControls } from "../simulator/revisions";
import {
  assemblyMismatch,
  languageDiagnostic,
  restoreEditorDocuments,
  sourceMismatch,
  textForAssemble,
  textForCompile,
} from "../editor/documents";
import { canMutateCpu } from "../simulator/parseValue";
import { applyThemePreset, themeById } from "../themes/presets";
import type { CpuState } from "../simulator/cpu";
import type {
  AssembleResult,
  CompileResult,
  Diagnostic,
  EditorMode,
  ExecState,
  HealthState,
  Radix,
  Speed,
  TraceEntry,
} from "../types/studio";

export const DEFAULT_MINI = `// Mini8085C — unsigned 8-bit variables at 2050H
var a, b, c;

a = 5;
b = 3;
c = a + b;
`;

export const DEFAULT_ASM = `; 8085 assembly playground
        ORG 0000H
        MVI A,55H
        OUT 03H
        HLT
        END
`;

const LED_SAMPLES: Record<string, string> = {
  off: "        ORG 0000H\n        MVI A,00H\n        OUT 03H\n        HLT\n        END\n",
  on: "        ORG 0000H\n        MVI A,0FFH\n        OUT 03H\n        HLT\n        END\n",
  "55": "        ORG 0000H\n        MVI A,55H\n        OUT 03H\n        HLT\n        END\n",
  aa: "        ORG 0000H\n        MVI A,0AAH\n        OUT 03H\n        HLT\n        END\n",
  walk: `        ORG 0000H
        MVI A,01H
LOOP:   OUT 03H
        RLC
        JMP LOOP
        END
`,
};

type Studio = {
  miniSource: string;
  setMiniSource: (s: string) => void;
  asmSource: string;
  setAsmSource: (s: string) => void;
  generatedAsm: string;
  editorMode: EditorMode;
  setEditorMode: (m: EditorMode) => void;
  compileResult: CompileResult | null;
  assembleResult: AssembleResult | null;
  diagnostics: Diagnostic[];
  reveal: { line: number; column: number; mode: EditorMode; nonce: number } | null;
  revealDiagnostic: (d: Diagnostic) => void;
  consoleLog: string[];
  compiling: boolean;
  compile: () => Promise<void>;
  assemble: () => Promise<void>;
  loadProgram: () => void;
  run: () => void;
  pause: () => void;
  step: () => void;
  stop: () => void;
  reset: () => void;
  execState: ExecState;
  cpu: CpuState | null;
  speed: Speed;
  setSpeed: (s: Speed) => void;
  radix: Radix;
  setRadix: (r: Radix) => void;
  breakpoints: Set<number>;
  toggleBreakpoint: (addr: number) => void;
  clockMhz: number;
  setClockMhz: (n: number) => void;
  explanation: string;
  memorySlice: { start: number; bytes: number[] } | null;
  requestMemory: (start: number, length: number) => void;
  setInputPort: (port: number, value: number) => void;
  pokeData: (addr: number, value: number) => void;
  raiseInterrupt: (name: string) => void;
  clearInterrupt: (name: string) => void;
  newFile: () => void;
  openFile: (text: string, name: string) => void;
  saveSource: () => void;
  downloadAsm: () => void;
  downloadBin: () => Promise<void>;
  downloadHex: () => Promise<void>;
  copyGeneratedToPlayground: () => void;
  runLedSample: (id: string) => Promise<void>;
  filename: string;
  dirty: boolean;
  sourceStale: boolean;
  playgroundStale: boolean;
  statusMessage: string;
  theme: "dark" | "light";
  themeId: string;
  setThemeId: (id: string) => void;
  toggleTheme: () => void;
  leftOpen: boolean;
  rightOpen: boolean;
  setLeftOpen: (v: boolean) => void;
  setRightOpen: (v: boolean) => void;
  rightTab: string;
  setRightTab: (t: string) => void;
  bottomTab: string;
  setBottomTab: (t: string) => void;
  loadError: string | null;
  health: HealthState;
  retryHealth: () => void;
  trace: TraceEntry[];
  cursor: { line: number; column: number };
  setCursor: (c: { line: number; column: number }) => void;
  fontSize: number;
  setFontSize: (n: number) => void;
  layout: { left: number; right: number; bottom: number };
  setLayout: (p: Partial<{ left: number; right: number; bottom: number }>) => void;
  resetLayout: () => void;
  canLoad: boolean;
  canRun: boolean;
  canStep: boolean;
  canPause: boolean;
  canStop: boolean;
  canReset: boolean;
  loadTitle: string;
  runTitle: string;
  stepTitle: string;
  toast: string | null;
  canEditCpu: boolean;
  setRegister: (name: string, value: number) => void;
  setRegisters: (updates: Record<string, number>) => void;
  setFlag: (name: string, value: 0 | 1) => void;
  stepOver: () => void;
  stepBack: () => void;
  watches: Set<number>;
  toggleWatch: (addr: number) => void;
  fillMemory: (start: number, length: number, value: number) => void;
  pokeCode: boolean;
  setPokeCode: (v: boolean) => void;
  layoutPreset: string;
  applyLayoutPreset: (name: string) => void;
  cpuControlOpen: boolean;
  setCpuControlOpen: (v: boolean) => void;
  lastWatch: { addr: number; from: number; to: number } | null;
};

const Ctx = createContext<Studio | null>(null);

function readStorage(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [restored] = useState(() =>
    restoreEditorDocuments(
      { mini: readStorage("mini8085c.source"), asm: readStorage("mini8085c.asm") },
      { mini: DEFAULT_MINI, asm: DEFAULT_ASM },
    ),
  );
  const [miniSource, setMiniSourceState] = useState(restored.mini);
  const [asmSource, setAsmSourceState] = useState(restored.asm);
  const [generatedAsm, setGeneratedAsm] = useState(() => readStorage("mini8085c.generated") ?? "");
  const [editorMode, setEditorMode] = useState<EditorMode>("mini");
  const [compileResult, setCompileResult] = useState<CompileResult | null>(null);
  const [assembleResult, setAssembleResult] = useState<AssembleResult | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [reveal, setReveal] = useState<{ line: number; column: number; mode: EditorMode; nonce: number } | null>(null);
  const [consoleLog, setConsoleLog] = useState<string[]>([
    "Mini8085C Compiler Studio ready.",
    ...(restored.note ? [restored.note] : []),
  ]);
  const [compiling, setCompiling] = useState(false);
  const [execState, setExecState] = useState<ExecState>("idle");
  const [cpu, setCpu] = useState<CpuState | null>(null);
  const [speed, setSpeedState] = useState<Speed>("normal");
  const [radix, setRadix] = useState<Radix>("hex");
  const [breakpoints, setBreakpoints] = useState<Set<number>>(new Set());
  const [clockMhz, setClockMhz] = useState(3.072);
  const [explanation, setExplanation] = useState("");
  const [memorySlice, setMemorySlice] = useState<{ start: number; bytes: number[] } | null>(null);
  const [filename, setFilename] = useState("untitled.mini");
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const pendingAction = useRef<(() => void) | null>(null);
  const [unsavedPrompt, setUnsavedPrompt] = useState(false);
  const guardUnsaved = useCallback((action: () => void) => {
    window.dispatchEvent(new Event("mini8085c-dismiss-popups"));
    if (!dirtyRef.current) action();
    else {
      pendingAction.current = action;
      setUnsavedPrompt(true);
    }
  }, []);
  const [themeId, setThemeIdState] = useState(() => localStorage.getItem("mini8085c.themeId") || "obsidian");
  const theme = themeById(themeId).mode;
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [rightTab, setRightTab] = useState("machine");
  const [bottomTab, setBottomTab] = useState("problems");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthState>("connecting");
  const [trace, setTrace] = useState<TraceEntry[]>([]);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [fontSize, setFontSize] = useState(14);
  const [layout, setLayoutState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mini8085c.layout") || "") as { left: number; right: number; bottom: number };
    } catch {
      return { left: 280, right: 400, bottom: 180 };
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const [watches, setWatches] = useState<Set<number>>(new Set());
  const [pokeCode, setPokeCode] = useState(false);
  const [layoutPreset, setLayoutPreset] = useState("coding");
  const [cpuControlOpen, setCpuControlOpen] = useState(false);
  const [lastWatch, setLastWatch] = useState<{ addr: number; from: number; to: number } | null>(null);
  const [compiledMini, setCompiledMini] = useState<string | null>(null);
  const [assembledPlayground, setAssembledPlayground] = useState<string | null>(null);
  const [assembledFrom, setAssembledFrom] = useState<"mini" | "playground" | null>(null);
  const [assemblyGen, setAssemblyGen] = useState(0);
  const [loadedGen, setLoadedGen] = useState<number | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const compileGen = useRef(0);
  const assembleGen = useRef(0);
  const execStateRef = useRef(execState);
  execStateRef.current = execState;
  const miniSourceRef = useRef(miniSource);
  const asmSourceRef = useRef(asmSource);
  miniSourceRef.current = miniSource;
  asmSourceRef.current = asmSource;

  const log = useCallback((msg: string) => {
    setConsoleLog((c) => [...c.slice(-200), msg]);
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const loaded = loadedGen !== null && loadedGen === assemblyGen;
  const controls = deriveControls({
    assembleSuccess: Boolean(assembleResult?.success),
    compiledMini,
    miniSource,
    assembledPlayground,
    playgroundSource: asmSource,
    assembledFrom,
    mode: editorMode,
    loaded,
    execState: compiling ? "compiling" : execState,
  });
  const sourceStale = controls.sourceStale;
  const playgroundStale = controls.playgroundStale;

  const setMiniSource = useCallback((s: string) => {
    if (s === miniSourceRef.current) return;
    setMiniSourceState(s);
    setDirty(true);
  }, []);

  const setAsmSource = useCallback((s: string) => {
    if (s === asmSourceRef.current) return;
    setAsmSourceState(s);
    setDirty(true);
  }, []);

  useEffect(() => {
    localStorage.setItem("mini8085c.source", miniSource);
  }, [miniSource]);
  useEffect(() => {
    localStorage.setItem("mini8085c.asm", asmSource);
  }, [asmSource]);
  useEffect(() => {
    localStorage.setItem("mini8085c.generated", generatedAsm);
  }, [generatedAsm]);
  useEffect(() => {
    applyThemePreset(themeById(themeId));
  }, [themeId]);
  useEffect(() => {
    localStorage.setItem("mini8085c.layout", JSON.stringify(layout));
  }, [layout]);

  const ping = useCallback(async () => {
    setHealth("connecting");
    const ok = await healthCheck();
    setHealth(ok ? "connected" : "disconnected");
  }, []);

  useEffect(() => {
    void ping();
    const id = setInterval(() => void ping(), 8000);
    return () => clearInterval(id);
  }, [ping]);

  useEffect(() => {
    const w = new Worker(new URL("../simulator/worker.ts", import.meta.url), { type: "module" });
    workerRef.current = w;
    w.onmessage = (ev) => {
      const data = ev.data;
      if (data.state) {
        setCpu(data.state);
        setExplanation(data.state.lastExplanation ?? "");
      }
      if (data.traceTail) setTrace(data.traceTail);
      if (data.slice) setMemorySlice({ start: data.start, bytes: data.slice });
      if (data.type === "error") {
        setExecState("error");
        setLoadError(data.message);
        log(`CPU error: ${data.message}`);
      } else if (data.type === "halted") {
        setExecState("halted");
        log("CPU halted.");
      } else if (data.type === "breakpoint") {
        setExecState("breakpoint");
        log(`Breakpoint at ${data.state.pc.toString(16).toUpperCase()}H`);
      } else if (data.type === "paused" || data.type === "stopped") setExecState("paused");
      else if (data.type === "reset" || data.type === "loaded") setExecState("loaded");
      else if (data.type === "edited") {
        setExecState((s) => (s === "halted" || s === "idle" ? "paused" : s));
      } else if (data.type === "abandoned") setExecState("idle");
      else if (data.type === "watchpoint") {
        setExecState("breakpoint");
        setLastWatch(data.watch);
        log(`Watch ${Number(data.watch.addr).toString(16).toUpperCase()}H: ${Number(data.watch.from).toString(16)}H → ${Number(data.watch.to).toString(16)}H`);
      }
    };
    return () => w.terminate();
  }, [log]);

  const post = useCallback((msg: unknown) => workerRef.current?.postMessage(msg), []);

  useEffect(() => {
    post({ type: "setSpeed", speed });
  }, [speed, post]);
  useEffect(() => {
    post({ type: "setBreakpoints", addresses: [...breakpoints] });
  }, [breakpoints, post]);
  useEffect(() => {
    post({ type: "setWatches", addresses: [...watches] });
  }, [watches, post]);

  const compile = useCallback(async () => {
    const sourceSnapshot = textForCompile({ mini: miniSource, generated: generatedAsm, playground: asmSource });
    const gen = ++compileGen.current;
    setCompiling(true);
    setExecState("compiling");
    log("Compiling Mini8085C…");
    try {
      const result = await compileSource(sourceSnapshot);
      if (gen !== compileGen.current) return;
      setCompileResult(result);
      const hint = sourceMismatch(sourceSnapshot);
      setDiagnostics(hint ? [languageDiagnostic(hint, "mini"), ...result.diagnostics] : result.diagnostics);
      if (result.success && result.assemble?.success) {
        setGeneratedAsm(result.assembly);
        setAssembleResult(result.assemble);
        setCompiledMini(sourceSnapshot);
        setAssembledFrom("mini");
        setAssemblyGen((n) => n + 1);
        setLoadedGen(null);
        setBreakpoints(new Set());
        setExecState("assembled");
        log("Compile and assemble succeeded. Generated assembly was not copied to the playground.");
        setBottomTab("compiler");
        setRightTab("machine");
      } else {
        setGeneratedAsm(result.assembly || "");
        if (!result.assemble?.success) setAssembleResult(null);
        setExecState("error");
        log("Compile failed. See Problems.");
        setBottomTab("problems");
      }
    } catch (err) {
      if (gen !== compileGen.current) return;
      setHealth("error");
      setLoadError(String(err));
      setExecState("error");
      log(`Compile request failed: ${err}`);
    } finally {
      if (gen === compileGen.current) setCompiling(false);
    }
  }, [miniSource, generatedAsm, asmSource, log]);

  const assemble = useCallback(async () => {
    const source = textForAssemble(editorMode, { mini: miniSource, generated: generatedAsm, playground: asmSource });
    if (!source.trim()) {
      log("Nothing to assemble. Compile Mini8085C or write playground assembly.");
      return;
    }
    const gen = ++assembleGen.current;
    setCompiling(true);
    log("Assembling 8085 source…");
    try {
      const result = await assembleSource(source);
      if (gen !== assembleGen.current) return;
      setAssembleResult(result);
      const hint = assemblyMismatch(source);
      if (result.success) {
        setDiagnostics(hint ? [languageDiagnostic(hint, editorMode === "playground" ? "playground" : "generated")] : []);
        if (editorMode === "playground") {
          setAssembledFrom("playground");
          setAssembledPlayground(source);
        } else {
          setAssembledFrom("mini");
        }
        setAssemblyGen((n) => n + 1);
        setLoadedGen(null);
        setBreakpoints(new Set());
        setExecState("assembled");
        log(`Assembled ${result.program_size} bytes at ${result.origin_hex}.`);
        setRightTab("machine");
      } else {
        setDiagnostics(hint ? [languageDiagnostic(hint, "playground"), ...result.diagnostics] : result.diagnostics);
        setExecState("error");
        log("Assemble failed.");
        setBottomTab("problems");
      }
    } catch (err) {
      if (gen !== assembleGen.current) return;
      setHealth("error");
      log(`Assemble request failed: ${err}`);
      setExecState("error");
    } finally {
      if (gen === assembleGen.current) setCompiling(false);
    }
  }, [asmSource, generatedAsm, miniSource, editorMode, log]);

  const loadProgram = useCallback(() => {
    if (!controls.canLoad) {
      log(controls.loadTitle);
      flash(controls.loadTitle);
      return;
    }
    if (!assembleResult?.success) return;
    post({
      type: "load",
      bytes: assembleResult.bytes,
      origin: assembleResult.origin,
      image: assembleResult.image,
    });
    setLoadedGen(assemblyGen);
    log("Program image loaded into 64 KB simulator memory.");
    setExecState("loaded");
    setLoadError(null);
  }, [assembleResult, assemblyGen, controls.canLoad, controls.loadTitle, post, log, flash]);

  const run = useCallback(() => {
    if (execState === "running") return;
    if (!controls.canRun) {
      log(controls.runTitle);
      flash(controls.runTitle);
      return;
    }
    setExecState("running");
    post({ type: "run", skipCurrentBreakpoint: execState === "breakpoint" || execState === "paused" });
  }, [execState, controls.canRun, controls.runTitle, post, log, flash]);

  const copyGeneratedToPlayground = useCallback(() => {
    if (!generatedAsm) return;
    const playgroundIsCustom = asmSource !== DEFAULT_ASM && assembledPlayground !== null && assembledPlayground !== generatedAsm;
    if (playgroundIsCustom && !window.confirm("Replace unsaved assembly playground with compiler output?")) return;
    setAsmSourceState(generatedAsm);
    setEditorMode("playground");
    log("Copied generated assembly into the playground.");
    flash("Copied to playground");
  }, [generatedAsm, asmSource, assembledPlayground, log, flash]);

  const runLedSample = useCallback(
    async (id: string) => {
      const src = LED_SAMPLES[id];
      if (!src) return;
      if (asmSource !== src && asmSource !== DEFAULT_ASM && !window.confirm("Replace the current assembly playground? Unsaved playground edits will be kept only if you cancel.")) return;
      setEditorMode("playground");
      setAsmSourceState(src);
      const result = await assembleSource(src);
      setAssembleResult(result);
      if (!result.success) {
        setDiagnostics(result.diagnostics);
        return;
      }
      setAssembledFrom("playground");
      setAssembledPlayground(src);
      const nextGen = assemblyGen + 1;
      setAssemblyGen(nextGen);
      setLoadedGen(nextGen);
      post({ type: "load", bytes: result.bytes, origin: result.origin, image: result.image });
      setExecState("running");
      post({ type: "run" });
      setRightTab("led");
    },
    [assemblyGen, post, asmSource],
  );

  const value: Studio = useMemo(
    () => ({
      miniSource,
      setMiniSource,
      asmSource,
      setAsmSource,
      generatedAsm,
      editorMode,
      setEditorMode,
      compileResult,
      assembleResult,
      diagnostics,
      reveal,
      revealDiagnostic: (d) => {
        const mode: EditorMode = d.phase === "assembler" ? "playground" : "mini";
        setEditorMode(mode);
        setReveal({ line: Math.max(1, d.line || 1), column: Math.max(1, d.column || 1), mode, nonce: Date.now() });
      },
      consoleLog,
      compiling,
      compile,
      assemble,
      loadProgram,
      run,
      pause: () => {
        post({ type: "pause" });
        setExecState("paused");
      },
      step: () => {
        if (!controls.canStep) {
          log(controls.stepTitle);
          flash(controls.stepTitle);
          return;
        }
        post({ type: "step" });
        setExecState("paused");
      },
      stop: () => {
        if (!controls.canStop) return;
        post({ type: "stop" });
        setExecState("paused");
        log("Stopped. CPU state preserved until Reset.");
      },
      reset: () => {
        if (!controls.canReset) {
          log("Nothing loaded to reset.");
          flash("Load a program before Reset.");
          return;
        }
        post({ type: "reset" });
        setExecState("loaded");
        log("CPU reset. Source text was not modified.");
      },
      execState,
      cpu,
      speed,
      setSpeed: setSpeedState,
      radix,
      setRadix,
      breakpoints,
      toggleBreakpoint: (addr) => {
        setBreakpoints((prev) => {
          const next = new Set(prev);
          if (next.has(addr)) next.delete(addr);
          else next.add(addr);
          return next;
        });
      },
      clockMhz,
      setClockMhz: (n) => setClockMhz(Number.isFinite(n) && n > 0 ? n : 3.072),
      explanation,
      memorySlice,
      requestMemory: (start, length) => post({ type: "readMemory", start, length }),
      setInputPort: (port, value) => post({ type: "setInputPort", port, value }),
      pokeData: (addr, value) => post({ type: "poke", addr, value, force: pokeCode }),
      canEditCpu: canMutateCpu(execState),
      setRegister: (name, value) => {
        if (!canMutateCpu(execState)) {
          flash("Pause the CPU before editing registers.");
          return;
        }
        post({ type: "setRegister", name, value });
      },
      setRegisters: (updates) => {
        if (!canMutateCpu(execState)) {
          flash("Pause the CPU before editing registers.");
          return;
        }
        post({ type: "setRegisters", updates });
      },
      setFlag: (name, value) => {
        if (!canMutateCpu(execState)) {
          flash("Pause the CPU before editing flags.");
          return;
        }
        post({ type: "setFlag", name, value });
      },
      stepOver: () => post({ type: "stepOver" }),
      stepBack: () => post({ type: "stepBack" }),
      watches,
      toggleWatch: (addr) => {
        setWatches((prev) => {
          const next = new Set(prev);
          if (next.has(addr)) next.delete(addr);
          else next.add(addr);
          return next;
        });
      },
      fillMemory: (start, length, value) => post({ type: "fillMemory", start, length, value, force: pokeCode }),
      pokeCode,
      setPokeCode,
      layoutPreset,
      applyLayoutPreset: (name) => {
        setLayoutPreset(name);
        if (name === "coding") {
          setLeftOpen(false);
          setRightOpen(false);
          setLayoutState({ left: 260, right: 320, bottom: 140 });
        } else if (name === "debug") {
          setLeftOpen(true);
          setRightOpen(true);
          setRightTab("memory");
          setBottomTab("trace");
          setLayoutState({ left: 300, right: 420, bottom: 220 });
        } else if (name === "learn") {
          setLeftOpen(true);
          setRightOpen(true);
          setRightTab("cpu3d");
          setLayoutState({ left: 280, right: 480, bottom: 160 });
        } else if (name === "analysis") {
          setRightOpen(true);
          setRightTab("analysis");
          setBottomTab("trace");
        } else if (name === "hardware") {
          setRightOpen(true);
          setRightTab("led");
        }
      },
      cpuControlOpen,
      setCpuControlOpen,
      lastWatch,
      raiseInterrupt: (name) => post({ type: "raiseInterrupt", name }),
      clearInterrupt: (name) => post({ type: "clearInterrupt", name }),
      newFile: () => {
        guardUnsaved(() => {
          compileGen.current += 1;
          assembleGen.current += 1;
          post({ type: "abandon" });
          setMiniSourceState(DEFAULT_MINI);
          setAsmSourceState(DEFAULT_ASM);
          setGeneratedAsm("");
          setCompileResult(null);
          setAssembleResult(null);
          setDiagnostics([]);
          setReveal(null);
          setTrace([]);
          setExplanation("");
          setMemorySlice(null);
          setBreakpoints(new Set());
          setCursor({ line: 1, column: 1 });
          setEditorMode("mini");
          setFilename("untitled.mini");
          setCompiledMini(null);
          setAssembledPlayground(null);
          setAssembledFrom(null);
          setAssemblyGen((n) => n + 1);
          setLoadedGen(null);
          setDirty(false);
          setExecState("idle");
          setCpuControlOpen(false);
          document.querySelector("[data-cpu-inspector]")?.scrollTo({ top: 0 });
          log("New file.");
        });
      },
      openFile: (text, name) => {
        guardUnsaved(() => {
        compileGen.current += 1;
        assembleGen.current += 1;
        post({ type: "abandon" });
        if (name.endsWith(".asm")) {
          setAsmSourceState(text);
          setEditorMode("playground");
        } else {
          setMiniSourceState(text);
          setEditorMode("mini");
        }
        setFilename(name);
        setDirty(false);
        setGeneratedAsm("");
        setCompileResult(null);
        setAssembleResult(null);
        setCompiledMini(null);
        setAssembledPlayground(null);
        setAssembledFrom(null);
        setBreakpoints(new Set());
        setMemorySlice(null);
        setLoadedGen(null);
        setDiagnostics([]);
        setTrace([]);
        setExplanation("");
        setExecState("idle");
        log(`Opened ${name}`);
        });
      },
      saveSource: () => {
        const text = editorMode === "playground" ? asmSource : editorMode === "generated" ? generatedAsm : miniSource;
        const name =
          editorMode === "playground" || editorMode === "generated"
            ? filename.replace(/\.\w+$/, ".asm")
            : filename.endsWith(".mini")
              ? filename
              : `${filename}.mini`;
        downloadBlob(name, text, "text/plain");
        setDirty(false);
        flash(`Saved ${name}`);
      },
      downloadAsm: () => {
        const playground = editorMode === "playground";
        const text = playground ? asmSource : generatedAsm;
        const name = `${exportBaseName(filename)}.asm`;
        if (!text.trim()) {
          flash("No assembly to export.");
          return;
        }
        if (!playground && (sourceStale || !compileResult?.success)) {
          flash("Source modified — recompile before exporting generated assembly.");
          return;
        }
        downloadBlob(name, text, "text/plain");
        flash(`Downloaded ${name}`);
      },
      downloadBin: async () => {
        if (!assembleResult?.success || !controls.machineCurrent) {
          flash(controls.statusMessage || controls.loadTitle || "Assemble the current source before exporting machine code.");
          return;
        }
        const name = `${exportBaseName(filename)}.bin`;
        downloadBlob(name, binaryBytes(assembleResult.bytes), "application/octet-stream");
        flash(`Downloaded ${name} (${assembleResult.bytes.length} bytes)`);
      },
      downloadHex: async () => {
        if (!assembleResult?.success || !controls.machineCurrent) {
          flash(controls.statusMessage || controls.loadTitle || "Assemble the current source before exporting Intel HEX.");
          return;
        }
        const name = `${exportBaseName(filename)}.hex`;
        downloadBlob(name, intelHex(imageFromAssemble(assembleResult)), "text/plain");
        flash(`Downloaded ${name}`);
      },
      copyGeneratedToPlayground,
      runLedSample,
      filename,
      dirty,
      sourceStale,
      playgroundStale,
      statusMessage: controls.statusMessage,
      theme,
      themeId,
      setThemeId: setThemeIdState,
      toggleTheme: () => setThemeIdState((id) => (themeById(id).mode === "dark" ? "arctic" : "obsidian")),
      leftOpen,
      rightOpen,
      setLeftOpen,
      setRightOpen,
      rightTab,
      setRightTab,
      bottomTab,
      setBottomTab,
      loadError,
      health,
      retryHealth: () => void ping(),
      trace,
      cursor,
      setCursor,
      fontSize,
      setFontSize,
      layout,
      setLayout: (p) => setLayoutState((cur) => ({ ...cur, ...p })),
      resetLayout: () => setLayoutState({ left: 280, right: 400, bottom: 180 }),
      canLoad: controls.canLoad,
      canRun: controls.canRun,
      canStep: controls.canStep,
      canPause: controls.canPause,
      canStop: controls.canStop,
      canReset: controls.canReset,
      loadTitle: controls.loadTitle,
      runTitle: controls.runTitle,
      stepTitle: controls.stepTitle,
      toast,
    }),
    [
      miniSource, setMiniSource, asmSource, setAsmSource, generatedAsm, editorMode, compileResult, assembleResult,
      diagnostics, reveal, consoleLog, compiling, compile, assemble, loadProgram, run, execState, cpu, speed, radix,
      breakpoints, clockMhz, explanation, memorySlice, filename, dirty, sourceStale, playgroundStale, theme, themeId,
      leftOpen, rightOpen, rightTab, bottomTab, loadError, health, ping, trace, cursor, fontSize, layout, controls,
      toast, post, log, flash, copyGeneratedToPlayground, runLedSample, pokeCode, watches, layoutPreset, guardUnsaved,
      cpuControlOpen, lastWatch,
    ],
  );

  const resolveUnsaved = (choice: "save" | "discard" | "cancel") => {
    const action = pendingAction.current;
    pendingAction.current = null;
    setUnsavedPrompt(false);
    if (choice === "cancel" || !action) return;
    if (choice === "save") value.saveSource();
    action();
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {unsavedPrompt && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="unsaved-title">
          <div className="w-full max-w-md rounded-xl border border-app-border p-4 text-app-text shadow-lg" style={{ background: "var(--popup-bg)", boxShadow: "var(--popup-shadow)" }}>
            <h2 id="unsaved-title" className="text-base font-semibold">Unsaved changes</h2>
            <p className="mt-2 text-sm text-app-muted">Save keeps a copy of the current editor, then continues. Discard drops those edits. Cancel leaves this document unchanged.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="rounded-md bg-sky-500 px-3 py-1.5 text-sm font-semibold text-slate-950" onClick={() => resolveUnsaved("save")}>Save</button>
              <button className="rounded-md bg-app-panel px-3 py-1.5 text-sm" onClick={() => resolveUnsaved("discard")}>Discard</button>
              <button className="rounded-md bg-app-panel px-3 py-1.5 text-sm" onClick={() => resolveUnsaved("cancel")}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("StudioProvider required");
  return ctx;
}
