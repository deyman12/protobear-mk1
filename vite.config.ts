import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages project pages serve under /protobearmk1/ — the CI workflow sets
// GITHUB_PAGES=1 so builds there get the subpath base; local dev/build stays at /
const base = process.env.GITHUB_PAGES ? "/protobearmk1/" : "/";

export default defineConfig({
  base,
  plugins: [react()],
  // authored character models are binary assets — Vite must not parse them
  assetsInclude: ["**/*.glb"],
  resolve: {
    // mirrors tsconfig.json paths; no node:url needed, so vite.config.ts typechecks
    alias: { "@": "/src" },
  },
  build: {
    target: "es2020",
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Rolldown (Vite 8) names dependency groups this way; `manualChunks`
        // is no longer an object map.
        codeSplitting: {
          groups: [
            { name: "three", test: /node_modules[\\/]three[\\/]/ },
            { name: "r3f", test: /node_modules[\\/]@react-three[\\/]/ },
          ],
        },
      },
    },
  },
});
