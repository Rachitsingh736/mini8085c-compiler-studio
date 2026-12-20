export type ThemePreset = {
  id: string;
  name: string;
  mode: "dark" | "light";
  bg: string;
  panel: string;
  editor: string;
  elevated: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  success: string;
  warning: string;
  error: string;
};

export const THEMES: ThemePreset[] = [
  { id: "obsidian", name: "Obsidian Dark", mode: "dark", bg: "#080D17", panel: "#101827", editor: "#0D1422", elevated: "#192A40", border: "#26364B", text: "#F1F5F9", muted: "#94A3B8", accent: "#38BDF8", accent2: "#A78BFA", success: "#22C55E", warning: "#F59E0B", error: "#EF4444" },
  { id: "midnight", name: "Midnight Blue", mode: "dark", bg: "#070B18", panel: "#0E1730", editor: "#0A1224", elevated: "#162444", border: "#24365C", text: "#E8EEF9", muted: "#8EA0C3", accent: "#60A5FA", accent2: "#818CF8", success: "#34D399", warning: "#FBBF24", error: "#F87171" },
  { id: "cyber", name: "Cyber Neon", mode: "dark", bg: "#05060F", panel: "#0C1024", editor: "#090D1C", elevated: "#141A36", border: "#2A3358", text: "#E6FBFF", muted: "#7DD3FC", accent: "#22D3EE", accent2: "#E879F9", success: "#4ADE80", warning: "#FACC15", error: "#FB7185" },
  { id: "matrix", name: "Matrix Green", mode: "dark", bg: "#031109", panel: "#062015", editor: "#04160E", elevated: "#0A2A1C", border: "#14532D", text: "#D1FAE5", muted: "#6EE7B7", accent: "#22C55E", accent2: "#A3E635", success: "#4ADE80", warning: "#FDE047", error: "#F87171" },
  { id: "tokyo", name: "Tokyo Night", mode: "dark", bg: "#1A1B26", panel: "#24283B", editor: "#1F2335", elevated: "#292E42", border: "#3B4261", text: "#C0CAF5", muted: "#9AA5CE", accent: "#7AA2F7", accent2: "#BB9AF7", success: "#9ECE6A", warning: "#E0AF68", error: "#F7768E" },
  { id: "dracula", name: "Dracula Purple", mode: "dark", bg: "#191A21", panel: "#282A36", editor: "#21222C", elevated: "#343746", border: "#44475A", text: "#F8F8F2", muted: "#BFBFD4", accent: "#BD93F9", accent2: "#FF79C6", success: "#50FA7B", warning: "#F1FA8C", error: "#FF5555" },
  { id: "nord", name: "Nord Frost", mode: "dark", bg: "#2E3440", panel: "#3B4252", editor: "#2E3440", elevated: "#434C5E", border: "#4C566A", text: "#ECEFF4", muted: "#D8DEE9", accent: "#88C0D0", accent2: "#81A1C1", success: "#A3BE8C", warning: "#EBCB8B", error: "#BF616A" },
  { id: "solar-dark", name: "Solarized Dark", mode: "dark", bg: "#002B36", panel: "#073642", editor: "#002B36", elevated: "#0A3944", border: "#586E75", text: "#FDF6E3", muted: "#93A1A1", accent: "#268BD2", accent2: "#6C71C4", success: "#859900", warning: "#B58900", error: "#DC322F" },
  { id: "monokai", name: "Monokai Pro Style", mode: "dark", bg: "#2D2A2E", panel: "#403E41", editor: "#2D2A2E", elevated: "#4A474B", border: "#5B595C", text: "#FCFCFA", muted: "#C1C0C0", accent: "#FFD866", accent2: "#AB9DF2", success: "#A9DC76", warning: "#FC9867", error: "#FF6188" },
  { id: "ocean", name: "Ocean Blue", mode: "dark", bg: "#07131F", panel: "#0E2438", editor: "#0A1C2E", elevated: "#14344F", border: "#1E4A6B", text: "#E6F4FF", muted: "#9EC9E6", accent: "#38BDF8", accent2: "#22D3EE", success: "#2DD4BF", warning: "#FBBF24", error: "#FB7185" },
  { id: "carbon", name: "Carbon Black", mode: "dark", bg: "#0A0A0A", panel: "#161616", editor: "#121212", elevated: "#262626", border: "#393939", text: "#F4F4F4", muted: "#A8A8A8", accent: "#78A9FF", accent2: "#BE95FF", success: "#42BE65", warning: "#F1C21B", error: "#FA4D56" },
  { id: "emerald", name: "Emerald Terminal", mode: "dark", bg: "#041411", panel: "#062821", editor: "#05201A", elevated: "#0B3B30", border: "#115E4C", text: "#ECFDF5", muted: "#A7F3D0", accent: "#34D399", accent2: "#2DD4BF", success: "#4ADE80", warning: "#FACC15", error: "#F87171" },
  { id: "arctic", name: "Arctic Light", mode: "light", bg: "#E8EEF7", panel: "#F8FAFC", editor: "#FFFFFF", elevated: "#EEF3FB", border: "#CBD5E1", text: "#0F172A", muted: "#475569", accent: "#0284C7", accent2: "#7C3AED", success: "#059669", warning: "#D97706", error: "#DC2626" },
  { id: "paper", name: "Paper White", mode: "light", bg: "#F7F5F0", panel: "#FFFCF7", editor: "#FFFEFB", elevated: "#F3EFE6", border: "#E4DCCB", text: "#1C1917", muted: "#57534E", accent: "#0369A1", accent2: "#7C3AED", success: "#15803D", warning: "#B45309", error: "#B91C1C" },
  { id: "solar-light", name: "Solarized Light", mode: "light", bg: "#FDF6E3", panel: "#EEE8D5", editor: "#FDF6E3", elevated: "#E6DFC8", border: "#D6CBAF", text: "#073642", muted: "#657B83", accent: "#268BD2", accent2: "#6C71C4", success: "#859900", warning: "#B58900", error: "#DC322F" },
  { id: "rose", name: "Rose Quartz", mode: "light", bg: "#FFF1F2", panel: "#FFF7F8", editor: "#FFFFFF", elevated: "#FFE4E6", border: "#FECDD3", text: "#4C0519", muted: "#9F1239", accent: "#E11D48", accent2: "#DB2777", success: "#059669", warning: "#D97706", error: "#BE123C" },
  { id: "lavender", name: "Lavender Light", mode: "light", bg: "#F5F3FF", panel: "#FAF8FF", editor: "#FFFFFF", elevated: "#EDE9FE", border: "#DDD6FE", text: "#2E1065", muted: "#6D28D9", accent: "#7C3AED", accent2: "#2563EB", success: "#059669", warning: "#D97706", error: "#DC2626" },
  { id: "sepia", name: "Sepia Classic", mode: "light", bg: "#F4E8D0", panel: "#FBF3E4", editor: "#FFF8EC", elevated: "#EAD9B8", border: "#D6C4A2", text: "#3F2E1A", muted: "#7C5E3C", accent: "#9A3412", accent2: "#1D4ED8", success: "#3F6212", warning: "#A16207", error: "#9F1239" },
  { id: "hc-dark", name: "High Contrast Dark", mode: "dark", bg: "#000000", panel: "#0A0A0A", editor: "#000000", elevated: "#111111", border: "#FFFFFF", text: "#FFFFFF", muted: "#E5E5E5", accent: "#00E5FF", accent2: "#FFEA00", success: "#00FF6A", warning: "#FFD000", error: "#FF4D4D" },
  { id: "hc-light", name: "High Contrast Light", mode: "light", bg: "#FFFFFF", panel: "#FFFFFF", editor: "#FFFFFF", elevated: "#F5F5F5", border: "#000000", text: "#000000", muted: "#1A1A1A", accent: "#0033CC", accent2: "#6D28D9", success: "#006B2F", warning: "#8A5A00", error: "#B00020" },
];

export function themeById(id: string): ThemePreset {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function contrastRatio(foreground: string, background: string): number {
  const L1 = relativeLuminance(foreground);
  const L2 = relativeLuminance(background);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

function relativeLuminance(hex: string): number {
  const raw = hex.replace("#", "");
  const bytes = [0, 2, 4].map((i) => parseInt(raw.slice(i, i + 2), 16) / 255);
  const lin = bytes.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function applyThemePreset(preset: ThemePreset): void {
  const root = document.documentElement;
  root.classList.toggle("dark", preset.mode === "dark");
  root.classList.toggle("light", preset.mode === "light");
  root.style.colorScheme = preset.mode;
  const popup = preset.elevated;
  const shadow = preset.mode === "dark" ? "0 16px 40px rgba(0,0,0,0.55)" : "0 16px 36px rgba(15,23,42,0.18)";
  const vars: Record<string, string> = {
    "--bg-page": preset.bg,
    "--bg-panel": preset.panel,
    "--bg-editor": preset.editor,
    "--bg-elevated": preset.elevated,
    "--border": preset.border,
    "--text": preset.text,
    "--text-muted": preset.muted,
    "--accent": preset.accent,
    "--accent-2": preset.accent2,
    "--success": preset.success,
    "--warning": preset.warning,
    "--error": preset.error,
    "--popup-bg": popup,
    "--popup-shadow": shadow,
    "--input-bg": preset.editor,
    "--selection-bg": `${preset.accent}33`,
    "--focus-ring": preset.accent,
  };
  for (const [key, value] of Object.entries(vars)) root.style.setProperty(key, value);
  document.body.style.background = preset.bg;
  document.body.style.color = preset.text;
  localStorage.setItem("mini8085c.themeId", preset.id);
  localStorage.setItem("mini8085c.theme", preset.mode);
  localStorage.setItem("mini8085c.themeVars", JSON.stringify(vars));
}
