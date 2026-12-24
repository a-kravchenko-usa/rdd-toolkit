import { configDefaults, defineConfig } from "vitest/config";
import { workerLimit } from "../../tests/support/test-load.mjs";

// The files that use the shared Toolkit package, which the global setup builds and installs twice. They are a project of their own,
// so a run that selects none of them (the ordinary set, Story v2.4/004) does not pay for that setup.
const sharedPackage = [
  "coverage",
  "fixtures",
  "installed",
  "installed-codex",
  "installed-launcher",
  "installed-studio",
  "matrix",
  "safeguard",
  "scenarios",
  "terminal-feasibility",
].map((name) => `test/${name}.test.ts`);

export default defineConfig({
  test: {
    maxWorkers: workerLimit(),
    // Story v3/002: no test of this workspace can reach an AI agent installed on the machine.
    setupFiles: ["../../tests/support/no-real-agents.mjs"],
    projects: [
      { extends: true, test: { name: "shared-package", include: sharedPackage, globalSetup: ["./test/global-setup.ts"] } },
      // Negated include patterns, not `exclude`: Vitest 5.1.2 drops a command-line `--exclude` for a project that declares its own `exclude`.
      { extends: true, test: { name: "other", include: [...configDefaults.include, ...sharedPackage.map((file) => `!${file}`)] } },
    ],
  },
});
