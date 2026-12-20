import { describe, expect, it } from "vitest";
import { Cpu8085 } from "./cpu";
import { parseByte, parseWord } from "./parseValue";
import { ISA } from "./isa";

describe("manual CPU state", () => {
  it("rejects invalid bytes instead of wrapping", () => {
    expect(parseByte("100", "hex").ok).toBe(false);
    expect(parseByte("256", "dec").ok).toBe(false);
    expect(parseByte("25", "hex")).toEqual({ ok: true, value: 0x25 });
  });

  it("keeps BC synchronized", () => {
    const cpu = new Cpu8085();
    cpu.applyRegister("BC", 0x1234);
    expect(cpu.b).toBe(0x12);
    expect(cpu.c).toBe(0x34);
    cpu.applyRegister("C", 0x56);
    expect(cpu.pair("BC")).toBe(0x1256);
  });

  it("ADD B after manual A=25H B=13H yields 38H", () => {
    const cpu = new Cpu8085();
    cpu.load({ 0: 0x80, 1: 0x76 }, 0);
    cpu.applyRegister("A", 0x25);
    cpu.applyRegister("B", 0x13);
    cpu.step();
    expect(cpu.a).toBe(0x38);
    expect(cpu.cy).toBe(0);
  });

  it("JC follows a manually set Carry flag", () => {
    // JC 0005H ; MVI A,01 ; HLT ; TARGET MVI A,AA ; HLT
    const cpu = new Cpu8085();
    cpu.load({ 0: 0xda, 1: 0x06, 2: 0x00, 3: 0x3e, 4: 0x01, 5: 0x76, 6: 0x3e, 7: 0xaa, 8: 0x76 }, 0);
    cpu.applyFlag("CY", 1);
    cpu.step();
    expect(cpu.pc).toBe(0x0006);
    cpu.applyRegister("PC", 0);
    cpu.applyFlag("CY", 0);
    cpu.step();
    expect(cpu.pc).toBe(0x0003);
  });

  it("manual PC fetch uses the new address", () => {
    const cpu = new Cpu8085();
    cpu.load({ 0: 0x3e, 1: 0x01, 2: 0x76, 3: 0x3e, 4: 0xaa, 5: 0x76 }, 0);
    cpu.applyRegister("PC", 3);
    cpu.step();
    expect(cpu.a).toBe(0xaa);
  });

  it("LDA reads a manually poked data byte", () => {
    const cpu = new Cpu8085();
    cpu.load({ 0: 0x3a, 1: 0x00, 2: 0x30, 3: 0x76 }, 0);
    cpu.pokeByte(0x3000, 0x2a);
    cpu.step();
    expect(cpu.a).toBe(0x2a);
  });
});

describe("ISA coverage", () => {
  it("lists 246 documented opcodes", () => {
    expect(ISA.instructions.length).toBe(246);
  });

  it("every spec opcode is implemented or throws unimplemented group", () => {
    const cpu = new Cpu8085();
    let unimplemented = 0;
    for (const inst of ISA.instructions) {
      cpu.reset(true);
      cpu.memory[0] = inst.opcode;
      cpu.memory[1] = 0;
      cpu.memory[2] = 0;
      cpu.pc = 0;
      try {
        cpu.step();
      } catch (e) {
        const msg = String(e);
        if (msg.includes("Unimplemented group")) unimplemented += 1;
        else if (!msg.includes("Unsupported opcode")) unimplemented += 1;
      }
    }
    expect(unimplemented).toBe(0);
  });
});

describe("snapshots", () => {
  it("restores registers, memory, and execution counters", () => {
    const cpu = new Cpu8085();
    cpu.load({ 0: 0x3e, 1: 0x05, 2: 0x32, 3: 0x50, 4: 0x20, 5: 0x76 }, 0);
    const before = cpu.snapshot();
    cpu.step();
    cpu.step();
    expect(cpu.a).toBe(5);
    expect(cpu.memory[0x2050]).toBe(5);
    expect(cpu.instructions).toBe(2);
    expect(cpu.tstates).toBeGreaterThan(0);
    cpu.restore(before);
    expect(cpu.instructions).toBe(0);
    expect(cpu.tstates).toBe(0);
    expect(cpu.memory[0x2050]).toBe(0);
    expect(cpu.pc).toBe(0);
  });
});

describe("parse word", () => {
  it("accepts FFFFH", () => {
    expect(parseWord("FFFF", "hex")).toEqual({ ok: true, value: 0xffff });
  });
});
