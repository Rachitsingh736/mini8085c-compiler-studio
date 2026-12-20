/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#090D17",
          900: "#101827",
          800: "#172235",
          700: "#1A2438",
        },
        app: {
          page: "var(--bg-page)",
          panel: "var(--bg-panel)",
          editor: "var(--bg-editor)",
          elevated: "var(--bg-elevated)",
          border: "var(--border)",
          text: "var(--text)",
          muted: "var(--text-muted)",
          accent: "var(--accent)",
          violet: "var(--accent-2)",
          success: "var(--success)",
          warning: "var(--warning)",
          error: "var(--error)",
        },
        accent: {
          cyan: "#38BDF8",
          violet: "#A78BFA",
        },
      },
      fontFamily: {
        sans: ["IBM Plex Sans", "ui-sans-serif", "system-ui"],
        mono: ["IBM Plex Mono", "ui-monospace", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
