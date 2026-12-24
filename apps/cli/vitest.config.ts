import { defineConfig } from "vitest/config";
import { testLoad } from "../../tests/support/test-load.mjs";

// Story v2/012 (`Q-018`): after a run, a global teardown fails when the run left a process running under this workspace.
export default defineConfig({
  // Story v3/002: no test of this workspace can reach an AI agent installed on the machine.
  test: testLoad("apps/cli", { globalSetup: ["./test/global-teardown.ts"], setupFiles: ["../../tests/support/no-real-agents.mjs"] }),
});
