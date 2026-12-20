import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchExamples } from "../services/api";
import { useStudio } from "../hooks/useStudio";
function meta(id: string, kind: string) {
  const error = id.includes("error");
  const complexity = error ? "diagnostic" : id.includes("nested") || id.includes("while") ? "intermediate" : "intro";
  const concept = kind === "mini" ? "Mini8085C compiler" : "8085 assembly";
  return { complexity, concept, error };
}

export function Examples() {
  const [data, setData] = useState<{ mini: { id: string; name: string; source: string }[]; asm: { id: string; name: string; source: string }[] } | null>(null);
  const { openFile } = useStudio();
  const nav = useNavigate();
  useEffect(() => {
    fetchExamples().then(setData).catch(() => setData({ mini: [], asm: [] }));
  }, []);
  const load = (src: string, name: string, kind: "mini" | "asm") => {
    openFile(src, kind === "mini" ? `${name}.mini` : `${name}.asm`);
    nav(kind === "asm" ? "/playground" : "/");
  };
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="flex-1 overflow-auto p-8">
        <h1 className="text-2xl font-semibold text-app-accent">Example Programs</h1>
        <p className="mt-2 max-w-2xl text-app-muted">Every sample is compiled or assembled by the real backend. Diagnostic examples are expected to fail.</p>
        {(["mini", "asm"] as const).map((kind) => (
          <section key={kind} className="mt-8">
            <h2 className="text-lg">{kind === "mini" ? "Mini8085C" : "8085 Assembly"}</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {(data?.[kind] ?? []).map((ex) => {
                const m = meta(ex.id, kind);
                return (
                  <button
                    key={ex.id}
                    onClick={() => load(ex.source, ex.id, kind)}
                    className="rounded-xl border border-app-border bg-app-panel p-4 text-left hover:border-app-accent/40"
                  >
                    <div className="font-medium">{ex.name}</div>
                    <div className="mt-1 text-[11px] uppercase text-app-muted">
                      {m.concept} · {m.complexity}
                    </div>
                    <p className="mt-2 text-xs text-app-muted">{m.error ? "Expected compiler diagnostic." : "Load into the workbench and compile or assemble."}</p>
                    <pre className="mt-2 max-h-28 overflow-hidden text-xs text-app-muted">{ex.source}</pre>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        <Link to="/" className="mt-8 inline-block text-app-accent">
          Back to workbench
        </Link>
      </div>
    </div>
  );
}
