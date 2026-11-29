import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1b2430",
        muted: "#5c6b7a",
        line: "#d5dde6",
        paper: "#f3f6f8",
        panel: "#ffffff",
        accent: "#0f4c81",
        amber: "#8a5a00",
        danger: "#8f2d2d",
        ok: "#1f6b45",
      },
      fontFamily: {
        sans: ['"Segoe UI"', "system-ui", "sans-serif"],
        mono: ['"Cascadia Mono"', "Consolas", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
