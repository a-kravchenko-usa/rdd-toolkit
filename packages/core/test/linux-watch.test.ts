import { mkdirSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tempDir, write } from "./initialization-helpers.js";

// Story v2.2/004, slice 3 (plan §2.2, FR-006, AC-006): the Linux watch, one watch per observed folder. Real notifications on real temporary
// trees; the system limits (ENOSPC, EMFILE) are injected where `fs.watch` is called, the only seam. Linux only.

const seam = vi.hoisted(() => ({ calls: [] as string[], failWith: undefined as undefined | { code: string; after: number } }));
vi.mock("node:fs", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs")>();
  return {
    ...original,
    watch: (...args: Parameters<typeof original.watch>) => {
      seam.calls.push(String(args[0]));
      if (seam.failWith !== undefined && seam.calls.length > seam.failWith.after) throw Object.assign(new Error(seam.failWith.code), { code: seam.failWith.code });
      return (original.watch as (...a: unknown[]) => unknown)(...args);
    },
  };
});

const { createProjectFileSystem } = await import("../src/initialization/project-file-system.js");

const linux = process.platform === "linux";
const LIMITS = { maxEntries: 20_000, maxDepth: 32 };
const closers: Array<() => void> = [];

afterEach(() => {
  for (const close of closers.splice(0)) close();
  seam.calls.length = 0;
  seam.failWith = undefined;
});

interface Run {
  readonly root: string;
  readonly seen: Array<string | undefined>;
  readonly errors: string[];
  readonly close: () => void;
}

async function start(root: string, limits = LIMITS, areas: readonly string[] = ["knowledge"]): Promise<Run & { readonly status: string; readonly code?: string }> {
  const seen: Array<string | undefined> = [];
  const errors: string[] = [];
  const started = await createProjectFileSystem(root).watchRoot({ onNotification: (p) => seen.push(p), onError: (c) => errors.push(c) }, { areas, limits });
  if (started.status !== "started") return { root, seen, errors, close: () => undefined, status: started.status, ...(started.status === "unavailable" ? { code: started.code } : {}) };
  closers.push(started.close);
  return { root, seen, errors, close: started.close, status: "started" };
}

/** Waits for a notification; `provoke` repeats the change at each poll (a watch may start a moment after it returns). */
function waitFor(seen: Array<string | undefined>, predicate: (p: string | undefined) => boolean, provoke?: () => void, limitMs = 5_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const limit = setTimeout(() => {
      clearInterval(check);
      reject(new Error(`no matching notification; saw ${JSON.stringify(seen)}`));
    }, limitMs);
    const check = setInterval(() => {
      if (seen.some(predicate)) {
        clearTimeout(limit);
        clearInterval(check);
        resolve();
      } else provoke?.();
    }, 25);
  });
}
const quiet = (ms = 300): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe.skipIf(!linux)("the Linux watch: one watch per observed folder", () => {
  it("reports a creation, an edit, a rename and a removal beneath an area, at any depth, as project-relative paths", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge/a/b/c"), { recursive: true });
    const run = await start(root);
    expect(run.status).toBe("started");
    let round = 0;
    await waitFor(run.seen, (p) => p === "knowledge/a/b/c/new.md", () => write(root, "knowledge/a/b/c/new.md", `${round++}`));
    writeFileSync(path.join(root, "knowledge/a/b/c/new.md"), "edited");
    run.seen.length = 0;
    renameSync(path.join(root, "knowledge/a/b"), path.join(root, "knowledge/a/moved"));
    await waitFor(run.seen, (p) => p === "knowledge/a/moved");
    await waitFor(run.seen, (p) => p === "knowledge/a/b");
    run.seen.length = 0;
    rmSync(path.join(root, "knowledge/a/moved"), { recursive: true });
    await waitFor(run.seen, (p) => p === "knowledge/a/moved");
    for (const p of run.seen) {
      if (p === undefined) continue;
      expect(path.isAbsolute(p)).toBe(false);
      expect(p).not.toContain(root);
    }
  });

  it("watches again the folders of a moved or recreated folder, and a folder recreated under the same name reports what is created in it", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge/a/inner"), { recursive: true });
    const run = await start(root);
    rmSync(path.join(root, "knowledge/a"), { recursive: true });
    await waitFor(run.seen, (p) => p === "knowledge/a");
    mkdirSync(path.join(root, "knowledge/a/inner"), { recursive: true });
    let round = 0;
    await waitFor(run.seen, (p) => p === "knowledge/a/inner/again.md", () => write(root, "knowledge/a/inner/again.md", `${round++}`));
  });

  it("reports a folder watched anew as itself, so that what was created in it before its watch existed is examined", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge"));
    const run = await start(root);
    // A whole tree is moved in: its files exist before any watch of its folders does.
    const staged = tempDir("rdd-linux-staged-");
    write(staged, "tree/deep/er/early.md", "x");
    run.seen.length = 0;
    renameSync(path.join(staged, "tree"), path.join(root, "knowledge/tree"));
    await waitFor(run.seen, (p) => p === "knowledge/tree");
    await waitFor(run.seen, (p) => p === "knowledge/tree/deep");
    await waitFor(run.seen, (p) => p === "knowledge/tree/deep/er");
  });

  it("sees an area appear and disappear, through the root folder alone", async () => {
    const root = tempDir();
    const run = await start(root);
    mkdirSync(path.join(root, "knowledge"));
    await waitFor(run.seen, (p) => p === "knowledge");
    let round = 0;
    await waitFor(run.seen, (p) => p === "knowledge/first.md", () => write(root, "knowledge/first.md", `${round++}`));
    run.seen.length = 0;
    rmSync(path.join(root, "knowledge"), { recursive: true });
    await waitFor(run.seen, (p) => p === "knowledge");
  });

  it("watches nothing outside the areas: a change deep in another folder of the project is not reported, while one in the area is", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge"));
    mkdirSync(path.join(root, "node_modules/pkg/deep"), { recursive: true });
    const run = await start(root);
    expect(seam.calls.every((target) => target.startsWith("/proc/self/fd/") && target.endsWith("/."))).toBe(true);
    write(root, "node_modules/pkg/deep/x.js", "x");
    let round = 0;
    await waitFor(run.seen, (p) => p === "knowledge/control.md", () => write(root, "knowledge/control.md", `${round++}`));
    await quiet();
    expect(run.seen.filter((p) => p?.startsWith("node_modules/pkg"))).toEqual([]);
  });

  it("never follows a link: a link in the area is not watched and what is created behind it is not reported", async () => {
    const root = tempDir();
    const outside = tempDir("rdd-linux-outside-");
    mkdirSync(path.join(root, "knowledge"));
    symlinkSync(outside, path.join(root, "knowledge/elsewhere"));
    const run = await start(root);
    write(outside, "created.md", "x");
    let round = 0;
    await waitFor(run.seen, (p) => p === "knowledge/control.md", () => write(root, "knowledge/control.md", `${round++}`));
    await quiet();
    expect(run.seen.filter((p) => p?.startsWith("knowledge/elsewhere/"))).toEqual([]);
    expect(readdirSync(outside)).toEqual(["created.md"]);
  });

  it("honours the bounds: folders deeper than the depth bound, and beyond the entry bound, are not watched", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge/l1/l2/l3"), { recursive: true });
    const run = await start(root, { maxEntries: 20_000, maxDepth: 2 });
    // The area is level 0, `l1` level 1; `l1/l2` is level 2, which is listed as an entry and not read: it is not watched.
    expect(seam.calls).toHaveLength(3); // the root, the area and l1
    let round = 0;
    await waitFor(run.seen, (p) => p === "knowledge/l1/control.md", () => write(root, "knowledge/l1/control.md", `${round++}`));
    write(root, "knowledge/l1/l2/hidden.md", "x");
    await quiet();
    expect(run.seen.filter((p) => p === "knowledge/l1/l2/hidden.md")).toEqual([]);
    for (const close of closers.splice(0)) close();

    seam.calls.length = 0;
    const many = tempDir();
    for (let index = 0; index < 20; index++) mkdirSync(path.join(many, `knowledge/f${index}/sub`), { recursive: true });
    const bounded = await start(many, { maxEntries: 6, maxDepth: 32 });
    expect(bounded.status).toBe("started");
    expect(seam.calls.length).toBeGreaterThan(1);
    expect(seam.calls.length).toBeLessThan(10);
  });

  it("reports a failure to start, with the system's code, and holds nothing", async () => {
    for (const code of ["ENOSPC", "EMFILE"]) {
      const root = tempDir();
      mkdirSync(path.join(root, "knowledge/a"), { recursive: true });
      seam.failWith = { code, after: 1 };
      const run = await start(root);
      expect(run.status).toBe("unavailable");
      expect(run.code).toBe(code);
      seam.failWith = undefined;
      seam.calls.length = 0;
    }
  });

  it("closes everything and reports the code when a watch cannot be placed after the start", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge"));
    const run = await start(root);
    expect(run.status).toBe("started");
    seam.failWith = { code: "ENOSPC", after: seam.calls.length };
    mkdirSync(path.join(root, "knowledge/late"));
    await waitFor(run.errors as unknown as Array<string | undefined>, (code) => code === "ENOSPC");
    seam.failWith = undefined;
    run.seen.length = 0;
    write(root, "knowledge/after.md", "x");
    await quiet();
    expect(run.seen, "nothing is delivered after the failure").toEqual([]);
  });

  it("stops delivering after close, silently; close is idempotent and holds no descriptor", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge/a"), { recursive: true });
    const before = readdirSync("/proc/self/fd").length;
    const run = await start(root);
    run.close();
    run.close();
    run.seen.length = 0;
    write(root, "knowledge/a/later.md", "x");
    await quiet();
    expect(run.seen).toEqual([]);
    expect(run.errors).toEqual([]);
    expect(readdirSync("/proc/self/fd").length).toBeLessThanOrEqual(before + 1);
  });

  it("sends one unnamed hint after the setup, which closes the gap between the first scan and the watch", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge"));
    const run = await start(root);
    await waitFor(run.seen, (p) => p === undefined);
  });
});
