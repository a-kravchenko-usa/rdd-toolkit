import { chmodSync, readFileSync, rmSync, statSync, symlinkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseProjectManifest } from "@rdd-toolkit/schemas";
import { adoptProject, initializeProject } from "../src/index.js";
import type { AdoptionResult, InitializationResult } from "../src/index.js";
import { runAdoption } from "../src/initialization/adoption.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { bundledInstalledResources, cleanRunOperations, errno, instrument, isRoot, names, snapshot, tempDir, write } from "./initialization-helpers.js";
import type { MutatingOperation } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH } from "./initialization-manifest.js";

const TOOLKIT = "0.0.0";
const resources = await bundledInstalledResources();

function installAll(root: string): void {
  for (const r of resources) write(root, r.path, r.bytes);
}

const run = (root: string, fileSystem: ProjectFileSystem, extra: { signal?: AbortSignal } = {}): Promise<AdoptionResult> =>
  runAdoption({ root, toolkitVersion: TOOLKIT, confirm: true, ...extra }, fileSystem);

/** A fresh project of installed resources, and the manifest a clean adoption writes for it. */
function project(): string {
  const root = tempDir();
  installAll(root);
  return root;
}

async function cleanManifest(): Promise<Buffer> {
  const root = project();
  await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true });
  return readFileSync(path.join(root, PROJECT_MANIFEST_PATH));
}

const noTemporaries = (root: string): string[] => names(root).filter((n) => n.endsWith(".tmp"));
const MUTATING_STEPS: MutatingOperation[] = ["makeDirectory", "writeTemporary", "publish"];

async function expectConvergence(root: string): Promise<void> {
  const clean = await cleanManifest();
  const result = await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true });
  expect(["adopted", "already-initialized"]).toContain(result.status);
  expect(readFileSync(path.join(root, PROJECT_MANIFEST_PATH)).equals(clean)).toBe(true);
}

describe("a write fails at every step (AC-013, FR-019)", () => {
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
    const operations = await cleanRunOperations(async (fileSystem, root) => {
      installAll(root);
      return run(root, fileSystem);
    });
    const failing = operations.map(([op], index) => [op, index + 1] as const).filter(([op]) => MUTATING_STEPS.includes(op));
    expect(failing.map(([op]) => op)).toEqual(["makeDirectory", "writeTemporary", "publish"]);

    for (const [code, reason] of CODES) {
      for (const [operation, target] of failing) {
        const root = project();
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
        expect(result.failure.path, label).toBe(operation === "makeDirectory" ? ".rdd" : PROJECT_MANIFEST_PATH);
        expect(result.leftovers, label).toEqual([]);
        expect([...result.created], label).toEqual(operation === "makeDirectory" ? [] : [".rdd/"]);
        expect(names(root).includes(PROJECT_MANIFEST_PATH), label).toBe(false);
        expect(noTemporaries(root), label).toEqual([]);
        await expectConvergence(root);
      }
    }
  });

  it("removes a temporary file whose write failed after the file was created", async () => {
    const root = project();
    const inner = createProjectFileSystem(root);
    const result = await run(root, {
      ...inner,
      writeTemporary: async (bytes) => {
        await inner.writeTemporary(bytes);
        throw errno("ENOSPC");
      },
    });
    expect(result.status === "failed" && result.failure.reason).toBe("no space left on device (ENOSPC)");
    expect(noTemporaries(root)).toEqual([]);
    await expectConvergence(root);
  });

  it("does not catch programming errors: they propagate", async () => {
    const root = project();
    const inner = createProjectFileSystem(root);
    await expect(run(root, { ...inner, makeDirectory: () => Promise.reject(new TypeError("a bug")) })).rejects.toThrow("a bug");
  });

  it.skipIf(isRoot)("a read-only root fails with the reason and no .rdd", async () => {
    const root = project();
    chmodSync(root, 0o555);
    try {
      const result = await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true });
      expect(result.status === "failed" && result.failure).toMatchObject({ path: ".rdd", reason: "permission denied (EACCES)" });
      expect(names(root)).not.toContain(".rdd/");
      const report = await adoptProject({ root, toolkitVersion: TOOLKIT });
      expect(report.status).toBe("inspected");
    } finally {
      chmodSync(root, 0o755);
    }
  });
});

describe("interruption and the commit point (AC-013, FR-013, FR-019)", () => {
  it("an interruption after each step before the commit point ends without a manifest, listing only what this run created; a rerun converges", async () => {
    // The signal is checked before every directory, every temporary file and the link, so it takes effect at the next check.
    for (const operation of ["makeDirectory", "writeTemporary"] as const) {
      const root = project();
      const controller = new AbortController();
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          after: (op) => {
            if (op === operation) controller.abort();
          },
        }),
        { signal: controller.signal },
      );
      expect(result.status, operation).toBe("interrupted");
      if (result.status !== "interrupted") continue;
      expect(result.confirm, operation).toBe(true);
      expect([...result.created], operation).toEqual([".rdd/"]);
      expect(result.leftovers, operation).toEqual([]);
      expect(names(root).includes(PROJECT_MANIFEST_PATH), operation).toBe(false);
      expect(noTemporaries(root), operation).toEqual([]);
      await expectConvergence(root);
    }
  });

  it("a signal after the manifest was published leaves a success", async () => {
    const root = project();
    const controller = new AbortController();
    const result = await run(
      root,
      instrument(createProjectFileSystem(root), {
        after: (op) => {
          if (op === "publish") controller.abort();
        },
      }),
      { signal: controller.signal },
    );
    expect(result.status).toBe("adopted");
    expect(parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8")).resources.length).toBe(resources.length);
  });

  it("a temporary file that cannot be removed after the commit point is reported and the result is still a success", async () => {
    const root = project();
    const inner = createProjectFileSystem(root);
    let published = false;
    const result = await run(root, {
      ...inner,
      publish: async (record, target) => {
        await inner.publish(record, target);
        published = true;
      },
      removeTemporary: async (record) => {
        if (published) throw errno("EACCES");
        return inner.removeTemporary(record);
      },
    });
    expect(result.status).toBe("adopted");
    expect(result.status === "adopted" ? result.leftovers.map((l) => l.reason) : []).toEqual(["cannot be removed (EACCES)"]);
    expect(names(root)).toContain(PROJECT_MANIFEST_PATH);
  });

  it("a parent replaced by a link before a mutation fails with the parent-changed reason, and nothing escapes the root", async () => {
    for (const swapAfter of ["makeDirectory", "writeTemporary"] as const) {
      const outside = tempDir();
      const root = project();
      const result = await run(
        root,
        instrument(createProjectFileSystem(root), {
          after: (op) => {
            if (op !== swapAfter) return;
            rmSync(path.join(root, ".rdd"), { recursive: true });
            symlinkSync(outside, path.join(root, ".rdd"));
          },
        }),
      );
      expect(result.status, swapAfter).toBe("failed");
      expect(result.status === "failed" ? result.failure : null, swapAfter).toEqual({ path: PROJECT_MANIFEST_PATH, reason: "a parent directory changed after planning" });
      expect(names(outside), swapAfter).toEqual([]);
    }
  });
});

describe("overlapping runs (AC-014, NFR-4)", () => {
  type RunResult = AdoptionResult | InitializationResult;
  const succeeded = (r: RunResult): boolean => r.status === "adopted" || r.status === "initialized";
  /**
   * A run created the manifest only when it reports the manifest among the entries it created. A success status alone
   * does not say so: an initialization that plans after another run published an identical manifest succeeds with the
   * manifest unchanged (Q-005).
   */
  const createdManifest = (r: RunResult): boolean => (r.status === "adopted" || r.status === "initialized") && r.created.includes(PROJECT_MANIFEST_PATH);
  const describeRuns = (results: readonly RunResult[]): string => results.map((r) => `${r.status}${createdManifest(r) ? " (created the manifest)" : ""}`).join(" / ");

  async function pair(secondIsInit: boolean): Promise<void> {
    const root = project();
    const results: RunResult[] = await Promise.all([
      adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true }),
      secondIsInit ? initializeProject({ root, toolkitVersion: TOOLKIT }) : adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true }),
    ]);
    const label = describeRuns(results);
    const creators = results.filter(createdManifest);
    expect(creators.length, label).toBeLessThanOrEqual(1);
    // Only these two runs write here, so a success means that exactly one of them published the manifest.
    if (results.some(succeeded)) expect(creators.length, label).toBe(1);
    for (const result of results) {
      expect(["adopted", "initialized", "already-initialized", "failed", "refused"], label).toContain(result.status);
      if (result.status === "adopted") {
        // An adoption always plans the manifest as created, so its success means that it published the manifest.
        expect(result.created, label).toContain(PROJECT_MANIFEST_PATH);
      }
      if (result.status === "initialized" && !result.created.includes(PROJECT_MANIFEST_PATH)) {
        // It reports only entries it created: a manifest it found identical is reported as unchanged.
        expect(result.unchanged, label).toContain(PROJECT_MANIFEST_PATH);
      }
    }
    expect(noTemporaries(root)).toEqual([]);
    if (creators.length === 1) {
      const text = readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8");
      expect(() => parseProjectManifest(text)).not.toThrow();
    }
    // A rerun converges to a valid manifest.
    const again = await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true });
    expect(["adopted", "already-initialized", "refused"]).toContain(again.status);
    if (again.status !== "refused") expect(() => parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"))).not.toThrow();
  }

  it("100 pairs of adoption with adoption: at most one creates the manifest, neither truncates the other's", async () => {
    for (let i = 0; i < 100; i++) await pair(false);
  });

  it("100 pairs of adoption with initialization: at most one creates the manifest, neither truncates the other's", async () => {
    for (let i = 0; i < 100; i++) await pair(true);
  });

  it("an initialization that plans after an adoption published the identical manifest reports it unchanged, and only the adoption created it (Q-005)", async () => {
    // The interleaving established for Q-005, made deterministic with no timing or sleep: the initialization examines the
    // manifest while `.rdd` does not exist yet, and the adoption runs to completion inside the initialization's first
    // examination of `.rdd` (its planning), so the initialization finds the identical manifest the adoption published.
    const root = project();
    const manifestFile = path.join(root, PROJECT_MANIFEST_PATH);
    const real = createProjectFileSystem(root);
    const seen: { adoption?: AdoptionResult; published?: { inode: bigint; bytes: Buffer } } = {};
    const racing: ProjectFileSystem = {
      ...real,
      inspect: async (relativePath) => {
        if (relativePath === ".rdd" && seen.adoption === undefined) {
          seen.adoption = await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true });
          seen.published = { inode: statSync(manifestFile, { bigint: true }).ino, bytes: readFileSync(manifestFile) };
        }
        return real.inspect(relativePath);
      },
    };
    const initialization = await runInitialization({ root, toolkitVersion: TOOLKIT }, racing);
    const { adoption, published } = seen;

    // The interleaving happened: the adoption ran during the initialization's planning, after its manifest examination.
    expect(adoption?.status).toBe("adopted");
    expect(adoption?.status === "adopted" ? adoption.created : []).toContain(PROJECT_MANIFEST_PATH);
    expect(initialization.status).toBe("initialized");
    if (adoption === undefined || published === undefined || initialization.status !== "initialized") return;

    // Both runs succeed, but only the adoption created the manifest; the initialization reports it as unchanged.
    const results: RunResult[] = [adoption, initialization];
    expect(results.filter(succeeded).length).toBe(2);
    expect(results.filter(createdManifest).length, describeRuns(results)).toBe(1);
    expect(initialization.created).not.toContain(PROJECT_MANIFEST_PATH);
    expect(initialization.unchanged).toContain(PROJECT_MANIFEST_PATH);
    expect(initialization.unchanged).toContain(".rdd/");

    // Nothing was replaced or rewritten: the manifest is the file the adoption published, byte for byte, and valid.
    expect(statSync(manifestFile, { bigint: true }).ino).toBe(published.inode);
    expect(readFileSync(manifestFile).equals(published.bytes)).toBe(true);
    expect(readFileSync(manifestFile).equals(await cleanManifest())).toBe(true);
    expect(() => parseProjectManifest(published.bytes.toString("utf8"))).not.toThrow();
    expect(noTemporaries(root)).toEqual([]);

    // Both commands now find an initialized project.
    expect((await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true })).status).toBe("already-initialized");
    expect((await initializeProject({ root, toolkitVersion: TOOLKIT })).status).toBe("already-initialized");
  });

  it("does not modify the project's files in any overlap", async () => {
    const root = project();
    const before = snapshot(root);
    await Promise.all([adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true }), adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true })]);
    expect(snapshot(root).filter((l) => !l.startsWith(".rdd"))).toEqual(before);
  });
});
