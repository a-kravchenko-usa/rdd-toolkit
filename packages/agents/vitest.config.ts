import { defineConfig } from "vitest/config";
import { testLoad } from "../../tests/support/test-load.mjs";

// Story v3/002: no test of this workspace can reach an AI agent installed on the machine.
export default defineConfig({
  test: testLoad("packages/agents", { setupFiles: ["../../tests/support/no-real-agents.mjs"] }),
});
