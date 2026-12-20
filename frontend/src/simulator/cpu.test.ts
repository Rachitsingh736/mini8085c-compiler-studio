import { describe, expect, it } from "vitest";
import spec from "@shared/isa-spec.json";
import { Cpu8085 } from "./cpu";
import { lookupOpcode } from "./isa";

function load(bytes: number[], origin = 0) {
  const cpu = new Cpu8085();
  const image: Record<number, number> = {};
  bytes.forEach((b, i) => {
    image[origin + i] = b;
  });
  cpu.load(image, origin);
  return cpu;
}

describe("ISA encodings", () => {
  it("resolves the shared ISA spec through the @shared alias", () => {
    expect(spec.instructions.length).toBeGreaterThan(200);
    expect(lookupOpcode(0x3e)?.size).toBe(2);
  });

  it("maps MVI A, STA, HLT, OUT", () => {
    expect(lookupOpcode(0x3e)?.mnemonic).toBe("MVI A");
    expect(lookupOpcode(0x32)?.mnemonic).toBe("STA");
    expect(lookupOpcode(0x76)?.mnemonic).toBe("HLT");
    expect(lookupOpcode(0xd3)?.mnemonic).toBe("OUT");
  });
});

describe("CPU", () => {
  it("executes MVI STA HLT", () => {
    const cpu = load([0x3e, 0x05, 0x32, 0x50, 0x20, 0x76]);
    cpu.run();
    expect(cpu.a).toBe(5);
    expect(cpu.memory[0x2050]).toBe(5);
    expect(cpu.halted).toBe(true);
  });

  it("drives LED port 03H", () => {
    const cpu = load([0x3e, 0x55, 0xd3, 0x03, 0x76]);
    cpu.run();
    expect(cpu.portsOut.get(3)).toBe(0x55);
  });

  it("CMP does not change A", () => {
    const cpu = load([0x3e, 0x05, 0x06, 0x07, 0xb8, 0x76]); // MVI A,5 MVI B,7 CMP B HLT
    cpu.run();
    expect(cpu.a).toBe(5);
    expect(cpu.cy).toBe(1);
  });

  it("rejects unsupported opcodes", () => {
    const cpu = load([0x08]);
    expect(() => cpu.step()).toThrow(/Unsupported/);
  });
});
