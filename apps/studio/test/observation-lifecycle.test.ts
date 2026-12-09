import { lstatSync, readFileSync, readdirSync, readlinkSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage } from "./observation-client.js";
import { ManualWatch, cleanupObservationRoots, temporaryProject, put } from "./observation-helpers.js";

// Story v2/003, slice 2 (FR-011, FR-028, AC-010, AC-026): what observation leaves behind, on every ending.

const FAST = { quietMs: 20, maxHintMs: 100, fullMs: 400, flushMs: 20, retryMs: 100, maxHints: 1_000 };
const instances: TestInstance[] = [];

afterEach(async () => {
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  cleanupObservationRoots();
});

/** Everything observable about a tree: names, types, sizes, modes, modification times, link targets and content, apart from the instance's own lock. */
function snapshot(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory)) {
      const full = path.join(directory, name);
      const relative = path.relative(root, full);
      if (relative === path.join(".rdd", "studio.lock")) continue;
      const stat = lstatSync(full);
      const kind = stat.isSymbolicLink() ? `->${readlinkSync(full)}` : stat.isFile() ? readFileSync(full).toString("base64") : "";
      // The `.rdd` directory's own size and modification time record the instance's lock coming and going, which is not observation's.
      out.push(relative === ".rdd" ? `${relative}|${stat.mode}` : `${relative}|${stat.mode}|${stat.size}|${stat.mtimeMs}|${kind}`);
      if (stat.isDirectory()) walk(full);
    }
  };
  walk(root);
  return out.sort();
}

const resources = (): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const name of process.getActiveResourcesInfo()) counts[name] = (counts[name] ?? 0) + 1;
  return counts;
};

/** True when no kind of handle outnumbers what the baseline had. */
const notAbove = (now: Record<string, number>, baseline: Record<string, number>): boolean => Object.entries(now).every(([name, count]) => count <= (baseline[name] ?? 0));

async function settled(predicate: () => boolean): Promise<void> {
  for (let index = 0; index < 100 && !predicate(); index++) await new Promise((resolve) => setTimeout(resolve, 20));
}

describe("what observation leaves behind (AC-010, AC-026)", () => {
  it("reads and writes nothing in the project: the tree is byte for byte what it was, apart from the instance's lock", async () => {
    const root = temporaryProject();
    put(root, ".rdd/manifest.json", "{}");
    put(root, "knowledge/a/b.md", "content");
    put(root, "AGENTS.md", "agents");
    const before = snapshot(root);
    const instance = await startInstance({ root, hooks: { observation: { intervals: FAST } } });
    const page = await connectPage(instance);
    await page.converged(root);
    expect(snapshot(root)).toEqual(before);
    expect(await instance.stop("SIGINT")).toEqual({ status: "stopped" });
    expect(snapshot(root)).toEqual(before);
  });

  it.each(["SIGINT", "SIGTERM", "SIGHUP"])("on %s, the watch, the timers and every handle of observation are gone, and the project can be served again at once", async (signal) => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const baseline = resources();
    const instance = await startInstance({ root, hooks: { observation: { intervals: FAST } } });
    const page = await connectPage(instance);
    await page.converged(root);
    expect(await instance.stop(signal)).toEqual({ status: "stopped" });
    await settled(() => notAbove(resources(), baseline));
    expect(notAbove(resources(), baseline), JSON.stringify({ now: resources(), baseline })).toBe(true);
    const again = await startInstance({ root, hooks: { observation: { intervals: FAST } } });
    instances.push(again);
    const second = await connectPage(again);
    await second.converged(root);
  });

  it("ends within the bound while the first scan is held, abandoning it (never awaiting it)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const watch = new ManualWatch();
    const instance = await startInstance({ root, hooks: { observation: { intervals: FAST, watch: watch.start, holdFirstScan: () => new Promise<void>(() => undefined) } } });
    const started = Date.now();
    expect(await instance.stop("SIGTERM")).toEqual({ status: "stopped" });
    expect(Date.now() - started).toBeLessThan(5_000);
    expect(watch.closed).toBe(true);
  });

  it("ends within the bound while the notification mechanism is failing", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const instance = await startInstance({ root, hooks: { observation: { intervals: FAST, watch: async () => ({ status: "unavailable", code: "EMFILE" }) } } });
    const page = await connectPage(instance);
    await page.until((view) => view.status.kind === "not-current");
    const started = Date.now();
    expect(await instance.stop("SIGTERM")).toEqual({ status: "stopped" });
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it("ends the observation when the server fails after it started, and when the end is asked for the moment the instance is ready", async () => {
    const root = temporaryProject();
    const watch = new ManualWatch();
    const failing = await startInstance({
      root,
      hooks: { observation: { intervals: FAST, watch: watch.start }, serving: (control) => queueMicrotask(() => control.fail(Object.assign(new Error("injected"), { code: "EINJECTED" }))) },
    });
    expect(await failing.result).toEqual({ status: "failed", code: "EINJECTED" });
    expect(watch.closed).toBe(true);

    const other = temporaryProject();
    const watchTwo = new ManualWatch();
    const quick = await startInstance({ root: other, hooks: { observation: { intervals: FAST, watch: watchTwo.start }, serving: () => undefined } });
    expect(await quick.stop("SIGINT")).toEqual({ status: "stopped" });
    expect(watchTwo.closed).toBe(true);
  });

  it("starts no process: nothing but the instance's own channel and listener exists beyond what the baseline had", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const before = process.getActiveResourcesInfo().filter((name) => /Process/.test(name));
    const instance = await startInstance({ root, hooks: { observation: { intervals: FAST } } });
    instances.push(instance);
    const page = await connectPage(instance);
    await page.converged(root);
    expect(process.getActiveResourcesInfo().filter((name) => /Process/.test(name))).toEqual(before);
  });
});
