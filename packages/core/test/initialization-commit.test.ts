import { existsSync, readFileSync, readdirSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { parseProjectManifest } from "@rdd-toolkit/schemas";
import { bundledInstalledResources, errno, instrument, names, skillSource, skillSourceTree, snapshot, tempDir, write } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH } from "./initialization-manifest.js";
import { initializeProject } from "../src/index.js";
import type { InitializationResult, IntegrationSource } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";

const TOOLKIT = "0.0.0";

/** The sources of the suite being defined: none (core only), or a Core-local source that installs the distributed skills. */
let SOURCES: IntegrationSource[] = [];

const run = (root: string, fileSystem: ProjectFileSystem, signal?: AbortSignal): Promise<InitializationResult> =>
  runInitialization({ root, toolkitVersion: TOOLKIT, integrationSources: SOURCES, ...(signal === undefined ? {} : { signal }) }, fileSystem);

const initialize = (root: string): Promise<InitializationResult> => initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: SOURCES });
/** What a rerun says of a fully installed project: with a selected integration it is a completion with nothing to do (Story v3/002, FR-005). */
const expectInstalled = async (root: string): Promise<void> => {
  expect(await initialize(root)).toMatchObject(SOURCES.length === 0 ? { status: "already-initialized" } : { status: "completed", created: [], recorded: [], notRepaired: [] });
};

/** Every file this run installs before the manifest, sorted by path (the order in which they are published). */
/** The hidden file that keeps `knowledge/fundamental/` where Git keeps no empty folder (Issue Q-030): created with the folder, published after the resources and before the manifest. */
const PLACEHOLDER = "knowledge/fundamental/.gitkeep";

async function installedFiles(): Promise<string[]> {
  const tree = SOURCES.length > 0 ? await skillSourceTree() : { directories: [], files: [] };
  return [...(await resourcesPromise).map((r) => r.path), ...tree.files, PLACEHOLDER].sort();
}

const resourcesPromise = bundledInstalledResources();
const temporaries = (root: string, directory = ".rdd"): string[] => (existsSync(path.join(root, directory)) ? readdirSync(path.join(root, directory)).filter((n) => n.endsWith(".tmp")) : []);

/** Replaces `.rdd` by a link to `outside`, keeping the real directory under another name. */
function swapRdd(root: string, outside: string): void {
  renameSync(path.join(root, ".rdd"), path.join(root, ".rdd-moved"));
  symlinkSync(outside, path.join(root, ".rdd"));
}

async function cleanNames(): Promise<string[]> {
  const root = tempDir();
  await initialize(root);
  return names(root);
}

describe.each([
  ["core only", false],
  ["with an integration source", true],
])("%s", (_label, withSource) => {
  beforeEach(() => {
    SOURCES = withSource ? [skillSource()] : [];
  });

  describe("the manifest publication is the commit point (FR-014.4, FR-015)", () => {
    it("an interruption just before the manifest is linked: interrupted, no manifest, the temporary file removed, a rerun converges", async () => {
      const root = tempDir();
      const total = (await installedFiles()).length + 1;
      const controller = new AbortController();
      let temps = 0;
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), { after: (op) => void (op === "writeTemporary" && ++temps === total && controller.abort()) }),
        controller.signal,
      );
      expect(result.status).toBe("interrupted");
      expect(names(root).includes(PROJECT_MANIFEST_PATH)).toBe(false);
      expect(temporaries(root)).toEqual([]);
      expect(result.status === "interrupted" && result.leftovers).toEqual([]);
      await initialize(root);
      expect(names(root)).toEqual(await cleanNames());
    });

    it("an interruption raised while the manifest link completes: initialized, a valid manifest, nothing left, a rerun is already initialized", async () => {
      const root = tempDir();
      const controller = new AbortController();
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), { after: (op, arg) => void (op === "publish" && arg === PROJECT_MANIFEST_PATH && controller.abort()) }),
        controller.signal,
      );
      expect(controller.signal.aborted).toBe(true);
      expect(result.status).toBe("initialized");
      expect(result.status === "initialized" && result.leftovers).toEqual([]);
      expect(() => parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"))).not.toThrow();
      expect(temporaries(root)).toEqual([]);
      await expectInstalled(root);
    });

    it("a temporary file of the manifest that cannot be removed after the link: still initialized, one leftover, never deleted", async () => {
      const root = tempDir();
      let published = false;
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          after: (op, arg) => void (op === "publish" && arg === PROJECT_MANIFEST_PATH && (published = true)),
          before: (op) => {
            if (op === "removeTemporary" && published) throw errno("EACCES");
          },
        }),
      );
      expect(result.status).toBe("initialized");
      if (result.status !== "initialized") return;
      expect(result.leftovers).toHaveLength(1);
      expect(result.leftovers[0]?.reason).toBe("cannot be removed (EACCES)");
      expect(result.leftovers[0]?.path).toMatch(/^\.rdd\/init-[0-9a-f]{16}\.tmp$/);
      expect(temporaries(root)).toEqual([result.leftovers[0]?.path.slice(".rdd/".length)]);
      expect(() => parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"))).not.toThrow();
      const leftover = temporaries(root);
      await expectInstalled(root);
      expect(temporaries(root)).toEqual(leftover);
    });

    it("a parent swapped between the manifest link and its cleanup: still initialized, the leftover is reported and nothing is removed through the link", async () => {
      const root = tempDir();
      const outside = tempDir("rdd-core-init-outside-");
      write(outside, "victim.tmp", "keep");
      const before = snapshot(outside);
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), { after: (op, arg) => void (op === "publish" && arg === PROJECT_MANIFEST_PATH && swapRdd(root, outside)) }),
      );
      expect(result.status).toBe("initialized");
      expect(result.status === "initialized" && result.leftovers.map((l) => l.reason)).toEqual(["a parent directory changed after planning"]);
      expect(snapshot(outside)).toEqual(before);
      expect(temporaries(root, ".rdd-moved")).toHaveLength(1);
    });

    it("another manifest appearing before the link: failed at the manifest, the other manifest unchanged, this run claims none", async () => {
      const root = tempDir();
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          before: (op, arg) => {
            if (op === "publish" && arg === PROJECT_MANIFEST_PATH) writeFileSync(path.join(root, PROJECT_MANIFEST_PATH), "another run's manifest");
          },
        }),
      );
      expect(result).toMatchObject({ status: "failed", failure: { path: PROJECT_MANIFEST_PATH, reason: "an entry appeared at this path after planning (EEXIST)" } });
      expect(result.status === "failed" && result.created).not.toContain(PROJECT_MANIFEST_PATH);
      expect(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8")).toBe("another run's manifest");
      expect(temporaries(root)).toEqual([]);
    });

    it("a resource's temporary file that cannot be removed before the commit point stops the run: failed, the resource listed as created, the leftover reported", async () => {
      const root = tempDir();
      let removals = 0;
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          before: (op) => {
            if (op === "removeTemporary" && ++removals === 1) throw errno("EACCES");
          },
        }),
      );
      expect(result.status).toBe("failed");
      if (result.status !== "failed") return;
      const first = (await installedFiles())[0] ?? "";
      expect(result.failure).toEqual({ path: first, reason: "the file was created, but its temporary file could not be removed" });
      expect(result.created).toContain(first);
      expect(result.leftovers).toHaveLength(1);
      expect(result.leftovers[0]?.reason).toBe("cannot be removed (EACCES)");
      expect(names(root).includes(PROJECT_MANIFEST_PATH)).toBe(false);
      // A rerun converges apart from the reported leftover, which is never deleted.
      const leftover = temporaries(root);
      expect(leftover).toHaveLength(1);
      expect((await initialize(root)).status).toBe("initialized");
      expect(names(root).filter((n) => !n.endsWith(".tmp"))).toEqual((await cleanNames()));
      expect(temporaries(root)).toEqual(leftover);
    });
  });

  describe("parent checks before every temporary-file operation (plan §1.5.1)", () => {
    it("before publication: a link at .rdd publishes nothing and removes nothing through it", async () => {
      const root = tempDir();
      const outside = tempDir("rdd-core-init-outside-");
      write(outside, "keep.txt", "keep");
      const before = snapshot(outside);
      let swapped = false;
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          after: (op) => {
            if (op === "writeTemporary" && !swapped) {
              swapped = true;
              swapRdd(root, outside);
            }
          },
        }),
      );
      expect(result).toMatchObject({ status: "failed", failure: { reason: "a parent directory changed after planning" } });
      expect(result.status === "failed" && result.leftovers.map((l) => l.reason)).toEqual(["a parent directory changed after planning"]);
      expect(snapshot(outside)).toEqual(before);
      expect(temporaries(root, ".rdd-moved")).toHaveLength(1);
      for (const file of await installedFiles()) expect(existsSync(path.join(root, file)), file).toBe(false);
    });

    it("before cleanup: the resource is created, the cleanup that cannot run is reported as a leftover and the run stops", async () => {
      const root = tempDir();
      const outside = tempDir("rdd-core-init-outside-");
      write(outside, "keep.txt", "keep");
      const before = snapshot(outside);
      let swapped = false;
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          after: (op) => {
            if (op === "publish" && !swapped) {
              swapped = true;
              swapRdd(root, outside);
            }
          },
        }),
      );
      expect(result.status).toBe("failed");
      expect(result.status === "failed" && result.leftovers.map((l) => l.reason)).toEqual(["a parent directory changed after planning"]);
      expect(result.status === "failed" && result.created).toContain((await installedFiles())[0]);
      expect(snapshot(outside)).toEqual(before);
    });
  });

  describe("temporary-file ownership (plan §1.5.2)", () => {
    it("a temporary file replaced by another file before publication is neither published nor removed", async () => {
      const root = tempDir();
      let replaced: string | undefined;
      const inner = createProjectFileSystem(root);
      const result = await run(root, {
        ...inner,
        writeTemporary: async (bytes) => {
          const record = await inner.writeTemporary(bytes);
          if (replaced === undefined) {
            replaced = record.path;
            write(root, ".rdd/other", "someone else's file");
            renameSync(path.join(root, ".rdd", "other"), path.join(root, ...record.path.split("/")));
          }
          return record;
        },
      });
      expect(result.status).toBe("failed");
      if (result.status !== "failed") return;
      expect(result.failure.reason).toBe("the temporary file changed after it was written");
      expect(result.leftovers).toEqual([{ path: replaced, reason: "the file at this path is no longer the one this run created" }]);
      expect(readFileSync(path.join(root, ...(replaced ?? "").split("/")), "utf8")).toBe("someone else's file");
      for (const file of await installedFiles()) expect(existsSync(path.join(root, file)), file).toBe(false);
    });

    it("a temporary file planted by 'another run' survives a successful run byte-identical", async () => {
      const root = tempDir();
      write(root, ".rdd/init-aaaaaaaaaaaaaaaa.tmp", "another run's temporary file");
      const planted = snapshot(root).filter((l) => l.startsWith(".rdd/init-"));
      const result = await initialize(root);
      expect(result.status).toBe("initialized");
      expect(snapshot(root).filter((l) => l.startsWith(".rdd/init-"))).toEqual(planted);
    });
  });
});
