import { useStudio } from "../../hooks/useStudio";
import { hexAddr } from "../layout/format";

export function DebuggerPanel() {
  const { cpu, explanation, assembleResult } = useStudio();
  const inst = cpu?.lastInstruction;
  const listing = assembleResult?.listing.find((r) => inst && r.address === inst.address);
  return (
    <div className="border-t border-app-border px-3 py-3 text-xs text-app-text">
      <h2 className="mb-2 font-semibold uppercase tracking-wider text-app-muted">Debugger</h2>
      <div className="rounded-lg border border-app-border bg-app-elevated p-2 font-mono">
        <div>PC {cpu ? hexAddr(cpu.pc) : "—"}</div>
        <div>Last {inst ? `${hexAddr(inst.address)} ${inst.opcodeHex} ${inst.mnemonic}` : "—"}</div>
        <div>Src {listing?.source_map_line ?? "—"}</div>
        <div>T-states {inst ? inst.tstates : "—"} · total {cpu?.tstates ?? 0}</div>
      </div>
      <p className="mt-2 leading-relaxed text-app-muted">{explanation || "Step or run to generate explanations from actual before/after CPU state."}</p>
    </div>
  );
}
