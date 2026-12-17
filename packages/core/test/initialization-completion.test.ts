import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { PROJECT_MANIFEST_PATH, parseProjectManifest, serializeProjectManifest } from "@rdd-toolkit/schemas";
import type { ProjectManifest } from "@rdd-toolkit/schemas";
import { sha256Hex } from "@rdd-toolkit/methodology";
import { afterEach, describe, expect, it } from "vitest";
import { initializeProject, isRddFailure } from "../src/index.js";
import type { InitializationIntegration, InitializationRequest, InitializationResult } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";

// Story v3/002, Slice 2 (FR-005, FR-006, BR-06; plan §3.1): adding and completing integrations in an initialized project. One test per cell
// of the plan's classification table and per refusal, then the commit point, interruption, faults and exclusivity, on the real filesystem.

const TOOLKIT = "1.2.3";
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function temp(): string {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-completion-")));
  roots.push(root);
  return root;
}

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

/** An integration of a test-only agent: three files in two directories of its own. */
function integration(id = "test-agent"): InitializationIntegration {
  const home = `.${id}`;
  return {
    id,
    directories: [home, `${home}/deep`, `${home}/skills`],
    files: [
      { path: `${home}/deep/c.txt`, kind: "skill", content: bytes(`${id} c\n`) },
      { path: `${home}/skills/a.txt`, kind: "skill", content: bytes(`${id} a\n`) },
      { path: `${home}/skills/b.txt`, kind: "skill", content: bytes(`${id} b\n`) },
    ],
  };
}

const A = ".test-agent/skills/a.txt";
const B = ".test-agent/skills/b.txt";
const C = ".test-agent/deep/c.txt";
const ALL = [C, A, B];

const request = (root: string, extra: Partial<InitializationRequest> = {}): InitializationRequest => ({ root, toolkitVersion: TOOLKIT, integrations: [integration()], ...extra });
const complete = (root: string, extra: Partial<InitializationRequest> = {}): Promise<InitializationResult> => initializeProject(request(root, extra));

/** A project initialized without any integration, with a Knowledge document of the user's. */
async function plain(): Promise<string> {
  const root = temp();
  expect((await initializeProject({ root, toolkitVersion: TOOLKIT })).status).toBe("initialized");
  writeFileSync(path.join(root, "knowledge", "fundamental", "notes.md"), "the user's knowledge\n");
  return root;
}

/** A project initialized with the whole integration. */
async function full(): Promise<string> {
  const root = temp();
  expect((await complete(root)).status).toBe("initialized");
  return root;
}

function write(root: string, relative: string, text: string): void {
  mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
  writeFileSync(path.join(root, relative), text);
}

/** Every entry under `root` with what it is: a file's text, a link's target, a directory. */
function tree(root: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const at = path.join(entry.parentPath, entry.name);
    found[path.relative(root, at)] = entry.isSymbolicLink() ? `link:${readlinkSync(at)}` : entry.isFile() ? readFileSync(at, "utf8") : "directory";
  }
  return found;
}

const manifestOf = (root: string): ProjectManifest => parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"));
const manifestText = (root: string): string => readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8");
const recorded = (root: string, id = "test-agent"): string[] | undefined => manifestOf(root).integrations.find((i) => i.id === id)?.resources.map((r) => r.path);

/** Rewrites the manifest so that the integration records only `paths`, as adoption or an interrupted past can leave it. */
function recordOnly(root: string, paths: readonly string[], id = "test-agent"): void {
  const manifest = manifestOf(root);
  const integrations = manifest.integrations.map((i) => (i.id === id ? { id, resources: i.resources.filter((r) => paths.includes(r.path)) } : i));
  writeFileSync(path.join(root, PROJECT_MANIFEST_PATH), serializeProjectManifest({ ...manifest, integrations }));
}

function editManifest(root: string, edit: (manifest: ProjectManifest) => ProjectManifest): void {
  writeFileSync(path.join(root, PROJECT_MANIFEST_PATH), serializeProjectManifest(edit(manifestOf(root))));
}

describe("a file the integration does not record", () => {
  it("is created and recorded when it is absent", async () => {
    const root = await plain();
    const before = tree(root);
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completed", recorded: [], notRepaired: [], leftovers: [] });
    expect(result.status === "completed" && result.created).toEqual([".test-agent/", ".test-agent/deep/", C, ".test-agent/skills/", A, B]);
    expect(recorded(root)).toEqual(ALL);
    const after = tree(root);
    for (const [name, value] of Object.entries(before)) if (name !== PROJECT_MANIFEST_PATH) expect(after[name], name).toBe(value);
  });

  it("is recorded as it is, without a write, when it exists with the expected bytes", async () => {
    const root = await plain();
    write(root, A, "test-agent a\n");
    const before = lstatSync(path.join(root, A), { bigint: true });
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completed", recorded: [A] });
    const after = lstatSync(path.join(root, A), { bigint: true });
    expect([after.ino, after.mtimeNs, after.ctimeNs]).toEqual([before.ino, before.mtimeNs, before.ctimeNs]);
    expect(recorded(root)).toEqual(ALL);
  });

  it.each<[string, (root: string) => void, string]>([
    ["other content", (root) => write(root, A, "mine\n"), "different-content"],
    ["a symbolic link, even to the expected bytes", (root) => {
      write(root, "elsewhere.txt", "test-agent a\n");
      mkdirSync(path.join(root, ".test-agent/skills"), { recursive: true });
      symlinkSync(path.join(root, "elsewhere.txt"), path.join(root, A));
    }, "symbolic"],
    ["a directory", (root) => mkdirSync(path.join(root, A), { recursive: true }), "wrong-type"],
    ["a name differing only by letter case", (root) => write(root, ".test-agent/skills/A.txt", "test-agent a\n"), "case-variant"],
  ])("refuses the whole operation when the path holds %s", async (_label, arrange, reason) => {
    const root = await plain();
    arrange(root);
    const before = tree(root);
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completion-refused", refusal: { kind: "conflicts" } });
    const conflicts = result.status === "completion-refused" && result.refusal.kind === "conflicts" ? result.refusal.plan.filter((e) => e.action === "conflict") : [];
    expect(conflicts.map((e) => [e.path, e.conflict?.reason])).toEqual([[A, reason]]);
    expect(tree(root)).toEqual(before);
  });

  it.each<[string, (root: string, outside: string) => void]>([
    ["a link", (root, outside) => symlinkSync(outside, path.join(root, ".test-agent"))],
    ["a file", (root) => write(root, ".test-agent", "not a directory\n")],
  ])("refuses the whole operation when a directory it needs is %s, and writes nothing through it", async (_label, arrange) => {
    const root = await plain();
    const outside = temp();
    arrange(root, outside);
    const before = tree(root);
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completion-refused", refusal: { kind: "conflicts" } });
    expect(tree(root)).toEqual(before);
    expect(readdirSync(outside)).toEqual([]);
  });
});

describe("a file the integration records is never written (BR-06)", () => {
  it.each<[string, (root: string) => void, "missing" | "changed"]>([
    ["deleted", (root) => unlinkSync(path.join(root, A)), "missing"],
    ["edited", (root) => writeFileSync(path.join(root, A), "edited by the user\n"), "changed"],
    ["replaced by a link", (root) => {
      unlinkSync(path.join(root, A));
      symlinkSync(path.join(root, B), path.join(root, A));
    }, "changed"],
    ["replaced by a directory", (root) => {
      unlinkSync(path.join(root, A));
      mkdirSync(path.join(root, A));
    }, "changed"],
  ])("when it was %s: it is reported as %s, and nothing at all is written", async (_label, arrange, state) => {
    const root = await full();
    arrange(root);
    const before = tree(root);
    const result = await complete(root);
    expect(result).toEqual({ status: "completed", root, methodologyVersion: manifestOf(root).methodologyVersion, created: [], recorded: [], notRepaired: [{ path: A, integration: "test-agent", state }], leftovers: [], integrationPaths: {} });
    expect(tree(root)).toEqual(before);
  });

  it("when its directory is gone: the directory is not recreated on its behalf", async () => {
    const root = await full();
    rmSync(path.join(root, ".test-agent/deep"), { recursive: true });
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completed", created: [], notRepaired: [{ path: C, state: "missing" }] });
    expect(existsSync(path.join(root, ".test-agent/deep"))).toBe(false);
  });

  it("when its directory became a file: it is reported, and is no refusal by itself", async () => {
    const root = await full();
    rmSync(path.join(root, ".test-agent/deep"), { recursive: true });
    write(root, ".test-agent/deep", "a file now\n");
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completed", created: [], notRepaired: [{ path: C, state: "changed" }] });
    expect(readFileSync(path.join(root, ".test-agent/deep"), "utf8")).toBe("a file now\n");
  });

  it("stays untouched while the unrecorded files of the same integration are completed", async () => {
    const root = await full();
    recordOnly(root, [A, B]);
    unlinkSync(path.join(root, C));
    unlinkSync(path.join(root, A));
    writeFileSync(path.join(root, B), "edited by the user\n");
    const result = await complete(root);
    expect(result).toMatchObject({
      status: "completed",
      created: [C],
      recorded: [],
      notRepaired: [{ path: A, state: "missing" }, { path: B, state: "changed" }],
    });
    expect(existsSync(path.join(root, A))).toBe(false);
    expect(readFileSync(path.join(root, B), "utf8")).toBe("edited by the user\n");
    expect(recorded(root)).toEqual(ALL);
  });
});

describe("empty, partial and complete records (FR-005, AC-034, AC-035)", () => {
  it("completes an integration recorded with no resources", async () => {
    const root = await full();
    recordOnly(root, []);
    rmSync(path.join(root, ".test-agent"), { recursive: true });
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completed", recorded: [], notRepaired: [] });
    expect(recorded(root)).toEqual(ALL);
  });

  it("completes a partial record from a mix of recorded, present and absent files, into the manifest a full installation writes", async () => {
    const reference = await full();
    const root = await full();
    recordOnly(root, [A]);
    unlinkSync(path.join(root, C));
    const result = await complete(root);
    expect(result).toMatchObject({ status: "completed", recorded: [B], notRepaired: [] });
    expect(manifestText(root)).toBe(manifestText(reference));
  });

  it("is idempotent: a second run writes nothing, not even the manifest, and takes no lock", async () => {
    const root = await plain();
    await complete(root);
    const before = tree(root);
    const stamp = lstatSync(path.join(root, PROJECT_MANIFEST_PATH), { bigint: true });
    const rdd = lstatSync(path.join(root, ".rdd"), { bigint: true });
    expect(await complete(root)).toMatchObject({ status: "completed", created: [], recorded: [], notRepaired: [] });
    expect(tree(root)).toEqual(before);
    expect(lstatSync(path.join(root, PROJECT_MANIFEST_PATH), { bigint: true }).mtimeNs).toBe(stamp.mtimeNs);
    expect(lstatSync(path.join(root, ".rdd"), { bigint: true }).mtimeNs).toBe(rdd.mtimeNs);
  });

  it("keeps the recorded methodology version, Toolkit version, core records and other integrations as they were", async () => {
    const root = temp();
    expect((await initializeProject({ root, toolkitVersion: "0.9.0", integrations: [integration("other-agent")] })).status).toBe("initialized");
    const before = manifestOf(root);
    expect(await complete(root)).toMatchObject({ status: "completed" });
    const after = manifestOf(root);
    expect([after.methodologyVersion, after.toolkitVersion]).toEqual([before.methodologyVersion, "0.9.0"]);
    expect(after.resources).toEqual(before.resources);
    expect(after.integrations.find((i) => i.id === "other-agent")).toEqual(before.integrations[0]);
    expect(after.integrations.map((i) => i.id)).toEqual(["other-agent", "test-agent"]);
  });

  it("rewrites a hand-formatted manifest in the canonical form, with its records unchanged", async () => {
    const root = await plain();
    const manifest = manifestOf(root);
    writeFileSync(path.join(root, PROJECT_MANIFEST_PATH), JSON.stringify(manifest));
    await complete(root);
    expect(manifestText(root)).toBe(serializeProjectManifest(manifestOf(root)));
    expect(manifestOf(root).resources).toEqual(manifest.resources);
  });

  it("preserves the manifest's permission bits", async () => {
    const root = await plain();
    chmodSync(path.join(root, PROJECT_MANIFEST_PATH), 0o640);
    await complete(root);
    expect(lstatSync(path.join(root, PROJECT_MANIFEST_PATH)).mode & 0o777).toBe(0o640);
  });
});

describe("refusals that precede every examination of a contributed path (FR-006)", () => {
  const refused = async (root: string): Promise<InitializationResult> => {
    const before = tree(root);
    const result = await complete(root);
    expect(tree(root)).toEqual(before);
    return result;
  };

  it("an earlier methodology version", async () => {
    const root = await plain();
    editManifest(root, (m) => ({ ...m, methodologyVersion: "0.1.0" }));
    expect(await refused(root)).toMatchObject({ status: "completion-refused", refusal: { kind: "methodology-version", relation: "earlier", projectVersion: "0.1.0" } });
  });

  it("a later methodology version", async () => {
    const root = await plain();
    editManifest(root, (m) => ({ ...m, methodologyVersion: "999.0.0" }));
    expect(await refused(root)).toMatchObject({ status: "completion-refused", refusal: { kind: "methodology-version", relation: "later" } });
  });

  it("a record that differs from what the integration installs", async () => {
    const root = await full();
    editManifest(root, (m) => ({ ...m, integrations: m.integrations.map((i) => ({ ...i, resources: i.resources.map((r) => (r.path === A ? { ...r, sha256: sha256Hex(bytes("other")) } : r)) })) }));
    expect(await refused(root)).toEqual({ status: "completion-refused", root, refusal: { kind: "record", problems: [{ integration: "test-agent", path: A, problem: "differs" }] } });
  });

  it("a record of a path the integration does not install", async () => {
    const root = await plain();
    editManifest(root, (m) => ({ ...m, integrations: [{ id: "test-agent", resources: [{ path: ".test-agent/skills/gone.txt", kind: "skill", size: 1, sha256: sha256Hex(bytes("x")) }] }] }));
    expect(await refused(root)).toMatchObject({ status: "completion-refused", refusal: { kind: "record", problems: [{ problem: "not-contributed" }] } });
  });

  it.each([A, A.toUpperCase()])("a path recorded for another integration: %s", async (owned) => {
    const root = await plain();
    editManifest(root, (m) => ({ ...m, integrations: [{ id: "other-agent", resources: [{ path: owned, kind: "skill", size: 1, sha256: sha256Hex(bytes("x")) }] }] }));
    expect(await refused(root)).toEqual({ status: "completion-refused", root, refusal: { kind: "owned", problems: [{ integration: "test-agent", path: A, owner: "other-agent" }] } });
  });

  it("a path recorded for the methodology itself", async () => {
    const root = await plain();
    editManifest(root, (m) => ({ ...m, resources: [{ path: A, kind: "template", size: 1, sha256: sha256Hex(bytes("x")) }, ...m.resources] }));
    expect(await refused(root)).toEqual({ status: "completion-refused", root, refusal: { kind: "owned", problems: [{ integration: "test-agent", path: A, owner: null }] } });
  });

  it("an invalid manifest, as an operational failure", async () => {
    const root = await plain();
    writeFileSync(path.join(root, PROJECT_MANIFEST_PATH), "{");
    const before = tree(root);
    const error = await complete(root).catch((e: unknown) => e);
    expect(isRddFailure(error) && error.category).toBe("operational");
    expect(String((error as Error).message)).toContain("nothing was changed");
    expect(tree(root)).toEqual(before);
  });

  it("a conflict in one selected integration refuses the other one too", async () => {
    const root = await plain();
    write(root, ".second-agent/skills/a.txt", "mine\n");
    const before = tree(root);
    const result = await complete(root, { integrations: [integration(), integration("second-agent")] });
    expect(result).toMatchObject({ status: "completion-refused", refusal: { kind: "conflicts" } });
    expect(tree(root)).toEqual(before);
    expect(existsSync(path.join(root, ".test-agent"))).toBe(false);
  });
});

describe("a dry run writes nothing (AC-005)", () => {
  it("lists what a real run then does, including what it will not repair", async () => {
    const root = await full();
    recordOnly(root, [A]);
    unlinkSync(path.join(root, C));
    unlinkSync(path.join(root, A));
    const before = tree(root);
    const preview = await complete(root, { dryRun: true });
    expect(preview.status === "completion-previewed" && preview.plan.map((e) => [e.path, e.action])).toEqual([[C, "create"], [A, "missing"], [B, "record"]]);
    expect(tree(root)).toEqual(before);
    expect(await complete(root)).toMatchObject({ status: "completed", created: [C], recorded: [B], notRepaired: [{ path: A, state: "missing" }] });
  });

  it("shows conflicts in the plan and takes no lock", async () => {
    const root = await plain();
    write(root, A, "mine\n");
    const rdd = lstatSync(path.join(root, ".rdd"), { bigint: true });
    const preview = await complete(root, { dryRun: true });
    expect(preview.status === "completion-previewed" && preview.plan.find((e) => e.action === "conflict")?.path).toBe(A);
    expect(lstatSync(path.join(root, ".rdd"), { bigint: true }).mtimeNs).toBe(rdd.mtimeNs);
  });
});

/** The real port, with one operation observed or replaced. */
function port(root: string, hooks: { beforePublish?: (target: string, count: number) => void; afterPublish?: (target: string, count: number) => void }): ProjectFileSystem {
  const inner = createProjectFileSystem(root);
  let count = 0;
  return {
    ...inner,
    async publish(record, target) {
      count += 1;
      hooks.beforePublish?.(target, count);
      await inner.publish(record, target);
      hooks.afterPublish?.(target, count);
    },
  };
}

/** Published by the run itself, excluding the coordination state, which the port publishes through another operation. */
const run = (root: string, fileSystem: ProjectFileSystem, extra: Partial<InitializationRequest> = {}): Promise<InitializationResult> => runInitialization(request(root, extra), fileSystem);
const leftBehind = (root: string): string[] => readdirSync(path.join(root, ".rdd")).filter((name) => name !== "manifest.json");

describe("the commit point, interruption and faults (SC-005)", () => {
  it("interrupted after files were created and before the manifest was replaced: the manifest is the old one, and a rerun finishes identically", async () => {
    const reference = await plain();
    await complete(reference);
    const root = await plain();
    const before = manifestText(root);
    const controller = new AbortController();
    const interrupted = await run(root, port(root, { afterPublish: (_target, count) => void (count === 3 && controller.abort()) }), { signal: controller.signal });
    expect(interrupted).toMatchObject({ status: "completion-interrupted" });
    expect(manifestText(root)).toBe(before);
    for (const file of integration().files) expect(readFileSync(path.join(root, file.path))).toEqual(Buffer.from(file.content));
    expect(leftBehind(root)).toEqual([]);

    expect(await complete(root)).toMatchObject({ status: "completed", created: [], recorded: ALL });
    expect(manifestText(root)).toBe(manifestText(reference));
  });

  it("a signal that was already raised starts nothing", async () => {
    const root = await plain();
    const before = tree(root);
    expect(await complete(root, { signal: AbortSignal.abort() })).toMatchObject({ status: "completion-interrupted", created: [] });
    expect(tree(root)).toEqual(before);
  });

  it("an I/O failure in the middle is reported with what was created, leaves the manifest alone and releases the lock", async () => {
    const root = await plain();
    const before = manifestText(root);
    const failing = port(root, {
      beforePublish: (_target, count) => {
        if (count === 2) throw Object.assign(new Error("full"), { code: "ENOSPC" });
      },
    });
    const result = await run(root, failing);
    expect(result).toMatchObject({ status: "completion-failed", failure: { path: A, reason: "no space left on device (ENOSPC)" } });
    expect(result.status === "completion-failed" && result.created).toContain(C);
    expect(manifestText(root)).toBe(before);
    expect(leftBehind(root)).toEqual([]);
    expect(await complete(root)).toMatchObject({ status: "completed", recorded: [C] });
    expect(recorded(root)).toEqual(ALL);
  });

  it("a manifest that changes during the run is not replaced", async () => {
    const root = await plain();
    let theirs = "";
    const racing = port(root, {
      afterPublish: (_target, count) => {
        if (count !== 3) return;
        const manifest = manifestOf(root);
        theirs = serializeProjectManifest({ ...manifest, toolkitVersion: "7.7.7" });
        writeFileSync(path.join(root, PROJECT_MANIFEST_PATH), theirs);
      },
    });
    expect(await run(root, racing)).toMatchObject({ status: "completion-failed", failure: { path: PROJECT_MANIFEST_PATH, reason: "the manifest changed after it was read" } });
    expect(manifestText(root)).toBe(theirs);
    expect(leftBehind(root)).toEqual([]);
  });

  it("a file that was to be recorded and changes during the run is not recorded", async () => {
    const root = await plain();
    write(root, A, "test-agent a\n");
    const before = manifestText(root);
    const racing = port(root, { afterPublish: (_target, count) => void (count === 2 && writeFileSync(path.join(root, A), "test-agent X\n")) });
    expect(await run(root, racing)).toMatchObject({ status: "completion-failed", failure: { path: A, reason: "the file changed after it was verified" } });
    expect(manifestText(root)).toBe(before);
  });

  it("a file that appears where one was to be created is never replaced", async () => {
    const root = await plain();
    const before = manifestText(root);
    const racing = port(root, {
      beforePublish: (target) => {
        if (target === A) writeFileSync(path.join(root, A), "theirs, just now\n");
      },
    });
    expect(await run(root, racing)).toMatchObject({ status: "completion-failed", failure: { path: A, reason: "an entry appeared at this path after planning (EEXIST)" } });
    expect(readFileSync(path.join(root, A), "utf8")).toBe("theirs, just now\n");
    expect(manifestText(root)).toBe(before);
    expect(leftBehind(root)).toEqual([]);
  });
});

describe("exclusivity with a confirmed update and with another completion", () => {
  it.each(["update.lock", "UPDATE.LOCK"])("is refused while %s exists, creates nothing and leaves that file as it is", async (name) => {
    const root = await plain();
    writeFileSync(path.join(root, ".rdd", name), "another run\n");
    const before = tree(root);
    expect(await complete(root)).toMatchObject({ status: "completion-refused", refusal: { kind: "exclusivity", reason: { kind: "present", name: `.rdd/${name}` } } });
    expect(tree(root)).toEqual(before);
  });

  it("holds the coordination state while it writes, and releases it", async () => {
    const root = await plain();
    const seen: boolean[] = [];
    const watching = port(root, { beforePublish: () => void seen.push(existsSync(path.join(root, ".rdd", "update.lock"))) });
    expect(await run(root, watching)).toMatchObject({ status: "completed" });
    expect(seen).toEqual([true, true, true]);
    expect(existsSync(path.join(root, ".rdd", "update.lock"))).toBe(false);
  });

  it("says so when a run that ends in a refusal could not release the state it took", async () => {
    const root = await plain();
    const inner = createProjectFileSystem(root);
    const stuck: ProjectFileSystem = {
      ...inner,
      async establishCoordination(options) {
        const outcome = await inner.establishCoordination(options);
        // A conflicting file appears after the run took the state and before it decides again.
        write(root, A, "theirs, just now\n");
        return outcome;
      },
      releaseCoordination: async () => ({ status: "failed", code: "EACCES" }),
    };
    expect(await run(root, stuck)).toMatchObject({
      status: "completion-refused",
      refusal: { kind: "conflicts" },
      leftovers: [{ path: ".rdd/update.lock", reason: "cannot be removed (EACCES)" }],
    });
    expect(existsSync(path.join(root, ".rdd", "update.lock"))).toBe(true);
  });

  it("two completions started at once end with one consistent manifest: each either completes or is refused", async () => {
    for (let round = 0; round < 25; round++) {
      const root = await plain();
      const results = await Promise.all([complete(root), complete(root, { integrations: [integration("second-agent")] })]);
      const ids = manifestOf(root).integrations.map((i) => i.id);
      for (const [index, id] of ["test-agent", "second-agent"].entries()) {
        const result = results[index] as InitializationResult;
        if (result.status === "completed") expect(ids, `round ${round}`).toContain(id);
        else {
          expect(result, `round ${round}`).toMatchObject({ status: "completion-refused", refusal: { kind: "exclusivity" } });
          expect(existsSync(path.join(root, `.${id}`)), `round ${round}`).toBe(false);
        }
      }
      expect(leftBehind(root)).toEqual([]);
    }
  }, 60_000);
});
