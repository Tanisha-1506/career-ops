import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--bg-primary)",
        surface: "var(--bg-surface)",
        elevated: "var(--bg-elevated)",
        foreground: "var(--text-primary)",
        muted: "var(--text-muted)",
        border: "var(--border-subtle)",
        accent: {
          DEFAULT: "var(--accent-primary)",
          foreground: "var(--accent-foreground)",
          subtle: "var(--accent-subtle)"
        },
        success: {
          DEFAULT: "var(--status-success)",
          subtle: "var(--status-success-subtle)"
        },
        warning: {
          DEFAULT: "var(--status-warning)",
          subtle: "var(--status-warning-subtle)"
        },
        danger: {
          DEFAULT: "var(--status-danger)",
          subtle: "var(--status-danger-subtle)"
        }
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;
