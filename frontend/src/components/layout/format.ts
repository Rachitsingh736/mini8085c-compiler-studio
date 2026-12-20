import type { Radix } from "../../types/studio";

export function fmt(value: number, bits: 8 | 16, radix: Radix): string {
  if (radix === "dec") return String(value);
  if (radix === "bin") return value.toString(2).padStart(bits, "0") + "b";
  return "0x" + value.toString(16).toUpperCase().padStart(bits / 4, "0");
}

export function hexAddr(n: number): string {
  return n.toString(16).toUpperCase().padStart(4, "0") + "H";
}
