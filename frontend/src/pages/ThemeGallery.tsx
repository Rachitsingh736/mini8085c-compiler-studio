import { useMemo, useState } from "react";
import { THEMES } from "../themes/presets";
import { useStudio } from "../hooks/useStudio";

export function ThemeGallery() {
  const { themeId, setThemeId } = useStudio();
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"all" | "dark" | "light">("all");
  const [accent, setAccent] = useState("#38bdf8");
  const themes = useMemo(
    () => THEMES.filter((t) => (mode === "all" || t.mode === mode) && t.name.toLowerCase().includes(query.trim().toLowerCase())),
    [mode, query],
  );
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <h1 className="text-2xl font-semibold text-app-accent">Themes</h1>
        <p className="mt-2 max-w-2xl text-sm text-app-muted">
          {THEMES.length} presets. A choice updates the whole studio, including panels, popups, and the editor. Source and CPU state stay as they are. Choosing a preset restores its own accent.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search themes" className="h-8 rounded border border-app-border bg-app-panel px-2 text-sm" />
          {(["all", "dark", "light"] as const).map((item) => (
            <button key={item} className={mode === item ? "text-app-accent" : "text-app-muted"} onClick={() => setMode(item)}>{item}</button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-xs text-app-muted">
            Accent
            <input
              type="color"
              value={accent}
              onChange={(e) => {
                setAccent(e.target.value);
                document.documentElement.style.setProperty("--accent", e.target.value);
              }}
            />
          </label>
        </div>
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-app-muted">{themes.length} shown</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {themes.map((t) => (
              <button
                key={t.id}
                onClick={() => setThemeId(t.id)}
                className={`rounded-xl border p-3 text-left ${themeId === t.id ? "border-app-accent ring-2 ring-[var(--focus-ring)]" : "border-app-border"}`}
                style={{ background: t.panel, color: t.text }}
              >
                <div className="rounded border border-black/10 p-2 font-mono text-[11px]" style={{ background: t.editor }}>
                  <span style={{ color: t.accent }}>var</span> a = 5;
                </div>
                <div className="mt-2 flex gap-1">
                  {[t.bg, t.editor, t.accent, t.accent2, t.success].map((c) => (
                    <span key={c} className="h-4 w-4 rounded border border-black/10" style={{ background: c }} />
                  ))}
                </div>
                <div className="mt-2 font-semibold">{t.name}</div>
                <div className="text-xs opacity-80">{t.mode}{themeId === t.id ? " · selected" : ""}</div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
