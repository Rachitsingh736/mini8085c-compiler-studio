import { analyzeListing } from "../../analysis/programAnalysis";
import { useStudio } from "../../hooks/useStudio";

export function AnalysisPanel() {
  const { assembleResult, cpu, clockMhz, execState } = useStudio();
  const stat = analyzeListing(assembleResult?.success ? assembleResult.listing : undefined);
  const executed = Boolean(cpu && cpu.instructions > 0);
  const simUs = executed ? (cpu!.tstates / (clockMhz * 1e6)) * 1e6 : 0;

  if (!stat) {
    return <p className="p-3 text-sm text-app-muted">Compile or assemble a program to measure static instruction mix. Runtime numbers appear after Load and Run.</p>;
  }

  return (
    <div className="space-y-4 p-3 text-sm">
      <h3 className="font-semibold text-app-accent">Static (assembled image)</h3>
      <p className="text-[11px] text-app-muted">Counts come from the assembler listing, not from source-line estimates.</p>
      <dl className="grid grid-cols-2 gap-2 font-mono text-xs">
        <div>Instructions <strong className="float-right">{stat.instructionCount}</strong></div>
        <div>Bytes <strong className="float-right">{stat.programBytes}</strong></div>
        <div>1-byte <strong className="float-right">{stat.size1}</strong></div>
        <div>2-byte <strong className="float-right">{stat.size2}</strong></div>
        <div>3-byte <strong className="float-right">{stat.size3}</strong></div>
        <div>Memory ops <strong className="float-right">{stat.memoryOps}</strong></div>
        <div>Uncond. jumps <strong className="float-right">{stat.unconditionalJumps}</strong></div>
        <div>Cond. jumps <strong className="float-right">{stat.conditionalJumps}</strong></div>
      </dl>
      <h4 className="text-xs uppercase text-app-muted">Categories</h4>
      <ul className="text-xs">
        {Object.entries(stat.categories)
          .filter(([, n]) => n)
          .map(([k, n]) => (
            <li key={k} className="flex justify-between">
              <span>{k}</span>
              <span className="font-mono">{n}</span>
            </li>
          ))}
      </ul>
      <h4 className="text-xs uppercase text-app-muted">Register mentions in listing</h4>
      <p className="font-mono text-xs">
        {Object.entries(stat.registers)
          .map(([r, n]) => `${r}:${n}`)
          .join("  ") || "—"}
      </p>
      <h3 className="font-semibold text-app-success">Runtime (this execution)</h3>
      {executed ? (
        <dl className="grid grid-cols-2 gap-2 font-mono text-xs">
          <div>Executed <strong className="float-right">{cpu!.instructions}</strong></div>
          <div>T-states <strong className="float-right">{cpu!.tstates}</strong></div>
          <div>Est. µs @ {clockMhz} MHz <strong className="float-right">{simUs.toFixed(3)}</strong></div>
          <div>Mem R/W <strong className="float-right">{cpu!.memReads}/{cpu!.memWrites}</strong></div>
          <div>I/O <strong className="float-right">{cpu!.ioOps}</strong></div>
          <div>State <strong className="float-right">{execState}</strong></div>
        </dl>
      ) : (
        <p className="text-xs text-app-muted">Load and Run to fill dynamic counts. Static size is not the same as executed steps (loops repeat).</p>
      )}
    </div>
  );
}
