import { useRef, useState } from "react";
import { useStudio } from "../../hooks/useStudio";
import { parseByte, parseWord } from "../../simulator/parseValue";
import { fmt } from "../layout/format";

const ROWS: { key: string; label: string; bits: 8 | 16; tip: string; kids?: { key: string; bits: 8 | 16; tip: string }[] }[] = [
  { key: "APSW", label: "A/PSW", bits: 16, tip: "Accumulator in the high byte, processor status word in the low byte.", kids: [
    { key: "A", bits: 8, tip: "8-bit accumulator." },
  ]},
  { key: "BC", label: "BC", bits: 16, tip: "Register pair B and C.", kids: [
    { key: "B", bits: 8, tip: "Register B." },
    { key: "C", bits: 8, tip: "Register C." },
  ]},
  { key: "DE", label: "DE", bits: 16, tip: "Register pair D and E.", kids: [
    { key: "D", bits: 8, tip: "Register D." },
    { key: "E", bits: 8, tip: "Register E." },
  ]},
  { key: "HL", label: "HL", bits: 16, tip: "Register pair H and L.", kids: [
    { key: "H", bits: 8, tip: "Register H." },
    { key: "L", bits: 8, tip: "Register L." },
  ]},
  { key: "SP", label: "SP", bits: 16, tip: "16-bit stack pointer. Editing SP does not rewrite stack memory." },
  { key: "PC", label: "PC", bits: 16, tip: "16-bit program counter. Next fetch uses this address." },
];

function Editable({
  name,
  bits,
  value,
  radix,
  disabled,
  onCommit,
}: {
  name: string;
  bits: 8 | 16;
  value: number;
  radix: "hex" | "dec" | "bin";
  disabled: boolean;
  onCommit: (n: number) => void;
}) {
  const [edit, setEdit] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const cancel = useRef(false);
  const shown = fmt(value, bits, radix);
  return (
    <span className="flex min-w-0 flex-col items-end">
      <input
        className="w-[7.5rem] rounded bg-transparent text-right font-mono outline-none disabled:opacity-40"
        disabled={disabled}
        value={edit ?? shown}
        title={disabled ? "Pause the CPU to edit" : `Edit ${name}`}
        aria-invalid={Boolean(err)}
        onFocus={() => {
          setEdit(shown.replace(/^0x/i, "").replace(/b$/i, ""));
          setErr(null);
        }}
        onChange={(e) => {
          setEdit(e.target.value);
          setErr(null);
        }}
        onBlur={() => {
          if (cancel.current) {
            cancel.current = false;
            setEdit(null);
            setErr(null);
            return;
          }
          if (edit === null) return;
          const parsed = bits === 8 ? parseByte(edit, radix) : parseWord(edit, radix);
          if (!parsed.ok) {
            setErr(parsed.error);
            return;
          }
          onCommit(parsed.value);
          setEdit(null);
          setErr(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            cancel.current = true;
            setEdit(null);
            setErr(null);
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
      {err && <span className="mt-0.5 max-w-[11rem] text-left text-[10px] leading-snug text-app-error">{err}</span>}
    </span>
  );
}

export function RegistersPanel() {
  const { cpu, radix, setRadix, setRegister, canEditCpu, setCpuControlOpen } = useStudio();
  const [open, setOpen] = useState<Record<string, boolean>>({ APSW: true, BC: true, DE: true, HL: true });
  const regs = cpu?.registers;
  const a = regs?.A ?? 0;
  const pairs = ROWS.filter((row) => row.key === "BC" || row.key === "DE" || row.key === "HL");
  const control = ROWS.filter((row) => row.key === "SP" || row.key === "PC" || row.key === "APSW");
  const renderRow = (row: (typeof ROWS)[number]) => {
    const changed = cpu?.changedRegs.includes(row.key) || row.kids?.some((k) => cpu?.changedRegs.includes(k.key));
    return (
      <div key={row.key}>
        <div title={row.tip} className={`reg-module flex items-center justify-between gap-2 px-2 py-1 font-mono text-sm text-app-text ${changed ? "is-hot" : ""}`}>
          <button className="text-app-muted" onClick={() => row.kids && setOpen((v) => ({ ...v, [row.key]: !v[row.key] }))}>{row.label}</button>
          <Editable name={row.key} bits={row.bits} value={regs?.[row.key] ?? 0} radix={radix} disabled={!canEditCpu} onCommit={(n) => setRegister(row.key === "APSW" ? "PSW" : row.key, n)} />
        </div>
        {open[row.key] && row.kids && (
          <div className="ml-3 border-l border-app-border pl-2">
            {row.kids.map((k) => (
              <div key={k.key} title={k.tip} className="flex justify-between font-mono text-xs text-app-muted">
                <span>{k.key}</span>
                <Editable name={k.key} bits={k.bits} value={regs?.[k.key] ?? 0} radix={radix} disabled={!canEditCpu} onCommit={(n) => setRegister(k.key, n)} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };
  return (
    <section className="px-3 py-3">
      <div className="mb-3 border border-app-border bg-app-page p-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-app-muted">Accumulator</h2>
          <span className="font-mono text-3xl tracking-tight text-app-text">{fmt(a, 8, radix)}</span>
        </div>
        <div className="mt-2 flex justify-between gap-1" aria-label="Accumulator bits">
          {Array.from({ length: 8 }, (_, i) => {
            const bit = 7 - i;
            const on = ((a >> bit) & 1) === 1;
            return (
              <button key={bit} type="button" className={`bit ${on ? "is-on" : ""}`} disabled={!canEditCpu} title={`Bit ${bit}`} onClick={() => setRegister("A", a ^ (1 << bit))}>
                {on ? 1 : 0}
              </button>
            );
          })}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[9px] text-app-muted">
          <span>7</span><span>0</span>
        </div>
      </div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-app-muted">Register pairs</h2>
        <div className="flex gap-1">
          {(["hex", "dec", "bin"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRadix(r)}
              className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${radix === r ? "bg-[var(--selection-bg)] text-app-text" : "text-app-muted"}`}
            >
              {r}
            </button>
          ))}
          <button className="rounded px-1.5 py-0.5 text-[10px] text-app-accent" onClick={() => setCpuControlOpen(true)}>
            Edit
          </button>
        </div>
      </div>
      <div className="space-y-2">{pairs.map(renderRow)}</div>
      <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-app-muted">PC, SP, PSW</h2>
      <div className="space-y-1">{control.map(renderRow)}</div>
    </section>
  );
}
