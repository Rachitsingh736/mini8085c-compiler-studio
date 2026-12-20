import { useState } from "react";
import { executeSource } from "../services/api";

const LEFT = `var a, b, c;
a = 5;
b = 3;
c = a + b;
`;

const RIGHT = `var a, b, p;
a = 4;
b = 3;
p = a * b;
`;

type Row = {
  name: string;
  ok: boolean;
  bytes: number;
  insns: number;
  executed: number;
  tstates: number;
  memW: number;
  vars: string;
  error?: string;
};

export function Compare() {
  const [a, setA] = useState(LEFT);
  const [b, setB] = useState(RIGHT);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const [ra, rb] = await Promise.all([executeSource(a), executeSource(b)]);
      setRows([summarize("Program A", ra), summarize("Program B", rb)]);
    } catch (e) {
      setErr(String(e));
      setRows(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 overflow-auto p-6">
        <h1 className="text-2xl font-semibold text-app-accent">Compare two Mini8085C programs</h1>
        <p className="text-sm text-app-muted">
          Both programs are compiled and executed on the Python reference CPU. Numbers are measured, not estimated.
          A smaller listing is not always faster: loops execute the same bytes many times. Comparison is valid only for these sources and inputs.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <textarea className="min-h-40 rounded-lg border border-app-border bg-app-editor p-3 font-mono text-sm" value={a} onChange={(e) => setA(e.target.value)} />
          <textarea className="min-h-40 rounded-lg border border-app-border bg-app-editor p-3 font-mono text-sm" value={b} onChange={(e) => setB(e.target.value)} />
        </div>
        <button className="self-start rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40" onClick={() => void run()} disabled={busy}>
          {busy ? "Measuring…" : "Compile and execute both"}
        </button>
        {err && <p className="text-sm text-app-error">{err}</p>}
        {rows && (
          <table className="w-full text-left text-sm">
            <thead className="text-app-muted">
              <tr>
                <th>Program</th>
                <th>Bytes</th>
                <th>Static insns</th>
                <th>Executed</th>
                <th>T-states</th>
                <th>Mem writes</th>
                <th>Variables</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-app-border">
                  <td>{r.name}{r.ok ? "" : " (failed)"}</td>
                  <td className="font-mono">{r.ok ? r.bytes : r.error}</td>
                  <td className="font-mono">{r.ok ? r.insns : "—"}</td>
                  <td className="font-mono">{r.ok ? r.executed : "—"}</td>
                  <td className="font-mono">{r.ok ? r.tstates : "—"}</td>
                  <td className="font-mono">{r.ok ? r.memW : "—"}</td>
                  <td className="font-mono text-xs">{r.vars}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {rows?.every((r) => r.ok) && rows.length === 2 && (
          <p className="text-sm text-app-muted">
            {rows[0].tstates === rows[1].tstates
              ? "Both executions used the same T-state count for these inputs."
              : `${rows[0].tstates < rows[1].tstates ? "Program A" : "Program B"} used fewer T-states on this run (${Math.min(rows[0].tstates, rows[1].tstates)} vs ${Math.max(rows[0].tstates, rows[1].tstates)}).`}
            {" "}
            {rows[0].bytes === rows[1].bytes
              ? "Program images are the same size."
              : `${rows[0].bytes < rows[1].bytes ? "Program A" : "Program B"} is smaller in bytes.`}
          </p>
        )}
      </div>
    </div>
  );
}

function summarize(name: string, data: Record<string, unknown>): Row {
  if (!data.success) {
    return { name, ok: false, bytes: 0, insns: 0, executed: 0, tstates: 0, memW: 0, vars: "", error: String((data as { error?: string }).error ?? "compile/execute failed") };
  }
  const compile = data.compile as { assemble?: { program_size?: number; listing?: unknown[] }; stats?: { assembly_instruction_count?: number } };
  const cpu = data.cpu as { instructions?: number; tstates?: number; mem_writes?: number };
  const vars = data.variables_cpu as Record<string, number>;
  return {
    name,
    ok: true,
    bytes: compile.assemble?.program_size ?? 0,
    insns: compile.stats?.assembly_instruction_count ?? (compile.assemble?.listing?.length ?? 0),
    executed: cpu.instructions ?? 0,
    tstates: cpu.tstates ?? 0,
    memW: cpu.mem_writes ?? 0,
    vars: Object.entries(vars || {})
      .map(([k, v]) => `${k}=${v.toString(16).toUpperCase()}H`)
      .join(", "),
  };
}
