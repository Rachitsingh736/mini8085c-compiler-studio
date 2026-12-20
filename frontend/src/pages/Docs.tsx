import { Link } from "react-router-dom";
export function Docs() {
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <article className="mx-auto max-w-3xl flex-1 overflow-auto p-8 leading-relaxed text-app-muted">
        <h1 className="text-2xl font-semibold text-app-accent">Documentation</h1>
        <h2 className="mt-6 text-app-text">Start</h2>
        <pre className="mt-2 overflow-auto rounded-lg bg-app-panel p-4 text-sm">{`./start.sh
# or
make dev

# custom ports
BACKEND_PORT=8010 FRONTEND_PORT=5174 ./start.sh`}</pre>
        <p className="mt-3">Frontend http://127.0.0.1:5173 · API http://127.0.0.1:8010 · Docs http://127.0.0.1:8010/docs</p>
        <h2 className="mt-6 text-app-text">Shortcuts</h2>
        <ul className="list-disc pl-6">
          <li>⌘/Ctrl+Enter Compile</li>
          <li>⌘/Ctrl+S Save</li>
          <li>⌘/Ctrl+O Open</li>
          <li>F5 Run/Continue</li>
          <li>F10 Step</li>
          <li>Shift+F5 Stop</li>
        </ul>
        <h2 className="mt-6 text-app-text">Language</h2>
        <p>Operators, tightest first: * + - &lt; &gt; == != &amp; ^ |. Hex: 0x2A or 2AH. Max eight variables at 2050H–2057H.</p>
        <h2 className="mt-6 text-app-text">Academic documents (repository)</h2>
        <ul className="list-disc pl-6">
          <li>docs/CSA_REQUIREMENTS_CHECKLIST.md</li>
          <li>docs/VIVA_PREPARATION.md</li>
          <li>docs/TEST_CASES.md / RESULTS_ANALYSIS.md</li>
          <li>docs/COMPILER_PIPELINE.md / ISA.md / LIMITATIONS.md</li>
        </ul>
        <p className="mt-2">
          In-app: <Link className="text-app-accent" to="/architecture">CPU map</Link>,{" "}
          <Link className="text-app-accent" to="/isa">ISA table</Link>,{" "}
          <Link className="text-app-accent" to="/compare">program compare</Link>.
        </p>
        <h2 className="mt-6 text-app-text">Troubleshooting</h2>
        <p>If Compile fails with a network error, start the API with ./start.sh. If port 8010 is busy with another app, set BACKEND_PORT. Duplicate Mini8085C servers are reused, not killed.</p>
      </article>
    </div>
  );
}
