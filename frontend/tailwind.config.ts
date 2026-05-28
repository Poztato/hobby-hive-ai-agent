import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Hobby Hive design system — see specs/03-ui-design.md
        primary: {
          DEFAULT: "#0d9488", // teal-600
          light: "#14b8a6",   // teal-500
          dark: "#0f766e",    // teal-700
        },
        secondary: {
          DEFAULT: "#f59e0b", // amber-500
          light: "#fcd34d",   // amber-300
          dark: "#d97706",    // amber-600
        },
        surface: "#ffffff",
        background: "#fafaf9",
        muted: "#78716c",     // stone-500
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "12px",
      },
      animation: {
        "slide-up": "slideUp 150ms ease-out",
        "pulse-slow": "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        slideUp: {
          "0%": { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
