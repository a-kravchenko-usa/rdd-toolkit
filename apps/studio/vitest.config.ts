import { defineConfig } from "vitest/config";
import { testLoad } from "../../tests/support/test-load.mjs";

// Page tests render components with `react-dom/server`; the JSX runtime is the automatic one, as in the build.
// Story v2/004: many files start real shells on pseudo-terminals, floods and whole Studio instances; run them four at a time, so that a busy host
// cannot starve a shell or a listing past the bounds the tests assert (seen as load-dependent flakes at ten or more workers).
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  // Story v2/012 (`Q-018`): after a run, a global teardown fails when the run left a process running under this workspace (it reports, never stops).
  // Story v3/002: no test of this workspace can reach an AI agent installed on the machine.
  test: testLoad("apps/studio", { maxWorkers: 4, globalSetup: ["./test/global-teardown.ts"], setupFiles: ["../../tests/support/no-real-agents.mjs"] }),
});
