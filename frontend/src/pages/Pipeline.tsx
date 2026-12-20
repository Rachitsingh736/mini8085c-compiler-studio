import { useStudio } from "../hooks/useStudio";

const STAGES = [
  "Source",
  "Lexer",
  "Parser",
  "AST",
  "Semantic analysis",
  "Symbol table",
  "Code generator",
  "Assembler",
];

export function Pipeline() {
  const { compileResult, compile, compiling } = useStudio();
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="flex-1 overflow-auto p-8">
        <h1 className="text-2xl font-semibold text-app-accent">Compiler Pipeline</h1>
        <p className="mt-2 text-app-muted">
          These boxes are compiler stages for the last real Mini8085C compile. They are not the 8085 opcode-fetch, memory-read, or memory-write machine cycles.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {STAGES.map((s, i) => (
            <span key={s} className="rounded-full border border-app-border bg-app-panel px-3 py-1">
              {i + 1}. {s}
            </span>
          ))}
        </div>
        <button className="mt-4 rounded-md bg-sky-500 px-4 py-2 text-slate-950" onClick={() => void compile()} disabled={compiling}>
          Run pipeline
        </button>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Stage title="Tokens" body={JSON.stringify(compileResult?.tokens?.slice(0, 80) ?? [], null, 2)} />
          <Stage title="AST" body={JSON.stringify(compileResult?.ast ?? null, null, 2)} />
          <Stage title="Symbols" body={JSON.stringify(compileResult?.symbols ?? [], null, 2)} />
          <Stage title="Assembly" body={compileResult?.assembly || ""} />
          <Stage title="Machine code" body={compileResult?.assemble?.machine_code_hex || ""} />
        </div>
      </div>
    </div>
  );
}

function Stage({ title, body }: { title: string; body: string }) {
  return (
    <section className="rounded-xl border border-app-border bg-app-panel p-4">
      <h2 className="mb-2 text-sm uppercase tracking-wide text-app-muted">{title}</h2>
      <pre className="max-h-80 overflow-auto font-mono text-xs">{body || "—"}</pre>
    </section>
  );
}
