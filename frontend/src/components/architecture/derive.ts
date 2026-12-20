import type { CpuState } from "../../simulator/cpu";

export type FlowKind = "transfer" | "alu" | "memory" | "stack" | "io" | "branch" | "idle";

export type VizEvent = {
  id: string;
  mnemonic: string;
  opcodeHex: string;
  address: number;
  size: number;
  tstates: number;
  pcBefore: number;
  pcAfter: number;
  explanation: string;
  highlights: string[];
  transfer: { from: string; to: string } | null;
  before: Record<string, number>;
  after: Record<string, number>;
  flagsBefore: Record<string, number>;
  flagsAfter: Record<string, number>;
  write: [number, number] | null;
  io: { dir: string; port: number; value: number } | null;
  branch: "taken" | "not-taken" | null;
  kind: FlowKind;
  capturedBefore: boolean;
};

const ALU = /^(ADD|ADC|SUB|SBB|ANA|ORA|XRA|CMP|INR|DCR|ADI|ACI|SUI|SBI|ANI|ORI|XRI|CPI|DAA|RLC|RRC|RAL|RAR|CMA|CMC|STC)/;
const JUMP = /^(JMP|JC|JNC|JZ|JNZ|JP|JM|JPE|JPO|PCHL)/;
const CALL = /^(CALL|CC|CNC|CZ|CNZ|CP|CM|CPE|CPO)/;
const RET = /^(RET|RC|RNC|RZ|RNZ|RP|RM|RPE|RPO)/;

export function hexByte(n: number): string {
  return (n & 0xff).toString(16).toUpperCase().padStart(2, "0") + "H";
}

export function hexWord(n: number): string {
  return (n & 0xffff).toString(16).toUpperCase().padStart(4, "0") + "H";
}

export function bits8(n: number): string {
  return (n & 0xff).toString(2).padStart(8, "0");
}

function reg(state: CpuState | null, name: string): number {
  if (!state) return 0;
  if (name === "PC") return state.pc;
  if (name === "SP") return state.sp;
  return state.registers[name] ?? 0;
}

function operandOf(mnemonic: string): string | null {
  const parts = mnemonic.trim().split(/[\s,]+/);
  return parts[1]?.toUpperCase() ?? null;
}

function highlightsFor(mnemonic: string, changed: string[]): string[] {
  const set = new Set<string>(changed.filter((name) => name !== "APSW"));
  const op = operandOf(mnemonic);
  if (ALU.test(mnemonic)) set.add("ALU");
  if (/^LDA|^STA|^LHLD|^SHLD|^LDAX|^STAX|^MOV M|^MVI M/.test(mnemonic)) set.add("MEM");
  if (/^IN |^OUT /.test(mnemonic) || mnemonic === "IN" || mnemonic.startsWith("IN ") || mnemonic.startsWith("OUT")) set.add("IO");
  if (JUMP.test(mnemonic) || CALL.test(mnemonic) || RET.test(mnemonic)) set.add("PC");
  if (/^PUSH|^POP/.test(mnemonic) || CALL.test(mnemonic) || RET.test(mnemonic)) set.add("SP");
  if (op && ["A", "B", "C", "D", "E", "H", "L", "M"].includes(op)) set.add(op === "M" ? "MEM" : op);
  if (mnemonic.startsWith("MOV") || mnemonic.startsWith("MVI") || ALU.test(mnemonic)) set.add("A");
  set.add("DECODER");
  return [...set];
}

function kindFor(mnemonic: string): FlowKind {
  if (ALU.test(mnemonic)) return "alu";
  if (/^LDA|^STA|^LHLD|^SHLD|^LDAX|^STAX|^MOV M|^MVI M/.test(mnemonic)) return "memory";
  if (/^PUSH|^POP/.test(mnemonic) || CALL.test(mnemonic) || RET.test(mnemonic)) return "stack";
  if (mnemonic.startsWith("IN") || mnemonic.startsWith("OUT")) return "io";
  if (JUMP.test(mnemonic)) return "branch";
  if (mnemonic.startsWith("MOV") || mnemonic.startsWith("MVI")) return "transfer";
  return "idle";
}

function transferFor(mnemonic: string): { from: string; to: string } | null {
  const mov = mnemonic.match(/^MOV\s+([A-ELHMB]),\s*([A-ELHMB])$/i);
  if (mov) {
    const map = (r: string) => (r.toUpperCase() === "M" ? "MEM" : r.toUpperCase());
    return { from: map(mov[2]), to: map(mov[1]) };
  }
  if (ALU.test(mnemonic)) return { from: "ALU", to: "A" };
  if (mnemonic.startsWith("STA") || mnemonic.startsWith("SHLD")) return { from: "A", to: "MEM" };
  if (mnemonic.startsWith("LDA") || mnemonic.startsWith("LHLD")) return { from: "MEM", to: "A" };
  if (mnemonic.startsWith("OUT")) return { from: "A", to: "IO" };
  if (mnemonic.startsWith("IN")) return { from: "IO", to: "A" };
  if (mnemonic.startsWith("PUSH") || CALL.test(mnemonic)) return { from: "SP", to: "MEM" };
  if (mnemonic.startsWith("POP") || RET.test(mnemonic)) return { from: "MEM", to: "SP" };
  return null;
}

function explain(mnemonic: string, before: CpuState | null, after: CpuState): string {
  if (after.lastExplanation) return after.lastExplanation;
  const mov = mnemonic.match(/^MOV\s+([A-ELHMB]),\s*([A-ELHMB])$/i);
  if (mov && before) {
    const dest = mov[1].toUpperCase();
    const src = mov[2].toUpperCase();
    if (dest !== "M" && src !== "M") {
      return `${dest} receives a copy of ${src} (${hexByte(reg(before, src))}). ${src} stays ${hexByte(reg(after, src))}. ${dest} is now ${hexByte(reg(after, dest))}.`;
    }
  }
  if (mnemonic.startsWith("ADD") && before) {
    return `ALU adds A ${hexByte(reg(before, "A"))} and the other operand. A becomes ${hexByte(reg(after, "A"))}. Flags shown are the simulator flags after this instruction.`;
  }
  if (mnemonic.startsWith("LDA")) return `LDA loaded ${hexByte(reg(after, "A"))} into A. The address is taken from the instruction text.`;
  if (mnemonic.startsWith("STA") && after.lastWrite) {
    return `STA wrote ${hexByte(after.lastWrite[1])} to ${hexWord(after.lastWrite[0])}.`;
  }
  return "This description uses the last instruction reported by the CPU worker.";
}

export function deriveVizEvent(before: CpuState | null, after: CpuState | null): VizEvent | null {
  if (!after?.lastInstruction) return null;
  const inst = after.lastInstruction;
  const mnemonic = inst.mnemonic.toUpperCase();
  const pcBefore = before?.pc ?? inst.address;
  const sequential = (inst.address + inst.size) & 0xffff;
  let branch: VizEvent["branch"] = null;
  if (JUMP.test(mnemonic) || CALL.test(mnemonic) || RET.test(mnemonic)) {
    branch = after.pc === sequential ? "not-taken" : "taken";
  }
  const snapshotRegs = before?.registers ?? after.registers;
  return {
    id: `${after.instructions}:${inst.address}:${inst.opcode}`,
    mnemonic,
    opcodeHex: inst.opcodeHex.endsWith("H") ? inst.opcodeHex : inst.opcodeHex + "H",
    address: inst.address,
    size: inst.size,
    tstates: inst.tstates,
    pcBefore: before ? before.pc : inst.address,
    pcAfter: after.pc,
    explanation: explain(mnemonic, before, after),
    highlights: highlightsFor(mnemonic, after.changedRegs),
    transfer: transferFor(mnemonic),
    before: { ...snapshotRegs, PC: pcBefore, SP: before?.sp ?? after.sp },
    after: { ...after.registers, PC: after.pc, SP: after.sp },
    flagsBefore: { ...(before?.flags ?? after.flags) },
    flagsAfter: { ...after.flags },
    write: after.lastWrite,
    io: after.lastIo,
    branch,
    kind: kindFor(mnemonic),
    capturedBefore: before != null,
  };
}

export function replayDoesNotMutate(before: VizEvent | null): VizEvent | null {
  return before ? { ...before, id: before.id + ":replay" } : null;
}
