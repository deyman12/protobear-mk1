/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#08090c",
        charcoal: "#12141a",
        cyan: { DEFAULT: "#3ef0ff", dim: "#0a3a44" },
        amber: { DEFAULT: "#ffb347", dim: "#3a2a10" },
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
