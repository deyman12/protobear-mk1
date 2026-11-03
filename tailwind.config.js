/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#08090c",
        charcoal: "#12141a",
        // theme-following accents — the RGB triplet variables are overridden per
        // selected sentinel (see index.css + App.tsx dataset.variant)
        cyan: { DEFAULT: "rgb(var(--pb-cyan) / <alpha-value>)", dim: "rgb(var(--pb-cyan-dim) / <alpha-value>)" },
        amber: { DEFAULT: "rgb(var(--pb-amber) / <alpha-value>)", dim: "rgb(var(--pb-amber-dim) / <alpha-value>)" },
      },
      fontFamily: {
        mono: ["'JetBrains Mono'", "'SFMono-Regular'", "monospace"],
        display: ["'Space Grotesk'", "'Inter'", "sans-serif"],
      },
      keyframes: {
        blink: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0" } },
        sweep: { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(100%)" } },
        flicker: {
          "0%,100%": { opacity: "1" },
          "92%": { opacity: "1" },
          "94%": { opacity: "0.4" },
          "96%": { opacity: "1" },
        },
      },
      animation: {
        blink: "blink 1.1s step-end infinite",
        sweep: "sweep 2.6s linear infinite",
        flicker: "flicker 4s linear infinite",
      },
    },
  },
  plugins: [],
};
