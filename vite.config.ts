import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages project pages serve under /protobear-mk1/ — the CI workflow sets
// GITHUB_PAGES=1 so builds there get the subpath base; local dev/build stays at /
const base = process.env.GITHUB_PAGES ? "/protobear-mk1/" : "/";

/**
 * The site promises zero runtime network requests; a production CSP makes that
 * promise enforceable instead of aspirational. Build-only so Vite's HMR
 * websocket and dev-injected styles keep working locally.
 */
function contentSecurityPolicy(): Plugin {
  const policy = [
    "default-src 'self'",
    // three-stdlib's GLTF loader compiles its bundled Draco decoder with
    // WebAssembly even for uncompressed GLBs — allow wasm, never eval.
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");
  return {
    name: "pb-csp",
    apply: "build",
    transformIndexHtml(html) {
      const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;
      return html.replace("</head>", `    ${meta}\n  </head>`);
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), contentSecurityPolicy()],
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
