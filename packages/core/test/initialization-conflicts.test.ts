import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { bundledInstalledResources, isRoot, names, recording, snapshot, tempDir, write } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH, serializeProjectManifestForTest } from "./initialization-manifest.js";
import { initializeProject } from "../src/index.js";
import type { InitializationPlanEntry, InitializationResult } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";

const TOOLKIT = "0.0.0";

async function preview(root: string, fileSystem?: ProjectFileSystem): Promise<InitializationPlanEntry[]> {
  const result: InitializationResult = fileSystem
    ? await runInitialization({ root, toolkitVersion: TOOLKIT, dryRun: true }, fileSystem)
    : await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
  if (result.status !== "previewed") throw new Error(`unexpected status ${result.status}`);
  return [...result.plan];
}

/** Checks a conflict state: the plan, the real-run refusal, and that nothing at all changed. */
async function expectConflicts(root: string, expected: Record<string, { reason: string; detail?: string }>, fileSystem?: ProjectFileSystem): Promise<void> {
  const before = snapshot(root);
  const entries = await preview(root, fileSystem);
  const actual = Object.fromEntries(entries.filter((e) => e.action === "conflict").map((e) => [e.path, e.conflict]));
  expect(actual).toEqual(expected);

  const real = fileSystem
    ? await runInitialization({ root, toolkitVersion: TOOLKIT }, fileSystem)
    : await initializeProject({ root, toolkitVersion: TOOLKIT });
  expect(real.status).toBe("refused");
  expect(real.status === "refused" ? real.plan : []).toEqual(entries);
  expect(snapshot(root)).toEqual(before);
}

const resources = await bundledInstalledResources();
const first = resources[0];
if (first === undefined) throw new Error("the bundled copy installs no resources");
const swapCase = (name: string): string => [...name].map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())).join("");

describe("a differing file at a resource path (AC-006)", () => {
  resources.forEach((resource, index) => {
    it(`is a different-content conflict at installed resource ${index + 1} (${resource.kind})`, async () => {
      const root = tempDir();
      write(root, resource.path, "user content");
      await expectConflicts(root, { [resource.path]: { reason: "different-content" } });
    });
  });

  it("includes an empty file, and a file that is a longer version of the resource", async () => {
    const empty = tempDir();
    write(empty, first.path, "");
    await expectConflicts(empty, { [first.path]: { reason: "different-content" } });
    const longer = tempDir();
    write(longer, first.path, Buffer.concat([first.bytes, Buffer.from("\n")]));
    await expectConflicts(longer, { [first.path]: { reason: "different-content" } });
  });

  it("is not a conflict when the content is byte-identical", async () => {
    const root = tempDir();
    write(root, first.path, first.bytes);
    expect((await preview(root)).find((e) => e.path === first.path)?.action).toBe("unchanged");
  });
});

describe("a symbolic link at a planned path", () => {
  it("is a conflict whatever it points to, and is never followed", async () => {
    const outside = tempDir("rdd-core-init-outside-");
    write(outside, "same", Buffer.from(first.bytes));
    write(outside, "other", "different");
    const targets = [path.join(outside, "same"), path.join(outside, "other"), path.join(outside, "missing"), outside];
    for (const target of targets) {
      const root = tempDir();
      symlinkSync(target, path.join(root, first.path));
      const sentinel = snapshot(outside);
      await expectConflicts(root, { [first.path]: { reason: "symbolic" } });
      expect(snapshot(outside)).toEqual(sentinel);
    }
  });

  it("at knowledge, knowledge/fundamental and .rdd, pointing outside, is reported once at that path", async () => {
    for (const planned of ["knowledge", "knowledge/fundamental", ".rdd"]) {
      const root = tempDir();
      const outside = tempDir("rdd-core-init-outside-");
      write(outside, "user.txt", "keep");
      if (planned === "knowledge/fundamental") mkdirSync(path.join(root, "knowledge"));
      symlinkSync(outside, path.join(root, ...planned.split("/")));
      const before = snapshot(outside);
      await expectConflicts(root, { [planned]: { reason: "symbolic" } });
      expect(snapshot(outside)).toEqual(before);
    }
  });
});

describe("an entry of the wrong type", () => {
  it("a directory at a resource path", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, first.path));
    await expectConflicts(root, { [first.path]: { reason: "wrong-type" } });
  });

  it("a file at knowledge: reported once, with nothing beneath it listed", async () => {
    const root = tempDir();
    write(root, "knowledge", "i am a file");
    const entries = await preview(root);
    expect(entries.some((e) => e.path.startsWith("knowledge/"))).toBe(false);
    await expectConflicts(root, { knowledge: { reason: "wrong-type" } });
  });

  it("a file at .rdd: reported once, with the manifest omitted", async () => {
    const root = tempDir();
    write(root, ".rdd", "i am a file");
    const entries = await preview(root);
    expect(entries.some((e) => e.path === PROJECT_MANIFEST_PATH)).toBe(false);
    await expectConflicts(root, { ".rdd": { reason: "wrong-type" } });
  });

  it("a file at knowledge/fundamental, with knowledge a real directory", async () => {
    const root = tempDir();
    write(root, "knowledge/fundamental", "i am a file");
    await expectConflicts(root, { "knowledge/fundamental": { reason: "wrong-type" } });
  });
});

describe("a name differing only by letter case", () => {
  it("a resource name", async () => {
    const root = tempDir();
    const variant = swapCase(first.path);
    expect(variant).not.toBe(first.path);
    write(root, variant, "user");
    await expectConflicts(root, { [first.path]: { reason: "case-variant", detail: variant } });
  });

  it("knowledge, .rdd, a name inside knowledge/ and the manifest name", async () => {
    const cases: Array<[string, (root: string) => void, Record<string, { reason: string; detail?: string }>]> = [
      ["knowledge", (root) => mkdirSync(path.join(root, "Knowledge")), { knowledge: { reason: "case-variant", detail: "Knowledge" } }],
      [".rdd", (root) => mkdirSync(path.join(root, ".RDD")), { ".rdd": { reason: "case-variant", detail: ".RDD" } }],
      [
        "inside knowledge",
        (root) => mkdirSync(path.join(root, "knowledge", "Fundamental"), { recursive: true }),
        { "knowledge/fundamental": { reason: "case-variant", detail: "Fundamental" } },
      ],
      [
        "the manifest name, even holding a valid manifest",
        (root) => write(root, ".rdd/Manifest.json", serializeProjectManifestForTest()),
        { [PROJECT_MANIFEST_PATH]: { reason: "case-variant", detail: "Manifest.json" } },
      ],
    ];
    for (const [label, arrange, expected] of cases) {
      const root = tempDir();
      arrange(root);
      await expectConflicts(root, expected);
      expect(label).toBeTruthy();
    }
  });

  it("gives the same outcome when the volume is case sensitive (simulated)", async () => {
    const root = tempDir();
    const variant = swapCase(first.path);
    write(root, variant, "user");
    mkdirSync(path.join(root, "Knowledge"));
    const real = createProjectFileSystem(root);
    // A case-sensitive volume finds an entry only under its exact stored name.
    const exact = async (p: string): Promise<boolean> => {
      const parent = p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
      return (await real.listNames(parent)).includes(p.slice(p.lastIndexOf("/") + 1));
    };
    const sensitive: ProjectFileSystem = {
      ...real,
      inspect: async (p) => ((await exact(p)) ? real.inspect(p) : undefined),
      listNames: (p) => real.listNames(p),
      readPrefix: (p, n) => real.readPrefix(p, n),
    };
    const expected = { [first.path]: { reason: "case-variant", detail: variant }, knowledge: { reason: "case-variant", detail: "Knowledge" } };
    await expectConflicts(root, expected, sensitive);
    await expectConflicts(root, expected);
  });

  it("both variants present (a case-sensitive volume) is still a conflict", async () => {
    const root = tempDir();
    const variant = swapCase(first.path);
    write(root, first.path, first.bytes);
    write(root, variant, "user");
    const fresh = createProjectFileSystem(root);
    const entries = await preview(root, fresh);
    // On a case-insensitive host the two names are one file, so only a case-sensitive host can hold both.
    if (names(root).filter((n) => n.toLowerCase() === first.path.toLowerCase()).length === 2) {
      expect(entries.find((e) => e.path === first.path)?.conflict?.reason).toBe("case-variant");
    }
  });
});

describe("an entry that cannot be examined", () => {
  it.skipIf(isRoot)("an unreadable resource file is a cannot-examine conflict, even when its size differs", async () => {
    const root = tempDir();
    write(root, first.path, "x");
    chmodSync(path.join(root, first.path), 0o000);
    try {
      await expectConflicts(root, { [first.path]: { reason: "cannot-examine", detail: "EACCES" } });
    } finally {
      chmodSync(path.join(root, first.path), 0o600);
    }
  });

  it("an inspection failure injected for one path is reported as cannot-examine with its code", async () => {
    const root = tempDir();
    const real = createProjectFileSystem(root);
    const failing: ProjectFileSystem = {
      ...real,
      inspect: (p) => (p === first.path ? Promise.reject(Object.assign(new Error("boom"), { code: "EIO" })) : real.inspect(p)),
    };
    await expectConflicts(root, { [first.path]: { reason: "cannot-examine", detail: "EIO" } }, failing);
  });

  it("a listing failure of an existing planned directory is reported at that directory", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge"));
    const real = createProjectFileSystem(root);
    const failing: ProjectFileSystem = {
      ...real,
      listNames: (p) => (p === "knowledge" ? Promise.reject(Object.assign(new Error("boom"), { code: "EACCES" })) : real.listNames(p)),
    };
    await expectConflicts(root, { knowledge: { reason: "cannot-examine", detail: "EACCES" } }, failing);
  });
});

describe("several conflicts", () => {
  it("are all listed, in path order, each directory conflict once", async () => {
    const root = tempDir();
    write(root, first.path, "user");
    write(root, "knowledge", "a file");
    write(root, ".rdd", "a file");
    const entries = await preview(root);
    const conflicts = entries.filter((e) => e.action === "conflict").map((e) => e.path);
    expect(conflicts).toEqual([".rdd", first.path, "knowledge"].sort());
    await expectConflicts(root, {
      ".rdd": { reason: "wrong-type" },
      [first.path]: { reason: "different-content" },
      knowledge: { reason: "wrong-type" },
    });
  });

  it("do not stop non-conflicting entries from being classified", async () => {
    const root = tempDir();
    write(root, first.path, "user");
    const entries = await preview(root);
    expect(entries.filter((e) => e.action === "create").length).toBe(entries.length - 1);
  });
});

describe("a conflict never reads or alters content beyond the planned paths", () => {
  it("leaves unrelated files, .git and .gitignore untouched and unread", async () => {
    const root = tempDir();
    write(root, first.path, "user");
    write(root, "notes/todo.md", "keep");
    write(root, ".git/HEAD", "ref: refs/heads/main");
    write(root, ".gitignore", "node_modules\n");
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    await expectConflicts(root, { [first.path]: { reason: "different-content" } }, fileSystem);
    for (const touched of [...calls.inspect, ...calls.readPrefix, ...calls.listNames]) {
      expect(touched).not.toMatch(/^notes|^\.git/);
    }
    writeFileSync(path.join(root, "x"), "");
  });
});

describe("an entry that appeared after the listing was made (a concurrent run)", () => {
  it("is classified by what it is, not reported as a case variant", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge"));
    const real = createProjectFileSystem(root);
    let listings = 0;
    const stale: ProjectFileSystem = {
      ...real,
      // The first listing of the root was made before `knowledge` existed.
      listNames: async (p) => (p === "" && listings++ === 0 ? [] : real.listNames(p)),
    };
    const result = await runInitialization({ root, toolkitVersion: TOOLKIT, dryRun: true }, stale);
    const entries = result.status === "previewed" ? result.plan : [];
    expect(entries.find((e) => e.path === "knowledge")?.action).toBe("unchanged");
    expect(entries.filter((e) => e.action === "conflict")).toEqual([]);
  });
});

