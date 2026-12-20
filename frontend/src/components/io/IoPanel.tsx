import { useMemo, useState } from "react";
import { useStudio } from "../../hooks/useStudio";

export function IoPanel() {
  const { cpu, setInputPort, execState } = useStudio();
  const [filter, setFilter] = useState("");
  const [port, setPort] = useState("01");
  const [value, setValue] = useState("00");
  const out = cpu?.portsOut;
  const inn = cpu?.portsIn;
  const recent = cpu?.lastIo;

  const rows = useMemo(() => {
    const want = new Set<number>([3]);
    for (const k of Object.keys(out ?? {})) want.add(Number(k));
    for (const k of Object.keys(inn ?? {})) want.add(Number(k));
    if (recent) want.add(recent.port);
    const q = filter.trim();
    const list = [...want].sort((a, b) => a - b);
    if (!q) return list;
    const n = parseInt(q.replace(/H$/i, ""), 16);
    return Number.isFinite(n) ? list.filter((p) => p === n) : list;
  }, [out, inn, recent, filter]);

  return (
    <div className="p-3 text-sm">
      <p className="text-xs text-app-muted">Ports 00H–FFH. Values come from IN/OUT. Port 03H is the LED array.</p>
      <div className="mt-3 rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3">
        <div className="text-xs text-app-accent">LED port 03H</div>
        <div className="font-mono text-xl">{(cpu?.led ?? 0).toString(16).toUpperCase().padStart(2, "0")}H</div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <input className="w-20 rounded bg-app-page px-2 py-1 font-mono" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="search" />
        <input className="w-14 rounded bg-app-page px-2 py-1 font-mono" value={port} onChange={(e) => setPort(e.target.value)} />
        <input className="w-14 rounded bg-app-page px-2 py-1 font-mono" value={value} onChange={(e) => setValue(e.target.value)} />
        <button
          disabled={execState === "running"}
          className="rounded bg-app-elevated px-2 disabled:opacity-40"
          onClick={() => {
            const p = parseInt(port, 16);
            const v = parseInt(value, 16);
            if (p >= 0 && p <= 255 && v >= 0 && v <= 255) setInputPort(p, v);
          }}
        >
          Set input (paused)
        </button>
      </div>
      <table className="mt-4 w-full font-mono text-xs">
        <thead className="text-app-muted">
          <tr>
            <th>Port</th>
            <th>Out</th>
            <th>In</th>
            <th>Dir</th>
            <th>Bin</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const ov = out?.[p];
            const iv = inn?.[p];
            const shown = ov ?? iv ?? 0;
            return (
              <tr key={p} className={p === 3 ? "text-emerald-300" : ""}>
                <td>{p.toString(16).toUpperCase().padStart(2, "0")}H</td>
                <td>{ov === undefined ? "—" : ov.toString(16).toUpperCase().padStart(2, "0") + "H"}</td>
                <td>{iv === undefined ? "—" : iv.toString(16).toUpperCase().padStart(2, "0") + "H"}</td>
                <td>{ov !== undefined ? "OUT" : iv !== undefined ? "IN" : "—"}</td>
                <td>{shown.toString(2).padStart(8, "0")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
