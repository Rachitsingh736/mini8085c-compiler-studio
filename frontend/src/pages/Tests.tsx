import { useState } from "react";
import { compileSource, assembleSource } from "../services/api";
import { Cpu8085 } from "../simulator/cpu";
import { canUseAssembledProgram } from "../simulator/revisions";
import { shouldBreakBefore } from "../simulator/breakpoints";

type Row = { cat: string; name: string; ok: boolean; detail: string };

export function TestsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    const out: Row[] = [];
    const add = (cat: string, name: string, ok: boolean, detail: string) => out.push({ cat, name, ok, detail });
    try {
      const src = "var a, b, c;\na = 5;\nb = 3;\nc = a + b;";
      const compiled = await compileSource(src);
      add("Compiler", "addition program", compiled.success, compiled.success ? "ok" : JSON.stringify(compiled.diagnostics));
      const assembled = compiled.assemble;
      add("Assembler", "MVI A,05H encoding", Boolean(assembled?.bytes[0] === 0x3e && assembled?.bytes[1] === 0x05), assembled?.machine_code_hex ?? "");
      add("Memory", "symbol 2050H", compiled.symbols[0]?.address === 0x2050, compiled.symbols[0]?.address_hex ?? "");

      const err = await compileSource("var a;\nb = 5;");
      add("Compiler", "undeclared variable", !err.success && err.diagnostics.some((d) => d.message.includes("Undeclared")), err.diagnostics[0]?.message ?? "");

      const led = await assembleSource("MVI A,55H\nOUT 03H\nHLT");
      add("LED", "bytes 3E 55 D3 03 76", led.machine_code_hex === "3E 55 D3 03 76", led.machine_code_hex);
      const cpu = new Cpu8085();
      const image: Record<number, number> = {};
      led.listing.forEach((e) => e.bytes.forEach((b, i) => (image[e.address + i] = b)));
      cpu.load(image, 0);
      cpu.run();
      add("LED", "port 03H = 55H", cpu.portsOut.get(3) === 0x55, String(cpu.portsOut.get(3)));
      add("Flags", "HLT halted", cpu.halted, "");

      const req = await assembleSource("MVI A, 05H\nSTA 2050H\nHLT");
      add("Assembler", "required encoding", req.machine_code_hex === "3E 05 32 50 20 76", req.machine_code_hex);

      add(
        "Debugger",
        "step executes at breakpoint",
        shouldBreakBefore(0, new Set([0]), false, true) === false,
        "forceExecute",
      );
      add(
        "Debugger",
        "run stops before breakpoint",
        shouldBreakBefore(0, new Set([0]), false, false) === true,
        "",
      );
      const stale = canUseAssembledProgram({ assembleSuccess: true, sourceStale: true, playgroundStale: false, mode: "mini" });
      add("Debugger", "stale source blocked", !stale.ok, stale.reason);
    } catch (e) {
      add("API", "backend reachable", false, String(e));
    }
    setRows(out);
    setRunning(false);
  };

  const cats = [...new Set(rows.map((r) => r.cat))];
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="overflow-auto p-8">
        <h1 className="text-2xl font-semibold text-app-accent">Live checks</h1>
        <p className="mt-2 text-app-muted">These call the real compiler/assembler and CPU. Failures are not invented.</p>
        <button className="mt-4 rounded bg-sky-500 px-4 py-2 text-slate-950 disabled:opacity-40" onClick={() => void run()} disabled={running}>
          Run checks
        </button>
        {cats.map((c) => (
          <section key={c} className="mt-6">
            <h2 className="text-lg">{c}</h2>
            {rows
              .filter((r) => r.cat === c)
              .map((r) => (
                <div key={r.name} className={r.ok ? "text-app-success" : "text-app-error"}>
                  {r.ok ? "PASS" : "FAIL"} {r.name} {r.detail && `— ${r.detail}`}
                </div>
              ))}
          </section>
        ))}
        {!rows.length && <p className="mt-4 text-app-muted">Not run yet.</p>}
      </div>
    </div>
  );
}
