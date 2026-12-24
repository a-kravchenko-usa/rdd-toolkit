// How much of the computer a test run may use (TEST_METHODOLOGY.md, "Computer load"). Every workspace's Vitest configuration takes its
// worker limit from here, so that it holds for every way of running tests: `npm test` in all its forms, `test:fast`, the Linux
// containers and a direct `vitest run`. The reporter runs one workspace after the other and refuses a second run beside a first one,
// so the limit of one workspace is the limit of the whole run.
import { availableParallelism } from "node:os";

/** At least two processor cores stay free, or one on a computer with four or fewer. The number follows the computer. */
export function workerLimit(cores = availableParallelism()) {
  return Math.max(1, cores <= 4 ? cores - 1 : cores - 2);
}

/**
 * The test files that measure time, per workspace. They run alone, one after the other, when all other files of their workspace are done.
 * A file belongs here when one of its tests compares a measured time with a limit of three seconds or less, or prints a measured figure.
 * Larger limits only catch a hang and are not measurements. `tests/browser` is not listed: it always runs one file at a time.
 */
export const TIMING_TESTS = {
  "apps/cli": [
    "test/documents-performance.test.ts",
    "test/studio-observation-scenarios.test.ts",
    "test/studio-process.test.ts",
    "test/studio-scenarios.test.ts",
    "test/studio-terminal-scenarios.test.ts",
  ],
  "apps/studio": [
    "test/attachments-performance.test.ts",
    "test/commands-continue.test.ts",
    "test/commands-dispatch.test.ts",
    "test/context-scenarios.test.ts",
    "test/documents-archive-measurement.test.ts",
    "test/lifecycle.test.ts",
    "test/observation-performance.test.ts",
    "test/opener.test.ts",
    "test/page/documents-performance.test.ts",
    "test/records-measurement.test.ts",
    "test/reporting-socket.test.ts",
    "test/server.test.ts",
    "test/terminal-performance.test.ts",
    "test/working-tree.test.ts",
  ],
  "packages/agents": ["test/detection.test.ts", "test/run-agent-command.test.ts"],
  "packages/core": ["test/linux-watch-large.test.ts"],
  "packages/presentation": ["test/preview/html-images.test.ts", "test/world/city-measurement.test.tsx"],
};

const DEFAULT_INCLUDE = ["**/*.{test,spec}.?(c|m)[jt]s?(x)"];

/**
 * The `test` part of a workspace's Vitest configuration: its own options with the worker limit (a lower one of the workspace stays), and,
 * when the workspace has tests that measure time, those as a project of their own that runs last with one worker.
 */
export function testLoad(workspace, options = {}) {
  const { include = DEFAULT_INCLUDE, maxWorkers = Number.POSITIVE_INFINITY, ...rest } = options;
  const limited = { ...rest, maxWorkers: Math.min(maxWorkers, workerLimit()) };
  const timing = TIMING_TESTS[workspace];
  if (timing === undefined) return { ...limited, include };
  return {
    ...limited,
    projects: [
      // Negated include patterns, not `exclude`: Vitest 5.1.2 drops a command-line `--exclude` for a project that declares its own `exclude`.
      { extends: true, test: { name: "parallel", include: [...include, ...timing.map((file) => `!${file}`)] } },
      { extends: true, test: { name: "timing", include: timing, maxWorkers: 1, fileParallelism: false, sequence: { groupOrder: 1 } } },
    ],
  };
}
