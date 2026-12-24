import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { testLoad, TIMING_TESTS, workerLimit } from "../../support/test-load.mjs";
import { acquireRunLock } from "../src/lock.js";
import { discoverWorkspaces } from "../src/workspaces.js";

// TEST_METHODOLOGY.md, "Computer load": what a test run may take of the computer, for every workspace and every supported command.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const workspaces = discoverWorkspaces(root).map((workspace) => workspace.dir);

interface Load {
  maxWorkers?: number;
  fileParallelism?: boolean;
  projects?: Array<{ test: { name: string; include: string[]; maxWorkers?: number; fileParallelism?: boolean; sequence?: { groupOrder?: number } } }>;
}
const loadOf = async (file: string): Promise<Load> => ((await import(pathToFileURL(path.join(root, file)).href)) as { default: { test?: Load } }).default.test ?? {};

describe("the worker limit", () => {
  it("leaves two cores free, or one on a computer with four or fewer, and never less than one worker", () => {
    expect([1, 2, 3, 4, 5, 6, 8, 10, 16].map((cores) => workerLimit(cores))).toEqual([1, 1, 2, 3, 3, 4, 6, 8, 14]);
  });

  it("keeps a lower limit of a workspace and lowers a higher one", () => {
    expect(testLoad("apps/other", { maxWorkers: 1 }).maxWorkers).toBe(1);
    expect(testLoad("apps/other", { maxWorkers: 1_000 }).maxWorkers).toBe(workerLimit());
    expect(testLoad("apps/other").maxWorkers).toBe(workerLimit());
  });

  it.each(workspaces)("holds in the configuration of %s", async (dir) => {
    const load = await loadOf(`${dir}/vitest.config.ts`);
    const own = load.fileParallelism === false ? 1 : load.maxWorkers;
    expect(own).toBeDefined();
    expect(own).toBeLessThanOrEqual(workerLimit());
    for (const { test } of load.projects ?? []) expect(test.maxWorkers ?? 1).toBeLessThanOrEqual(workerLimit());
  });

  it("holds in the fast gate, for each of its projects, and for the build before a run", async () => {
    const load = await loadOf("vitest.fast.config.mjs");
    expect(load.maxWorkers).toBe(workerLimit());
    expect(load.projects?.length).toBeGreaterThan(0);
    for (const { test } of load.projects ?? []) expect(test.maxWorkers).toBeLessThanOrEqual(workerLimit());
    expect((JSON.parse(readFileSync(path.join(root, "turbo.json"), "utf8")) as { concurrency?: string }).concurrency).toBe("75%");
  });
});

describe("the tests that measure time", () => {
  it.each(Object.keys(TIMING_TESTS))("run last and one at a time in %s, and nothing else is left out", async (dir) => {
    const files = TIMING_TESTS[dir] ?? [];
    for (const file of files) expect(existsSync(path.join(root, dir, file)), file).toBe(true);
    const projects = (await loadOf(`${dir}/vitest.config.ts`)).projects ?? [];
    expect(projects.map(({ test }) => test.name)).toEqual(["parallel", "timing"]);
    const [parallel, timing] = projects.map(({ test }) => test);
    expect(timing).toMatchObject({ include: files, maxWorkers: 1, fileParallelism: false, sequence: { groupOrder: 1 } });
    expect(parallel?.sequence).toBeUndefined();
    expect(parallel?.include.filter((pattern) => pattern.startsWith("!"))).toEqual(files.map((file) => `!${file}`));
  });

  it("are listed when their name says that they measure", () => {
    for (const dir of workspaces.filter((workspace) => workspace !== "tests/browser" && existsSync(path.join(root, workspace, "test")))) {
      const named = readdirSync(path.join(root, dir, "test"), { recursive: true, encoding: "utf8" }).filter((file) => /(performance|measurement)[^/\\]*\.test\.tsx?$/.test(file));
      for (const file of named) expect(TIMING_TESTS[dir] ?? [], dir).toContain(`test/${file.split(path.sep).join("/")}`);
    }
  });
});

describe("one recorded run at a time", () => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-run-lock-"));
  const file = path.join(directory, "lock");
  afterAll(() => rmSync(directory, { recursive: true, force: true }));

  it("refuses a second run while the first is active, and allows it after the release", () => {
    const release = acquireRunLock(file);
    expect(() => acquireRunLock(file)).toThrow(/Another test run is active on this computer \(process \d+\)/);
    expect(existsSync(file)).toBe(true);
    release();
    expect(existsSync(file)).toBe(false);
    acquireRunLock(file)();
  });

  it("takes over what a run that no longer exists left behind", () => {
    writeFileSync(file, "4242\n");
    acquireRunLock(file, () => false)();
    expect(existsSync(file)).toBe(false);
  });
});
