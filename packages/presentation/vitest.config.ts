import { defineConfig } from "vitest/config";

// The foundation's tests render components with `react-dom/server`; the JSX runtime is the automatic one, as in the build (Story v3/005, Slice 6).
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: { include: ["test/**/*.test.{ts,tsx}"], setupFiles: ["../../tests/support/no-real-agents.mjs"] },
});
