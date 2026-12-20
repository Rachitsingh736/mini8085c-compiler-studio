import Editor, { type OnMount } from "@monaco-editor/react";
import { useEffect, useRef, useState } from "react";
import { EDITOR_MODELS, assemblyMismatch, sourceMismatch, textFor } from "../../editor/documents";
import { useStudio } from "../../hooks/useStudio";
import { themeById } from "../../themes/presets";
import { registerLanguages } from "./languages";

function paintMonaco(monaco: Parameters<OnMount>[1], themeId: string) {
  const p = themeById(themeId);
  monaco.editor.defineTheme("mini8085c", {
    base: p.mode === "dark" ? "vs-dark" : "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: p.muted.replace("#", "") },
      { token: "number", foreground: p.warning.replace("#", "") },
      { token: "keyword", foreground: p.accent.replace("#", "") },
      { token: "string", foreground: p.success.replace("#", "") },
    ],
    colors: {
      "editor.background": p.editor,
      "editor.foreground": p.text,
      "editorLineNumber.foreground": p.muted,
      "editorLineNumber.activeForeground": p.text,
      "editor.lineHighlightBackground": p.elevated,
      "editor.selectionBackground": `${p.accent}55`,
      "editorCursor.foreground": p.accent,
      "editorGutter.background": p.editor,
    },
  });
  monaco.editor.setTheme("mini8085c");
}

export function EditorPane() {
  const s = useStudio();
  const [split, setSplit] = useState(false);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Parameters<OnMount>[1] | null>(null);
  const deco = useRef<string[]>([]);
  const assembleRef = useRef(s.assembleResult);
  const modeRef = useRef(s.editorMode);
  const toggleRef = useRef(s.toggleBreakpoint);
  assembleRef.current = s.assembleResult;
  modeRef.current = s.editorMode;
  toggleRef.current = s.toggleBreakpoint;

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    registerLanguages(monaco);
    paintMonaco(monaco, s.themeId);
    editor.onDidChangeCursorPosition((e) => s.setCursor({ line: e.position.lineNumber, column: e.position.column }));
    editor.onMouseDown((e) => {
      if (e.target.type !== monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) return;
      if (modeRef.current === "mini" || !assembleRef.current?.success) return;
      const line = e.target.position?.lineNumber;
      if (!line) return;
      const listing = assembleRef.current.listing.find((r) => r.source_line === line);
      if (listing) toggleRef.current(listing.address);
    });
  };

  const buffers = { mini: s.miniSource, generated: s.generatedAsm, playground: s.asmSource };
  const model = EDITOR_MODELS[s.editorMode];
  const value = textFor(s.editorMode, buffers);
  const mismatch = s.editorMode === "mini" ? sourceMismatch(s.miniSource) : s.editorMode === "playground" ? assemblyMismatch(s.asmSource) : null;

  const currentListing = s.assembleResult?.listing.find(
    (l) => s.cpu && s.cpu.pc >= l.address && s.cpu.pc < l.address + l.size,
  );

  useEffect(() => {
    if (!monacoRef.current || !editorRef.current) return;
    const monaco = monacoRef.current;
    const model = editorRef.current.getModel();
    if (model && s.editorMode === "mini") {
      monaco.editor.setModelMarkers(
        model,
        "mini8085c",
        s.diagnostics
          .filter((d) => d.phase !== "assembler")
          .map((d) => ({
            startLineNumber: d.line,
            startColumn: d.column || 1,
            endLineNumber: d.line,
            endColumn: (d.column || 1) + 8,
            message: d.message,
            severity: d.severity === "error" ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
          })),
      );
    }
    const marks = [];
    if (s.editorMode !== "mini" && s.assembleResult) {
      for (const addr of s.breakpoints) {
        const row = s.assembleResult.listing.find((l) => l.address === addr);
        if (row) {
          marks.push({
            range: new monaco.Range(row.source_line, 1, row.source_line, 1),
            options: { isWholeLine: true, glyphMarginClassName: "bg-red-500", linesDecorationsClassName: "border-l-2 border-red-500" },
          });
        }
      }
      if (currentListing) {
        marks.push({
          range: new monaco.Range(currentListing.source_line, 1, currentListing.source_line, 1),
          options: { isWholeLine: true, className: "bg-cyan-500/20" },
        });
      }
    }
    if (s.editorMode === "mini" && currentListing?.source_map_line) {
      marks.push({
        range: new monaco.Range(currentListing.source_map_line, 1, currentListing.source_map_line, 1),
        options: { isWholeLine: true, className: "bg-violet-500/20" },
      });
    }
    deco.current = editorRef.current.deltaDecorations(deco.current, marks);
  }, [s.editorMode, s.assembleResult, s.breakpoints, currentListing, s.diagnostics]);

  useEffect(() => {
    if (!s.reveal || !editorRef.current || s.editorMode !== s.reveal.mode) return;
    const pos = { lineNumber: s.reveal.line, column: s.reveal.column };
    editorRef.current.setPosition(pos);
    editorRef.current.revealPositionInCenter(pos);
    editorRef.current.focus();
  }, [s.reveal, s.editorMode]);

  useEffect(() => {
    if (!monacoRef.current) return;
    paintMonaco(monacoRef.current, s.themeId);
  }, [s.themeId]);

  return (
    <div className="flex h-full min-h-[12rem] flex-col bg-app-editor">
      <div className="flex flex-wrap items-center gap-1 border-b border-app-border bg-app-panel px-2 py-1 text-xs">
        <button className={`seg-tab ${s.editorMode === "mini" ? "is-on" : ""}`} onClick={() => s.setEditorMode("mini")}>
          Source {s.dirty && s.editorMode === "mini" ? "•" : ""}
        </button>
        <button className={`seg-tab ${s.editorMode === "generated" ? "is-on" : ""}`} onClick={() => s.setEditorMode("generated")}>
          Generated
        </button>
        <button className={`seg-tab ${s.editorMode === "playground" ? "is-on" : ""}`} onClick={() => s.setEditorMode("playground")}>
          Playground
        </button>
        <button className={`seg-tab ${split ? "is-on" : ""}`} onClick={() => setSplit((v) => !v)} title="Show generated assembly beside the editor">
          Split
        </button>
        {s.editorMode === "generated" && (
          <button className="ml-auto text-app-violet" onClick={s.copyGeneratedToPlayground}>
            Copy to Playground
          </button>
        )}
        {s.editorMode === "playground" && (
          <span className="ml-auto text-app-muted">Gutter clicks set breakpoints on assembled addresses.</span>
        )}
        {s.editorMode === "generated" && <span className="text-app-muted">Read-only compiler output.</span>}
        <label className="ml-auto text-app-muted">
          Font
          <select
            className="ml-1 rounded bg-app-panel"
            value={s.fontSize}
            onChange={(e) => s.setFontSize(Number(e.target.value))}
          >
            {[12, 13, 14, 16, 18].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      {mismatch && (
        <p className="border-b border-app-border bg-app-panel px-3 py-2 text-xs leading-5 text-app-warning" role="status">
          {mismatch}
        </p>
      )}
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
        <Editor
          beforeMount={(monaco) => paintMonaco(monaco, s.themeId)}
          onMount={onMount}
          path={model.path}
          keepCurrentModel
          language={model.language}
          theme="mini8085c"
          value={value}
          onChange={(next) => {
            const active = modeRef.current;
            const text = next ?? "";
            if (active === "mini") s.setMiniSource(text);
            else if (active === "playground") s.setAsmSource(text);
          }}
          options={{
            fontFamily: "IBM Plex Mono, monospace",
            fontSize: s.fontSize,
            minimap: { enabled: false },
            glyphMargin: true,
            automaticLayout: true,
            readOnly: model.readOnly,
            matchBrackets: "always",
            renderLineHighlight: "all",
            autoIndent: "full",
            scrollBeyondLastLine: false,
            find: { addExtraSpaceOnTop: false },
          }}
        />
        </div>
        {split && (
          <aside className="w-[min(42%,28rem)] overflow-auto border-l border-app-border bg-app-panel p-3">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-app-muted">Generated assembly</div>
            <pre className="whitespace-pre-wrap font-mono text-xs text-app-text">{s.generatedAsm || "Compile the current source to fill this pane."}</pre>
          </aside>
        )}
      </div>
    </div>
  );
}
