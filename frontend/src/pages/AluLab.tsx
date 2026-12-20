import { useState } from "react";
import { Cpu8085 } from "../simulator/cpu";
import { useStudio } from "../hooks/useStudio";

const OPS = ["ADD", "ADC", "SUB", "SBB", "AND", "OR", "XOR", "CMP", "INR", "DCR"] as const;

export function AluLab() {
  const studio = useStudio();
  const [a, setA] = useState("25");
  const [b, setB] = useState("13");
  const [op, setOp] = useState<(typeof OPS)[number]>("ADD");
  const [carry, setCarry] = useState(false);
  const [out, setOut] = useState<string>("");

  const calc = () => {
    const xa = parseInt(a, 16);
    const xb = parseInt(b, 16);
    if (![xa, xb].every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
      setOut("Operands must be hex bytes 00–FF.");
      return;
    }
    const cpu = new Cpu8085();
    cpu.a = xa;
    cpu.b = xb;
    cpu.cy = carry ? 1 : 0;
    const cyBefore = cpu.cy;
    let result = xa;
    if (op === "ADD") result = cpu.add8(xa, xb);
    else if (op === "ADC") result = cpu.add8(xa, xb, cyBefore);
    else if (op === "SUB") result = cpu.sub8(xa, xb);
    else if (op === "SBB") result = cpu.sub8(xa, xb, cyBefore);
    else if (op === "AND") result = cpu.logicAnd(xa, xb);
    else if (op === "OR") result = cpu.logicOr(xa, xb);
    else if (op === "XOR") result = cpu.logicXor(xa, xb);
    else if (op === "CMP") {
      cpu.sub8(xa, xb);
      result = xa;
    } else if (op === "INR") {
      result = cpu.add8(xa, 1, 0);
      cpu.cy = cyBefore;
    } else {
      result = cpu.sub8(xa, 1, 0);
      cpu.cy = cyBefore;
    }
    const bits = (n: number) => n.toString(2).padStart(8, "0");
    setOut(
      `Calculator mode (scratch CPU, worker unchanged)\n${bits(xa)}\n${op} ${bits(xb)}\n= ${bits(result)}  → ${result.toString(16).toUpperCase()}H\nS=${cpu.s} Z=${cpu.z} AC=${cpu.ac} P=${cpu.p} CY=${cpu.cy}`,
    );
  };

  const executeOnCpu = () => {
    const xa = parseInt(a, 16);
    const xb = parseInt(b, 16);
    if (![xa, xb].every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) return;
    studio.setRegister("A", xa);
    studio.setRegister("B", xb);
  };

  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="mx-auto max-w-xl flex-1 overflow-auto p-6">
        <h1 className="text-2xl font-semibold text-app-accent">ALU laboratory</h1>
        <p className="mt-2 text-sm text-app-muted">
          Calculator mode uses the same TypeScript ALU methods as the simulator, on a throwaway CPU. It does not write the worker until you apply registers.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 font-mono">
          <input className="w-20 rounded bg-app-editor px-2 py-1" value={a} onChange={(e) => setA(e.target.value)} />
          <select className="rounded bg-app-panel px-2" value={op} onChange={(e) => setOp(e.target.value as (typeof OPS)[number])}>
            {OPS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <input className="w-20 rounded bg-app-editor px-2 py-1" value={b} onChange={(e) => setB(e.target.value)} />
          <label className="flex items-center gap-1 text-xs text-app-muted">
            <input type="checkbox" checked={carry} onChange={(e) => setCarry(e.target.checked)} /> CY in
          </label>
          <button className="rounded bg-sky-500 px-3 py-1 text-slate-950" onClick={calc}>
            Calculate
          </button>
          <button className="rounded bg-app-elevated px-3 py-1" onClick={executeOnCpu} disabled={!studio.canEditCpu}>
            Load A,B into CPU
          </button>
        </div>
        <pre className="mt-4 rounded-lg bg-app-panel p-4 text-sm">{out || "25H + 13H should be 38H with documented flags."}</pre>
      </div>
    </div>
  );
}
