import { defineConfig } from "vitest/config";

// One file at a time: each test launches a real browser, and the layout measurements must not compete for the machine.
export default defineConfig({
  test: { include: ["test/**/*.test.ts"], fileParallelism: false, testTimeout: 120_000, hookTimeout: 120_000, setupFiles: ["../support/no-real-agents.mjs"] },
});
