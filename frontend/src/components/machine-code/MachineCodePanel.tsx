import { useMemo, useState } from "react";
import { useStudio } from "../../hooks/useStudio";
import { hexAddr } from "../layout/format";

export function MachineCodePanel() {
  const { assembleResult, cpu, downloadBin, downloadHex, breakpoints, canLoad, setEditorMode } = useStudio();
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    if (!assembleResult?.success) return [];
    if (!q.trim()) return assembleResult.listing;
    const n = parseInt(q.replace(/H$/i, ""), 16);
    if (Number.isFinite(n)) return assembleResult.listing.filter((r) => r.address === n || (r.address <= n && n < r.address + r.size));
    return assembleResult.listing.filter((r) => r.assembly.toUpperCase().includes(q.toUpperCase()));
  }, [assembleResult, q]);

  if (!assembleResult?.success) {
    return (
      <div className="m-3 rounded-xl border border-dashed border-app-border p-4 text-sm text-app-muted">
        Compile or assemble a program to view the real machine-code listing.
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-border px-3 py-2 text-xs">
        <span className="text-app-muted">
          {assembleResult.program_size} bytes · origin {assembleResult.origin_hex}
        </span>
        <input className="w-24 rounded bg-app-page px-2 py-1 font-mono" placeholder="addr" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex gap-2">
          <button className="text-app-accent" onClick={() => navigator.clipboard.writeText(assembleResult.machine_code_hex)}>Copy</button>
          <button className="text-app-accent disabled:opacity-40" disabled={!canLoad} onClick={() => void downloadBin()}>BIN</button>
          <button className="text-app-accent disabled:opacity-40" disabled={!canLoad} onClick={() => void downloadHex()}>HEX</button>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="sticky top-0 bg-app-elevated text-app-muted">
            <tr>
              <th className="px-2 py-1"></th>
              <th className="px-2 py-1">Addr</th>
              <th className="px-2 py-1">Bytes</th>
              <th className="px-2 py-1">Instruction</th>
              <th className="px-2 py-1">Sz</th>
              <th className="px-2 py-1">Src</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const active = cpu && cpu.pc >= row.address && cpu.pc < row.address + row.size;
              const bp = breakpoints.has(row.address);
              return (
                <tr
                  key={row.address}
                  className={active ? "insn-live text-app-text" : "text-app-text hover:bg-[var(--bg-hover)]"}
                  onClick={() => setEditorMode("generated")}
                >
                  <td className="px-2">{bp ? "●" : ""}</td>
                  <td className="px-2 py-0.5">{hexAddr(row.address)}</td>
                  <td className="px-2 py-0.5 text-app-violet">{row.bytes_hex}</td>
                  <td className="px-2 py-0.5">{row.assembly.replace(/^\s+/, "")}</td>
                  <td className="px-2 py-0.5">{row.size}</td>
                  <td className="px-2 py-0.5 text-app-muted">{row.source_map_line ?? ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
