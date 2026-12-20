import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useStudio } from "../../hooks/useStudio";
import { bits8, deriveVizEvent, hexByte, hexWord, type VizEvent } from "./derive";
import { ArchitectureSchematic2D } from "./fallback/ArchitectureSchematic2D";
import { CpuArchitectureScene, type SceneMode } from "./scene/CpuArchitectureScene";
import { MODULE_NAME, type ModuleId } from "./scene/layout";

const MODES: { id: SceneMode | "schematic"; label: string }[] = [
  { id: "exterior", label: "Exterior" },
  { id: "transparent", label: "Internal" },
  { id: "exploded", label: "Exploded" },
  { id: "flow", label: "Data Flow" },
  { id: "pins", label: "Pins" },
  { id: "schematic", label: "2D" },
];

const TREE: { id: ModuleId; label: string }[] = [
  { id: "A", label: "Accumulator" },
  { id: "B", label: "BC pair" },
  { id: "D", label: "DE pair" },
  { id: "H", label: "HL pair" },
  { id: "ALU", label: "ALU" },
  { id: "FLAGS", label: "Flag register" },
  { id: "PC", label: "Program counter" },
  { id: "SP", label: "Stack pointer" },
  { id: "DECODER", label: "Instruction decoder" },
  { id: "CONTROL", label: "Timing and control" },
  { id: "MEM", label: "Memory interface" },
  { id: "IO", label: "I/O interface" },
  { id: "PACKAGE", label: "Package" },
];

function regValue(id: ModuleId, cpu: ReturnType<typeof useStudio>["cpu"]): string {
  if (!cpu) return "—";
  if (id === "PC") return hexWord(cpu.pc);
  if (id === "SP") return hexWord(cpu.sp);
  if (id === "FLAGS") return `S${cpu.flags.S} Z${cpu.flags.Z} AC${cpu.flags.AC} P${cpu.flags.P} CY${cpu.flags.CY}`;
  if (id === "B") return `${hexByte(cpu.registers.B)} / ${hexByte(cpu.registers.C)}  BC ${hexWord(cpu.registers.BC ?? 0)}`;
  if (id === "D") return `${hexByte(cpu.registers.D)} / ${hexByte(cpu.registers.E)}  DE ${hexWord(cpu.registers.DE ?? 0)}`;
  if (id === "H") return `${hexByte(cpu.registers.H)} / ${hexByte(cpu.registers.L)}  HL ${hexWord(cpu.registers.HL ?? 0)}`;
  if (id === "ALU" || id === "DECODER" || id === "IR" || id === "CONTROL") return cpu.lastInstruction?.mnemonic ?? "idle";
  if (id === "MEM") return cpu.lastWrite ? `${hexWord(cpu.lastWrite[0])} = ${hexByte(cpu.lastWrite[1])}` : "no write recorded";
  if (id === "IO") return cpu.lastIo ? `${cpu.lastIo.dir} ${hexByte(cpu.lastIo.port)} ${hexByte(cpu.lastIo.value)}` : "no I/O recorded";
  if (id === "PACKAGE") return "40-pin educational model";
  return hexByte(cpu.registers[id] ?? 0);
}

export function ArchitectureWorkspace() {
  const studio = useStudio();
  const frame = useRef<HTMLDivElement>(null);
  const previous = useRef<typeof studio.cpu>(null);
  const [mode, setMode] = useState<SceneMode | "schematic">("transparent");
  const [preset, setPreset] = useState("iso");
  const [selected, setSelected] = useState<ModuleId>("A");
  const [focus, setFocus] = useState<ModuleId | null>(null);
  const [animate, setAnimate] = useState(true);
  const [quality, setQuality] = useState<"performance" | "balanced" | "high">("balanced");
  const [navOpen, setNavOpen] = useState(true);
  const [replay, setReplay] = useState(0);
  const [held, setHeld] = useState<VizEvent | null>(null);

  const live = useMemo(() => deriveVizEvent(previous.current, studio.cpu), [studio.cpu]);
  useEffect(() => {
    previous.current = studio.cpu;
    if (live) setHeld(live);
  }, [studio.cpu, live]);

  const shown = held;
  const running = studio.execState === "running";
  const cpu = studio.cpu;
  const a = cpu?.registers.A ?? 0;
  const labels: Record<string, string> = {
    A: hexByte(a),
    B: hexByte(cpu?.registers.B ?? 0),
    C: hexByte(cpu?.registers.C ?? 0),
    D: hexByte(cpu?.registers.D ?? 0),
    E: hexByte(cpu?.registers.E ?? 0),
    H: hexByte(cpu?.registers.H ?? 0),
    L: hexByte(cpu?.registers.L ?? 0),
    PC: hexWord(cpu?.pc ?? 0),
    SP: hexWord(cpu?.sp ?? 0xffff),
    ALU: cpu?.lastInstruction?.mnemonic?.split(" ")[0] ?? "",
    MEM: cpu?.lastWrite ? hexWord(cpu.lastWrite[0]) : "",
  };
  const beforeA = shown?.before.A;
  const sceneMode: SceneMode = mode === "schematic" ? "exterior" : mode === "transparent" ? "internal" : mode;

  return (
    <div ref={frame} className="flex h-full min-h-0 flex-col bg-app-page text-app-text">
      <header className="flex flex-wrap items-center gap-3 border-b border-app-border px-4 py-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-app-muted">Mini8085C / Architecture lab</div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">Intel 8085 microprocessor</h1>
            <span className="rounded-full border border-app-border px-2 py-0.5 text-[11px] uppercase tracking-wider text-app-muted">{studio.execState}</span>
          </div>
        </div>
        <div className="ml-auto flex flex-wrap gap-2 text-xs">
          <Link className="rounded border border-app-border px-2 py-1" to="/">Studio</Link>
          <button className="rounded border border-app-border px-2 py-1" onClick={() => { setPreset("iso"); setFocus(null); }}>Reset view</button>
          <button className="rounded border border-app-border px-2 py-1" onClick={() => frame.current?.requestFullscreen?.()}>Full screen</button>
          <select className="rounded border border-app-border bg-app-panel px-2 py-1" value={quality} onChange={(e) => setQuality(e.target.value as typeof quality)} aria-label="Graphics quality">
            <option value="performance">Performance</option>
            <option value="balanced">Balanced</option>
            <option value="high">High quality</option>
          </select>
        </div>
      </header>
      <div className="flex flex-wrap gap-1 border-b border-app-border px-3 py-2">
        {MODES.map((item) => (
          <button key={item.id} className={`rounded-full px-3 py-1 text-xs ${mode === item.id ? "bg-app-text text-app-page" : "bg-app-panel text-app-muted"}`} onClick={() => setMode(item.id)}>
            {item.label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-app-muted">
          <input type="checkbox" checked={animate} onChange={(e) => setAnimate(e.target.checked)} />
          Animation
        </label>
      </div>
      <div className="flex min-h-0 flex-1">
        {navOpen && (
          <nav className="hidden w-36 shrink-0 flex-col gap-0.5 overflow-auto border-r border-app-border p-2 text-sm md:flex" aria-label="Architecture">
            {TREE.map((item) => (
              <button key={item.id} className={`rounded px-2 py-1 text-left ${selected === item.id ? "bg-[var(--selection-bg)] text-app-text" : "text-app-muted"}`} onClick={() => { setSelected(item.id); setFocus(item.id); if (mode === "exterior" && item.id !== "PACKAGE") setMode("transparent"); }}>
                {item.label}
              </button>
            ))}
          </nav>
        )}
        <button className="w-5 shrink-0 bg-app-elevated text-app-muted" onClick={() => setNavOpen((v) => !v)} title="Toggle navigator">{navOpen ? "‹" : "›"}</button>
        <div className="min-w-0 flex-1 bg-[#f4f1ea]">
          {mode === "schematic" ? <ArchitectureSchematic2D /> : (
            <CpuArchitectureScene
              mode={sceneMode}
              preset={preset}
              focus={focus}
              selected={selected}
              hot={running ? [] : (shown?.highlights ?? cpu?.changedRegs ?? [])}
              labels={labels}
              event={shown}
              replay={replay}
              animate={animate && !running}
              quality={quality}
              onSelect={(id) => { setSelected(id); setFocus(id); }}
            />
          )}
        </div>
        <aside className="hidden w-64 shrink-0 flex-col gap-2 overflow-auto border-l border-app-border bg-app-panel p-3 lg:flex">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-app-muted">Selected component</div>
          <h2 className="text-lg font-semibold">{MODULE_NAME[selected]}</h2>
          <div className="font-mono text-3xl text-app-accent">{selected === "A" ? hexByte(a) : regValue(selected, cpu)}</div>
          {selected === "A" && (
            <>
              <div className="text-sm text-app-muted">Decimal {a}</div>
              <div className="flex gap-1 font-mono text-xs">
                {bits8(a).split("").map((bit, index) => (
                  <button
                    key={index}
                    className={`bit ${bit === "1" ? "is-on" : ""}`}
                    disabled={!studio.canEditCpu}
                    onClick={() => studio.setRegister("A", a ^ (1 << (7 - index)))}
                  >
                    {bit}
                  </button>
                ))}
              </div>
              <div className="text-xs text-app-muted">Previous {shown?.capturedBefore && beforeA !== undefined ? hexByte(beforeA) : "not captured"}</div>
              <button className="text-left text-xs text-app-accent" onClick={() => studio.setCpuControlOpen(true)} disabled={!studio.canEditCpu}>Manual edit</button>
            </>
          )}
          <p className="text-sm leading-6 text-app-muted">{shown?.explanation || "Select a block or step an instruction. Values come from the CPU worker."}</p>
          {cpu?.lastInstruction && (
            <div className="border-t border-app-border pt-3 text-sm">
              <div className="text-[10px] uppercase tracking-[0.16em] text-app-muted">Last instruction</div>
              <div className="mt-1 font-mono text-base">{cpu.lastInstruction.mnemonic}</div>
              <div className="text-app-muted">{cpu.lastInstruction.opcodeHex} · {cpu.lastInstruction.size} byte · {cpu.lastInstruction.tstates} T</div>
              <div className="mt-2 text-xs text-app-muted">PC {shown ? `${hexWord(shown.pcBefore)} → ${hexWord(shown.pcAfter)}` : hexWord(cpu.pc)}{shown?.branch ? ` · branch ${shown.branch}` : ""}</div>
            </div>
          )}
          <Link className="text-xs text-app-accent" to="/memory">Memory explorer</Link>
        </aside>
      </div>
      <section className="flex gap-2 overflow-x-auto border-t border-app-border px-3 py-1.5 text-sm">
        {[
          ["A", hexByte(a)],
          ["BC", hexWord(cpu?.registers.BC ?? 0)],
          ["DE", hexWord(cpu?.registers.DE ?? 0)],
          ["HL", hexWord(cpu?.registers.HL ?? 0)],
          ["PC", hexWord(cpu?.pc ?? 0)],
          ["SP", hexWord(cpu?.sp ?? 0xffff)],
          ["Opcode", cpu?.lastInstruction?.opcodeHex ?? "—"],
        ].map(([label, value]) => (
          <div key={label} className="min-w-[5.5rem] flex-1 rounded border border-app-border bg-app-panel px-2 py-1">
            <div className="text-[10px] uppercase tracking-wider text-app-muted">{label}</div>
            <div className="font-mono text-base">{value}</div>
          </div>
        ))}
      </section>
      <footer className="flex flex-wrap items-center gap-2 border-t border-app-border px-3 py-2">
        <button className="rounded bg-app-text px-3 py-1 text-xs text-app-page disabled:opacity-40" disabled={!studio.canRun} onClick={studio.run}>Run</button>
        <button className="rounded border border-app-border px-3 py-1 text-xs disabled:opacity-40" disabled={!studio.canPause} onClick={studio.pause}>Pause</button>
        <button className="rounded border border-app-border px-3 py-1 text-xs disabled:opacity-40" disabled={!studio.canStep} onClick={studio.step}>Step</button>
        <button className="rounded border border-app-border px-3 py-1 text-xs" onClick={studio.stepBack}>Step back</button>
        <button className="rounded border border-app-border px-3 py-1 text-xs disabled:opacity-40" disabled={!studio.canReset} onClick={studio.reset}>Reset</button>
        <button className="rounded border border-app-border px-3 py-1 text-xs disabled:opacity-40" disabled={!held} onClick={() => setReplay((n) => n + 1)}>Replay</button>
        <select className="rounded border border-app-border bg-app-panel px-2 py-1 text-xs" value={studio.speed} onChange={(e) => studio.setSpeed(e.target.value as typeof studio.speed)} aria-label="Execution speed">
          <option value="slow">Slow</option>
          <option value="normal">Normal</option>
          <option value="fast">Fast</option>
        </select>
        <select className="rounded border border-app-border bg-app-panel px-2 py-1 text-xs" value={preset} onChange={(e) => { setPreset(e.target.value); setFocus(null); }} aria-label="Camera preset">
          {["iso", "top", "front", "side", "rear", "alu", "registers", "memory", "pins"].map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <span className="ml-auto text-[11px] text-app-muted">{cpu?.instructions ?? 0} instructions · {cpu?.tstates ?? 0} T-states · educational model, not pin timing</span>
      </footer>
    </div>
  );
}
