import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Logic modules only: React components and the canvas layers need a DOM
      // and are covered by the browser probes, not Vitest. Counting every file
      // here would report ~2 % and tell us nothing about the logic we can test.
      include: [
        "src/state/**/*.ts",
        "src/lib/**/*.ts",
        "src/content/**/*.ts",
      ],
      exclude: ["src/**/*.test.ts", "src/**/*.d.ts"],
      reporter: ["text", "json-summary"],
      // Ratchet, set just under the measured baseline (line 65 / branch 66 /
      // statement 63 / function 44). Raise — never lower — when a change adds
      // coverage; the CI job runs this variant so a regression fails the build.
      thresholds: {
        lines: 60,
        branches: 60,
        statements: 60,
        functions: 40,
      },
    },
  },
});
