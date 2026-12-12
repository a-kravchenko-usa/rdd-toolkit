import { mkdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readProjectRecords } from "../src/index.js";
import { RECORD_READ_BOUND, readProjectRecordsWith } from "../src/records/project.js";
import type { ProjectRecords, VersionRecords } from "../src/records/project.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { tempDir, snapshot, write } from "./initialization-helpers.js";
import { editManifest, makeProject, traced } from "./validation-helpers.js";
import { ALL_COMPLETED, migrationHub, registry, stageRows, storyHub, tasks, versionHub } from "./records-helpers.js";

// Story v2/006, slice 2: VC-05 and VC-06 (FR-011, FR-016, FR-018 to FR-020; AC-018 to AC-020, AC-031).
// Small temporary projects over the existing traced port, which throws on any mutating operation.

const MANIFEST_PATH = ".rdd/manifest.json";

/** A project that declares the given methodology version, with one version folder `v2` holding a Story and Story 000. */
async function recordsProject(version = "2.2.0"): Promise<string> {
  const root = await makeProject();
  editManifest(root, (manifest) => {
    manifest["methodologyVersion"] = version;
  });
  write(root, "knowledge/ongoing/v2/v2.md", versionHub({}, ["| [001-a](stories/001-a/001-a.md) | Completed |"]));
  write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |", "| Q-002 | b | Known Behavior | e |"]));
  write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", registry(["| RB-001 | a | Open | e |"]));
  write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", storyHub(stageRows(ALL_COMPLETED)));
  write(root, "knowledge/ongoing/v2/stories/001-a/03-tasks.md", tasks(["- [x] **1. One**", "- [ ] **2. Two**"]));
  write(root, "knowledge/ongoing/v2/stories/000-migration/000-migration.md", migrationHub("Not Closed"));
  return root;
}

async function readTraced(root: string, wrap: (port: ProjectFileSystem) => ProjectFileSystem = (port) => port) {
  const { fileSystem, trace } = traced(createProjectFileSystem(root));
  const result = await readProjectRecordsWith(wrap(fileSystem));
  return { result, trace };
}

function readOf(result: ProjectRecords): Extract<ProjectRecords, { status: "read" }> {
  if (result.status !== "read") throw new Error(`expected a read result, got ${result.status}`);
  return result;
}

describe("the file-level reader over a project of the selected version (AC-018, AC-019)", () => {
  it("reads every contracted document of the version and of its Stories, in code-unit order, and Story 000 by its own template", async () => {
    const root = await recordsProject();
    const result = readOf(await readProjectRecords({ root }));
    expect(result.methodologyVersion).toBe("2.2.0");
    expect(result.versions.map((v) => v.folder)).toEqual(["v2"]);
    const version = result.versions[0] as VersionRecords;
    expect(version.hub.status).toEqual({ kind: "value", value: "In Development" });
    expect(version.issueRegistry.counts).toEqual({ kind: "counts", byStatus: { Open: 1, Resolved: 0, "Known Behavior": 1 }, undetermined: 0 });
    expect(version.releaseBlockerRegistry.counts).toEqual({ kind: "counts", byStatus: { Open: 1, Resolved: 0, Withdrawn: 0 }, undetermined: 0 });
    expect(version.stories.map((s) => `${s.kind}:${s.folder}`)).toEqual(["migration:000-migration", "story:001-a"]);
    const story = version.stories[1];
    expect(story?.kind === "story" && story.hub.closed).toEqual({ kind: "value", value: true });
    expect(story?.kind === "story" && story.tasks.progress).toEqual({ kind: "value", value: { checked: 1, total: 2 } });
    expect(story?.kind === "story" && story.tasks.slices).toEqual({ kind: "value", value: [{ number: 1, checked: true }, { number: 2, checked: false }] });
    const migration = version.stories[0];
    expect(migration?.kind === "migration" && migration.hub.closure).toEqual({ kind: "value", value: { closed: false } });
    expect(result.issues).toEqual([]);
  });

  it("reads an absent document as missing with no issue, and never a count of zero", async () => {
    const root = await recordsProject();
    rmSync(path.join(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md"));
    rmSync(path.join(root, "knowledge/ongoing/v2/stories/001-a/03-tasks.md"));
    const result = readOf(await readProjectRecords({ root }));
    const version = result.versions[0] as VersionRecords;
    expect(version.releaseBlockerRegistry.counts).toEqual({ kind: "undetermined", result: "missing" });
    const story = version.stories[1];
    expect(story?.kind === "story" && story.tasks.progress).toEqual({ kind: "missing" });
    expect(story?.kind === "story" && story.tasks.slices).toEqual({ kind: "missing" });
    expect(result.issues).toEqual([]);
  });

  it("does not take a spelling that differs in case for the document", async () => {
    const root = await recordsProject();
    renameSync(path.join(root, "knowledge/ongoing/v2/ISSUES.md"), path.join(root, "knowledge/ongoing/v2/issues.md.tmp"));
    renameSync(path.join(root, "knowledge/ongoing/v2/issues.md.tmp"), path.join(root, "knowledge/ongoing/v2/Issues.md"));
    const version = readOf(await readProjectRecords({ root })).versions[0] as VersionRecords;
    expect(version.issueRegistry.counts).toEqual({ kind: "undetermined", result: "missing" });
  });

  it("skips hidden entries, files and links among the version folders, and a link in place of the stories folder", async () => {
    const root = await recordsProject();
    const place = path.join(root, "knowledge/ongoing");
    mkdirSync(path.join(place, ".000-migration.lock"));
    writeFileSync(path.join(place, "stray.md"), "x");
    const outside = tempDir();
    write(outside, "v9/v9.md", versionHub());
    symlinkSync(path.join(outside, "v9"), path.join(place, "v9"));
    write(root, "knowledge/ongoing/v3/v3.md", versionHub());
    symlinkSync(outside, path.join(place, "v3", "stories"));
    const result = readOf(await readProjectRecords({ root }));
    expect(result.versions.map((v) => v.folder)).toEqual(["v2", "v3"]);
    expect(result.versions[1]?.stories).toEqual([]);
  });

  it("gives deep-equal results whatever order the directory lists its entries in", async () => {
    const root = await recordsProject();
    write(root, "knowledge/ongoing/v1/v1.md", versionHub({ Status: "Released" }));
    write(root, "knowledge/ongoing/v2/stories/002-b/002-b.md", storyHub(stageRows(ALL_COMPLETED)));
    const reversed = (port: ProjectFileSystem): ProjectFileSystem => ({ ...port, listNames: async (p) => [...(await port.listNames(p))].reverse() });
    const plain = await readTraced(root);
    const flipped = await readTraced(root, reversed);
    expect(flipped.result).toEqual(plain.result);
    expect(readOf(plain.result).versions.map((v) => v.folder)).toEqual(["v1", "v2"]);
  });

  it("writes and creates nothing (the traced port throws on any mutating call)", async () => {
    const root = await recordsProject();
    const before = snapshot(root);
    await readTraced(root);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("Unsupported: no contract set, nothing opened (AC-018, EC-011, EC-015)", () => {
  it.each(["2.0.0", "2.1.0", "3.0.0", "2.2.1", "1.0.0"])("reads `unsupported` for manifest version %s and opens no contracted document", async (version) => {
    const root = await recordsProject(version);
    const { result, trace } = await readTraced(root);
    expect(result).toEqual({ status: "unsupported" });
    expect(trace.all.filter((entry) => entry.includes("knowledge"))).toEqual([]);
    expect(trace.readPrefix.map(([p]) => p).filter((p) => p !== MANIFEST_PATH)).toEqual([]);
  });

  it("reads `unsupported` for an unusable manifest, for no manifest and for a project that is not initialized, opening nothing under Knowledge", async () => {
    const unusable = await recordsProject();
    writeFileSync(path.join(unusable, MANIFEST_PATH), "{ not json");
    const bare = tempDir();
    write(bare, "knowledge/ongoing/v2/v2.md", versionHub());
    const noManifest = await recordsProject();
    rmSync(path.join(noManifest, MANIFEST_PATH));
    for (const root of [unusable, bare, noManifest]) {
      const { result, trace } = await readTraced(root);
      expect(result).toEqual({ status: "unsupported" });
      expect(trace.all.filter((entry) => entry.includes("knowledge"))).toEqual([]);
    }
  });
});

describe("access boundaries: links, bounds, encoding, scope (AC-020, AC-031)", () => {
  it("reads a contracted document that is a symbolic link as unreadable, without following it or opening its target", async () => {
    const root = await recordsProject();
    const outside = tempDir();
    write(outside, "ISSUES.md", registry(["| Q-001 | a | Open | e |"]));
    const link = path.join(root, "knowledge/ongoing/v2/ISSUES.md");
    rmSync(link);
    symlinkSync(path.join(outside, "ISSUES.md"), link);
    const { result, trace } = await readTraced(root);
    const version = readOf(result).versions[0] as VersionRecords;
    expect(version.issueRegistry.counts).toEqual({ kind: "undetermined", result: "unreadable" });
    expect(readOf(result).issues).toEqual([{ path: "knowledge/ongoing/v2/ISSUES.md", contract: "C3", result: "unreadable" }]);
    expect(trace.readPrefix.map(([p]) => p)).not.toContain("knowledge/ongoing/v2/ISSUES.md");
    expect(trace.all.join("\n")).not.toContain(outside);
  });

  it("reads a directory in place of a document, a file over the bound and bytes that are not UTF-8 as unreadable, and a file exactly at the bound as a value", async () => {
    const root = await recordsProject();
    const v2 = "knowledge/ongoing/v2";
    rmSync(path.join(root, v2, "ISSUES.md"));
    mkdirSync(path.join(root, v2, "ISSUES.md"));
    const text = registry(["| RB-001 | a | Open | e |"]);
    write(root, `${v2}/RELEASE-BLOCKERS.md`, text + " ".repeat(RECORD_READ_BOUND - Buffer.byteLength(text) + 1));
    write(root, `${v2}/stories/001-a/03-tasks.md`, Buffer.from([0xff, 0xfe, 0x23, 0x20]));
    write(root, `${v2}/stories/001-a/001-a.md`, storyHub(stageRows(ALL_COMPLETED)) + " ".repeat(RECORD_READ_BOUND - Buffer.byteLength(storyHub(stageRows(ALL_COMPLETED)))));
    const { result, trace } = await readTraced(root);
    const read = readOf(result);
    const version = read.versions[0] as VersionRecords;
    expect(version.issueRegistry.counts).toEqual({ kind: "undetermined", result: "unreadable" });
    expect(version.releaseBlockerRegistry.counts).toEqual({ kind: "undetermined", result: "unreadable" });
    const story = version.stories[1];
    expect(story?.kind === "story" && story.tasks.progress).toEqual({ kind: "unreadable" });
    expect(story?.kind === "story" && story.tasks.slices).toEqual({ kind: "unreadable" });
    expect(story?.kind === "story" && story.hub.closed).toEqual({ kind: "value", value: true });
    expect(read.issues.map((i) => `${i.path}:${i.contract}:${i.result}`)).toEqual([
      "knowledge/ongoing/v2/ISSUES.md:C3:unreadable",
      "knowledge/ongoing/v2/RELEASE-BLOCKERS.md:C4:unreadable",
      "knowledge/ongoing/v2/stories/001-a/03-tasks.md:C5:unreadable",
    ]);
    // No read ever asks for more than the bound plus one byte, and the document over it is read no further.
    for (const [, n] of trace.readPrefix.filter(([p]) => p !== MANIFEST_PATH)) expect(n).toBe(RECORD_READ_BOUND + 1);
  });

  it("reads about fifty Stories with at most the contracted documents per level, and never lists or reads `fixes/` or the Fundamental Knowledge", async () => {
    const root = await recordsProject();
    for (let i = 2; i <= 51; i++) {
      const name = `${String(i).padStart(3, "0")}-s`;
      write(root, `knowledge/ongoing/v2/stories/${name}/${name}.md`, storyHub(stageRows(ALL_COMPLETED)));
      write(root, `knowledge/ongoing/v2/stories/${name}/03-tasks.md`, tasks(["- [ ] **1. One**"]));
    }
    write(root, "knowledge/ongoing/v2/fixes/Q-001-x/notes.md", "# fix");
    write(root, "knowledge/fundamental/product/doc.md", "# doc");
    const { result, trace } = await readTraced(root);
    expect(readOf(result).versions[0]?.stories).toHaveLength(52);
    const touched = trace.all.join("\n");
    expect(touched).not.toMatch(/fixes|fundamental/);
    const documents = trace.readPrefix.map(([p]) => p).filter((p) => p !== MANIFEST_PATH);
    expect(new Set(documents).size).toBe(documents.length);
    // Version level: the hub and two registries. Story level: the hub and the tasks, nothing else.
    expect(documents.filter((p) => p.split("/").length === 4)).toHaveLength(3);
    // Story 000 holds only its hub; each of the other 51 Stories its hub and its tasks.
    const storyLevel = documents.filter((p) => p.split("/").length === 6);
    expect(storyLevel).toHaveLength(1 + 51 * 2);
    for (const p of storyLevel) {
      const [, , , , folder, name] = p.split("/");
      expect(name === "03-tasks.md" || name === `${folder}.md`, p).toBe(true);
    }
  });
});
