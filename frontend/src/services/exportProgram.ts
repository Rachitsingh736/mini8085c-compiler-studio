/** File stem for downloads. Strips one trailing source or export extension, repeatedly. */
export function exportBaseName(filename: string): string {
  let name = filename.trim() || "program";
  let prev = "";
  while (name !== prev) {
    prev = name;
    name = name.replace(/\.(mini|asm|bin|hex|txt)$/i, "");
  }
  return name || "program";
}

export function intelHex(image: Record<number, number>): string {
  const addrs = Object.keys(image)
    .map(Number)
    .filter((n) => Number.isInteger(n))
    .sort((a, b) => a - b);
  if (!addrs.length) return ":00000001FF\n";
  const lines: string[] = [];
  let i = 0;
  while (i < addrs.length) {
    const start = addrs[i];
    const chunk = [image[start] & 0xff];
    i += 1;
    while (i < addrs.length && addrs[i] === start + chunk.length && chunk.length < 16) {
      chunk.push(image[addrs[i]] & 0xff);
      i += 1;
    }
    const record = [chunk.length, (start >> 8) & 0xff, start & 0xff, 0x00, ...chunk];
    const checksum = (~record.reduce((sum, byte) => sum + byte, 0) + 1) & 0xff;
    lines.push(":" + [...record, checksum].map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(""));
  }
  lines.push(":00000001FF");
  return lines.join("\n") + "\n";
}

export function imageFromAssemble(result: {
  origin: number;
  bytes: number[];
  image?: Record<string, number>;
}): Record<number, number> {
  const image: Record<number, number> = {};
  if (result.image && Object.keys(result.image).length) {
    for (const [key, value] of Object.entries(result.image)) image[Number(key)] = value & 0xff;
    return image;
  }
  result.bytes.forEach((byte, index) => {
    image[(result.origin + index) & 0xffff] = byte & 0xff;
  });
  return image;
}

/** Raw machine bytes. The assembler image is contiguous from origin; internal gaps are already 00H. */
export function binaryBytes(bytes: number[]): Uint8Array {
  return Uint8Array.from(bytes.map((b) => b & 0xff));
}
