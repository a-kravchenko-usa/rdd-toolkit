import { defineConfig } from "vitest/config";

// Page tests render components with `react-dom/server`; the JSX runtime is the automatic one, as in the build.
// Story v2/004: many files start real shells on pseudo-terminals, floods and whole Studio instances; run them four at a time, so that a busy host
// cannot starve a shell or a listing past the bounds the tests assert (seen as load-dependent flakes at ten or more workers).
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: { maxWorkers: 4 },
});
