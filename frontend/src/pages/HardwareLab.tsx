import { LedArray } from "../components/led-array/LedArray";
import { useStudio } from "../hooks/useStudio";

const SWITCH_PORT = 0x01;
const SEG_PORT = 0x04;

export function HardwareLab() {
  const { cpu, setInputPort, execState } = useStudio();
  const sw = cpu?.portsIn[SWITCH_PORT] ?? 0;
  const seg = cpu?.portsOut[SEG_PORT] ?? 0;
  const paused = execState !== "running";
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="grid min-h-0 flex-1 gap-4 overflow-auto p-4 lg:grid-cols-2">
        <LedArray />
        <section className="rounded-xl border border-app-border bg-app-panel p-4">
          <h2 className="font-semibold text-app-accent">Switch input — port 01H</h2>
          <p className="text-xs text-app-muted">A real IN 01H reads this byte. Toggle only while paused.</p>
          <div className="mt-3 flex gap-2">
            {Array.from({ length: 8 }, (_, i) => {
              const bit = 7 - i;
              const on = ((sw >> bit) & 1) === 1;
              return (
                <button
                  key={bit}
                  disabled={!paused}
                  className={`h-10 w-8 rounded ${on ? "bg-amber-400 text-slate-950" : "bg-app-elevated"}`}
                  onClick={() => setInputPort(SWITCH_PORT, sw ^ (1 << bit))}
                >
                  {bit}
                </button>
              );
            })}
          </div>
          <p className="mt-2 font-mono text-sm">{sw.toString(2).padStart(8, "0")}b = {sw.toString(16).toUpperCase()}H</p>
        </section>
        <section className="rounded-xl border border-app-border bg-app-panel p-4">
          <h2 className="font-semibold text-app-accent">Seven-segment — port 04H</h2>
          <p className="text-xs text-app-muted">Educational OUT mapping, not an on-chip 8085 peripheral. Bits 0–6 are segments a–g.</p>
          <div className="mt-4 font-mono text-4xl">{seg.toString(16).toUpperCase().padStart(2, "0")}H</div>
          <p className="text-xs text-app-muted">Last OUT to 04H: {cpu?.lastIo?.port === 4 ? cpu.lastIo.value.toString(16) : "none"}</p>
        </section>
      </div>
    </div>
  );
}
