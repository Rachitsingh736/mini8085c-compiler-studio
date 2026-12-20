import { useEffect, useRef, useState } from "react";
import { useStudio } from "../../hooks/useStudio";
import { hexAddr } from "../layout/format";

export function MemoryPanel() {
  const { cpu, requestMemory, memorySlice, pokeData, execState, assembleResult, compileResult, pokeCode, setPokeCode, toggleWatch, watches } = useStudio();
  const [addr, setAddr] = useState("2050");
  const [draft, setDraft] = useState<{ index: number; value: string } | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const cancelEdit = useRef(false);
  const start = parseInt(addr.replace(/H$/i, ""), 16);
  const base = Number.isFinite(start) ? start & 0xffff : 0x2050;
  const paused = execState !== "running";
  const program = new Set(
    assembleResult?.success
      ? assembleResult.listing.flatMap((row) => row.bytes.map((_, i) => row.address + i))
      : [],
  );

  useEffect(() => {
    requestMemory(base, 256);
  }, [base, cpu?.instructions, requestMemory]);

  const bytes = memorySlice?.start === base ? memorySlice.bytes : [];

  const commit = (offset: number, text: string) => {
    if (cancelEdit.current) {
      cancelEdit.current = false;
      setDraft(null);
      setEditError(null);
      return;
    }
    const a = (base + offset) & 0xffff;
    const locked = program.has(a) && !pokeCode;
    if (locked) {
      setEditError("Program byte is locked. Enable edit code to override.");
      setDraft(null);
      return;
    }
    const v = parseInt(text.trim(), 16);
    if (!Number.isInteger(v) || v < 0 || v > 255 || text.trim().length === 0) {
      setEditError("Enter a hex byte 00–FF. The cell was not changed.");
      setDraft(null);
      return;
    }
    if (program.has(a) && pokeCode && !window.confirm(`Overwrite program byte at ${a.toString(16).toUpperCase()}H?`)) {
      setDraft(null);
      return;
    }
    pokeData(a, v);
    setDraft(null);
    setEditError(null);
  };

  return (
    <div className="flex h-full flex-col p-3 text-app-text">
      <div className="mb-2 flex flex-wrap gap-2 text-xs">
        <input
          value={addr}
          onChange={(e) => setAddr(e.target.value)}
          className="w-24 rounded border border-app-border bg-app-page px-2 py-1 font-mono"
          placeholder="2050"
        />
        <button className="rounded bg-app-elevated px-2" onClick={() => setAddr("0000")}>Code</button>
        <button className="rounded bg-app-elevated px-2" onClick={() => setAddr("2050")}>2050H</button>
        <button className="rounded bg-app-elevated px-2" onClick={() => setAddr("2058")}>Temps</button>
        <button className="rounded bg-app-elevated px-2" onClick={() => cpu && setAddr(cpu.sp.toString(16))}>SP</button>
        <button className="rounded bg-app-elevated px-2" onClick={() => cpu && setAddr(cpu.pc.toString(16))}>PC</button>
        {(compileResult?.symbols ?? []).map((sym) => (
          <button key={sym.name} className="rounded bg-app-elevated px-2" onClick={() => setAddr(sym.address.toString(16))}>
            {sym.name}
          </button>
        ))}
        <label className="flex items-center gap-1 text-app-muted">
          <input type="checkbox" checked={pokeCode} onChange={(e) => setPokeCode(e.target.checked)} />
          edit code
        </label>
        <button
          className="rounded bg-app-elevated px-2"
          onClick={() => Number.isFinite(base) && toggleWatch(base)}
        >
          {watches.has(base) ? "unwatch" : "watch"} {base.toString(16).toUpperCase()}H
        </button>
      </div>
      <p className="mb-2 text-[10px] text-app-muted">
        16-bit addresses, 8-bit cells, 16 bytes per row. Enter commits, Escape cancels. Program bytes stay locked unless “edit code” is on.
        {editError ? ` ${editError}` : ""}
      </p>
      <div className="flex-1 overflow-auto font-mono text-[11px]">
        <div className="mb-1 flex gap-2 text-app-muted">
          <span className="w-16">Addr</span>
          <span>00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F</span>
          <span>ASCII</span>
        </div>
        {Array.from({ length: Math.ceil(bytes.length / 16) }, (_, row) => {
          const rowBase = base + row * 16;
          const slice = bytes.slice(row * 16, row * 16 + 16);
          const ascii = slice.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ".")).join("");
          return (
            <div key={rowBase} className="flex gap-2">
              <span className="w-16 text-app-accent">{hexAddr(rowBase)}</span>
              <div className="flex gap-1">
                {slice.map((b, i) => {
                  const a = rowBase + i;
                  const changed = cpu?.memoryChanged.includes(a);
                  const locked = program.has(a) && !pokeCode;
                  const editing = draft?.index === a;
                  return (
                    <input
                      key={a}
                      className={`mem-cell w-6 bg-transparent text-center ${changed ? "is-changed text-app-warning" : ""} ${locked ? "opacity-60" : ""}`}
                      value={editing ? draft.value : b.toString(16).toUpperCase().padStart(2, "0")}
                      disabled={!paused || locked}
                      onFocus={() => setDraft({ index: a, value: b.toString(16).toUpperCase().padStart(2, "0") })}
                      onChange={(e) => setDraft({ index: a, value: e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 2) })}
                      onBlur={(e) => commit(row * 16 + i, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        if (e.key === "Escape") {
                          cancelEdit.current = true;
                          setDraft(null);
                          setEditError(null);
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                    />
                  );
                })}
              </div>
              <span className="text-app-muted">{ascii}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
