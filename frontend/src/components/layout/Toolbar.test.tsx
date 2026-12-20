import { describe, expect, it } from "vitest";
import { fmt } from "./format";

describe("format", () => {
  it("formats hex registers", () => {
    expect(fmt(5, 8, "hex")).toBe("0x05");
    expect(fmt(0x2050, 16, "hex")).toBe("0x2050");
  });
});
