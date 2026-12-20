import { describe, expect, it } from "vitest";
import type { CpuState } from "../../simulator/cpu";
import { deriveVizEvent, replayDoesNotMutate } from "./derive";

function cpu(partial: Partial<CpuState>): CpuState {
  return {
    registers: { A: 0, B: 0, C: 0, D: 0, E: 0, H: 0, L: 0, BC: 0, DE: 0, HL: 0, PSW: 2, SP: 0xffff, PC: 0 },
    flags: { S: 0, Z: 0, AC: 0, P: 0, CY: 0 },
    halted: false,
    ie: false,
    masks: 0,
    pending: {},
    portsOut: {},
    portsIn: {},
    led: 0,
    instructions: 1,
    tstates: 4,
    memReads: 0,
    memWrites: 0,
    ioOps: 0,
    lastInstruction: null,
    lastExplanation: "",
    lastWrite: null,
    lastIo: null,
    changedRegs: [],
    changedFlags: [],
    memoryChanged: [],
    pc: 0,
    sp: 0xffff,
    ...partial,
  };
}

describe("architecture visualization events", () => {
  it("describes MOV B,A from the registers before and after the real step", () => {
    const before = cpu({ registers: { A: 7, B: 0, C: 0, D: 0, E: 0, H: 0, L: 0 }, pc: 1, instructions: 1 });
    const after = cpu({
      registers: { A: 7, B: 7, C: 0, D: 0, E: 0, H: 0, L: 0 },
      pc: 2,
      instructions: 2,
      changedRegs: ["B", "BC"],
      lastInstruction: { opcode: 0x47, opcodeHex: "47", mnemonic: "MOV B,A", address: 1, size: 1, tstates: 4 },
      lastExplanation: "Register B receives a copy of accumulator A. The accumulator remains unchanged.",
    });
    const event = deriveVizEvent(before, after);
    expect(event?.transfer).toEqual({ from: "A", to: "B" });
    expect(event?.before.A).toBe(7);
    expect(event?.before.B).toBe(0);
    expect(event?.after.B).toBe(7);
    expect(event?.after.A).toBe(7);
    expect(event?.highlights).toContain("B");
    expect(event?.explanation).toMatch(/accumulator/i);
  });

  it("points ADD B at the ALU and the resulting accumulator", () => {
    const before = cpu({ registers: { A: 5, B: 3, C: 0, D: 0, E: 0, H: 0, L: 0 }, pc: 2 });
    const after = cpu({
      registers: { A: 8, B: 3, C: 0, D: 0, E: 0, H: 0, L: 0 },
      pc: 3,
      instructions: 3,
      tstates: 13,
      changedRegs: ["A"],
      changedFlags: ["P"],
      flags: { S: 0, Z: 0, AC: 0, P: 1, CY: 0 },
      lastInstruction: { opcode: 0x80, opcodeHex: "80", mnemonic: "ADD B", address: 2, size: 1, tstates: 4 },
      lastExplanation: "",
    });
    const event = deriveVizEvent(before, after);
    expect(event?.kind).toBe("alu");
    expect(event?.before.A).toBe(5);
    expect(event?.before.B).toBe(3);
    expect(event?.after.A).toBe(8);
    expect(event?.highlights).toContain("ALU");
    expect(event?.flagsAfter.P).toBe(1);
  });

  it("uses the recorded memory write for STA", () => {
    const after = cpu({
      registers: { A: 0x25, B: 0, C: 0, D: 0, E: 0, H: 0, L: 0 },
      lastWrite: [0x2050, 0x25],
      lastInstruction: { opcode: 0x32, opcodeHex: "32", mnemonic: "STA 2050H", address: 0, size: 3, tstates: 13 },
      lastExplanation: "Stored A at 2050H.",
    });
    const event = deriveVizEvent(null, after);
    expect(event?.kind).toBe("memory");
    expect(event?.write).toEqual([0x2050, 0x25]);
    expect(event?.highlights).toContain("MEM");
  });

  it("replays a recorded event without inventing a new CPU step", () => {
    const after = cpu({
      lastInstruction: { opcode: 0x47, opcodeHex: "47", mnemonic: "MOV B,A", address: 1, size: 1, tstates: 4 },
    });
    const event = deriveVizEvent(null, after);
    const replay = replayDoesNotMutate(event);
    expect(replay?.mnemonic).toBe(event?.mnemonic);
    expect(replay?.id).not.toBe(event?.id);
    expect(replay?.after).toEqual(event?.after);
  });
});
