import { useMemo, useState } from "react";
import { ISA } from "../simulator/isa";
import { categorizeMnemonic } from "../analysis/programAnalysis";
import { assembleSource } from "../services/api";
import { useStudio } from "../hooks/useStudio";

export function IsaReference() {
  const studio = useStudio();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [line, setLine] = useState("MVI A,25H");
  const [preview, setPreview] = useState("");
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ISA.instructions.filter((i) => {
      const c = categorizeMnemonic(i.mnemonic);
      if (cat !== "All" && c !== cat) return false;
      if (!needle) return true;
      return `${i.mnemonic} ${i.opcode_hex ?? i.opcode.toString(16)} ${i.description}`.toLowerCase().includes(needle);
    });
  }, [q, cat]);

  const cats = ["All", "Data Transfer", "Arithmetic", "Logical", "Branching", "Stack", "Machine Control", "I/O", "Other"];

  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="flex min-h-0 flex-1 flex-col p-4">
        <h1 className="text-xl font-semibold text-app-accent">Supported 8085 instruction reference</h1>
        <p className="mt-1 text-sm text-app-muted">
          {ISA.instructions.length} documented opcodes from <code>shared/isa-spec.json</code>. This simulator rejects undocumented encodings.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2 rounded-lg border border-app-border bg-app-panel p-3">
          <label className="text-xs">
            Instruction builder
            <input className="ml-2 w-48 rounded bg-app-editor px-2 py-1 font-mono" value={line} onChange={(e) => setLine(e.target.value)} />
          </label>
          <button
            className="rounded bg-sky-500 px-3 py-1 text-xs text-slate-950"
            onClick={async () => {
              const src = `        ORG 0000H\n        ${line}\n        HLT\n        END\n`;
              const r = await assembleSource(src);
              setPreview(r.success ? r.machine_code_hex : (r.diagnostics?.[0]?.message ?? "assemble failed"));
            }}
          >
            Preview opcode
          </button>
          <button
            className="rounded bg-app-elevated px-3 py-1 text-xs"
            onClick={() => studio.setAsmSource(`${studio.asmSource.replace(/\s*END\s*$/i, "")}\n        ${line}\n        END\n`)}
          >
            Insert into playground
          </button>
          <span className="font-mono text-xs text-app-accent">{preview}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input className="rounded border border-app-border bg-app-editor px-2 py-1 font-mono text-sm" placeholder="search" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="rounded bg-app-panel px-2 py-1 text-sm" value={cat} onChange={(e) => setCat(e.target.value)}>
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="mt-3 min-h-0 flex-1 overflow-auto rounded-lg border border-app-border">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-app-elevated text-app-muted">
              <tr>
                <th className="p-2">Mnemonic</th>
                <th>Opcode</th>
                <th>Bytes</th>
                <th>T</th>
                <th>Category</th>
                <th>Flags</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={`${i.opcode}-${i.mnemonic}`} className="border-t border-app-border">
                  <td className="p-2 font-mono">{i.mnemonic}</td>
                  <td className="font-mono">{(i as { opcode_hex?: string }).opcode_hex ?? i.opcode.toString(16).toUpperCase().padStart(2, "0")}</td>
                  <td>{i.size}</td>
                  <td>{i.tstates}</td>
                  <td>{categorizeMnemonic(i.mnemonic)}</td>
                  <td>{i.flags}</td>
                  <td className="text-app-muted">{i.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
