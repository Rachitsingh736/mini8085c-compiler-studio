import { useStudio } from "../../hooks/useStudio";
import { hexAddr } from "./format";

const TABS = ["problems", "compiler", "tokens", "ast", "symbols", "trace", "console"] as const;

export function BottomPanel({ onCollapse }: { onCollapse?: () => void }) {
  const { bottomTab, setBottomTab, diagnostics, compileResult, consoleLog, trace, assembleResult, revealDiagnostic } = useStudio();
  return (
    <div className="flex h-full flex-col border-t border-app-border bg-app-panel">
      <div className="flex gap-1 overflow-x-auto border-b border-app-border px-2 py-1 text-[11px] uppercase tracking-wide">
        {TABS.map((t) => (
          <button
            key={t}
            className={`seg-tab capitalize ${bottomTab === t ? "is-on" : ""}`}
            onClick={() => setBottomTab(t)}
          >
            {t}
            {t === "problems" && diagnostics.length ? ` (${diagnostics.length})` : ""}
          </button>
        ))}
        {onCollapse && (
          <button className="ml-auto shrink-0 text-app-muted" onClick={onCollapse}>Close</button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-2 font-mono text-xs">
        {bottomTab === "problems" &&
          (diagnostics.length ? (
            diagnostics.map((d, i) => (
              <button
                key={i}
                className={`diag-row ${d.severity === "error" ? "text-app-error" : "text-app-warning"}`}
                onClick={() => revealDiagnostic(d)}
              >
                [{d.phase}] {d.line}:{d.column} {d.message}
              </button>
            ))
          ) : (
            <div className="text-app-muted">No diagnostics.</div>
          ))}
        {bottomTab === "compiler" && (
          <pre className="whitespace-pre-wrap text-app-text">{compileResult?.assembly || "Compile to view generated assembly."}</pre>
        )}
        {bottomTab === "tokens" && <pre>{JSON.stringify(compileResult?.tokens ?? [], null, 2)}</pre>}
        {bottomTab === "ast" && <pre>{JSON.stringify(compileResult?.ast ?? null, null, 2)}</pre>}
        {bottomTab === "symbols" && (
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left">Name</th>
                <th className="text-left">Address</th>
              </tr>
            </thead>
            <tbody>
              {(compileResult?.symbols ?? []).map((sym) => (
                <tr key={sym.name}>
                  <td>{sym.name}</td>
                  <td>{sym.address_hex}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {bottomTab === "trace" && <TraceView rows={trace} listing={assembleResult?.listing} />}
        {bottomTab === "console" && consoleLog.map((l, i) => <div key={i}>{l}</div>)}
      </div>
    </div>
  );
}

function TraceView({
  rows,
  listing,
}: {
  rows: { step: number; pc: number; nextPc?: number; opcodeHex: string; mnemonic: string; changedRegs: string[]; changedFlags: string[]; write: [number, number] | null; io: { dir: string; port: number; value: number } | null; tstates: number }[];
  listing?: { address: number; assembly: string }[];
}) {
  if (!rows.length) return <div className="text-app-muted">No execution history yet. Step or Run to record real CPU events.</div>;
  return (
    <table className="w-full text-left">
      <thead className="sticky top-0 bg-app-panel text-app-muted">
        <tr>
          <th>#</th>
          <th>PC</th>
          <th>Next</th>
          <th>Op</th>
          <th>Insn</th>
          <th>Regs</th>
          <th>Flags</th>
          <th>Write</th>
          <th>I/O</th>
          <th>T</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.step} className="border-t border-app-border">
            <td>{r.step}</td>
            <td>{hexAddr(r.pc)}</td>
            <td>{r.nextPc !== undefined ? hexAddr(r.nextPc) : "—"}</td>
            <td>{r.opcodeHex}</td>
            <td>{listing?.find((l) => l.address === r.pc)?.assembly || r.mnemonic}</td>
            <td>{r.changedRegs.join(",") || "—"}</td>
            <td>{r.changedFlags.join(",") || "—"}</td>
            <td>{r.write ? `${hexAddr(r.write[0])}=${r.write[1].toString(16).toUpperCase()}` : "—"}</td>
            <td>{r.io ? `${r.io.dir} ${r.io.port.toString(16).toUpperCase()}H` : "—"}</td>
            <td>{r.tstates}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
