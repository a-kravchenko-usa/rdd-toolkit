import { defineConfig } from "vitest/config";

// Story v2/012 (`Q-018`): after a run, a global teardown fails when the run left a process running under this workspace.
export default defineConfig({
  test: { globalSetup: ["./test/global-teardown.ts"] },
});
