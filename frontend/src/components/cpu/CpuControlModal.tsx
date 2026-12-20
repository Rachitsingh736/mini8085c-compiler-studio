import { useState } from "react";
import { useStudio } from "../../hooks/useStudio";
import { parseByte, parseWord } from "../../simulator/parseValue";

const REGS8 = ["A", "B", "C", "D", "E", "H", "L"] as const;
const PAIRS = ["BC", "DE", "HL", "PC", "SP"] as const;
const OVERLAP: Record<string, string[]> = { BC: ["B", "C"], DE: ["D", "E"], HL: ["H", "L"] };

export function CpuControlModal() {
  const s = useStudio();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [errs, setErrs] = useState<string[]>([]);
  if (!s.cpuControlOpen) return null;

  const apply = () => {
    const errors: string[] = [];
    const updates: Record<string, number> = {};
    for (const r of [...REGS8, ...PAIRS]) {
      const text = draft[r];
      if (text === undefined || text.trim() === "") continue;
      const parsed = r.length === 1 ? parseByte(text, s.radix) : parseWord(text, s.radix);
      if (!parsed.ok) errors.push(`${r}: ${parsed.error}`);
      else updates[r] = parsed.value;
    }
    for (const [pair, parts] of Object.entries(OVERLAP)) {
      if (updates[pair] !== undefined && parts.some((p) => updates[p] !== undefined)) {
        errors.push(`${pair} conflicts with ${parts.filter((p) => updates[p] !== undefined).join(" and ")}. Edit the pair or the bytes, not both.`);
      }
    }
    if (errors.length) {
      setErrs(errors);
      return;
    }
    if (Object.keys(updates).length) s.setRegisters(updates);
    setErrs([]);
    s.setCpuControlOpen(false);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-xl border border-app-border bg-app-elevated p-4 text-app-text shadow-xl">
        <h2 className="text-lg font-semibold text-app-accent">CPU Register Control Center</h2>
        <p className="mt-1 text-xs text-app-muted">All fields are checked first. Nothing is written if any value is invalid or a pair overlaps its bytes.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          {[...REGS8, ...PAIRS].map((r) => (
            <label key={r} className="flex items-center justify-between gap-2">
              <span className="font-mono text-app-muted">{r}</span>
              <input
                className="w-28 rounded bg-app-page px-2 py-1 font-mono"
                placeholder={r.length <= 1 ? "00" : "0000"}
                value={draft[r] ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, [r]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        {errs.map((e) => (
          <p key={e} className="mt-2 text-sm text-app-error">{e}</p>
        ))}
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <button className="rounded bg-sky-500 px-3 py-1.5 text-slate-950" onClick={apply} disabled={!s.canEditCpu}>
            Apply
          </button>
          <button className="rounded bg-app-panel px-3 py-1.5" onClick={() => s.setCpuControlOpen(false)}>
            Cancel
          </button>
          <button className="rounded bg-app-panel px-3 py-1.5" onClick={() => s.setRegisters({ A: 0, B: 0, C: 0, D: 0, E: 0, H: 0, L: 0, PC: 0 })}>
            All zero
          </button>
          <button className="rounded bg-app-panel px-3 py-1.5" onClick={() => s.reset()}>
            Restore loaded image
          </button>
        </div>
      </div>
    </div>
  );
}
