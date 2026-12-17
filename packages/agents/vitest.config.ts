import { defineConfig } from "vitest/config";

// Story v3/002: no test of this workspace can reach an AI agent installed on the machine.
export default defineConfig({
  test: { setupFiles: ["../../tests/support/no-real-agents.mjs"] },
});
