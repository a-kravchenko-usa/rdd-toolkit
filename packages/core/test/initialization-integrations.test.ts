import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { sha256Hex, toStoragePath } from "@rdd-toolkit/methodology";
import { parseProjectManifest } from "@rdd-toolkit/schemas";
import {
  SYNTHETIC,
  bundledAllResources,
  bundledInstalledResources,
  errno,
  instrument,
  makeMethodology,
  names,
  recording,
  skillSource,
  skillSourceTree,
  snapshot,
  tempDir,
  write,
} from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH } from "./initialization-manifest.js";
import { RddFailure, initializeProject, isRddFailure } from "../src/index.js";
import type { InitializationIntegration, InitializationResult, IntegrationSource } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";

const TOOLKIT = "0.0.0";
const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

const manifestOf = (root: string) => parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"));

/** A source that contributes one directory and one file, independent of the methodology. */
const fixedSource = (id: string, overrides: Partial<ReturnType<IntegrationSource["contribute"]>> = {}): IntegrationSource => ({
  id,
  contribute: () => ({ directories: [`.${id}`], files: [{ path: `.${id}/one.md`, kind: "skill", content: bytes(`${id}\n`) }], ...overrides }),
});

async function thrown(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected a rejection");
}

describe("source resolution order (plan §1.3, FR-011, FR-016)", () => {
  it("calls no source and reads no methodology for an already-initialized project", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    const before = snapshot(root);
    let calls = 0;
    const source: IntegrationSource = {
      id: "test-agent",
      contribute: () => {
        calls++;
        return { directories: [], files: [] };
      },
    };
    const missing = { resourceRoot: path.join(root, "no-such-resources"), manifestPath: path.join(root, "no-such-manifest.json") };
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [source], methodology: missing });
    expect(result.status).toBe("already-initialized");
    expect(calls).toBe(0);
    expect(snapshot(root)).toEqual(before);
  });

  it("validates identifiers before reading anything, across both lists", async () => {
    const root = tempDir();
    const before = snapshot(root);
    const data: InitializationIntegration = { id: "test-agent", directories: [], files: [] };
    const cases: Array<[string, () => Promise<unknown>]> = [
      ["an invalid source id", () => initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [fixedSource("Bad_Id")] })],
      ["a duplicate source id", () => initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [fixedSource("a"), fixedSource("a")] })],
      ["an id shared by a source and a data integration", () => initializeProject({ root, toolkitVersion: TOOLKIT, integrations: [data], integrationSources: [fixedSource("test-agent")] })],
      ["sources that are not an array", () => initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: "oops" as never })],
      ["a source without contribute", () => initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [{ id: "a" } as never] })],
    ];
    for (const [label, run] of cases) {
      const error = await thrown(run());
      expect(error, label).toBeInstanceOf(Error);
      expect(isRddFailure(error), label).toBe(false);
      expect(snapshot(root), label).toEqual(before);
    }
  });

  it("hands each source its own copy of every verified resource, of every kind", async () => {
    const root = tempDir();
    const all = await bundledAllResources();
    const kinds = new Set(all.map((r) => r.kind));
    expect(kinds.has("skill")).toBe(true);
    const seen: string[] = [];
    const meddler: IntegrationSource = {
      id: "meddler",
      contribute: (resources) => {
        seen.push(...resources.map((r) => `${r.kind}:${r.path}`));
        for (const resource of resources) resource.bytes.fill(0x58);
        return { directories: [], files: [] };
      },
    };
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [meddler, skillSource()] });
    expect(result.status).toBe("initialized");
    expect(seen.sort()).toEqual(all.map((r) => `${r.kind}:${r.path}`).sort());
    for (const resource of await bundledInstalledResources()) {
      expect(readFileSync(path.join(root, ...resource.path.split("/"))).equals(Buffer.from(resource.bytes)), resource.path).toBe(true);
    }
    for (const file of (await skillSourceTree()).files) {
      const expected = all.find((r) => r.path === file);
      expect(readFileSync(path.join(root, ...file.split("/"))).equals(Buffer.from(expected?.bytes ?? new Uint8Array())), file).toBe(true);
    }
  });

  it("reads the resources of every kind only when a source is present, so damage to a skill matters only then", async () => {
    const fixture = makeMethodology(SYNTHETIC);
    const stored = path.join(fixture.resourceRoot, ...toStoragePath(".agent/skills/one/SKILL.md").split("/"));
    writeFileSync(stored, "damaged\n");
    const plain = tempDir();
    expect((await initializeProject({ root: plain, toolkitVersion: TOOLKIT, methodology: fixture.location })).status).toBe("initialized");

    const root = tempDir();
    const before = snapshot(root);
    const error = await thrown(initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [skillSource()], methodology: fixture.location }));
    expect(isRddFailure(error)).toBe(true);
    expect((error as RddFailure).category).toBe("operational");
    expect((error as RddFailure).message).toMatch(/^the bundled methodology cannot be used: .*\.agent\/skills\/one\/SKILL\.md/);
    expect(snapshot(root)).toEqual(before);
  });

  it("follows a fixture distribution: the source sees the fixture's skill and the manifest records it", async () => {
    const fixture = makeMethodology(SYNTHETIC);
    const root = tempDir();
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [skillSource()], methodology: fixture.location });
    expect(result.status).toBe("initialized");
    expect(readFileSync(path.join(root, ".agent", "skills", "one", "SKILL.md"), "utf8")).toBe("skill\n");
    expect(manifestOf(root).integrations).toEqual([
      { id: "test-agent", resources: [{ path: ".agent/skills/one/SKILL.md", kind: "skill", size: 6, sha256: sha256Hex(bytes("skill\n")) }] },
    ]);
  });
});

describe("a source failure precedes any write and keeps its message (FR-012)", () => {
  it("propagates an operational failure unchanged, for a real run and a preview, with no filesystem mutation", async () => {
    for (const dryRun of [false, true]) {
      const root = tempDir();
      const before = snapshot(root);
      const failure = new RddFailure("operational", 'the claude-code integration cannot install methodology resource "x": it is not a file');
      const { fileSystem, calls } = recording(createProjectFileSystem(root));
      const source: IntegrationSource = {
        id: "test-agent",
        contribute: () => {
          throw failure;
        },
      };
      const error = await thrown(runInitialization({ root, toolkitVersion: TOOLKIT, dryRun, integrationSources: [source] }, fileSystem));
      expect(error).toBe(failure);
      expect(calls.makeDirectory).toEqual([]);
      expect(calls.writeTemporary).toBe(0);
      expect(calls.publish).toEqual([]);
      expect(snapshot(root)).toEqual(before);
    }
  });

  it("treats every other failure as a programming error: a non-operational failure never becomes a user-facing one", async () => {
    const root = tempDir();
    const before = snapshot(root);
    for (const category of ["usage"] as const) {
      const source: IntegrationSource = {
        id: "test-agent",
        contribute: () => {
          throw new RddFailure(category, "wrong category");
        },
      };
      const error = await thrown(initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [source] }));
      expect(isRddFailure(error)).toBe(false);
      expect((error as Error).message).toBe("integration source test-agent threw a usage failure: wrong category");
    }
    const bug = new TypeError("a bug in the source");
    const error = await thrown(
      initializeProject({
        root,
        toolkitVersion: TOOLKIT,
        integrationSources: [
          {
            id: "test-agent",
            contribute: () => {
              throw bug;
            },
          },
        ],
      }),
    );
    expect(error).toBe(bug);
    expect(snapshot(root)).toEqual(before);
  });

  it("rejects a malformed contribution as a programming error before anything is written", async () => {
    const all = await bundledAllResources();
    const core = (await bundledInstalledResources())[0]?.path ?? "";
    const ok = (id: string): IntegrationSource => fixedSource(id);
    const other = (id: string, directories: string[], files: Array<{ path: string; kind: "skill"; content: Uint8Array }>): IntegrationSource => ({ id, contribute: () => ({ directories, files }) });
    const file = (p: string) => ({ path: p, kind: "skill" as const, content: bytes("x") });
    const bad: Array<[string, IntegrationSource[]]> = [
      ["an invalid path", [other("x", ["a b"], [])]],
      ["a reserved path", [other("x", [".rdd/x"], [])]],
      ["a reserved path in another case", [other("x", [".RDD"], [])]],
      ["an invalid kind", [{ id: "x", contribute: () => ({ directories: [], files: [{ path: "f.md", kind: "other" as never, content: bytes("x") }] }) }]],
      ["content that is not bytes", [{ id: "x", contribute: () => ({ directories: [], files: [{ path: "f.md", kind: "skill", content: "text" as never }] }) }]],
      ["a file whose parent directory is not planned", [other("x", [], [file("nowhere/file.md")])]],
      ["a file at a core resource path", [other("x", [], [file(core)])]],
      ["a path differing from a core resource only by case", [other("x", [], [file(core.toLowerCase() === core ? core.toUpperCase() : core.toLowerCase())])]],
      ["a core directory", [other("x", ["knowledge"], [])]],
      ["the same path in two sources", [other("x", [".s"], [file(".s/f.md")]), other("y", [".s"], [])]],
      ["paths of two sources that differ only by case", [other("x", [".s"], []), other("y", [".S"], [])]],
      ["a contribution that is not an object", [{ id: "x", contribute: () => 42 as never }]],
      ["directories that are not an array", [{ id: "x", contribute: () => ({ directories: "no" as never, files: [] }) }]],
    ];
    expect(all.length).toBeGreaterThan(0);
    expect(ok("zz").id).toBe("zz");
    for (const [label, integrationSources] of bad) {
      for (const dryRun of [false, true]) {
        const root = tempDir();
        const before = snapshot(root);
        const error = await thrown(initializeProject({ root, toolkitVersion: TOOLKIT, dryRun, integrationSources }));
        expect(error, label).toBeInstanceOf(Error);
        expect(isRddFailure(error), label).toBe(false);
        expect(snapshot(root), label).toEqual(before);
      }
    }
  });
});

describe("attribution in every result (FR-010)", () => {
  const tree = skillSourceTree();

  it("is an empty map for every written result without an integration", async () => {
    const root = tempDir();
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT });
    expect(result.status === "initialized" && result.integrationPaths).toEqual({});
  });

  it("attributes created and unchanged entries of an initialized result, and no core entry", async () => {
    const { directories, files } = await tree;
    const root = tempDir();
    const preexisting = files[0] ?? "";
    const all = await bundledAllResources();
    write(root, preexisting, all.find((r) => r.path === preexisting)?.bytes ?? "");
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] });
    if (result.status !== "initialized") throw new Error(`unexpected ${result.status}`);
    const labels = [...directories.map((d) => `${d}/`), ...files];
    expect(Object.keys(result.integrationPaths).sort()).toEqual([...labels].sort());
    for (const id of Object.values(result.integrationPaths)) expect(id).toBe("test-agent");
    expect(result.unchanged).toContain(preexisting);
    expect(result.created).not.toContain(preexisting);
    for (const label of Object.keys(result.integrationPaths)) expect([...result.created, ...result.unchanged]).toContain(label);
    expect(Object.keys(result.integrationPaths)).not.toContain(PROJECT_MANIFEST_PATH);
  });

  it("attributes the preview and the refusal plan entries", async () => {
    const { files } = await tree;
    const root = tempDir();
    const preview = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true, integrationSources: [skillSource()] });
    expect(preview.status === "previewed" && preview.plan.filter((e) => e.integration === "test-agent").length).toBe((await tree).directories.length + files.length);

    write(root, files[0] ?? "", "the user's own file");
    const refused = await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] });
    expect(refused.status).toBe("refused");
    const conflicts = refused.status === "refused" ? refused.plan.filter((e) => e.action === "conflict") : [];
    expect(conflicts.map((e) => [e.path, e.conflict?.reason, e.integration])).toEqual([[files[0], "different-content", "test-agent"]]);
  });

  it("attributes what a failed and an interrupted run created", async () => {
    const { directories } = await tree;
    const failedRoot = tempDir();
    let n = 0;
    const failed: InitializationResult = await runInitialization(
      { root: failedRoot, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] },
      instrument(createProjectFileSystem(failedRoot), {
        before: () => {
          if (++n === directories.length + 2) throw errno("ENOSPC");
        },
      }),
    );
    if (failed.status !== "failed") throw new Error(`unexpected ${failed.status}`);
    expect(Object.keys(failed.integrationPaths).sort()).toEqual(directories.map((d) => `${d}/`).sort().filter((l) => failed.created.includes(l)));
    expect(Object.keys(failed.integrationPaths).length).toBeGreaterThan(0);

    const interruptedRoot = tempDir();
    const controller = new AbortController();
    const interrupted = await runInitialization(
      { root: interruptedRoot, toolkitVersion: TOOLKIT, integrationSources: [skillSource()], signal: controller.signal },
      instrument(createProjectFileSystem(interruptedRoot), { after: (op) => void (op === "makeDirectory" && controller.abort()) }),
    );
    if (interrupted.status !== "interrupted") throw new Error(`unexpected ${interrupted.status}`);
    expect(Object.keys(interrupted.integrationPaths)).toEqual(interrupted.created.filter((l) => directories.map((d) => `${d}/`).includes(l)));
  });
});

describe("the manifest records sources like data integrations (FR-015, AC-011)", () => {
  it("records several integrations sorted by id with every file attributed once, whichever form contributed it", async () => {
    const root = tempDir();
    const data: InitializationIntegration = { id: "mid", directories: [".mid"], files: [{ path: ".mid/data.md", kind: "template", content: bytes("data\n") }] };
    await initializeProject({ root, toolkitVersion: TOOLKIT, integrations: [data], integrationSources: [fixedSource("zeta"), fixedSource("alpha")] });
    const manifest = manifestOf(root);
    expect(manifest.integrations.map((i) => i.id)).toEqual(["alpha", "mid", "zeta"]);
    const recorded = manifest.integrations.flatMap((i) => i.resources.map((r) => r.path));
    expect(new Set(recorded).size).toBe(recorded.length);
    expect(recorded).toEqual([".alpha/one.md", ".mid/data.md", ".zeta/one.md"]);
  });

  it("is byte-identical across two empty directories and leaves the core resources as they are without a source", async () => {
    const [a, b, plain] = [tempDir(), tempDir(), tempDir()];
    await initializeProject({ root: a, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] });
    await initializeProject({ root: b, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] });
    await initializeProject({ root: plain, toolkitVersion: TOOLKIT });
    const [ma, mb] = [readFileSync(path.join(a, PROJECT_MANIFEST_PATH)), readFileSync(path.join(b, PROJECT_MANIFEST_PATH))];
    expect(ma.equals(mb)).toBe(true);
    expect(manifestOf(a).resources).toEqual(manifestOf(plain).resources);
    expect(manifestOf(a).formatVersion).toBe(1);
    expect(names(a)).toEqual(names(b));
  });
});

describe("listings around integration directories (FR-014, NFR-3, AC-010)", () => {
  it("preserves a large existing integration directory: one names-only listing, no user entry examined, no recursion", async () => {
    const { directories, files } = await skillSourceTree();
    const root = tempDir();
    const topSkills = directories.filter((d) => d.split("/").length === 3).sort()[0];
    const skillsRoot = [...directories].sort((a, b) => a.split("/").length - b.split("/").length).find((d) => d.split("/").length === 2) ?? "";
    expect(skillsRoot).not.toBe("");
    mkdirSync(path.join(root, ...skillsRoot.split("/")), { recursive: true });
    for (let i = 0; i < 5000; i++) mkdirSync(path.join(root, ...skillsRoot.split("/"), `user-${i}`));
    write(root, `${skillsRoot}/user-0/SKILL.md`, "the user's own skill\n");
    const userBefore = snapshot(path.join(root, ...skillsRoot.split("/"))).filter((l) => l.includes("user-"));
    const rootDirBefore = path.join(root, ...skillsRoot.split("/"));

    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const result = await runInitialization({ root, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] }, fileSystem);
    expect(result.status).toBe("initialized");
    expect(calls.listNames.filter((p) => p === skillsRoot)).toHaveLength(1);
    // No user entry was examined or read, and no directory is listed below the skills directory except the planned ones.
    expect(calls.inspect.filter((p) => p.startsWith(`${skillsRoot}/user-`))).toEqual([]);
    expect(calls.readPrefix.filter((p) => p.startsWith(`${skillsRoot}/user-`))).toEqual([]);
    expect(calls.listNames.every((p) => !p.startsWith(`${skillsRoot}/user-`))).toBe(true);
    expect(calls.listNames.length).toBeLessThanOrEqual(directories.length + 4);
    expect(topSkills === undefined || calls.makeDirectory.includes(topSkills)).toBe(true);
    expect(snapshot(rootDirBefore).filter((l) => l.includes("user-"))).toEqual(userBefore);
    expect(files.length).toBeGreaterThan(0);
  });

  it("treats a case-only variant of an integration directory as a conflict, found with a names-only listing", async () => {
    const { directories } = await skillSourceTree();
    const first = directories[0] ?? "";
    const root = tempDir();
    mkdirSync(path.join(root, first.toUpperCase() === first ? first.toLowerCase() : first.toUpperCase()));
    const before = snapshot(root);
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] });
    expect(result.status).toBe("refused");
    const conflict = result.status === "refused" ? result.plan.find((e) => e.action === "conflict") : undefined;
    expect([conflict?.path, conflict?.conflict?.reason, conflict?.integration]).toEqual([first, "case-variant", "test-agent"]);
    expect(snapshot(root)).toEqual(before);
    rmSync(path.join(root, first.toUpperCase() === first ? first.toLowerCase() : first.toUpperCase()), { recursive: true });
  });
});
