import { lookupOpcode, type IsaInstruction } from "./isa";

const PARITY = Array.from({ length: 256 }, (_, i) => (i.toString(2).split("1").length - 1) % 2 === 0 ? 1 : 0);

export type CpuState = {
  registers: Record<string, number>;
  flags: Record<string, number>;
  halted: boolean;
  ie: boolean;
  masks: number;
  pending: Record<string, boolean>;
  portsOut: Record<number, number>;
  portsIn: Record<number, number>;
  led: number;
  instructions: number;
  tstates: number;
  memReads: number;
  memWrites: number;
  ioOps: number;
  lastInstruction: {
    opcode: number;
    opcodeHex: string;
    mnemonic: string;
    address: number;
    size: number;
    tstates: number;
  } | null;
  lastExplanation: string;
  lastWrite: [number, number] | null;
  lastIo: { dir: string; port: number; value: number } | null;
  changedRegs: string[];
  changedFlags: string[];
  memoryChanged: number[];
  pc: number;
  sp: number;
};

export class Cpu8085 {
  a = 0;
  b = 0;
  c = 0;
  d = 0;
  e = 0;
  h = 0;
  l = 0;
  pc = 0;
  sp = 0xffff;
  s = 0;
  z = 0;
  ac = 0;
  p = 0;
  cy = 0;
  memory = new Uint8Array(65536);
  portsOut = new Map<number, number>();
  portsIn = new Map<number, number>();
  halted = false;
  ie = false;
  iePending = false;
  interruptMasks = 0b111;
  rst75Latch = false;
  rst75Pin = false;
  rst65Pin = false;
  rst55Pin = false;
  trapPin = false;
  trapFf = false;
  sod = 0;
  sid = 0;
  instructions = 0;
  tstates = 0;
  memReads = 0;
  memWrites = 0;
  ioOps = 0;
  lastWrite: [number, number] | null = null;
  lastIo: CpuState["lastIo"] = null;
  lastInstruction: CpuState["lastInstruction"] = null;
  lastExplanation = "";
  changedRegs: string[] = [];
  changedFlags: string[] = [];
  memoryChanged = new Set<number>();
  origin = 0;
  programImage = new Map<number, number>();

  packPsw(): number {
    return ((this.s & 1) << 7) | ((this.z & 1) << 6) | ((this.ac & 1) << 4) | ((this.p & 1) << 2) | (1 << 1) | (this.cy & 1);
  }

  unpackPsw(v: number): void {
    this.s = (v >> 7) & 1;
    this.z = (v >> 6) & 1;
    this.ac = (v >> 4) & 1;
    this.p = (v >> 2) & 1;
    this.cy = v & 1;
  }

  setSzp(result: number): void {
    const r = result & 0xff;
    this.s = (r >> 7) & 1;
    this.z = r === 0 ? 1 : 0;
    this.p = PARITY[r];
  }

  load(image: Record<number, number> | Map<number, number>, origin = 0): void {
    this.origin = origin;
    this.programImage = image instanceof Map ? new Map(image) : new Map(Object.entries(image).map(([k, v]) => [Number(k), Number(v)]));
    this.reset(true);
    this.pc = origin;
  }

  reset(reload = true): void {
    this.a = this.b = this.c = this.d = this.e = this.h = this.l = 0;
    this.pc = this.origin;
    this.sp = 0xffff;
    this.s = this.z = this.ac = this.p = this.cy = 0;
    this.halted = false;
    this.ie = false;
    this.iePending = false;
    this.interruptMasks = 0b111;
    this.rst75Latch = false;
    this.instructions = 0;
    this.tstates = 0;
    this.memReads = 0;
    this.memWrites = 0;
    this.ioOps = 0;
    this.lastWrite = null;
    this.lastIo = null;
    this.lastInstruction = null;
    this.lastExplanation = "";
    this.changedRegs = [];
    this.changedFlags = [];
    if (reload) {
      this.memory.fill(0);
      this.memoryChanged.clear();
      this.portsOut.clear();
      for (const [addr, val] of this.programImage) this.memory[addr & 0xffff] = val & 0xff;
    }
  }

  read(addr: number): number {
    this.memReads += 1;
    return this.memory[addr & 0xffff];
  }

  write(addr: number, value: number): void {
    const a = addr & 0xffff;
    this.memory[a] = value & 0xff;
    this.memWrites += 1;
    this.lastWrite = [a, value & 0xff];
    this.memoryChanged.add(a);
  }

  fetch(): number {
    const v = this.read(this.pc);
    this.pc = (this.pc + 1) & 0xffff;
    return v;
  }

  fetch16(): number {
    const lo = this.fetch();
    const hi = this.fetch();
    return lo | (hi << 8);
  }

  pair(name: string): number {
    if (name === "BC") return ((this.b & 0xff) << 8) | (this.c & 0xff);
    if (name === "DE") return ((this.d & 0xff) << 8) | (this.e & 0xff);
    if (name === "HL") return ((this.h & 0xff) << 8) | (this.l & 0xff);
    if (name === "SP") return this.sp & 0xffff;
    if (name === "PSW") return ((this.a & 0xff) << 8) | this.packPsw();
    throw new Error(name);
  }

  setPair(name: string, value: number): void {
    const v = value & 0xffff;
    if (name === "BC") {
      this.b = (v >> 8) & 0xff;
      this.c = v & 0xff;
    } else if (name === "DE") {
      this.d = (v >> 8) & 0xff;
      this.e = v & 0xff;
    } else if (name === "HL") {
      this.h = (v >> 8) & 0xff;
      this.l = v & 0xff;
    } else if (name === "SP") this.sp = v;
    else if (name === "PSW") {
      this.a = (v >> 8) & 0xff;
      this.unpackPsw(v & 0xff);
    }
  }

  getReg(r: string): number {
    switch (r) {
      case "A": return this.a;
      case "B": return this.b;
      case "C": return this.c;
      case "D": return this.d;
      case "E": return this.e;
      case "H": return this.h;
      case "L": return this.l;
      case "M": return this.read(this.pair("HL"));
      default: throw new Error(r);
    }
  }

  setReg(r: string, value: number): void {
    const v = value & 0xff;
    switch (r) {
      case "A": this.a = v; break;
      case "B": this.b = v; break;
      case "C": this.c = v; break;
      case "D": this.d = v; break;
      case "E": this.e = v; break;
      case "H": this.h = v; break;
      case "L": this.l = v; break;
      case "M": this.write(this.pair("HL"), v); break;
      default: throw new Error(r);
    }
  }

  snapRegs(): Record<string, number> {
    return { A: this.a, B: this.b, C: this.c, D: this.d, E: this.e, H: this.h, L: this.l, PC: this.pc, SP: this.sp, PSW: this.packPsw() };
  }

  snapFlags(): Record<string, number> {
    return { S: this.s, Z: this.z, AC: this.ac, P: this.p, CY: this.cy };
  }

  condition(cc: string): boolean {
    switch (cc) {
      case "NZ": return this.z === 0;
      case "Z": return this.z === 1;
      case "NC": return this.cy === 0;
      case "C": return this.cy === 1;
      case "PO": return this.p === 0;
      case "PE": return this.p === 1;
      case "P": return this.s === 0;
      case "M": return this.s === 1;
      default: return false;
    }
  }

  add8(x: number, y: number, cy = 0): number {
    const res = x + y + cy;
    this.cy = res > 0xff ? 1 : 0;
    this.ac = (x & 0x0f) + (y & 0x0f) + cy > 0x0f ? 1 : 0;
    this.setSzp(res);
    return res & 0xff;
  }

  sub8(x: number, y: number, cy = 0): number {
    const res = x - y - cy;
    this.cy = res < 0 ? 1 : 0;
    this.ac = (x & 0x0f) - (y & 0x0f) - cy < 0 ? 1 : 0;
    this.setSzp(res);
    return res & 0xff;
  }

  logicAnd(x: number, y: number): number {
    const res = x & y;
    this.cy = 0;
    this.ac = 1;
    this.setSzp(res);
    return res;
  }

  logicOr(x: number, y: number): number {
    const res = x | y;
    this.cy = 0;
    this.ac = 0;
    this.setSzp(res);
    return res;
  }

  logicXor(x: number, y: number): number {
    const res = x ^ y;
    this.cy = 0;
    this.ac = 0;
    this.setSzp(res);
    return res;
  }

  push16(value: number): void {
    this.sp = (this.sp - 1) & 0xffff;
    this.write(this.sp, (value >> 8) & 0xff);
    this.sp = (this.sp - 1) & 0xffff;
    this.write(this.sp, value & 0xff);
  }

  pop16(): number {
    const lo = this.read(this.sp);
    this.sp = (this.sp + 1) & 0xffff;
    const hi = this.read(this.sp);
    this.sp = (this.sp + 1) & 0xffff;
    return lo | (hi << 8);
  }

  raiseInterrupt(name: string): void {
    if (name === "TRAP") this.trapPin = true;
    else if (name === "RST7.5") {
      this.rst75Pin = true;
      this.rst75Latch = true;
    } else if (name === "RST6.5") this.rst65Pin = true;
    else if (name === "RST5.5") this.rst55Pin = true;
  }

  clearInterrupt(name: string): void {
    if (name === "TRAP") {
      this.trapPin = false;
      this.trapFf = false;
    } else if (name === "RST7.5") this.rst75Pin = false;
    else if (name === "RST6.5") this.rst65Pin = false;
    else if (name === "RST5.5") this.rst55Pin = false;
  }

  serviceInterrupts(): boolean {
    if (this.trapPin && !this.trapFf) {
      this.trapFf = true;
      this.acceptInterrupt(0x0024);
      return true;
    }
    if (!this.ie) return false;
    if (this.rst75Latch && (this.interruptMasks & 0b100) === 0) {
      this.rst75Latch = false;
      this.acceptInterrupt(0x003c);
      return true;
    }
    if (this.rst65Pin && (this.interruptMasks & 0b010) === 0) {
      this.acceptInterrupt(0x0034);
      return true;
    }
    if (this.rst55Pin && (this.interruptMasks & 0b001) === 0) {
      this.acceptInterrupt(0x002c);
      return true;
    }
    return false;
  }

  acceptInterrupt(vector: number): void {
    this.ie = false;
    this.iePending = false;
    this.halted = false;
    this.push16(this.pc);
    this.pc = vector;
    this.tstates += 12;
    this.lastExplanation = `Accepted interrupt vector ${vector.toString(16).toUpperCase().padStart(4, "0")}H; PC was pushed and IE cleared.`;
  }

  step(): CpuState {
    if (this.halted) return this.state();
    const beforeRegs = this.snapRegs();
    const beforeFlags = this.snapFlags();
    this.lastWrite = null;
    this.lastIo = null;
    if (this.iePending) {
      this.ie = true;
      this.iePending = false;
    }
    if (this.serviceInterrupts()) {
      this.instructions += 1;
      return this.finish(beforeRegs, beforeFlags);
    }
    const opcodeAddr = this.pc;
    const opcode = this.fetch();
    const spec = lookupOpcode(opcode);
    if (!spec) throw new Error(`Unsupported opcode ${opcode.toString(16).toUpperCase()}H at ${opcodeAddr.toString(16).toUpperCase()}H`);
    const taken = this.execute(spec);
    let t = spec.tstates;
    if (taken && spec.tstates_taken) t = spec.tstates_taken;
    this.tstates += t;
    this.instructions += 1;
    this.lastInstruction = {
      opcode,
      opcodeHex: opcode.toString(16).toUpperCase().padStart(2, "0"),
      mnemonic: spec.mnemonic,
      address: opcodeAddr,
      size: spec.size,
      tstates: t,
    };
    return this.finish(beforeRegs, beforeFlags);
  }

  execute(spec: IsaInstruction): boolean {
    const group = spec.group;
    const operand = spec.operand ?? "";
    let taken = false;
    const setExpl = (s: string) => {
      this.lastExplanation = s;
    };
    setExpl(spec.description);

    const aluR = (fn: (x: number, y: number, cy?: number) => number, name: string) => {
      this.a = fn.call(this, this.a, this.getReg(operand));
      setExpl(`${name} ${operand} operated on A using register ${operand}.`);
    };

    switch (group) {
      case "nop": setExpl("NOP performed no operation."); break;
      case "hlt": this.halted = true; setExpl("HLT stopped instruction execution."); break;
      case "ei": this.iePending = true; setExpl("EI will enable interrupts after the next instruction."); break;
      case "di": this.ie = false; this.iePending = false; setExpl("DI disabled maskable interrupts."); break;
      case "mov_rr": {
        const [dst, src] = operand.split(",");
        this.setReg(dst, this.getReg(src));
        setExpl(`MOV ${dst},${src} copied register ${src} into ${dst}.`);
        break;
      }
      case "mov_rm": this.setReg(operand.split(",")[0], this.getReg("M")); break;
      case "mov_mr": this.setReg("M", this.getReg(operand.split(",")[1])); break;
      case "mvi_r": this.setReg(operand, this.fetch()); setExpl(`MVI ${operand} loaded an immediate byte into register ${operand}.`); break;
      case "mvi_m": this.setReg("M", this.fetch()); break;
      case "lxi": this.setPair(operand, this.fetch16()); break;
      case "lda": {
        const addr = this.fetch16();
        this.a = this.read(addr);
        setExpl(`LDA loaded A from memory address ${hex16(addr)}H.`);
        break;
      }
      case "sta": {
        const addr = this.fetch16();
        this.write(addr, this.a);
        setExpl(`STA stored A into memory address ${hex16(addr)}H.`);
        break;
      }
      case "lhld": {
        const addr = this.fetch16();
        this.l = this.read(addr);
        this.h = this.read((addr + 1) & 0xffff);
        break;
      }
      case "shld": {
        const addr = this.fetch16();
        this.write(addr, this.l);
        this.write((addr + 1) & 0xffff, this.h);
        break;
      }
      case "ldax": this.a = this.read(this.pair(operand)); break;
      case "stax": this.write(this.pair(operand), this.a); break;
      case "inx": this.setPair(operand, this.pair(operand) + 1); break;
      case "dcx": this.setPair(operand, this.pair(operand) - 1); break;
      case "inr_r": {
        const cy = this.cy;
        this.setReg(operand, this.add8(this.getReg(operand), 1, 0));
        this.cy = cy;
        setExpl(`INR ${operand} incremented the register without changing CY.`);
        break;
      }
      case "dcr_r": {
        const cy = this.cy;
        this.setReg(operand, this.sub8(this.getReg(operand), 1, 0));
        this.cy = cy;
        setExpl(`DCR ${operand} decremented the register without changing CY.`);
        break;
      }
      case "inr_m": {
        const cy = this.cy;
        this.setReg("M", this.add8(this.getReg("M"), 1, 0));
        this.cy = cy;
        break;
      }
      case "dcr_m": {
        const cy = this.cy;
        this.setReg("M", this.sub8(this.getReg("M"), 1, 0));
        this.cy = cy;
        break;
      }
      case "add_r": aluR(this.add8, "ADD"); setExpl(`ADD ${operand} added register ${operand} to accumulator A. The result is stored in A and the arithmetic flags were updated.`); break;
      case "add_m": this.a = this.add8(this.a, this.getReg("M")); break;
      case "adi": this.a = this.add8(this.a, this.fetch()); break;
      case "adc_r": this.a = this.add8(this.a, this.getReg(operand), this.cy); break;
      case "adc_m": this.a = this.add8(this.a, this.getReg("M"), this.cy); break;
      case "aci": this.a = this.add8(this.a, this.fetch(), this.cy); break;
      case "sub_r": this.a = this.sub8(this.a, this.getReg(operand)); setExpl(`SUB ${operand} subtracted register ${operand} from A.`); break;
      case "sub_m": this.a = this.sub8(this.a, this.getReg("M")); break;
      case "sui": this.a = this.sub8(this.a, this.fetch()); break;
      case "sbb_r": this.a = this.sub8(this.a, this.getReg(operand), this.cy); break;
      case "sbb_m": this.a = this.sub8(this.a, this.getReg("M"), this.cy); break;
      case "sbi": this.a = this.sub8(this.a, this.fetch(), this.cy); break;
      case "ana_r": this.a = this.logicAnd(this.a, this.getReg(operand)); setExpl(`ANA ${operand} bitwise-ANDed ${operand} into A. CY was cleared and AC set.`); break;
      case "ana_m": this.a = this.logicAnd(this.a, this.getReg("M")); break;
      case "ani": this.a = this.logicAnd(this.a, this.fetch()); break;
      case "ora_r": this.a = this.logicOr(this.a, this.getReg(operand)); break;
      case "ora_m": this.a = this.logicOr(this.a, this.getReg("M")); break;
      case "ori": this.a = this.logicOr(this.a, this.fetch()); break;
      case "xra_r": this.a = this.logicXor(this.a, this.getReg(operand)); break;
      case "xra_m": this.a = this.logicXor(this.a, this.getReg("M")); break;
      case "xri": this.a = this.logicXor(this.a, this.fetch()); break;
      case "cmp_r": this.sub8(this.a, this.getReg(operand)); setExpl(`CMP ${operand} compared A with ${operand} by subtraction without changing A.`); break;
      case "cmp_m": this.sub8(this.a, this.getReg("M")); break;
      case "cpi": this.sub8(this.a, this.fetch()); break;
      case "jmp": this.pc = this.fetch16(); setExpl("JMP loaded PC with the target address."); break;
      case "jmp_cc": {
        const addr = this.fetch16();
        if (this.condition(operand)) {
          this.pc = addr;
          taken = true;
          setExpl(`Conditional jump ${spec.mnemonic} was taken.`);
        } else setExpl(`Conditional jump ${spec.mnemonic} was not taken.`);
        break;
      }
      case "call": {
        const addr = this.fetch16();
        this.push16(this.pc);
        this.pc = addr;
        break;
      }
      case "call_cc": {
        const addr = this.fetch16();
        if (this.condition(operand)) {
          this.push16(this.pc);
          this.pc = addr;
          taken = true;
        }
        break;
      }
      case "ret": this.pc = this.pop16(); break;
      case "ret_cc":
        if (this.condition(operand)) {
          this.pc = this.pop16();
          taken = true;
        }
        break;
      case "rst":
        this.push16(this.pc);
        this.pc = Number(operand) * 8;
        break;
      case "push": this.push16(this.pair(operand)); break;
      case "pop": this.setPair(operand, this.pop16()); break;
      case "in": {
        const port = this.fetch();
        this.a = (this.portsIn.get(port) ?? 0) & 0xff;
        this.ioOps += 1;
        this.lastIo = { dir: "IN", port, value: this.a };
        setExpl(`IN ${hex8(port)}H loaded A from input port ${hex8(port)}H.`);
        break;
      }
      case "out": {
        const port = this.fetch();
        this.portsOut.set(port, this.a & 0xff);
        this.ioOps += 1;
        this.lastIo = { dir: "OUT", port, value: this.a & 0xff };
        setExpl(`OUT ${hex8(port)}H wrote A=${hex8(this.a)}H to output port ${hex8(port)}H.`);
        break;
      }
      case "cma": this.a = (~this.a) & 0xff; break;
      case "cmc": this.cy ^= 1; break;
      case "stc": this.cy = 1; break;
      case "rlc": {
        const cy = (this.a >> 7) & 1;
        this.a = ((this.a << 1) | cy) & 0xff;
        this.cy = cy;
        break;
      }
      case "rrc": {
        const cy = this.a & 1;
        this.a = ((this.a >> 1) | (cy << 7)) & 0xff;
        this.cy = cy;
        break;
      }
      case "ral": {
        const cy = (this.a >> 7) & 1;
        this.a = ((this.a << 1) | this.cy) & 0xff;
        this.cy = cy;
        break;
      }
      case "rar": {
        const cy = this.a & 1;
        this.a = ((this.a >> 1) | (this.cy << 7)) & 0xff;
        this.cy = cy;
        break;
      }
      case "xchg": {
        const d = this.d, e = this.e;
        this.d = this.h;
        this.e = this.l;
        this.h = d;
        this.l = e;
        break;
      }
      case "sphl": this.sp = this.pair("HL"); break;
      case "pchl": this.pc = this.pair("HL"); break;
      case "xthl": {
        const lo = this.read(this.sp);
        const hi = this.read((this.sp + 1) & 0xffff);
        this.write(this.sp, this.l);
        this.write((this.sp + 1) & 0xffff, this.h);
        this.l = lo;
        this.h = hi;
        break;
      }
      case "dad": {
        const hl = this.pair("HL") + this.pair(operand);
        this.cy = hl > 0xffff ? 1 : 0;
        this.setPair("HL", hl);
        break;
      }
      case "daa": {
        const a = this.a;
        let cy = this.cy;
        let corr = 0;
        if (this.ac || (a & 0x0f) > 9) corr += 0x06;
        if (cy || a > 0x99) {
          corr += 0x60;
          cy = 1;
        }
        this.a = this.add8(a, corr);
        this.cy = cy;
        break;
      }
      case "rim": {
        this.a =
          ((this.sid & 1) << 7) |
          ((this.ie ? 1 : 0) << 3) |
          ((this.rst75Latch ? 1 : 0) << 6) |
          ((this.rst65Pin ? 1 : 0) << 5) |
          ((this.rst55Pin ? 1 : 0) << 4) |
          (this.interruptMasks & 7);
        break;
      }
      case "sim":
        if (this.a & 0x10) this.rst75Latch = false;
        if (this.a & 0x08) this.interruptMasks = this.a & 0x07;
        if (this.a & 0x40) this.sod = (this.a >> 7) & 1;
        break;
      default:
        throw new Error(`Unimplemented group ${group}`);
    }
    return taken;
  }

  finish(beforeRegs: Record<string, number>, beforeFlags: Record<string, number>): CpuState {
    const afterRegs = this.snapRegs();
    const afterFlags = this.snapFlags();
    this.changedRegs = Object.keys(afterRegs).filter((k) => afterRegs[k] !== beforeRegs[k]);
    this.changedFlags = Object.keys(afterFlags).filter((k) => afterFlags[k] !== beforeFlags[k]);
    return this.state();
  }

  run(max = 1_000_000): CpuState {
    while (!this.halted) {
      if (this.instructions >= max) throw new Error("Execution limit reached; possible infinite loop");
      this.step();
    }
    return this.state();
  }

  memorySlice(start: number, length: number): number[] {
    const out: number[] = [];
    for (let i = 0; i < length; i++) out.push(this.memory[(start + i) & 0xffff]);
    return out;
  }

  state(): CpuState {
    const portsOut: Record<number, number> = {};
    for (const [k, v] of this.portsOut) portsOut[k] = v;
    const portsIn: Record<number, number> = {};
    for (const [k, v] of this.portsIn) portsIn[k] = v;
    return {
      registers: {
        A: this.a, B: this.b, C: this.c, D: this.d, E: this.e, H: this.h, L: this.l,
        PC: this.pc, SP: this.sp, PSW: this.packPsw(),
        BC: this.pair("BC"), DE: this.pair("DE"), HL: this.pair("HL"),
        APSW: ((this.a & 0xff) << 8) | this.packPsw(),
      },
      flags: this.snapFlags(),
      halted: this.halted,
      ie: this.ie,
      masks: this.interruptMasks,
      pending: { TRAP: this.trapPin, "RST7.5": this.rst75Latch, "RST6.5": this.rst65Pin, "RST5.5": this.rst55Pin },
      portsOut,
      portsIn,
      led: this.portsOut.get(0x03) ?? 0,
      instructions: this.instructions,
      tstates: this.tstates,
      memReads: this.memReads,
      memWrites: this.memWrites,
      ioOps: this.ioOps,
      lastInstruction: this.lastInstruction,
      lastExplanation: this.lastExplanation,
      lastWrite: this.lastWrite,
      lastIo: this.lastIo,
      changedRegs: [...this.changedRegs],
      changedFlags: [...this.changedFlags],
      memoryChanged: [...this.memoryChanged],
      pc: this.pc,
      sp: this.sp,
    };
  }

  /** User poke: updates RAM without counting as an instruction memory write. */
  pokeByte(addr: number, value: number): void {
    const a = addr & 0xffff;
    this.memory[a] = value & 0xff;
    this.memoryChanged.add(a);
    this.lastWrite = [a, value & 0xff];
  }

  applyRegister(name: string, value: number): void {
    const n = name.toUpperCase();
    if (["A", "B", "C", "D", "E", "H", "L"].includes(n)) this.setReg(n, value);
    else if (["BC", "DE", "HL", "SP", "PSW"].includes(n)) this.setPair(n, value);
    else if (n === "PC") {
      this.pc = value & 0xffff;
      this.halted = false;
    } else if (n === "APSW") this.setPair("PSW", value);
    else throw new Error(`Unknown register ${name}`);
    this.changedRegs = [n];
    if (n === "B" || n === "C") this.changedRegs.push("BC");
    if (n === "D" || n === "E") this.changedRegs.push("DE");
    if (n === "H" || n === "L") this.changedRegs.push("HL");
    if (n === "A") this.changedRegs.push("APSW");
  }

  applyFlag(name: string, value: 0 | 1): void {
    const n = name.toUpperCase();
    if (n === "S") this.s = value;
    else if (n === "Z") this.z = value;
    else if (n === "AC") this.ac = value;
    else if (n === "P") this.p = value;
    else if (n === "CY") this.cy = value;
    else throw new Error(`Unknown flag ${name}`);
    this.changedFlags = [n];
  }

  snapshot(): CpuSnap {
    return {
      a: this.a, b: this.b, c: this.c, d: this.d, e: this.e, h: this.h, l: this.l,
      s: this.s, z: this.z, ac: this.ac, p: this.p, cy: this.cy,
      pc: this.pc, sp: this.sp, halted: this.halted,
      instructions: this.instructions, tstates: this.tstates,
      memReads: this.memReads, memWrites: this.memWrites, ioOps: this.ioOps,
      ie: this.ie, iePending: this.iePending, masks: this.interruptMasks,
      portsOut: [...this.portsOut.entries()],
      portsIn: [...this.portsIn.entries()],
      lastInstruction: this.lastInstruction ? { ...this.lastInstruction } : null,
      lastExplanation: this.lastExplanation,
      lastIo: this.lastIo ? { ...this.lastIo } : null,
      lastWrite: this.lastWrite ? [this.lastWrite[0], this.lastWrite[1]] : null,
      memory: new Uint8Array(this.memory),
    };
  }

  restore(snap: CpuSnap): void {
    this.a = snap.a; this.b = snap.b; this.c = snap.c; this.d = snap.d;
    this.e = snap.e; this.h = snap.h; this.l = snap.l;
    this.s = snap.s; this.z = snap.z; this.ac = snap.ac; this.p = snap.p; this.cy = snap.cy;
    this.pc = snap.pc; this.sp = snap.sp; this.halted = snap.halted;
    this.instructions = snap.instructions; this.tstates = snap.tstates;
    this.memReads = snap.memReads; this.memWrites = snap.memWrites; this.ioOps = snap.ioOps;
    this.ie = snap.ie; this.iePending = snap.iePending; this.interruptMasks = snap.masks;
    this.portsOut = new Map(snap.portsOut);
    this.portsIn = new Map(snap.portsIn);
    this.lastInstruction = snap.lastInstruction;
    this.lastExplanation = snap.lastExplanation;
    this.lastIo = snap.lastIo;
    this.lastWrite = snap.lastWrite;
    this.memory.set(snap.memory);
  }

  applyRegisters(updates: Record<string, number>): void {
    for (const [name, value] of Object.entries(updates)) this.applyRegister(name, value);
  }
}

export type CpuSnap = {
  a: number; b: number; c: number; d: number; e: number; h: number; l: number;
  s: number; z: number; ac: number; p: number; cy: number;
  pc: number; sp: number; halted: boolean;
  instructions: number; tstates: number;
  memReads: number; memWrites: number; ioOps: number;
  ie: boolean; iePending: boolean; masks: number;
  portsOut: [number, number][];
  portsIn: [number, number][];
  lastInstruction: CpuState["lastInstruction"];
  lastExplanation: string;
  lastIo: CpuState["lastIo"];
  lastWrite: [number, number] | null;
  memory: Uint8Array;
};

function hex8(n: number): string {
  return n.toString(16).toUpperCase().padStart(2, "0");
}
function hex16(n: number): string {
  return n.toString(16).toUpperCase().padStart(4, "0");
}
