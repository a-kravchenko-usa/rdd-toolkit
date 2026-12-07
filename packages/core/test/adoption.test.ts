import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RddFailure, adoptProject, initializeProject } from "../src/index.js";
import type { IntegrationSource } from "../src/index.js";
import { runAdoption } from "../src/initialization/adoption.js";
import type { AdoptionFileEntry, AdoptionInspection, AdoptionRequest, AdoptionResult } from "../src/initialization/adoption-types.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { sha256Hex } from "@rdd-toolkit/methodology";
import { parseProjectManifest } from "@rdd-toolkit/schemas";
import { bundledAllResources, names, bundledInstalledResources, isRoot, makeMethodology, recording, skillSource, snapshot, tempDir, write } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH, serializeProjectManifestForTest } from "./initialization-manifest.js";

const TOOLKIT = "0.0.0";
const resources = await bundledInstalledResources();
const governing = resources.filter((r) => r.kind === "governing");
const templates = resources.filter((r) => r.kind === "template");
const firstGoverning = governing[0];
const firstTemplate = templates[0];
if (firstGoverning === undefined || firstTemplate === undefined) throw new Error("the bundled copy has no governing or template resource");
const swapCase = (name: string): string => [...name].map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())).join("");

/** Writes every bundled governing and template resource, byte for byte. */
function installAll(root: string): void {
  for (const r of resources) write(root, r.path, r.bytes);
}

function adopt(root: string, request: Partial<AdoptionRequest> = {}, fileSystem?: ProjectFileSystem): Promise<AdoptionResult> {
  return runAdoption({ root, toolkitVersion: TOOLKIT, ...request }, fileSystem ?? createProjectFileSystem(root));
}

async function inspect(root: string, request: Partial<AdoptionRequest> = {}, fileSystem?: ProjectFileSystem): Promise<AdoptionInspection> {
  const result = await adopt(root, request, fileSystem);
  if (result.status !== "inspected") throw new Error(`unexpected status ${result.status}`);
  return result.inspection;
}

function entry(inspection: AdoptionInspection, p: string): AdoptionFileEntry {
  const found = [...inspection.resources, ...inspection.integrations.flatMap((i) => i.files)].find((e) => e.path === p);
  if (found === undefined) throw new Error(`no entry for ${p}`);
  return found;
}

/** Removes a file written by installAll so a link or directory can take its place. */
function removeFile(root: string, relative: string): void {
  rmSync(path.join(root, ...relative.split("/")), { force: true });
}

describe("adoption inspection: request and results", () => {
  it("rejects a request that cannot be valid as a programming error", async () => {
    const root = tempDir();
    await expect(adopt(root, { root: "relative" })).rejects.toThrow(/absolute/);
    await expect(adopt(root, { toolkitVersion: "x" })).rejects.toThrow(/Toolkit version/);
    await expect(adopt(root, { confirm: "yes" as unknown as boolean })).rejects.toThrow(/confirm/);
    await expect(adopt(root, { integrationSources: [skillSource("A_B")] })).rejects.toThrow(/invalid integration id/);
    await expect(adopt(root, { integrationSources: [skillSource("x"), skillSource("x")] })).rejects.toThrow(/duplicate/);
  });

  it("reports a fully identical project as eligible with every state, and writes nothing", async () => {
    const root = tempDir();
    installAll(root);
    const before = snapshot(root);
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const result = await adopt(root, {}, fileSystem);
    expect(result.status).toBe("inspected");
    const inspection = result.status === "inspected" ? result.inspection : undefined;
    expect(inspection?.blocking).toEqual([]);
    expect(inspection?.resources.map((e) => [e.path, e.state])).toEqual(resources.map((r) => [r.path, "identical"]).sort((a, b) => (a[0] as string) < (b[0] as string) ? -1 : 1));
    expect(inspection?.structure.map((e) => [e.path, e.state])).toEqual([["knowledge", "absent"], ["knowledge/fundamental", "absent"], ["knowledge/ongoing", "absent"]]);
    expect(inspection?.manifestPath.map((e) => [e.path, e.type, e.state])).toEqual([[".rdd", "directory", "absent"], [PROJECT_MANIFEST_PATH, "manifest", "absent"]]);
    expect(inspection?.integrations).toEqual([]);
    expect(calls.makeDirectory).toEqual([]);
    expect(calls.writeTemporary).toBe(0);
    expect(calls.publish).toEqual([]);
    expect(snapshot(root)).toEqual(before);
  });

  it("returns the bundled methodology version and keeps only path, kind, state and reason of each file", async () => {
    const root = tempDir();
    installAll(root);
    write(root, firstTemplate.path, "customized template");
    const inspection = await inspect(root);
    const found = entry(inspection, firstTemplate.path);
    expect(Object.keys(found).sort()).toEqual(["kind", "path", "state"]);
    expect(found).toMatchObject({ kind: "template", state: "customized" });
    expect(inspection.methodologyVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("returns interrupted, with nothing created, when the signal is already aborted", async () => {
    const root = tempDir();
    installAll(root);
    const controller = new AbortController();
    controller.abort();
    expect(await adopt(root, { signal: controller.signal })).toEqual({ status: "interrupted", root, confirm: false, created: [], leftovers: [] });
    expect(await adopt(root, { signal: controller.signal, confirm: true })).toEqual({ status: "interrupted", root, confirm: true, created: [], leftovers: [] });
  });
});

describe("file classification (FR-006, AC-006)", () => {
  const target = firstTemplate;

  it("identical, absent and customized by different size or same size", async () => {
    const root = tempDir();
    installAll(root);
    expect(entry(await inspect(root), target.path).state).toBe("identical");

    write(root, target.path, "different size");
    expect(entry(await inspect(root), target.path).state).toBe("customized");

    const flipped = new Uint8Array(target.bytes);
    flipped[0] = (flipped[0] ?? 0) ^ 0x01;
    write(root, target.path, flipped);
    expect(entry(await inspect(root), target.path).state).toBe("customized");

    write(root, target.path, "");
    expect(entry(await inspect(root), target.path).state).toBe("customized");

    const empty = tempDir();
    expect(entry(await inspect(empty), target.path).state).toBe("absent");
  });

  it("a CRLF variant is customized", async () => {
    const root = tempDir();
    installAll(root);
    write(root, target.path, new TextEncoder().encode(new TextDecoder().decode(target.bytes).replace(/\n/g, "\r\n") + "\r\n"));
    expect(entry(await inspect(root), target.path).state).toBe("customized");
  });

  it("a symbolic link (to a file, to a directory, dangling) is unverifiable and never followed", async () => {
    for (const makeTarget of [
      (root: string) => {
        write(root, "elsewhere.md", target.bytes);
        return "elsewhere.md";
      },
      (root: string) => {
        mkdirSync(path.join(root, "somedir"));
        return "somedir";
      },
      () => "missing-target",
    ]) {
      const root = tempDir();
      installAll(root);
      removeFile(root, target.path);
      symlinkSync(makeTarget(root), path.join(root, target.path));
      expect(entry(await inspect(root), target.path)).toMatchObject({ state: "unverifiable", reason: { kind: "symbolic" } });
    }
  });

  it("a directory at a file path is unverifiable", async () => {
    const root = tempDir();
    installAll(root);
    removeFile(root, target.path);
    mkdirSync(path.join(root, target.path));
    expect(entry(await inspect(root), target.path)).toMatchObject({ state: "unverifiable", reason: { kind: "wrong-type" } });
  });

  it("a case-only variant is unverifiable, also on a simulated case-sensitive volume", async () => {
    const root = tempDir();
    const variant = swapCase(target.path);
    write(root, variant, "user");
    const real = createProjectFileSystem(root);
    const exact = async (p: string): Promise<boolean> => {
      const parent = p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
      return (await real.listNames(parent)).includes(p.slice(p.lastIndexOf("/") + 1));
    };
    const sensitive: ProjectFileSystem = { ...real, inspect: async (p) => ((await exact(p)) ? real.inspect(p) : undefined) };
    for (const fileSystem of [sensitive, undefined]) {
      expect(entry(await inspect(root, {}, fileSystem), target.path)).toMatchObject({ state: "unverifiable", reason: { kind: "case-variant", name: variant } });
    }
  });

  it.skipIf(isRoot)("an unreadable file is unverifiable; with a different size it is customized without being read", async () => {
    const root = tempDir();
    installAll(root);
    chmodSync(path.join(root, target.path), 0o000);
    try {
      expect(entry(await inspect(root), target.path)).toMatchObject({ state: "unverifiable", reason: { kind: "cannot-read", code: "EACCES" } });
    } finally {
      chmodSync(path.join(root, target.path), 0o644);
    }
    write(root, target.path, "x");
    chmodSync(path.join(root, target.path), 0o000);
    try {
      expect(entry(await inspect(root), target.path).state).toBe("customized");
    } finally {
      chmodSync(path.join(root, target.path), 0o644);
    }
  });

  it("a parent that is a symbolic link makes the files beneath it unverifiable, without examining them", async () => {
    const root = tempDir();
    const source = skillSource();
    const tree = source.contribute((await listAll()).map((r) => ({ path: r.path, kind: r.kind, bytes: r.bytes })));
    const top = tree.directories[0];
    if (top === undefined) throw new Error("the test source contributes no directory");
    mkdirSync(path.join(root, "real"));
    symlinkSync("real", path.join(root, top));
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const inspection = await inspect(root, { integrationSources: [source] }, fileSystem);
    const files = inspection.integrations[0]?.files ?? [];
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(file).toMatchObject({ state: "unverifiable", reason: { kind: "parent" } });
    expect(calls.inspect.filter((p) => p.startsWith(`${top}/`))).toEqual([]);
  });

  it("an absent parent makes the files beneath it absent, without examining them", async () => {
    const root = tempDir();
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const inspection = await inspect(root, { integrationSources: [skillSource()] }, fileSystem);
    for (const file of inspection.integrations[0]?.files ?? []) expect(file.state).toBe("absent");
    const top = (await listAll()).find((r) => r.kind === "skill")?.path.split("/")[0] ?? "";
    expect(calls.inspect.filter((p) => p.startsWith(`${top}/`))).toEqual([]);
  });

  it("classifies integration files like core files, and keeps integrations sorted by id", async () => {
    const root = tempDir();
    installAll(root);
    const bytes = new TextEncoder().encode("a skill\n");
    const source = (id: string): IntegrationSource => ({
      id,
      contribute: () => ({ directories: [`${id}-dir`], files: [{ path: `${id}-dir/a.md`, kind: "skill", content: bytes }] }),
    });
    write(root, "alpha-dir/a.md", bytes);
    write(root, "zeta-dir/a.md", "customized skill");
    const inspection = await inspect(root, { integrationSources: [source("zeta"), source("alpha")] });
    expect(inspection.integrations.map((i) => i.id)).toEqual(["alpha", "zeta"]);
    expect(entry(inspection, "alpha-dir/a.md")).toMatchObject({ state: "identical", kind: "skill", integration: "alpha" });
    expect(entry(inspection, "zeta-dir/a.md")).toMatchObject({ state: "customized", integration: "zeta" });
  });
});

async function listAll(): Promise<Array<{ path: string; kind: "governing" | "skill" | "template"; bytes: Uint8Array }>> {
  return bundledAllResources();
}

describe("structure classification (FR-007)", () => {
  it("reports present, absent and unverifiable directories, and creates none", async () => {
    const root = tempDir();
    installAll(root);
    mkdirSync(path.join(root, "knowledge", "fundamental"), { recursive: true });
    write(root, "knowledge/ongoing", "a file, not a directory");
    const before = snapshot(root);
    const inspection = await inspect(root);
    expect(inspection.structure.map((e) => [e.path, e.state])).toEqual([["knowledge", "present"], ["knowledge/fundamental", "present"], ["knowledge/ongoing", "unverifiable"]]);
    expect(inspection.structure[2]?.reason).toEqual({ kind: "wrong-type" });
    expect(snapshot(root)).toEqual(before);
  });

  it("a symbolic link and a case-only variant are unverifiable; paths beneath a bad knowledge directory are not examined", async () => {
    const root = tempDir();
    installAll(root);
    mkdirSync(path.join(root, "elsewhere"));
    symlinkSync("elsewhere", path.join(root, "knowledge"));
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const inspection = await inspect(root, {}, fileSystem);
    expect(inspection.structure.map((e) => [e.path, e.state])).toEqual([["knowledge", "unverifiable"], ["knowledge/fundamental", "unverifiable"], ["knowledge/ongoing", "unverifiable"]]);
    expect(inspection.structure[0]?.reason).toEqual({ kind: "symbolic" });
    expect(inspection.structure[1]?.reason).toEqual({ kind: "parent", path: "knowledge" });
    expect(calls.inspect.filter((p) => p.startsWith("knowledge/"))).toEqual([]);

    const other = tempDir();
    installAll(other);
    mkdirSync(path.join(other, "Knowledge"));
    expect((await inspect(other)).structure[0]).toMatchObject({ path: "knowledge", state: "unverifiable", reason: { kind: "case-variant", name: "Knowledge" } });
  });

  it("never examines anything inside knowledge/fundamental or knowledge/ongoing", async () => {
    const root = tempDir();
    installAll(root);
    for (const dir of ["knowledge/fundamental", "knowledge/ongoing"]) {
      write(root, `${dir}/doc.md`, "keep");
      write(root, `${dir}/deeper/x.md`, "keep");
    }
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const inspection = await inspect(root, {}, fileSystem);
    expect(inspection.structure.map((e) => e.state)).toEqual(["present", "present", "present"]);
    for (const p of [...calls.inspect, ...calls.readPrefix, ...calls.listNames]) expect(p).not.toMatch(/knowledge\/(fundamental|ongoing)\//);
    expect(calls.listNames).not.toContain("knowledge/fundamental");
    expect(calls.listNames).not.toContain("knowledge/ongoing");
  });
});

describe("recognition and blocking findings (FR-008, D-1, AC-004)", () => {
  const blocking = async (root: string, request: Partial<AdoptionRequest> = {}): Promise<AdoptionInspection["blocking"]> => (await inspect(root, request)).blocking;

  it("no governing resource anywhere: not recognized, none found", async () => {
    const root = tempDir();
    write(root, "README.md", "an unrelated project");
    const found = await blocking(root);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ kind: "methodology-not-recognized", noneFound: true });
    expect(found[0] && found[0].kind === "methodology-not-recognized" ? found[0].governing.map((e) => e.state) : []).toEqual(governing.map(() => "absent"));
  });

  it("governing resources that all exist but differ: not recognized, not 'none found', listing each", async () => {
    const root = tempDir();
    installAll(root);
    for (const g of governing) write(root, g.path, "customized");
    const found = await blocking(root);
    expect(found[0]).toMatchObject({ kind: "methodology-not-recognized", noneFound: false });
    expect(found[0] && found[0].kind === "methodology-not-recognized" ? found[0].governing.map((e) => e.state) : []).toEqual(governing.map(() => "customized"));
  });

  it("governing resources that are all symbolic links, or cannot be examined, are not recognized", async () => {
    const root = tempDir();
    installAll(root);
    write(root, "real.md", "x");
    for (const g of governing) {
      removeFile(root, g.path);
      symlinkSync("real.md", path.join(root, g.path));
    }
    const found = await blocking(root);
    expect(found[0]).toMatchObject({ kind: "methodology-not-recognized", noneFound: false });
  });

  it.skipIf(governing.length < 2)("one identical governing resource is enough (partial recognition); templates never matter", async () => {
    const root = tempDir();
    installAll(root);
    for (const g of governing.slice(1)) write(root, g.path, "customized");
    for (const t of templates) write(root, t.path, "customized");
    expect(await blocking(root)).toEqual([]);
    const only = tempDir();
    write(only, firstGoverning.path, firstGoverning.bytes);
    expect(await blocking(only)).toEqual([]);
  });

  it("templates alone do not recognize a project", async () => {
    const root = tempDir();
    for (const t of templates) write(root, t.path, t.bytes);
    expect((await blocking(root))[0]).toMatchObject({ kind: "methodology-not-recognized", noneFound: true });
  });

  it("every .rdd conflict is a manifest-path finding listed before the recognition finding", async () => {
    const cases: Array<[string, (root: string) => void, string, string, string?]> = [
      [".rdd a file", (root) => write(root, ".rdd", "x"), ".rdd", "wrong-type"],
      [".rdd a symbolic link", (root) => (mkdirSync(path.join(root, "elsewhere")), symlinkSync("elsewhere", path.join(root, ".rdd"))), ".rdd", "symbolic"],
      [".rdd case variant", (root) => mkdirSync(path.join(root, ".RDD")), ".rdd", "case-variant", ".RDD"],
      [".rdd/Manifest.json case variant", (root) => write(root, ".rdd/Manifest.json", "{}"), PROJECT_MANIFEST_PATH, "case-variant", "Manifest.json"],
    ];
    for (const [label, plant, conflictPath, reason, detail] of cases) {
      const root = tempDir();
      plant(root);
      const found = await blocking(root);
      expect(found.map((f) => f.kind), label).toEqual(["manifest-path", "methodology-not-recognized"]);
      const first = found[0];
      expect(first && first.kind === "manifest-path" ? first.conflicts : [], label).toEqual([
        { path: conflictPath, type: conflictPath === ".rdd" ? "directory" : "file", conflict: detail === undefined ? { reason } : { reason, detail } },
      ]);
    }
  });

  it("a recognized project with a .rdd conflict has only the manifest-path finding, and the manifest path beneath a bad .rdd is not examined", async () => {
    const root = tempDir();
    installAll(root);
    write(root, ".rdd", "x");
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const inspection = await inspect(root, {}, fileSystem);
    expect(inspection.blocking.map((f) => f.kind)).toEqual(["manifest-path"]);
    expect(inspection.manifestPath.map((e) => [e.path, e.state])).toEqual([[".rdd", "unverifiable"], [PROJECT_MANIFEST_PATH, "unverifiable"]]);
    expect(inspection.manifestPath[1]?.reason).toEqual({ kind: "parent", path: ".rdd" });
    expect(calls.inspect).not.toContain(PROJECT_MANIFEST_PATH);
  });

  it("a manifest that appears after the examination is a blocking conflict with the appeared marker", async () => {
    const root = tempDir();
    installAll(root);
    const real = createProjectFileSystem(root);
    let planted = false;
    const racing: ProjectFileSystem = {
      ...real,
      inspect: async (p) => {
        if (!planted) {
          planted = true;
          mkdirSync(path.join(root, ".rdd"), { recursive: true });
          write(root, PROJECT_MANIFEST_PATH, "{}");
        }
        return real.inspect(p);
      },
    };
    const inspection = await inspect(root, {}, racing);
    const first = inspection.blocking[0];
    expect(first && first.kind === "manifest-path" ? first.conflicts : []).toEqual([
      { path: PROJECT_MANIFEST_PATH, type: "file", conflict: { reason: "cannot-examine", detail: "EEXIST" }, appeared: true },
    ]);
  });

  it("returns refused (with the whole inspection) for a confirmed run with a blocking finding, and inspected without confirm; no write happens", async () => {
    const root = tempDir();
    write(root, "README.md", "unrelated");
    const before = snapshot(root);
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const report = await adopt(root, {}, fileSystem);
    const refused = await adopt(root, { confirm: true }, fileSystem);
    expect(report.status).toBe("inspected");
    expect(refused.status).toBe("refused");
    expect(refused.status === "refused" ? refused.inspection : undefined).toEqual(report.status === "inspected" ? report.inspection : null);
    expect(report.status === "inspected" ? report.inspection.resources.length : 0).toBe(resources.length);
    expect(calls.makeDirectory).toEqual([]);
    expect(calls.writeTemporary).toBe(0);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("existing manifest, source order and fresh inspection (FR-016, FR-017, BR-6)", () => {
  it("a valid manifest returns already-initialized without reading the methodology or calling a source", async () => {
    const root = tempDir();
    installAll(root);
    write(root, PROJECT_MANIFEST_PATH, serializeProjectManifestForTest("1.2.3"));
    const damaged = makeMethodology([{ path: "Gov.md", kind: "governing", content: new TextEncoder().encode("g") }]);
    writeFileSync(damaged.manifestPath, "not json");
    let called = 0;
    const source: IntegrationSource = { id: "agent", contribute: () => (called++, { directories: [], files: [] }) };
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const result = await adopt(root, { methodology: damaged.location, integrationSources: [source], confirm: true }, fileSystem);
    expect(result).toEqual({ status: "already-initialized", root, methodologyVersion: "1.2.3" });
    expect(called).toBe(0);
    expect(calls.readPrefix).toEqual([PROJECT_MANIFEST_PATH]);
  });

  it("an invalid existing manifest fails at once with init's message, in both modes, reading nothing else", async () => {
    for (const confirm of [false, true]) {
      const root = tempDir();
      write(root, PROJECT_MANIFEST_PATH, "not json");
      const { fileSystem, calls } = recording(createProjectFileSystem(root));
      const error = await adopt(root, { confirm }, fileSystem).then(() => undefined, (e: unknown) => e);
      expect(error).toBeInstanceOf(RddFailure);
      expect((error as RddFailure).category).toBe("operational");
      expect((error as RddFailure).message).toBe('existing project manifest ".rdd/manifest.json" is invalid: manifest is not valid JSON; nothing was changed');
      expect(calls.readPrefix).toEqual([PROJECT_MANIFEST_PATH]);
    }
  });

  it("an unusable bundled methodology is an operational failure before any inspection", async () => {
    const root = tempDir();
    const damaged = makeMethodology([{ path: "Gov.md", kind: "governing", content: new TextEncoder().encode("g") }]);
    writeFileSync(damaged.manifestPath, "not json");
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const error = await adopt(root, { methodology: damaged.location }, fileSystem).then(() => undefined, (e: unknown) => e);
    expect((error as RddFailure).message).toMatch(/^the bundled methodology cannot be used: /);
    expect(calls.inspect).toEqual([]);
  });

  it("an uncomputable contribution fails before any methodology path is examined", async () => {
    const root = tempDir();
    installAll(root);
    const failing: IntegrationSource = {
      id: "agent",
      contribute: () => {
        throw new RddFailure("operational", "the agent cannot install a resource");
      },
    };
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const error = await adopt(root, { integrationSources: [failing] }, fileSystem).then(() => undefined, (e: unknown) => e);
    expect((error as RddFailure).message).toBe("the agent cannot install a resource");
    expect(calls.inspect.filter((p) => resources.some((r) => r.path === p))).toEqual([]);
  });

  it("a source that throws a non-operational failure is a programming error", async () => {
    const root = tempDir();
    const bad: IntegrationSource = {
      id: "agent",
      contribute: () => {
        throw new RddFailure("usage", "nope");
      },
    };
    await expect(adopt(root, { integrationSources: [bad] })).rejects.toThrow(/threw a usage failure/);
  });

  it("inspects afresh on every call", async () => {
    const root = tempDir();
    installAll(root);
    expect(entry(await inspect(root), firstTemplate.path).state).toBe("identical");
    write(root, firstTemplate.path, "now customized");
    expect(entry(await inspect(root), firstTemplate.path).state).toBe("customized");
    removeFile(root, firstTemplate.path);
    expect(entry(await inspect(root), firstTemplate.path).state).toBe("absent");
    write(root, firstTemplate.path, firstTemplate.bytes);
    expect(entry(await inspect(root), firstTemplate.path).state).toBe("identical");
  });
});

function manifestOf(root: string): ReturnType<typeof parseProjectManifest> {
  return parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"));
}

describe("confirmed adoption: the manifest and the write (FR-003, FR-010 to FR-012, AC-003, AC-005, AC-008, AC-011)", () => {
  it("writes only .rdd/ and a manifest of exactly the identical core resources, with the bundled size and checksum", async () => {
    const root = tempDir();
    installAll(root);
    write(root, firstTemplate.path, "customized template");
    write(root, "notes/todo.md", "user file");
    write(root, "knowledge/ongoing/v0/story.md", "history");
    const before = snapshot(root);
    const result = await adopt(root, { confirm: true });
    expect(result.status).toBe("adopted");
    expect(result.status === "adopted" ? result.created : []).toEqual([".rdd/", PROJECT_MANIFEST_PATH]);
    expect(result.status === "adopted" ? result.leftovers : null).toEqual([]);
    const after = snapshot(root).filter((line) => !line.startsWith(".rdd"));
    expect(after).toEqual(before);
    expect(names(root).filter((n) => n.startsWith(".rdd"))).toEqual([".rdd/", PROJECT_MANIFEST_PATH]);

    const manifest = manifestOf(root);
    expect(manifest).toMatchObject({ formatVersion: 1, toolkitVersion: TOOLKIT, integrations: [] });
    const identical = resources.filter((r) => r.path !== firstTemplate.path);
    expect(manifest.resources).toEqual(
      identical.map((r) => ({ path: r.path, kind: r.kind, size: r.bytes.length, sha256: sha256Hex(r.bytes) })),
    );
    expect(manifest.resources.map((r) => r.path)).not.toContain(firstTemplate.path);
    expect(manifest.methodologyVersion).toBe((await inspect(tempDir())).methodologyVersion);
  });

  it("records nothing about customized, absent or unverifiable files, and no timestamp, absolute path or marker", async () => {
    const root = tempDir();
    installAll(root);
    write(root, firstTemplate.path, "customized template");
    await adopt(root, { confirm: true });
    const text = readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8");
    expect(text).not.toContain(root);
    expect(text).not.toMatch(/adopt/i);
    expect(Object.keys(JSON.parse(text) as object)).toEqual(["formatVersion", "methodologyVersion", "toolkitVersion", "integrations", "resources"]);
    expect(text.endsWith("\n")).toBe(true);
  });

  it("partial adoption: one identical governing resource is enough", async () => {
    const root = tempDir();
    write(root, firstGoverning.path, firstGoverning.bytes);
    write(root, firstTemplate.path, "customized");
    expect((await adopt(root, { confirm: true })).status).toBe("adopted");
    expect(manifestOf(root).resources.map((r) => r.path)).toEqual([firstGoverning.path]);
  });

  it("converges with initialization: the same manifest bytes as `rdd init` wrote (core only, and with a source)", async () => {
    for (const sources of [[], [skillSource()]]) {
      const root = tempDir();
      const initialized = await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: sources });
      expect(initialized.status).toBe("initialized");
      const original = readFileSync(path.join(root, PROJECT_MANIFEST_PATH));
      rmSync(path.join(root, ".rdd"), { recursive: true });
      const adopted = await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true, integrationSources: sources });
      expect(adopted.status).toBe("adopted");
      expect(readFileSync(path.join(root, PROJECT_MANIFEST_PATH)).equals(original)).toBe(true);
    }
  });

  it("records an integration's identical files, and an integration with no identical file with empty resources", async () => {
    const root = tempDir();
    installAll(root);
    const skills = (await listAll()).filter((r) => r.kind === "skill");
    const [one, two] = skills;
    if (one === undefined || two === undefined) throw new Error("the bundled copy has fewer than two skills");
    write(root, one.path, one.bytes);
    write(root, two.path, "customized skill");
    expect((await adopt(root, { confirm: true, integrationSources: [skillSource("agent")] })).status).toBe("adopted");
    expect(manifestOf(root).integrations).toEqual([{ id: "agent", resources: [{ path: one.path, kind: "skill", size: one.bytes.length, sha256: sha256Hex(one.bytes) }] }]);

    const other = tempDir();
    installAll(other);
    expect((await adopt(other, { confirm: true, integrationSources: [skillSource("agent")] })).status).toBe("adopted");
    expect(manifestOf(other).integrations).toEqual([{ id: "agent", resources: [] }]);
  });

  it("uses an existing .rdd directory (created lists only the manifest) and never touches other content in it", async () => {
    const root = tempDir();
    installAll(root);
    write(root, ".rdd/notes.txt", "user");
    const result = await adopt(root, { confirm: true });
    expect(result.status === "adopted" ? result.created : []).toEqual([PROJECT_MANIFEST_PATH]);
    expect(readFileSync(path.join(root, ".rdd", "notes.txt"), "utf8")).toBe("user");
  });

  it("is repeatable: a second confirmed run, a report, and initialization all find the project initialized and change nothing", async () => {
    const root = tempDir();
    installAll(root);
    expect((await adopt(root, { confirm: true })).status).toBe("adopted");
    const before = snapshot(root);
    for (const confirm of [true, false]) {
      expect(await adopt(root, { confirm })).toMatchObject({ status: "already-initialized", root });
    }
    expect((await initializeProject({ root, toolkitVersion: TOOLKIT })).status).toBe("already-initialized");
    expect(snapshot(root)).toEqual(before);
  });

  it("an initialized project stays initialized even when its files were edited or deleted afterwards", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    rmSync(path.join(root, firstGoverning.path));
    write(root, firstTemplate.path, "edited");
    expect((await adopt(root, { confirm: true })).status).toBe("already-initialized");
  });

  it("nothing absent is created: missing resources and structure stay missing", async () => {
    const root = tempDir();
    write(root, firstGoverning.path, firstGoverning.bytes);
    expect((await adopt(root, { confirm: true, integrationSources: [skillSource()] })).status).toBe("adopted");
    expect(names(root).filter((n) => !n.startsWith(".rdd"))).toEqual([firstGoverning.path]);
    expect(existsSync(path.join(root, "knowledge"))).toBe(false);
  });

  it("a blocked confirmed run writes nothing at all, not even .rdd/", async () => {
    const root = tempDir();
    write(root, "README.md", "unrelated");
    const before = snapshot(root);
    expect((await adopt(root, { confirm: true })).status).toBe("refused");
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(path.join(root, ".rdd"))).toBe(false);
  });

  it("an interruption before the write ends with nothing created", async () => {
    const root = tempDir();
    installAll(root);
    const controller = new AbortController();
    const inner = createProjectFileSystem(root);
    const aborting: ProjectFileSystem = {
      ...inner,
      inspect: async (p) => {
        controller.abort();
        return inner.inspect(p);
      },
    };
    expect(await adopt(root, { confirm: true, signal: controller.signal }, aborting)).toEqual({ status: "interrupted", root, confirm: true, created: [], leftovers: [] });
    expect(existsSync(path.join(root, ".rdd"))).toBe(false);
  });
});
