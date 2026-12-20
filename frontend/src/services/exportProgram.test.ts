import { describe, expect, it } from "vitest";
import { binaryBytes, exportBaseName, imageFromAssemble, intelHex } from "./exportProgram";
import { contrastRatio, THEMES } from "../themes/presets";

describe("export names and machine code", () => {
  it("strips repeated source extensions", () => {
    expect(exportBaseName("addition.mini")).toBe("addition");
    expect(exportBaseName("addition.mini.asm")).toBe("addition");
    expect(exportBaseName("addition.asm")).toBe("addition");
    expect(exportBaseName("untitled.mini")).toBe("untitled");
  });

  it("exports the six-byte ADD sample as raw bytes and Intel HEX", () => {
    const bytes = [0x3e, 0x05, 0x06, 0x03, 0x80, 0x76];
    const bin = binaryBytes(bytes);
    expect(Array.from(bin)).toEqual(bytes);
    expect(bin.byteLength).toBe(6);
    const image = imageFromAssemble({ origin: 0, bytes });
    expect(intelHex(image)).toBe(":060000003E0506038076B8\n:00000001FF\n");
  });
});

describe("theme contrast", () => {
  it("keeps primary text readable on page, panel, editor, and popup surfaces", () => {
    for (const theme of THEMES) {
      for (const surface of [theme.bg, theme.panel, theme.editor, theme.elevated]) {
        expect(contrastRatio(theme.text, surface), `${theme.name} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
