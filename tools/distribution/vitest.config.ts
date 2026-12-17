import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./test/global-setup.ts"],
    // Story v3/002: no test of this workspace can reach an AI agent installed on the machine.
    setupFiles: ["../../tests/support/no-real-agents.mjs"],
  },
});
