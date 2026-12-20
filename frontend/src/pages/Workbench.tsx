import { useEffect, useState } from "react";
import { DebuggerPanel } from "../components/debugger/DebuggerPanel";
import { EditorPane } from "../components/editor/EditorPane";
import { FlagsPanel } from "../components/flags/FlagsPanel";
import { InterruptPanel } from "../components/interrupts/InterruptPanel";
import { IoPanel } from "../components/io/IoPanel";
import { BottomPanel } from "../components/layout/BottomPanel";
import { Toolbar } from "../components/layout/Toolbar";
import { Splitter } from "../components/layout/Splitter";
import { LedArray } from "../components/led-array/LedArray";
import { MachineCodePanel } from "../components/machine-code/MachineCodePanel";
import { MemoryPanel } from "../components/memory/MemoryPanel";
import { AnalysisPanel } from "../components/analysis/AnalysisPanel";
import { MetricsPanel } from "../components/metrics/MetricsPanel";
import { CpuControlModal } from "../components/cpu/CpuControlModal";
import { ArchitectureSchematic2D } from "../components/architecture/fallback/ArchitectureSchematic2D";
import { RegistersPanel } from "../components/cpu/RegistersPanel";
import { StackPanel } from "../components/cpu/StackPanel";
import { useStudio } from "../hooks/useStudio";

const RIGHT = [
  { id: "machine", label: "Machine Code", short: "Code" },
  { id: "led", label: "LED Array", short: "LED" },
  { id: "metrics", label: "Metrics", short: "Time" },
  { id: "memory", label: "Memory", short: "RAM" },
  { id: "io", label: "I/O Ports", short: "I/O" },
  { id: "analysis", label: "Analysis", short: "Stats" },
  { id: "stack", label: "Stack", short: "Stack" },
  { id: "cpu3d", label: "Architecture", short: "3D" },
];

export function Workbench({ mode }: { mode?: "playground" }) {
  const s = useStudio();
  const [dockOpen, setDockOpen] = useState(false);

  const setEditorMode = s.setEditorMode;
  useEffect(() => {
    setEditorMode(mode === "playground" ? "playground" : "mini");
  }, [mode, setEditorMode]);

  useEffect(() => {
    if (s.diagnostics.length > 0) setDockOpen(true);
  }, [s.diagnostics.length]);

  useEffect(() => {
    const apply = () => {
      if (window.innerWidth < 1000) {
        s.setLeftOpen(false);
        s.setRightOpen(false);
      }
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leftW = s.leftOpen ? Math.max(220, Math.min(420, s.layout.left)) : 0;
  const rightW = s.rightOpen ? Math.max(280, Math.min(560, s.layout.right)) : 0;

  return (
    <div className="wb-shell flex h-full flex-col text-app-text">
      <Toolbar />
      <CpuControlModal />
      {s.loadError && s.health !== "connected" && (
        <div className="border-b border-app-error/40 bg-red-500/10 px-3 py-2 text-sm text-app-error">
          {s.loadError}{" "}
          <button className="underline" onClick={s.retryHealth}>
            Retry backend
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        {s.leftOpen && (
          <aside data-cpu-inspector className="shrink-0 overflow-y-auto border-r border-app-border bg-app-panel" style={{ width: leftW }}>
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-app-border bg-app-panel px-3 py-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-app-muted">Live CPU</div>
                <div className="text-sm font-medium">Inspector</div>
              </div>
              <span className={`status-pill ${s.execState === "running" ? "live" : ""}`}><i />{s.execState}</span>
            </div>
            <RegistersPanel />
            <FlagsPanel />
            <DebuggerPanel />
            <InterruptPanel />
          </aside>
        )}
        {s.leftOpen && (
          <Splitter
            onDrag={(d) => s.setLayout({ left: Math.max(220, s.layout.left + d) })}
          />
        )}
        <button
          className="w-4 shrink-0 bg-app-elevated text-app-muted"
          onClick={() => s.setLeftOpen(!s.leftOpen)}
          title="Toggle CPU panel"
        >
          ‹
        </button>
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1">
            <EditorPane />
          </div>
          <Splitter vertical onDrag={(d) => { setDockOpen(true); s.setLayout({ bottom: Math.max(100, s.layout.bottom - d) }); }} />
          <div style={{ height: dockOpen ? Math.max(110, s.layout.bottom) : 34 }}>
            {dockOpen ? (
              <BottomPanel onCollapse={() => setDockOpen(false)} />
            ) : (
              <button className="flex h-full w-full items-center px-3 text-left text-[11px] uppercase tracking-[0.14em] text-app-muted" onClick={() => setDockOpen(true)}>
                Diagnostics closed · open
              </button>
            )}
          </div>
        </main>
        <button
          className="w-4 shrink-0 bg-app-elevated text-app-muted"
          onClick={() => s.setRightOpen(!s.rightOpen)}
          title="Toggle inspector"
        >
          ›
        </button>
        {s.rightOpen && (
          <Splitter onDrag={(d) => s.setLayout({ right: Math.max(280, s.layout.right - d) })} />
        )}
        {s.rightOpen && (
          <aside className="flex min-w-0 shrink-0 border-l border-app-border bg-app-panel" style={{ width: rightW }}>
            <nav className="flex w-14 shrink-0 flex-col gap-1 border-r border-app-border py-2" aria-label="Output inspector">
              {RIGHT.map((t) => (
                <button
                  key={t.id}
                  title={t.label}
                  className={`px-1 py-1.5 text-[10px] ${s.rightTab === t.id ? "bg-[var(--selection-bg)] text-app-text" : "text-app-muted"}`}
                  onClick={() => s.setRightTab(t.id)}
                >
                  {t.short}
                </button>
              ))}
            </nav>
            <div className="min-w-0 flex-1 overflow-auto">
              {s.rightTab === "machine" && <MachineCodePanel />}
              {s.rightTab === "led" && <LedArray />}
              {s.rightTab === "metrics" && <MetricsPanel />}
              {s.rightTab === "memory" && <MemoryPanel />}
              {s.rightTab === "io" && <IoPanel />}
              {s.rightTab === "analysis" && <AnalysisPanel />}
              {s.rightTab === "stack" && <StackPanel />}
              {s.rightTab === "cpu3d" && <ArchitectureSchematic2D />}
            </div>
          </aside>
        )}
      </div>
      <footer className="flex h-7 flex-wrap items-center justify-between gap-2 border-t border-app-border bg-app-elevated px-3 font-mono text-[10px] text-app-muted">
        <span>
          {s.filename}
          {s.dirty ? " •" : ""} · Ln {s.cursor.line}, Col {s.cursor.column} · PC{" "}
          {s.cpu ? s.cpu.pc.toString(16).toUpperCase().padStart(4, "0") : "0000"}H · T {s.cpu?.tstates ?? 0}
        </span>
        <span>
          Mini8085C · supported-instruction 8085 simulator
          <button className="ml-3 underline" onClick={s.resetLayout}>
            Reset layout
          </button>
        </span>
      </footer>
      {s.toast && (
        <div className="studio-toast pointer-events-none fixed bottom-8 right-6 rounded-lg px-3 py-2 text-sm">
          {s.toast}
        </div>
      )}
    </div>
  );
}
