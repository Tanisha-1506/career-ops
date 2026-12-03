import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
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
        secondary: {
          DEFAULT: "var(--secondary-indigo)",
          foreground: "var(--secondary-foreground)",
          sage: "var(--secondary-sage)"
        },
        cta: {
          DEFAULT: "var(--cta-amber)",
          foreground: "var(--cta-foreground)",
          subtle: "var(--cta-subtle)",
          text: "var(--cta-text)"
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
        sans: [
          "var(--font-sans)",
          "Inter",
          "Segoe UI",
          "system-ui",
          "-apple-system",
          "sans-serif"
        ],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "Cascadia Code",
          "SFMono-Regular",
          "monospace"
        ]
      }
    }
  },
  plugins: []
};

export default config;
