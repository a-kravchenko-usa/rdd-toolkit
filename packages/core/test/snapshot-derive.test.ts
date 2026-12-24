import { readFileSync, readdirSync, statSync } from "node:fs";
import type { Dirent } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readProjectRecords } from "../src/index.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import { readProjectRecordsWith } from "../src/records/read.js";
import { deriveSnapshot, deriveSnapshotFrom } from "../src/snapshot/derive.js";
import type { Snapshot } from "../src/snapshot/derive.js";
import { ProjectFilesError, createMemoryProjectPort } from "../src/snapshot/memory-port.js";
import type { ProjectFile } from "../src/snapshot/memory-port.js";
import { tempDir, write } from "./initialization-helpers.js";
import { ALL_COMPLETED, migrationHub, registry, stageRows, storyHub, tasks, versionHub } from "./records-helpers.js";
import { editManifest, makeProject } from "./validation-helpers.js";

// v3/005, Slice 2 (FR-010, AC-008 derivation part, FR-056 file-tree class; plan R-14): synthetic project trees, each written to disk
// and given as path and bytes. The derivation over the in-memory port must equal the same derivation over the filesystem port on
// the same tree, and the expected snapshot. Studio's own production is compared in Slice 7 (AC-008, Studio equality).

const BUNDLED = "2.2.0";
const OPTIONS = { bundledMethodologyVersion: BUNDLED };
const MANIFEST = ".rdd/manifest.json";
const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

/** The files a consumer gives: the manifest, when present, and every file under `knowledge/`. */
function filesOf(root: string): ProjectFile[] {
  const files: ProjectFile[] = [];
  const add = (relative: string): void => void files.push({ path: relative, bytes: new Uint8Array(readFileSync(path.join(root, ...relative.split("/")))) });
  try {
    add(MANIFEST);
  } catch {
    // A project without a manifest.
  }
  const knowledge = path.join(root, "knowledge");
  if (statSync(knowledge, { throwIfNoEntry: false })?.isFile() === true) add("knowledge");
  let entries: Dirent[] = [];
  try {
    entries = readdirSync(knowledge, { recursive: true, withFileTypes: true });
  } catch {
    // No knowledge folder, or a file in its place.
  }
  for (const entry of entries) {
    if (entry.isFile()) add(path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"));
  }
  return files;
}

/** Both derivations of one tree; they must be equal, and the shared value is returned. */
async function derivedBothWays(root: string, options = OPTIONS): Promise<Snapshot> {
  const files = filesOf(root);
  const fromMemory = await deriveSnapshot(files, options);
  const fromDisk = await deriveSnapshotFrom(createProjectFileSystem(root), options);
  expect(fromMemory).toEqual(fromDisk);
  // The record reading itself, value for value, before the message drops anything (R-14).
  expect(await readProjectRecordsWith(createMemoryProjectPort(files))).toEqual(await readProjectRecords({ root }));
  // Independent of the order the files are given in.
  expect(await deriveSnapshot([...files].reverse(), options)).toEqual(fromMemory);
  return fromMemory;
}

/** An initialized project of the given version whose every folder holds a file (pairs cannot express an empty folder). */
async function project(version = "2.2.0"): Promise<string> {
  const root = await makeProject();
  editManifest(root, (manifest) => {
    manifest["methodologyVersion"] = version;
  });
  write(root, "knowledge/fundamental/product/overview.md", "# Overview\n");
  return root;
}

async function fullProject(version = "2.2.0"): Promise<string> {
  const root = await project(version);
  write(root, "knowledge/ongoing/v2/v2.md", versionHub({}, ["| [001-a](stories/001-a/001-a.md) | Completed |"]));
  write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |", "| Q-002 | b | Known Behavior | e |"]));
  write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", registry(["| RB-001 | a | Open | e |"]));
  write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", storyHub(stageRows(ALL_COMPLETED)));
  write(root, "knowledge/ongoing/v2/stories/001-a/03-tasks.md", tasks(["- [x] **1. One**", "- [ ] **2. Two**"]));
  write(root, "knowledge/ongoing/v2/stories/000-migration/000-migration.md", migrationHub("Not Closed"));
  return root;
}

const readOf = (snapshot: Snapshot): Extract<Snapshot["records"], { status: "read" }> => {
  if (snapshot.records.status !== "read") throw new Error(`expected read records, got ${snapshot.records.status}`);
  return snapshot.records;
};

describe("accepted file trees: the derivation over memory equals the one over the filesystem, and the expected snapshot", () => {
  it("a complete version with a Story and Story 000", async () => {
    const snapshot = await derivedBothWays(await fullProject());
    expect(snapshot.snapshot).toBe(1);
    expect(snapshot.methodology).toEqual({ declared: "2.2.0", bundled: BUNDLED, development: false });
    expect(snapshot.records).toEqual({
      type: "records",
      status: "read",
      development: false,
      versions: [{ path: "knowledge/ongoing/v2", status: "In Development", released: null, issues: { open: 1 }, blockers: { open: 1 } }],
      // Story 000 draws no state, as in Studio.
      stories: [{ path: "knowledge/ongoing/v2/stories/001-a", stages: ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"], slices: [true, false] }],
    });
    expect(snapshot.knowledge.presence).toBe("present");
    expect(snapshot.knowledge.node?.name).toBe("knowledge");
    expect(snapshot.knowledge.node?.children?.map((child) => child.name)).toEqual(["fundamental", "ongoing"]);
    const story = snapshot.knowledge.node?.children?.[1]?.children?.[0]?.children?.find((child) => child.name === "stories")?.children?.find((child) => child.name === "001-a");
    expect(story?.children).toEqual([
      { name: "001-a.md", type: "file", size: encode(storyHub(stageRows(ALL_COMPLETED))).length },
      { name: "03-tasks.md", type: "file", size: encode(tasks(["- [x] **1. One**", "- [ ] **2. Two**"])).length },
    ]);
    // No modification indicator in the snapshot: it is an equality token of one filesystem.
    expect(JSON.stringify(snapshot)).not.toContain("indicator");
  });

  it("a declared version newer than the bundled contracts is development, as Studio says", async () => {
    const root = await fullProject();
    const snapshot = await derivedBothWays(root, { bundledMethodologyVersion: "2.1.0" });
    expect(snapshot.methodology).toEqual({ declared: "2.2.0", bundled: "2.1.0", development: true });
    expect(readOf(snapshot).development).toBe(true);
  });

  it("an unreadable document: bytes that are not UTF-8", async () => {
    const root = await fullProject();
    write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", Uint8Array.of(0x23, 0x20, 0xff, 0xfe, 0x0a));
    const story = readOf(await derivedBothWays(root)).stories[0];
    expect(story?.stages).toEqual(Array.from({ length: 6 }, () => ({ no: "unreadable" })));
    expect(story?.slices).toEqual([true, false]);
  });

  it("a byte-order mark is read as Core reads it: the document reads as without it", async () => {
    const plain = readOf(await derivedBothWays(await fullProject()));
    const root = await fullProject();
    const hub = readFileSync(path.join(root, "knowledge/ongoing/v2/v2.md"));
    write(root, "knowledge/ongoing/v2/v2.md", new Uint8Array([0xef, 0xbb, 0xbf, ...hub]));
    const marked = readOf(await derivedBothWays(root));
    expect(marked.versions).toEqual(plain.versions);
  });

  it("an ambiguous record: an identifier repeated in a registry; its rows are not counted as open", async () => {
    const root = await fullProject();
    write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |", "| Q-001 | b | Open | e |"]));
    expect(readOf(await derivedBothWays(root)).versions[0]?.issues).toEqual({ open: 0, unknownRows: "ambiguous" });
  });

  it("an invalid record: a state term outside the contract", async () => {
    const root = await fullProject();
    write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", storyHub(stageRows(["Done", ...ALL_COMPLETED.slice(1)])));
    expect(readOf(await derivedBothWays(root)).stories[0]?.stages[0]).toEqual({ no: "invalid" });
  });

  it("a missing record: a version without registries", async () => {
    const root = await project();
    write(root, "knowledge/ongoing/v2/v2.md", versionHub());
    expect(readOf(await derivedBothWays(root)).versions[0]).toMatchObject({ issues: { no: "missing" }, blockers: { no: "missing" } });
  });

  it("a Superstory, and a folder whose hub is missing: the same over memory and over the filesystem (Story v3.1/005)", async () => {
    const root = await fullProject("3.1.0");
    const hub = ["# 002-game", "", "- **Name:** Game", "- **Closure:** Not Closed", "", "## Parts", "", "| Part | Depends on | Status |", "|---|---|---|", "| [001-moves](./001-moves/001-moves.md) | — | Paused (2026-12-23: later) |", "| 002-scores | 001 | Not Started |", ""].join("\n");
    write(root, "knowledge/ongoing/v2/stories/002-game/002-game.md", hub);
    write(root, "knowledge/ongoing/v2/stories/002-game/001-moves/001-moves.md", storyHub(stageRows(ALL_COMPLETED)));
    write(root, "knowledge/ongoing/v2/stories/003-lost/001-part/001-part.md", storyHub(stageRows(ALL_COMPLETED)));
    const records = readOf(await derivedBothWays(root, { bundledMethodologyVersion: "3.1.0" }));
    expect(records.superstories).toEqual([
      { path: "knowledge/ongoing/v2/stories/002-game", closed: null, parts: [{ part: { number: "001", name: "moves" }, status: "Paused" }, { part: { number: "002", name: "scores" }, status: "Not Started" }] },
    ]);
    expect(records.stories.map((story) => [story.path, story.hub])).toEqual([
      ["knowledge/ongoing/v2/stories/001-a", undefined],
      ["knowledge/ongoing/v2/stories/002-game/001-moves", undefined],
      ["knowledge/ongoing/v2/stories/003-lost", "missing"],
    ]);
  });

  it("a contract-less version: unsupported, nothing declared", async () => {
    const snapshot = await derivedBothWays(await fullProject("9.9.9"));
    expect(snapshot.records).toEqual({ type: "records", status: "unsupported" });
    // Story v3/005, Slice 7: without records, `development` is unknown, never a confirmed `false` (assertion change register).
    expect(snapshot.methodology).toEqual({ declared: null, bundled: BUNDLED, development: null });
    expect(snapshot.knowledge.presence).toBe("present");
  });

  it("no manifest: unsupported, while the tree is still drawn", async () => {
    const root = tempDir();
    write(root, "knowledge/ongoing/v2/v2.md", versionHub());
    const snapshot = await derivedBothWays(root);
    expect(snapshot.records).toEqual({ type: "records", status: "unsupported" });
    expect(snapshot.knowledge.node?.children?.map((child) => child.name)).toEqual(["ongoing"]);
  });

  it("an invalid manifest: unsupported", async () => {
    const root = tempDir();
    write(root, MANIFEST, "{ not json");
    write(root, "knowledge/fundamental/a.md", "a");
    expect((await derivedBothWays(root)).records).toEqual({ type: "records", status: "unsupported" });
  });

  it.each([
    ["no manifest", async () => {
      const root = tempDir();
      write(root, "knowledge/fundamental/a.md", "a");
      return root;
    }],
    ["an invalid manifest", async () => {
      const root = tempDir();
      write(root, MANIFEST, "{ not json");
      write(root, "knowledge/fundamental/a.md", "a");
      return root;
    }],
    ["a contract-less version", () => fullProject("9.9.9")],
  ])("%s: development is unknown, whatever the bundled version", async (_name, make) => {
    const root = await make();
    for (const bundledMethodologyVersion of ["0.0.1", BUNDLED, "99.0.0"]) expect((await derivedBothWays(root, { bundledMethodologyVersion })).methodology).toEqual({ declared: null, bundled: bundledMethodologyVersion, development: null });
  });

  it("a reading that throws is `failed`, and development is unknown", async () => {
    const port = createMemoryProjectPort(filesOf(await fullProject()));
    const failing = { ...port, rootIdentity: port.rootIdentity.bind(port), examineDirectory: port.examineDirectory.bind(port), inspect: () => Promise.reject(new Error("synthetic")), listNames: () => Promise.reject(new Error("synthetic")), readPrefix: () => Promise.reject(new Error("synthetic")) };
    const snapshot = await deriveSnapshotFrom(failing as unknown as typeof port, OPTIONS);
    expect(snapshot.records.status).not.toBe("read");
    expect(snapshot.methodology).toEqual({ declared: null, bundled: BUNDLED, development: null });
  });

  it("read records say development either way: false is a confirmed fact", async () => {
    const root = await fullProject();
    expect((await derivedBothWays(root)).methodology.development).toBe(false);
    expect((await derivedBothWays(root, { bundledMethodologyVersion: "2.1.0" })).methodology.development).toBe(true);
  });

  it("no knowledge folder: the area is absent and has no node", async () => {
    const root = tempDir();
    write(root, MANIFEST, readFileSync(path.join(await project(), MANIFEST)));
    const snapshot = await derivedBothWays(root);
    expect(snapshot.knowledge).toEqual({ presence: "absent" });
    expect(snapshot.records).toMatchObject({ status: "read", versions: [], stories: [] });
  });

  it("a file where the knowledge folder should be", async () => {
    const root = tempDir();
    write(root, "knowledge", "not a folder");
    expect((await derivedBothWays(root)).knowledge).toEqual({ presence: "not-directory" });
  });
});

describe("refused inputs: files that cannot describe a project tree", () => {
  const bytes = encode("x");
  const refused: Array<[string, ProjectFile[]]> = [
    ["an absolute path", [{ path: "/knowledge/a.md", bytes }]],
    ["a trailing separator", [{ path: "knowledge/", bytes }]],
    ["a doubled separator", [{ path: "knowledge//a.md", bytes }]],
    ["a parent segment", [{ path: "knowledge/../a.md", bytes }]],
    ["a current segment", [{ path: "./knowledge/a.md", bytes }]],
    ["an empty path", [{ path: "", bytes }]],
    ["NUL in a name", [{ path: "knowledge/a\0.md", bytes }]],
    ["a lone surrogate", [{ path: "knowledge/\uD800.md", bytes }]],
    ["the same path twice", [{ path: "knowledge/a.md", bytes }, { path: "knowledge/a.md", bytes }]],
    ["a file under a file", [{ path: "knowledge/a", bytes }, { path: "knowledge/a/b.md", bytes }]],
    ["a folder given as a file", [{ path: "knowledge/a/b.md", bytes }, { path: "knowledge/a", bytes }]],
    ["no bytes", [{ path: "knowledge/a.md", bytes: "x" as unknown as Uint8Array }]],
  ];

  for (const [name, files] of refused) {
    it(name, async () => {
      await expect(deriveSnapshot(files, OPTIONS)).rejects.toBeInstanceOf(ProjectFilesError);
    });
  }

  it("never alters a name: letter case, spaces and non-ASCII are kept exactly", async () => {
    const snapshot = await deriveSnapshot(
      [
        { path: "knowledge/fundamental/Café notes.md", bytes },
        { path: "knowledge/fundamental/café notes.md", bytes },
      ],
      OPTIONS,
    );
    expect(snapshot.knowledge.node?.children?.[0]?.children?.map((child) => child.name)).toEqual(["Café notes.md", "café notes.md"]);
  });

  it("copies the given bytes: a later change to them changes nothing derived", async () => {
    const hub = encode(versionHub());
    const files = [{ path: MANIFEST, bytes: new Uint8Array(readFileSync(path.join(await project(), MANIFEST))) }, { path: "knowledge/ongoing/v2/v2.md", bytes: hub }];
    const port = createMemoryProjectPort(files);
    hub.fill(0x20);
    expect(await readProjectRecordsWith(port)).toEqual(await readProjectRecordsWith(createMemoryProjectPort([files[0] as ProjectFile, { path: "knowledge/ongoing/v2/v2.md", bytes: encode(versionHub()) }])));
  });
});

describe("the in-memory port answers as the filesystem port does (R-14)", () => {
  it("for entries, absences, files read as folders and folders read as files", async () => {
    const root = await fullProject();
    const disk = createProjectFileSystem(root);
    const memory = createMemoryProjectPort(filesOf(root));
    const codeOf = (promise: Promise<unknown>): Promise<unknown> => promise.then((value) => ({ value }), (error: { code?: unknown }) => ({ code: error.code }));
    const hub = "knowledge/ongoing/v2/v2.md";
    expect(await memory.inspect(hub)).toEqual(await disk.inspect(hub));
    expect(await memory.inspect("knowledge/none")).toEqual(await disk.inspect("knowledge/none"));
    expect((await memory.inspect("knowledge"))?.type).toBe((await disk.inspect("knowledge"))?.type);
    expect(await memory.listNames("knowledge/ongoing/v2")).toEqual((await disk.listNames("knowledge/ongoing/v2")).sort());
    expect(await codeOf(memory.listNames(hub))).toEqual(await codeOf(disk.listNames(hub)));
    expect(await codeOf(memory.listNames("knowledge/none"))).toEqual(await codeOf(disk.listNames("knowledge/none")));
    expect(await memory.readPrefix(hub, 5)).toEqual(await disk.readPrefix(hub, 5));
    expect(await codeOf(memory.readPrefix("knowledge/ongoing", 5))).toEqual(await codeOf(disk.readPrefix("knowledge/ongoing", 5)));
    expect(await codeOf(memory.inspect(`${hub}/below`))).toEqual(await codeOf(disk.inspect(`${hub}/below`)));
    for (const directory of ["knowledge/none", hub, `${hub}/below`]) {
      expect((await memory.examineDirectory(directory)).status, directory).toBe((await disk.examineDirectory(directory)).status);
    }
  });
});
