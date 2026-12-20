import { useStudio } from "../../hooks/useStudio";

const SAMPLES = [
  { id: "off", label: "All OFF" },
  { id: "on", label: "All ON" },
  { id: "55", label: "55H alternate" },
  { id: "aa", label: "AAH alternate" },
  { id: "walk", label: "Moving bit" },
];

export function LedArray() {
  const { cpu, runLedSample } = useStudio();
  const value = cpu?.led ?? 0;
  const bitsOn = [...Array(8)].filter((_, i) => (value >> i) & 1).length;
  return (
    <div className="p-4">
      <h3 className="text-sm font-semibold">LED Array — port 03H</h3>
      <p className="mt-1 text-xs text-app-muted">Driven only by a real OUT 03H. Demos assemble and execute 8085 code.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {Array.from({ length: 8 }, (_, i) => {
          const bit = 7 - i;
          const on = ((value >> bit) & 1) === 1;
          return (
            <div key={bit} className="led-socket flex flex-col items-center gap-2">
              <div className={`h-7 w-7 rounded-full border ${on ? "led-on border-emerald-200 bg-emerald-400" : "border-app-border bg-app-page"}`} />
              <span className="font-mono text-[10px] text-app-muted">D{bit}</span>
            </div>
          );
        })}
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-2 text-xs">
        <Card k="HEX" v={`${value.toString(16).toUpperCase().padStart(2, "0")}H`} />
        <Card k="DEC" v={String(value)} />
        <Card k="BIN" v={value.toString(2).padStart(8, "0")} />
        <Card k="Bits ON" v={String(bitsOn)} />
        <div className="col-span-2 rounded-lg bg-app-elevated p-3">
          <dt className="text-app-muted">Last I/O</dt>
          <dd className="font-mono">
            {cpu?.lastIo ? `${cpu.lastIo.dir} ${cpu.lastIo.port.toString(16).toUpperCase()}H = ${cpu.lastIo.value.toString(16).toUpperCase()}H` : "none"}
          </dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        {SAMPLES.map((d) => (
          <button key={d.id} className="rounded bg-app-elevated px-2 py-1 text-xs" onClick={() => void runLedSample(d.id)}>
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Card({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg bg-app-elevated p-3">
      <dt className="text-app-muted">{k}</dt>
      <dd className="font-mono text-app-accent">{v}</dd>
    </div>
  );
}
