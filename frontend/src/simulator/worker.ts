import { Cpu8085, type CpuState } from "./cpu";
import { shouldBreakBefore, skipAfterStop } from "./breakpoints";
import { lookupOpcode } from "./isa";
import type { TraceEntry } from "../types/studio";

type Speed = "slow" | "normal" | "fast";

const BATCH: Record<Speed, number> = { slow: 1, normal: 128, fast: 8192 };
const DELAY: Record<Speed, number> = { slow: 90, normal: 12, fast: 0 };

const cpu = new Cpu8085();
let running = false;
let speed: Speed = "normal";
let breakpoints = new Set<number>();
let skipBreakpoint = false;
let runGen = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let programBytes = new Set<number>();
const TRACE_MAX = 400;
const MAX_INSTRUCTIONS = 2_000_000;
const SNAP_MAX = 32;
const trace: TraceEntry[] = [];
const snaps: ReturnType<Cpu8085["snapshot"]>[] = [];
let writeWatches = new Set<number>();
let lastWatch: { addr: number; from: number; to: number } | null = null;
let tempBreak: number | null = null;

function refuseIfRunning(): boolean {
  if (running) {
    post("error", { message: "Pause the CPU before editing registers, flags, or memory." });
    return true;
  }
  return false;
}

function slimState(): CpuState {
  const s = cpu.state();
  return { ...s, memoryChanged: s.memoryChanged.slice(-32) };
}

function post(type: string, extra: Record<string, unknown> = {}, uiHeavy = true) {
  const payload: Record<string, unknown> = {
    type,
    runGen,
    state: slimState(),
    ...extra,
  };
  if (uiHeavy) payload.traceTail = trace.slice(-80);
  self.postMessage(payload);
}

function recordTrace() {
  const inst = cpu.lastInstruction;
  if (!inst) return;
  trace.push({
    step: cpu.instructions,
    pc: inst.address,
    nextPc: cpu.pc,
    opcode: inst.opcode,
    opcodeHex: inst.opcodeHex,
    mnemonic: inst.mnemonic,
    changedRegs: [...cpu.changedRegs],
    changedFlags: [...cpu.changedFlags],
    write: cpu.lastWrite,
    io: cpu.lastIo,
    tstates: inst.tstates,
  });
  if (trace.length > TRACE_MAX) trace.shift();
}

function stepOnce(forceExecute: boolean): "halt" | "break" | "ok" {
  if (cpu.halted) return "halt";
  if (!forceExecute && tempBreak !== null && cpu.pc === tempBreak) {
    tempBreak = null;
    return "break";
  }
  if (shouldBreakBefore(cpu.pc, breakpoints, skipBreakpoint, forceExecute)) {
    skipBreakpoint = true;
    return "break";
  }
  skipBreakpoint = false;
  const beforeMem = new Map<number, number>();
  for (const a of writeWatches) beforeMem.set(a, cpu.memory[a]);
  snaps.push(cpu.snapshot());
  if (snaps.length > SNAP_MAX) snaps.shift();
  cpu.step();
  recordTrace();
  lastWatch = null;
  for (const a of writeWatches) {
    const now = cpu.memory[a];
    const prev = beforeMem.get(a) ?? now;
    if (now !== prev) {
      lastWatch = { addr: a, from: prev, to: now };
      return "break";
    }
  }
  if (cpu.halted) return "halt";
  if (skipAfterStop(cpu.pc, breakpoints) && !forceExecute) {
    skipBreakpoint = true;
    return "break";
  }
  return "ok";
}

function clearTimer() {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}

function loop(gen: number) {
  if (!running || gen !== runGen) return;
  const n = BATCH[speed];
  try {
    for (let i = 0; i < n; i++) {
      if (cpu.instructions >= MAX_INSTRUCTIONS) {
        running = false;
        post("error", { message: "Execution limit reached; possible infinite loop. CPU paused." });
        return;
      }
      const r = stepOnce(false);
      if (r === "halt") {
        running = false;
        post("halted");
        return;
      }
      if (r === "break") {
        running = false;
        if (lastWatch) post("watchpoint", { watch: lastWatch });
        else post("breakpoint");
        return;
      }
    }
  } catch (err) {
    running = false;
    post("error", { message: err instanceof Error ? err.message : String(err) });
    return;
  }
  post("state", {}, speed !== "fast");
  timer = setTimeout(() => loop(gen), DELAY[speed]);
}

self.onmessage = (ev: MessageEvent) => {
  const msg = ev.data;
  try {
    switch (msg.type) {
      case "load": {
        running = false;
        runGen += 1;
        clearTimer();
        const image: Record<number, number> = {};
        programBytes = new Set();
        for (const [i, b] of (msg.bytes as number[]).entries()) {
          const addr = (msg.origin ?? 0) + i;
          image[addr] = b;
        }
        if (msg.image) {
          for (const [k, v] of Object.entries(msg.image as Record<string, number>)) {
            const addr = Number(k);
            image[addr] = Number(v);
            programBytes.add(addr);
          }
        }
        if (programBytes.size === 0) {
          for (const addr of Object.keys(image)) programBytes.add(Number(addr));
        }
        cpu.load(image, msg.origin ?? 0);
        trace.length = 0;
        snaps.length = 0;
        skipBreakpoint = false;
        post("loaded");
        break;
      }
      case "run":
        running = true;
        runGen += 1;
        clearTimer();
        if (msg.skipCurrentBreakpoint && breakpoints.has(cpu.pc)) skipBreakpoint = true;
        loop(runGen);
        break;
      case "pause":
        running = false;
        runGen += 1;
        clearTimer();
        tempBreak = null;
        post("paused");
        break;
      case "step": {
        running = false;
        runGen += 1;
        clearTimer();
        const r = stepOnce(true);
        if (r === "halt") post("halted");
        else if (r === "break" && lastWatch) post("watchpoint", { watch: lastWatch });
        else if (r === "break") post("breakpoint");
        else post("state");
        break;
      }
      case "stepBack": {
        if (refuseIfRunning()) break;
        const snap = snaps.pop();
        if (!snap) {
          post("error", { message: "No recorded CPU snapshot to step back to." });
          break;
        }
        cpu.restore(snap);
        post("paused");
        break;
      }
      case "stepOver": {
        running = false;
        runGen += 1;
        clearTimer();
        tempBreak = null;
        const spec = lookupOpcode(cpu.memory[cpu.pc]);
        if (spec?.group === "call" || spec?.group === "call_cc") {
          tempBreak = (cpu.pc + spec.size) & 0xffff;
          running = true;
          skipBreakpoint = true;
          loop(runGen);
        } else {
          const r = stepOnce(true);
          post(r === "halt" ? "halted" : r === "break" ? "breakpoint" : "state");
        }
        break;
      }
      case "setRegisters": {
        if (refuseIfRunning()) break;
        cpu.applyRegisters(msg.updates as Record<string, number>);
        post("edited");
        break;
      }
      case "abandon": {
        running = false;
        runGen += 1;
        clearTimer();
        tempBreak = null;
        programBytes = new Set();
        snaps.length = 0;
        trace.length = 0;
        cpu.reset(true);
        post("abandoned");
        break;
      }
      case "reset":
        running = false;
        runGen += 1;
        clearTimer();
        cpu.reset(true);
        trace.length = 0;
        snaps.length = 0;
        skipBreakpoint = false;
        post("reset");
        break;
      case "stop":
        running = false;
        runGen += 1;
        clearTimer();
        tempBreak = null;
        post("stopped");
        break;
      case "setBreakpoints":
        breakpoints = new Set(msg.addresses as number[]);
        break;
      case "setSpeed":
        speed = msg.speed as Speed;
        break;
      case "setInputPort":
        cpu.portsIn.set(msg.port, msg.value & 0xff);
        post("state");
        break;
      case "raiseInterrupt":
        cpu.raiseInterrupt(msg.name);
        post("state");
        break;
      case "clearInterrupt":
        cpu.clearInterrupt(msg.name);
        post("state");
        break;
      case "poke":
        if (refuseIfRunning()) break;
        if (!programBytes.has(msg.addr) || msg.force) {
          cpu.pokeByte(msg.addr, msg.value);
          post("edited");
        } else {
          post("error", { message: `Refused to edit program memory at ${Number(msg.addr).toString(16).toUpperCase()}H. Enable advanced code-memory editing to override.` });
        }
        break;
      case "setRegister":
        if (refuseIfRunning()) break;
        cpu.applyRegister(msg.name, msg.value);
        post("edited");
        break;
      case "setFlag":
        if (refuseIfRunning()) break;
        cpu.applyFlag(msg.name, msg.value ? 1 : 0);
        post("edited");
        break;
      case "setWatches":
        writeWatches = new Set(msg.addresses as number[]);
        break;
      case "fillMemory": {
        if (refuseIfRunning()) break;
        const start = Number(msg.start) & 0xffff;
        const len = Math.max(0, Number(msg.length));
        const val = Number(msg.value) & 0xff;
        for (let i = 0; i < len; i++) {
          const a = (start + i) & 0xffff;
          if (programBytes.has(a) && !msg.force) continue;
          cpu.pokeByte(a, val);
        }
        post("edited");
        break;
      }
      case "readMemory":
        post("memory", { slice: cpu.memorySlice(msg.start, msg.length), start: msg.start }, false);
        break;
      default:
        break;
    }
  } catch (err) {
    post("error", { message: err instanceof Error ? err.message : String(err) });
  }
};
