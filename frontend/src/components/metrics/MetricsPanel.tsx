import { useStudio } from "../../hooks/useStudio";

function Card({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric-tile">
      <div className="text-[10px] uppercase tracking-[0.12em] text-app-muted">{label}</div>
      <b>{value}</b>
    </div>
  );
}

export function MetricsPanel() {
  const { compileResult, assembleResult, cpu, clockMhz, setClockMhz, execState, breakpoints } = useStudio();
  const stats = compileResult?.stats ?? {};
  const executed = Boolean(cpu && cpu.instructions > 0);
  const simTime = executed ? (cpu!.tstates / (clockMhz * 1e6)) * 1e6 : 0;
  return (
    <div className="space-y-4 overflow-auto p-3">
      <h3 className="text-sm font-semibold">Compilation</h3>
      <div className="grid grid-cols-2 gap-2">
        <Card label="Source lines" value={stats.source_lines ?? 0} />
        <Card label="Tokens" value={stats.token_count ?? 0} />
        <Card label="Asm instructions" value={stats.assembly_instruction_count ?? 0} />
        <Card label="Program bytes" value={assembleResult?.program_size ?? 0} />
        <Card label="Variables" value={stats.variables_allocated ?? 0} />
        <Card label="Labels" value={stats.generated_labels ?? 0} />
        <Card label="LDA / STA" value={`${stats.static_lda ?? 0} / ${stats.static_sta ?? 0}`} />
        <Card label="Jumps" value={stats.static_jumps ?? 0} />
      </div>
      <h3 className="text-sm font-semibold">Runtime (simulator)</h3>
      <p className="text-[10px] text-app-muted">
        {executed ? `State: ${execState}. Time is T-states / clock, not wall-clock.` : "No instructions have been executed yet."}
      </p>
      <label className="block text-xs text-app-muted">
        Clock (MHz)
        <input
          type="number"
          step="0.001"
          min="0.001"
          value={clockMhz}
          onChange={(e) => setClockMhz(Number(e.target.value))}
          className="ml-2 w-24 rounded bg-app-page px-2 py-1 font-mono"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <Card label="Executed" value={cpu?.instructions ?? 0} />
        <Card label="T-states" value={cpu?.tstates ?? 0} />
        <Card label="Est. time µs" value={executed ? simTime.toFixed(3) : "—"} />
        <Card label="Mem R/W" value={`${cpu?.memReads ?? 0}/${cpu?.memWrites ?? 0}`} />
        <Card label="I/O ops" value={cpu?.ioOps ?? 0} />
        <Card label="Bytes changed" value={cpu?.memoryChanged.length ?? 0} />
        <Card label="PC" value={cpu ? cpu.pc.toString(16).toUpperCase().padStart(4, "0") + "H" : "—"} />
        <Card label="State" value={execState} />
        <Card label="Breakpoints" value={breakpoints.size} />
        <Card label="IE" value={cpu?.ie ? "1" : "0"} />
      </div>
    </div>
  );
}
