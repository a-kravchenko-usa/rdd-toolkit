// The quick pre-push gate's unit tests (`npm run test:fast`). Internal development infrastructure: see tests/README.md.
//
// A selection of the existing tests of the library workspaces, run by one Vitest process and recorded nowhere
// (it never writes tests/status/TEST-STATUS.md, so it is not verification evidence and replaces no gate of TEST_METHODOLOGY.md).
// Excluded on purpose, by name: tests that start processes, race the file system or the clock, or exercise faults and
// concurrency (they are the slow and the environment-dependent ones), and every workspace that holds integration, browser,
// real-agent, distribution or release-qualification tests (apps/*, tools/*, tests/*).
import { defineConfig } from "vitest/config";
import { TIMING_TESTS, workerLimit } from "./tests/support/test-load.mjs";

const noRealAgents = "../../tests/support/no-real-agents.mjs";

// The worker limit and the tests that measure time (alone, after the others) come from tests/support/test-load.mjs, as in the workspaces.
const library = (dir, name, { exclude = [], setupFiles = [], oxc } = {}) => {
  const timing = TIMING_TESTS[dir] ?? [];
  const project = (label, include, left, load) => ({
    root: dir,
    ...(oxc ? { oxc } : {}),
    test: { name: label, include, exclude: ["**/node_modules/**", "**/dist/**", ...exclude, ...left], setupFiles, ...load },
  });
  return [
    project(name, ["test/**/*.test.{ts,tsx}"], timing, { maxWorkers: workerLimit() }),
    ...(timing.length === 0 ? [] : [project(`${name}-timing`, timing, [], { maxWorkers: 1, fileParallelism: false, sequence: { groupOrder: 1 } })]),
  ];
};

export default defineConfig({
  test: {
    maxWorkers: workerLimit(),
    projects: [
      ...library("packages/schemas", "schemas"),
      ...library("packages/methodology", "methodology"),
      ...library("public-documentation", "public-documentation"),
      ...library("packages/core", "core", {
        exclude: [
          "test/*-faults.test.ts", // injected failures
          "test/*-concurrency.test.ts", // races between processes
          "test/*-access.test.ts", // permissions of the real file system
          "test/*-permissions.test.ts",
          "test/observation-*.test.ts", // watchers and clocks
        ],
      }),
      ...library("packages/agents", "agents", {
        exclude: ["test/session.test.ts", "test/detection.test.ts"], // start processes
        setupFiles: [noRealAgents],
      }),
      ...library("packages/presentation", "presentation", {
        oxc: { jsx: { runtime: "automatic" } },
        setupFiles: [noRealAgents],
      }),
    ],
  },
});
