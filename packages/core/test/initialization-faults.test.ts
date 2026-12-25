import { mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { bundledInstalledResources, cleanRunOperations, errno, instrument, isRoot, names, skillSource, skillSourceTree, snapshot, tempDir, write } from "./initialization-helpers.js";
import type { MutatingOperation } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH } from "./initialization-manifest.js";
import { initializeProject } from "../src/index.js";
import type { InitializationResult, IntegrationSource } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";

const TOOLKIT = "0.0.0";

/**
 * The limit of the two tests that initialize a fresh project once per mutating step. Their duration grows with the number of
 * distributed files and the file system (about 6 s on a container's overlay file system), so Vitest's 5 s does not fit them.
 */
const EVERY_STEP_LIMIT_MS = 60_000;

/** The sources of the suite being defined: none (core only), or a Core-local source that installs the distributed skills. */
let SOURCES: IntegrationSource[] = [];

const run = (root: string, fileSystem: ProjectFileSystem, extra: { signal?: AbortSignal } = {}): Promise<InitializationResult> =>
  runInitialization({ root, toolkitVersion: TOOLKIT, integrationSources: SOURCES, ...extra }, fileSystem);

const initialize = (root: string): Promise<InitializationResult> => initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: SOURCES });

/** Sorted by path, with directories shown as labels (a trailing slash), as a result lists them. */
const byLabel = (labels: readonly string[]): string[] =>
  [...labels].sort((a, b) => {
    const [x, y] = [a.replace(/\/$/, ""), b.replace(/\/$/, "")];
    return x < y ? -1 : x > y ? 1 : 0;
  });

async function cleanTree(): Promise<{ names: string[]; bytes: Map<string, Buffer> }> {
  const root = tempDir();
  await initialize(root);
  const all = names(root);
  return { names: all, bytes: new Map(all.filter((n) => !n.endsWith("/")).map((n) => [n, readFileSync(path.join(root, n))])) };
}

async function expectConvergence(root: string): Promise<void> {
  const clean = await cleanTree();
  const result = await initialize(root);
  expect(["initialized", "already-initialized"]).toContain(result.status);
  expect(names(root)).toEqual(clean.names);
  for (const [name, bytes] of clean.bytes) expect(readFileSync(path.join(root, name)).equals(bytes), name).toBe(true);
}

const noTemporaries = (root: string): string[] => names(root).filter((n) => n.endsWith(".tmp"));

/** What the root holds, as the labels a result uses (directories end in a slash). */
const present = (root: string): string[] => names(root).filter((n) => !n.endsWith(".tmp"));

const MUTATING_STEPS: MutatingOperation[] = ["makeDirectory", "writeTemporary", "publish"];

describe.each([
  ["core only", false],
  ["with an integration source", true],
])("%s", (_label, withSource) => {
  beforeEach(() => {
    SOURCES = withSource ? [skillSource()] : [];
  });

  describe("a write fails at every step (AC-011)", () => {
    const CODES: Array<[string, string]> = [
      ["EACCES", "permission denied (EACCES)"],
      ["ENOSPC", "no space left on device (ENOSPC)"],
      ["EEXIST", "an entry appeared at this path after planning (EEXIST)"],
      ["EROFS", "read-only file system (EROFS)"],
      ["EDQUOT", "disk quota exceeded (EDQUOT)"],
      ["ENAMETOOLONG", "name too long (ENAMETOOLONG)"],
      ["EIO", "cannot be created (EIO)"],
    ];

    it("reports the path and the mapped reason, lists exactly what exists, writes no manifest, leaves no temporary file, and a rerun converges", async () => {
      const operations = await cleanRunOperations((fs, root) => run(root, fs));
      const failing = operations.map(([op], index) => [op, index + 1] as const).filter(([op]) => MUTATING_STEPS.includes(op));
      expect(failing.length).toBeGreaterThan(8);

      for (const [code, reason] of CODES) {
        // Every step with the first code in the list; the remaining codes at a representative sample of steps.
        const steps = code === "EACCES" ? failing : [failing[0], failing[Math.floor(failing.length / 2)], failing.at(-1)].filter((s) => s !== undefined);
        for (const [operation, target] of steps) {
          const root = tempDir();
          const result = await run(
            root,
            instrument(createProjectFileSystem(root), {
              before: (_op, _arg, count) => {
                if (count === target) throw errno(code);
              },
            }),
          );
          const label = `${code} at ${operation} #${target}`;
          expect(result.status, label).toBe("failed");
          if (result.status !== "failed") continue;
          expect(result.failure.reason, label).toBe(reason);
          expect(result.failure.path.length, label).toBeGreaterThan(0);
          expect(result.leftovers, label).toEqual([]);
          // Exactly what this run created exists; there is no manifest and no temporary file.
          expect([...result.created].sort(), label).toEqual(present(root).sort());
          expect(names(root).includes(PROJECT_MANIFEST_PATH), label).toBe(false);
          expect(noTemporaries(root), label).toEqual([]);
          await expectConvergence(root);
        }
      }
    }, EVERY_STEP_LIMIT_MS);

    it("removes a temporary file whose write failed after the file was created", async () => {
      const root = tempDir();
      const inner = createProjectFileSystem(root);
      const result = await run(root, {
        ...inner,
        writeTemporary: async (bytes) => {
          await inner.writeTemporary(bytes);
          throw errno("ENOSPC");
        },
      });
      expect(result.status).toBe("failed");
      expect(result.status === "failed" && result.failure.reason).toBe("no space left on device (ENOSPC)");
      expect(noTemporaries(root)).toEqual([]);
      await expectConvergence(root);
    });

    it("names the target file, not the temporary file, when creating a temporary file fails", async () => {
      const root = tempDir();
      const resources = await bundledInstalledResources();
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          before: (op) => {
            if (op === "writeTemporary") throw errno("EACCES");
          },
        }),
      );
      const tree = SOURCES.length > 0 ? await skillSourceTree() : { directories: [], files: [] };
      expect(result.status === "failed" && result.failure.path).toBe([...resources.map((r) => r.path), ...tree.files].sort()[0]);
    });

    it("does not catch programming errors: they propagate", async () => {
      const root = tempDir();
      const inner = createProjectFileSystem(root);
      await expect(run(root, { ...inner, makeDirectory: () => Promise.reject(new TypeError("a bug")) })).rejects.toThrow("a bug");
    });

    it.skipIf(isRoot)("a read-only root fails the real run with permission denied and creates nothing, while the preview succeeds", async () => {
      const root = tempDir();
      const { chmodSync } = await import("node:fs");
      chmodSync(root, 0o555);
      try {
        const preview = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true, integrationSources: SOURCES });
        expect(preview.status).toBe("previewed");
        const result = await initialize(root);
        const tree = SOURCES.length > 0 ? await skillSourceTree() : { directories: [], files: [] };
        expect(result).toMatchObject({ status: "failed", failure: { path: [".rdd", ...tree.directories].sort()[0], reason: "permission denied (EACCES)" }, created: [], leftovers: [] });
        expect(readdirSync(root)).toEqual([]);
      } finally {
        chmodSync(root, 0o755);
      }
    });
  });

  describe("interruption (AC-011)", () => {
    it("before anything is written: interrupted with nothing created, for a real run and a preview", async () => {
      const root = tempDir();
      const controller = new AbortController();
      controller.abort();
      for (const dryRun of [false, true]) {
        const result = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun, signal: controller.signal, integrationSources: SOURCES });
        expect(result).toEqual({ status: "interrupted", root, created: [], leftovers: [], integrationPaths: {} });
      }
      expect(names(root)).toEqual([]);
    });

    it("at every step before the manifest is published: interrupted, nothing partial, no manifest, and a rerun converges", async () => {
      const operations = await cleanRunOperations((fs, root) => run(root, fs));
      const manifestPublish = operations.findIndex(([op, target]) => op === "publish" && target === PROJECT_MANIFEST_PATH) + 1;
      expect(manifestPublish).toBeGreaterThan(0);
      for (let step = 1; step < manifestPublish; step++) {
        const root = tempDir();
        const controller = new AbortController();
        const result = await run(
          root,
          instrument(createProjectFileSystem(root), { after: (_op, _arg, count) => void (count === step && controller.abort()) }),
          { signal: controller.signal },
        );
        expect(result.status, `abort after step ${step}`).toBe("interrupted");
        if (result.status !== "interrupted") continue;
        expect([...result.created].sort(), `step ${step}`).toEqual(present(root).sort());
        expect(result.leftovers, `step ${step}`).toEqual([]);
        expect(names(root).includes(PROJECT_MANIFEST_PATH), `step ${step}`).toBe(false);
        expect(noTemporaries(root), `step ${step}`).toEqual([]);
        await expectConvergence(root);
      }
    }, EVERY_STEP_LIMIT_MS);
  });

  describe("a collision after planning (AC-020)", () => {
    const resources = bundledInstalledResources();

    async function withPlant(plant: (root: string, resourcePath: string) => void, when: "dir" | "resource"): Promise<{ root: string; result: InitializationResult; resourcePath: string }> {
      const root = tempDir();
      const resourcePath = (await resources).map((r) => r.path).sort()[0] ?? "";
      let planted = false;
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          before: (op, arg) => {
            if (planted) return;
            if ((when === "dir" && op === "makeDirectory" && arg === "knowledge") || (when === "resource" && op === "publish" && arg === resourcePath)) {
              planted = true;
              plant(root, resourcePath);
            }
          },
        }),
      );
      return { root, result, resourcePath };
    }

    it("a file at a directory path: fails and the file stays unmodified", async () => {
      const { root, result } = await withPlant((r) => writeFileSync(path.join(r, "knowledge"), "someone else's file"), "dir");
      expect(result).toMatchObject({ status: "failed", failure: { path: "knowledge", reason: "an entry appeared at this path after planning (EEXIST)" } });
      expect(readFileSync(path.join(root, "knowledge"), "utf8")).toBe("someone else's file");
      const tree = SOURCES.length > 0 ? await skillSourceTree() : { directories: [], files: [] };
      expect(result.status === "failed" && result.created).toEqual(byLabel([".rdd/", ...tree.directories.map((d) => `${d}/`)]));
      expect(names(root).includes(PROJECT_MANIFEST_PATH)).toBe(false);
    });

    it("a file, a directory and an identical file at a resource path: each fails and stays unmodified", async () => {
      const all = await resources;
      const first = [...all].sort((a, b) => (a.path < b.path ? -1 : 1))[0];
      if (first === undefined) throw new Error("no resources");
      for (const [label, plant, check] of [
        ["a file", (r: string) => writeFileSync(path.join(r, first.path), "someone else's file"), (r: string) => expect(readFileSync(path.join(r, first.path), "utf8")).toBe("someone else's file")],
        ["a directory", (r: string) => mkdirSync(path.join(r, first.path)), (r: string) => expect(readdirSync(path.join(r, first.path))).toEqual([])],
        ["an identical file", (r: string) => writeFileSync(path.join(r, first.path), first.bytes), (r: string) => expect(readFileSync(path.join(r, first.path)).equals(Buffer.from(first.bytes))).toBe(true)],
      ] as const) {
        const { root, result } = await withPlant(plant, "resource");
        expect(result.status, label).toBe("failed");
        expect(result.status === "failed" && result.failure, label).toEqual({ path: first.path, reason: "an entry appeared at this path after planning (EEXIST)" });
        check(root);
        expect(noTemporaries(root), label).toEqual([]);
        expect(names(root).includes(PROJECT_MANIFEST_PATH), label).toBe(false);
      }
    });

    it("a real directory appearing at a planned directory path is accepted and reported unchanged, never created", async () => {
      const { root, result } = await withPlant((r) => mkdirSync(path.join(r, "knowledge")), "dir");
      expect(result.status).toBe("initialized");
      expect(result.status === "initialized" && result.unchanged).toContain("knowledge/");
      expect(result.status === "initialized" && result.created).not.toContain("knowledge/");
      expect(names(root).includes("knowledge/fundamental/")).toBe(true);
    });
  });

  describe("a parent directory swapped after planning (AC-012)", () => {
    it("a link at .rdd before the first temporary file: nothing is created or written through it", async () => {
      const root = tempDir();
      const outside = tempDir("rdd-core-init-outside-");
      write(outside, "keep.txt", "keep");
      const before = snapshot(outside);
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          after: (op, arg) => {
            if (op === "makeDirectory" && arg === "knowledge/ongoing") {
              rmSync(path.join(root, ".rdd"), { recursive: true });
              symlinkSync(outside, path.join(root, ".rdd"));
            }
          },
        }),
      );
      expect(result).toMatchObject({ status: "failed", failure: { reason: "a parent directory changed after planning" } });
      expect(snapshot(outside)).toEqual(before);
      expect(readdirSync(outside)).toEqual(["keep.txt"]);
    });

    it("a link at knowledge before its subdirectory is created: refused, the outside directory unchanged", async () => {
      const root = tempDir();
      const outside = tempDir("rdd-core-init-outside-");
      const before = snapshot(outside);
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          after: (op, arg) => {
            if (op === "makeDirectory" && arg === "knowledge") {
              rmSync(path.join(root, "knowledge"), { recursive: true });
              symlinkSync(outside, path.join(root, "knowledge"));
            }
          },
        }),
      );
      expect(result).toMatchObject({ status: "failed", failure: { path: "knowledge/fundamental", reason: "a parent directory changed after planning" } });
      expect(snapshot(outside)).toEqual(before);
    });
  });

  describe("in-process concurrency (AC-020, FR-014, model situation 2)", () => {
    it("200 overlapping pairs of runs never corrupt or overwrite anything, and always converge", async () => {
      const resources = await bundledInstalledResources();
      const clean = await cleanTree();
      for (let iteration = 0; iteration < 200; iteration++) {
        const root = tempDir();
        const results = await Promise.all([initialize(root), initialize(root)]);
        for (const result of results) {
          expect(["initialized", "failed", "already-initialized"], `iteration ${iteration}`).toContain(result.status);
          if (result.status === "failed") expect(result.failure.path.length).toBeGreaterThan(0);
        }
        // At most one run published the manifest.
        expect(results.filter((r) => r.status === "initialized" && r.created.includes(PROJECT_MANIFEST_PATH)).length, `iteration ${iteration}`).toBeLessThanOrEqual(1);
        // No run reports an entry it did not create: everything reported exists.
        for (const result of results) {
          if (result.status === "initialized" || result.status === "failed") for (const created of result.created) expect(names(root), created).toContain(created);
        }
        // Nothing partial: every resource present is byte-identical; no temporary file remains.
        for (const resource of resources) {
          const file = path.join(root, ...resource.path.split("/"));
          try {
            expect(readFileSync(file).equals(Buffer.from(resource.bytes)), `${iteration} ${resource.path}`).toBe(true);
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
          }
        }
        expect(noTemporaries(root), `iteration ${iteration}`).toEqual([]);
        await initialize(root);
        expect(names(root)).toEqual(clean.names);
        for (const [name, bytes] of clean.bytes) expect(readFileSync(path.join(root, name)).equals(bytes), name).toBe(true);
      }
    }, 120_000);
  });
});
