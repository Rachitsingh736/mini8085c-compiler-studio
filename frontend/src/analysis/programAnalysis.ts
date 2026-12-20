import { lookupOpcode } from "../simulator/isa";
import type { ListingEntry } from "../types/studio";

export type Category =
  | "Data Transfer"
  | "Arithmetic"
  | "Logical"
  | "Branching"
  | "Stack"
  | "Machine Control"
  | "I/O"
  | "Other";

const PREFIX: [RegExp, Category][] = [
  [/^(IN|OUT)$/i, "I/O"],
  [/^(PUSH|POP|XTHL|SPHL)$/i, "Stack"],
  [/^(NOP|HLT|EI|DI|RIM|SIM)$/i, "Machine Control"],
  [/^(JMP|J|C(?!MP)|CALL|RET|R[NZCPE]|RST|PCHL)/i, "Branching"],
  [/^(ADD|ADI|ADC|ACI|SUB|SUI|SBB|SBI|INR|DCR|INX|DCX|DAD|DAA)$/i, "Arithmetic"],
  [/^(ANA|ANI|ORA|ORI|XRA|XRI|CMA|CMC|STC|CMP|CPI|RLC|RRC|RAL|RAR)$/i, "Logical"],
  [/^(MOV|MVI|LDA|STA|LDAX|STAX|LHLD|SHLD|LXI|XCHG)$/i, "Data Transfer"],
];

export function categorizeMnemonic(mnemonic: string): Category {
  const head = mnemonic.trim().split(/\s+/)[0] ?? mnemonic;
  for (const [re, cat] of PREFIX) {
    if (re.test(head)) return cat;
  }
  return "Other";
}

export type StaticAnalysis = {
  instructionCount: number;
  programBytes: number;
  size1: number;
  size2: number;
  size3: number;
  categories: Record<Category, number>;
  registers: Record<string, number>;
  memoryOps: number;
  conditionalJumps: number;
  unconditionalJumps: number;
};

const REGS = ["A", "B", "C", "D", "E", "H", "L", "M", "SP", "PSW"];

export function analyzeListing(listing: ListingEntry[] | undefined): StaticAnalysis | null {
  if (!listing?.length) return null;
  const categories: Record<Category, number> = {
    "Data Transfer": 0,
    Arithmetic: 0,
    Logical: 0,
    Branching: 0,
    Stack: 0,
    "Machine Control": 0,
    "I/O": 0,
    Other: 0,
  };
  const registers: Record<string, number> = {};
  let size1 = 0;
  let size2 = 0;
  let size3 = 0;
  let memoryOps = 0;
  let conditionalJumps = 0;
  let unconditionalJumps = 0;
  let bytes = 0;
  for (const row of listing) {
    bytes += row.size;
    if (row.size === 1) size1 += 1;
    else if (row.size === 2) size2 += 1;
    else if (row.size === 3) size3 += 1;
    const cat = categorizeMnemonic(row.assembly);
    categories[cat] += 1;
    const mnem = row.assembly.trim().split(/\s+/)[0] ?? "";
    if (/^(LDA|STA|LDAX|STAX|LHLD|SHLD|MOV.*,\s*M|MOV\s+M)/i.test(row.assembly)) memoryOps += 1;
    if (/^JMP$/i.test(mnem)) unconditionalJumps += 1;
    else if (/^J[A-Z]+$/i.test(mnem) || /^C[A-Z]+$/i.test(mnem) && !/^CMP$/i.test(mnem) && !/^CMA$/i.test(mnem) && !/^CMC$/i.test(mnem)) {
      if (/^CALL$/i.test(mnem)) unconditionalJumps += 1;
      else if (/^J/.test(mnem)) conditionalJumps += 1;
    }
    const text = row.assembly.toUpperCase();
    for (const r of REGS) {
      const re = new RegExp(`\\b${r}\\b`);
      if (re.test(text)) registers[r] = (registers[r] ?? 0) + 1;
    }
    const meta = lookupOpcode(row.bytes[0] ?? -1);
    if (meta && meta.size !== row.size) {
      // listing size is authoritative; ISA used only for display
    }
  }
  return {
    instructionCount: listing.length,
    programBytes: bytes,
    size1,
    size2,
    size3,
    categories,
    registers,
    memoryOps,
    conditionalJumps,
    unconditionalJumps,
  };
}
