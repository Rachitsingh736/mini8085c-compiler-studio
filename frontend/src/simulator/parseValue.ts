export type Radix = "hex" | "dec" | "bin";

export function parseByte(text: string, radix: Radix): { ok: true; value: number } | { ok: false; error: string } {
  const t = text.trim().replace(/[_ ]/g, "").replace(/H$/i, "");
  if (!t) return { ok: false, error: "Enter a value." };
  let n: number;
  if (radix === "hex") {
    const h = t.replace(/^0x/i, "");
    if (!/^[0-9a-fA-F]{1,2}$/.test(h)) return { ok: false, error: "Hex byte 00–FF." };
    n = parseInt(h, 16);
  } else if (radix === "dec") {
    if (!/^\d+$/.test(t)) return { ok: false, error: "Decimal 0–255." };
    n = Number(t);
  } else {
    if (!/^[01]{1,8}$/.test(t)) return { ok: false, error: "Binary, up to 8 bits." };
    n = parseInt(t, 2);
  }
  if (!Number.isInteger(n) || n < 0 || n > 255) return { ok: false, error: "Byte must be 0–255 (00H–FFH)." };
  return { ok: true, value: n };
}

export function parseWord(text: string, radix: Radix): { ok: true; value: number } | { ok: false; error: string } {
  const t = text.trim().replace(/[_ ]/g, "").replace(/H$/i, "");
  if (!t) return { ok: false, error: "Enter a value." };
  let n: number;
  if (radix === "hex") {
    if (!/^(0x)?[0-9a-fA-F]{1,4}$/i.test(t)) return { ok: false, error: "Hex word 0000–FFFF." };
    n = parseInt(t.replace(/^0x/i, ""), 16);
  } else if (radix === "dec") {
    if (!/^\d+$/.test(t)) return { ok: false, error: "Decimal 0–65535." };
    n = Number(t);
  } else {
    if (!/^[01]{1,16}$/.test(t)) return { ok: false, error: "Binary, up to 16 bits." };
    n = parseInt(t, 2);
  }
  if (!Number.isInteger(n) || n < 0 || n > 65535) return { ok: false, error: "Word must be 0–65535 (0000H–FFFFH)." };
  return { ok: true, value: n };
}

export function canMutateCpu(exec: string): boolean {
  return exec !== "running" && exec !== "compiling";
}
