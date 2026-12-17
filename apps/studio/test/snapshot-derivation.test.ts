import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { deriveSnapshot, validateSnapshot } from "@rdd-toolkit/presentation/snapshot";
import type { ProjectFile, Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage } from "./observation-client.js";
import type { PageClient } from "./observation-client.js";
import { initializedProject, madeRoots, registry, storyHub, write, writeVersion } from "./records-helpers.js";

// Story v3/005, Slice 7 (FR-010 equality part, FR-011; AC-008 Studio equality): the guard that the derivation equals Studio's own production.
// Each synthetic project is written to disk and served by a real Studio instance. What the instance sends goes through the page's own
// reducers into the page's snapshot, and that snapshot must equal `deriveSnapshot` over the same files. The page is told neither methodology
// version, so those two members are `null` in Studio's snapshot; every other member is compared as it is.

// The page's modules belong to the page's own TypeScript project, so they are loaded here by path and typed by what this test calls.
interface PageObservation {
  initialObservation(): unknown;
  reduce(model: unknown, message: unknown): { model: unknown };
  viewOf(model: unknown, connection: string): unknown;
}
interface PageFacts {
  initialRecords(): { status: string };
  reduceRecords(previous: { status: string }, message: unknown): { status: string };
  pageSnapshot(view: unknown, records: { status: string }): Snapshot | undefined;
}
const load = async <T>(module: string): Promise<T> => (await import(/* @vite-ignore */ new URL(`../src/page/${module}.ts`, import.meta.url).href)) as T;

const FAST = { quietMs: 20, maxHintMs: 100, fullMs: 400, flushMs: 20, retryMs: 100, maxHints: 1_000 };
const instances: TestInstance[] = [];
const pages: PageClient[] = [];

afterEach(async () => {
  for (const page of pages.splice(0)) page.close();
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  for (const root of madeRoots().splice(0)) rmSync(root, { recursive: true, force: true });
});

/** Path and byte pairs cannot express an empty folder, so the compared trees have none. */
function removeEmptyFolders(directory: string): boolean {
  let held = false;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) held = removeEmptyFolders(path.join(directory, entry.name)) || held;
    else held = true;
  }
  if (!held) rmSync(directory, { recursive: true });
  return held;
}

function filesOf(root: string): ProjectFile[] {
  const read = (relative: string): ProjectFile => ({ path: relative, bytes: new Uint8Array(readFileSync(path.join(root, ...relative.split("/")))) });
  const files = [read(".rdd/manifest.json")];
  for (const entry of readdirSync(path.join(root, "knowledge"), { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) files.push(read(path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/")));
  }
  return files;
}

/** The snapshot a page of a real instance holds, once the observation is current and the records have arrived. */
async function studioSnapshot(root: string, bundled: string): Promise<Snapshot> {
  const [observation, facts] = await Promise.all([load<PageObservation>("observation"), load<PageFacts>("facts")]);
  const instance = await startInstance({ root, hooks: { observation: { intervals: FAST }, records: { periodMs: 400, bundledVersion: () => Promise.resolve(bundled) } } });
  instances.push(instance);
  const client = await connectPage(instance);
  pages.push(client);
  const end = Date.now() + 10_000;
  for (;;) {
    let model = observation.initialObservation();
    let records = facts.initialRecords();
    for (const message of client.messages) {
      if (message.type === "records") records = facts.reduceRecords(records, message);
      else model = observation.reduce(model, message).model;
    }
    const current = (model as { received: boolean; status: { kind: string } }).received && (model as { status: { kind: string } }).status.kind === "current";
    if (current && records.status !== "pending") {
      const snapshot = facts.pageSnapshot(observation.viewOf(model, "connected"), records);
      if (snapshot !== undefined) return snapshot;
    }
    if (Date.now() > end) throw new Error(`no current snapshot: ${JSON.stringify(client.messages).slice(0, 800)}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

async function project(version = "2.2.0"): Promise<string> {
  const root = await initializedProject(version);
  write(root, "knowledge/fundamental/product/overview.md", "# Overview\n");
  writeVersion(root);
  return root;
}

const HUB = "knowledge/ongoing/v2/stories/001-s/001-s.md";

const cases: ReadonlyArray<{ name: string; bundled: string; make: () => Promise<string>; expected: (snapshot: Snapshot) => void }> = [
  { name: "a version with two Stories, read", bundled: "2.2.0", make: () => project(), expected: (s) => expect(s.records).toMatchObject({ status: "read", development: false, versions: [{ status: "In Development", issues: { open: 2 } }] }) },
  { name: "a declared version newer than the bundled contracts", bundled: "2.1.0", make: () => project(), expected: (s) => expect(s.methodology.development).toBe(true) },
  {
    name: "an unreadable Story hub",
    bundled: "2.2.0",
    make: async () => {
      const root = await project();
      writeFileSync(path.join(root, ...HUB.split("/")), Uint8Array.of(0x23, 0x20, 0xff, 0xfe, 0x0a));
      return root;
    },
    expected: (s) => expect(s.records).toMatchObject({ stories: [{ stages: Array(6).fill({ no: "unreadable" }) }, {}] }),
  },
  {
    name: "an ambiguous registry",
    bundled: "2.2.0",
    make: async () => {
      const root = await project();
      write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |", "| Q-001 | b | Open | e |"]));
      return root;
    },
    expected: (s) => expect(s.records).toMatchObject({ versions: [{ issues: { open: 0, unknownRows: "ambiguous" } }] }),
  },
  {
    name: "a stage term outside the contract",
    bundled: "2.2.0",
    make: async () => {
      const root = await project();
      write(root, HUB, storyHub(["Done", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"]));
      return root;
    },
    expected: (s) => expect(s.records).toMatchObject({ stories: [{ stages: [{ no: "invalid" }, "Completed", "Skipped", "In Progress", "Not Started", "Not Started"] }, {}] }),
  },
  {
    name: "missing registries",
    bundled: "2.2.0",
    make: async () => {
      const root = await project();
      rmSync(path.join(root, "knowledge/ongoing/v2/ISSUES.md"));
      rmSync(path.join(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md"));
      return root;
    },
    expected: (s) => expect(s.records).toMatchObject({ versions: [{ issues: { no: "missing" }, blockers: { no: "missing" } }] }),
  },
  { name: "a contract-less version", bundled: "2.2.0", make: () => project("9.9.9"), expected: (s) => expect(s).toMatchObject({ methodology: { development: null }, records: { status: "unsupported" } }) },
];

describe("the derivation equals Studio's own production on the same files (AC-008)", () => {
  it.each(cases)("$name", async ({ bundled, make, expected }) => {
    const root = await make();
    removeEmptyFolders(path.join(root, "knowledge"));
    const derived = await deriveSnapshot(filesOf(root), { bundledMethodologyVersion: bundled });
    const studio = await studioSnapshot(root, bundled);
    expect(studio).toEqual({ ...derived, methodology: { ...derived.methodology, declared: null, bundled: null } });
    expect(validateSnapshot(derived)).toEqual([]);
    expect(validateSnapshot(studio)).toEqual([]);
    expected(studio);
  });
});
