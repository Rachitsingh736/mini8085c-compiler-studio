import { describe, expect, it } from "vitest";
import { analyzeListing, categorizeMnemonic } from "./programAnalysis";

describe("instruction analysis", () => {
  it("classifies common compiler mnemonics", () => {
    expect(categorizeMnemonic("MVI A,05H")).toBe("Data Transfer");
    expect(categorizeMnemonic("ADD B")).toBe("Arithmetic");
    expect(categorizeMnemonic("CMP B")).toBe("Logical");
    expect(categorizeMnemonic("JNC SKIP")).toBe("Branching");
    expect(categorizeMnemonic("OUT 03H")).toBe("I/O");
    expect(categorizeMnemonic("HLT")).toBe("Machine Control");
  });

  it("counts 1/2/3-byte encodings from listing bytes", () => {
    const stat = analyzeListing([
      { address: 0, address_hex: "0000H", bytes: [0x3e, 0x05], bytes_hex: "3E 05", assembly: "MVI A,05H", size: 2, source_line: 1, source_map_line: 1 },
      { address: 2, address_hex: "0002H", bytes: [0x32, 0x50, 0x20], bytes_hex: "32 50 20", assembly: "STA 2050H", size: 3, source_line: 2, source_map_line: 2 },
      { address: 5, address_hex: "0005H", bytes: [0x76], bytes_hex: "76", assembly: "HLT", size: 1, source_line: 3, source_map_line: 3 },
    ]);
    expect(stat?.size1).toBe(1);
    expect(stat?.size2).toBe(1);
    expect(stat?.size3).toBe(1);
    expect(stat?.programBytes).toBe(6);
    expect(stat?.categories["Data Transfer"]).toBe(2);
    expect(stat?.categories["Machine Control"]).toBe(1);
  });
});
