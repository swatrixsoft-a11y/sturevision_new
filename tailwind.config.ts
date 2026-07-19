import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        // Sturevision brand colors — Emerald + Gold
        brand: {
          emerald: "#10b981",
          gold: "#f59e0b",
          "emerald-dark": "#059669",
          "gold-dark": "#d97706",
        },
        // Canonical dark-green backgrounds — kept for reference/rollback,
        // superseded by `paper` now that the app runs on a light base.
        ink: {
          DEFAULT: "#0b1714",
          panel: "#102420",
          elevated: "#152e28",
        },
        // Canonical light backgrounds — near-white with a faint emerald
        // tint for brand cohesion, replacing `ink` as the base surface set.
        paper: {
          DEFAULT: "#ffffff",
          panel: "#f6f9f8",
          elevated: "#eef3f1",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
        display: ["var(--font-display)", "var(--font-geist-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      backgroundImage: {
        "gradient-brand": "linear-gradient(135deg, #10b981 0%, #f59e0b 100%)",
        "gradient-dark": "linear-gradient(160deg, #0d1f1a 0%, #0b1714 45%, #0a1a15 100%)",
        "gradient-light": "linear-gradient(160deg, #ffffff 0%, #f3f8f6 50%, #eef5f1 100%)",
        "gradient-card": "linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(245,158,11,0.1) 100%)",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 6s ease-in-out infinite",
        "glow": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        glow: {
          from: { boxShadow: "0 0 20px rgba(16,185,129,0.3)" },
          to: { boxShadow: "0 0 40px rgba(16,185,129,0.6)" },
        },
      },
      boxShadow: {
        "brand": "0 0 30px rgba(16,185,129,0.3)",
        "brand-lg": "0 0 60px rgba(16,185,129,0.4)",
        "gold": "0 0 30px rgba(245,158,11,0.35)",
        "card": "0 4px 24px rgba(0,0,0,0.4)",
      },
    },
  },
  plugins: [],
};

export default config;
