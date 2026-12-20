import { useStudio } from "../../hooks/useStudio";

/** Conceptual 2D architecture view. A WebGL scene can wrap this later; values always come from the worker CPU. */
export function CpuScene() {
  const { cpu, explanation } = useStudio();
  const a = cpu?.registers.A ?? 0;
  const b = cpu?.registers.B ?? 0;
  const changed = new Set(cpu?.changedRegs ?? []);
  const box = (id: string, label: string, extra?: string) => (
    <div className={`rounded-lg border px-3 py-2 ${changed.has(id) ? "border-amber-400 bg-amber-400/10" : "border-app-border bg-app-elevated"}`}>
      <div className="text-[10px] uppercase text-app-muted">{label}</div>
      <div className="font-mono text-lg">{extra}</div>
    </div>
  );
  return (
    <div className="space-y-3 p-3">
      <p className="text-xs text-app-muted">
        Conceptual 8085 organization. Not a die photo. Highlights follow the last executed instruction from the simulator.
      </p>
      <div className="grid grid-cols-2 gap-2 text-sm">
        {box("A", "Accumulator", a.toString(16).toUpperCase().padStart(2, "0") + "H")}
        {box("B", "B", b.toString(16).toUpperCase().padStart(2, "0") + "H")}
        {box("PC", "Program Counter", (cpu?.pc ?? 0).toString(16).toUpperCase().padStart(4, "0") + "H")}
        {box("SP", "Stack Pointer", (cpu?.sp ?? 0xffff).toString(16).toUpperCase().padStart(4, "0") + "H")}
        {box("ALU", "ALU", cpu?.lastInstruction?.mnemonic ?? "idle")}
        {box("PSW", "Flags", `S${cpu?.flags.S ?? 0} Z${cpu?.flags.Z ?? 0} CY${cpu?.flags.CY ?? 0}`)}
      </div>
      <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 text-xs leading-relaxed text-app-muted">
        {explanation || "Step an instruction to drive this view from real CPU events."}
      </div>
    </div>
  );
}
