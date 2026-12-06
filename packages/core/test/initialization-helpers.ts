import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach } from "vitest";
import { serializeManifest, sha256Hex, toStoragePath } from "@rdd-toolkit/methodology";
import type { ManifestEntry, MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";
import { listMethodologyResources, readMethodologyResource } from "../src/index.js";
import type { IntegrationSource } from "../src/index.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";

const created: string[] = [];

afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});

/** A new canonical temporary directory, removed after the test. */
export function tempDir(prefix = "rdd-core-init-"): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  created.push(directory);
  return directory;
}

export const isRoot = typeof process.getuid === "function" && process.getuid() === 0;

/** Everything observable about a tree: names, types, sizes, modes, modification times, link targets and content digests. */
export function snapshot(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      const stat = lstatSync(full);
      const relative = path.relative(root, full);
      let extra = "";
      if (stat.isSymbolicLink()) extra = `->${readlinkSync(full)}`;
      else if (stat.isFile()) {
        try {
          extra = createHash("sha256").update(readFileSync(full)).digest("hex");
        } catch {
          extra = "unreadable";
        }
      }
      out.push(`${relative}|${stat.isDirectory() ? "d" : stat.isFile() ? "f" : stat.isSymbolicLink() ? "l" : "o"}|${stat.size}|${stat.mode}|${stat.mtimeMs}|${extra}`);
      if (stat.isDirectory()) walk(full);
    }
  };
  walk(root);
  return out.sort();
}

/** The names, in order, of every entry below `root` (directories end in `/`). */
export function names(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      const relative = path.relative(root, full).split(path.sep).join("/");
      if (lstatSync(full).isDirectory()) {
        out.push(`${relative}/`);
        walk(full);
      } else out.push(relative);
    }
  };
  walk(root);
  return out.sort();
}

export interface BundledResource {
  path: string;
  kind: ResourceKind;
  bytes: Uint8Array;
}

/** The resources init installs, derived from Core's verified read of the bundled copy (never named in tests). */
export async function bundledInstalledResources(): Promise<BundledResource[]> {
  const listed = (await listMethodologyResources()).filter((r) => r.kind === "governing" || r.kind === "template");
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

export function write(root: string, relative: string, content: string | Uint8Array): void {
  const target = path.join(root, ...relative.split("/"));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

export interface MethodologySpec {
  path: string;
  kind: ResourceKind;
  content: Uint8Array;
}

export interface MethodologyFixture {
  base: string;
  location: MethodologyLocation;
  resourceRoot: string;
  manifestPath: string;
}

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

/** A synthetic distributed copy in a temporary directory. */
export function makeMethodology(specs: readonly MethodologySpec[], version = "1.0.0"): MethodologyFixture {
  const base = tempDir("rdd-core-init-methodology-");
  const resourceRoot = path.join(base, "package", "resources");
  const manifestPath = path.join(base, "package", "manifest.json");
  mkdirSync(resourceRoot, { recursive: true });
  const entries: ManifestEntry[] = [];
  for (const spec of specs) {
    const stored = path.join(resourceRoot, ...toStoragePath(spec.path).split("/"));
    mkdirSync(path.dirname(stored), { recursive: true });
    writeFileSync(stored, spec.content);
    entries.push({ path: spec.path, kind: spec.kind, size: spec.content.length, sha256: sha256Hex(spec.content) });
  }
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  writeFileSync(manifestPath, serializeManifest({ methodologyVersion: version, resources: entries }));
  return { base, location: { resourceRoot, manifestPath }, resourceRoot, manifestPath };
}

/** Two installed resources and one skill, with bytes that exercise byte fidelity. */
export const SYNTHETIC: MethodologySpec[] = [
  { path: "Alpha.md", kind: "governing", content: encode("# Alpha\r\nline two\r\n") },
  { path: "Beta.md", kind: "template", content: encode("no trailing newline") },
  { path: ".agent/skills/one/SKILL.md", kind: "skill", content: encode("skill\n") },
];

export interface Recorded {
  inspect: string[];
  listNames: string[];
  readPrefix: string[];
  makeDirectory: string[];
  writeTemporary: number;
  publish: string[];
  removeTemporary: string[];
}

/** Wraps a port, recording every call by operation. */
export function recording(inner: ProjectFileSystem): { fileSystem: ProjectFileSystem; calls: Recorded } {
  const calls: Recorded = { inspect: [], listNames: [], readPrefix: [], makeDirectory: [], writeTemporary: 0, publish: [], removeTemporary: [] };
  const fileSystem: ProjectFileSystem = {
    ...inner,
    inspect: (p) => (calls.inspect.push(p), inner.inspect(p)),
    listNames: (p) => (calls.listNames.push(p), inner.listNames(p)),
    readPrefix: (p, n) => (calls.readPrefix.push(p), inner.readPrefix(p, n)),
    makeDirectory: (p) => (calls.makeDirectory.push(p), inner.makeDirectory(p)),
    writeTemporary: (b) => (calls.writeTemporary++, inner.writeTemporary(b)),
    publish: (r, t) => (calls.publish.push(t), inner.publish(r, t)),
    removeTemporary: (r) => (calls.removeTemporary.push(r.path), inner.removeTemporary(r)),
  };
  return { fileSystem, calls };
}

export type MutatingOperation = "makeDirectory" | "writeTemporary" | "publish" | "removeTemporary";

export interface Hooks {
  /** Runs before the operation reaches the real port. Throwing makes the operation fail with that error. */
  before?(operation: MutatingOperation, argument: string, count: number): void | Promise<void>;
  /** Runs after the operation succeeded. */
  after?(operation: MutatingOperation, argument: string, count: number): void | Promise<void>;
}

/**
 * Wraps a port so tests can inject faults, plant entries, swap parents or abort at an exact
 * mutating step. `count` numbers every mutating call of the run from 1.
 */
export function instrument(inner: ProjectFileSystem, hooks: Hooks): ProjectFileSystem {
  let count = 0;
  const step = async <T>(operation: MutatingOperation, argument: string, run: () => Promise<T>): Promise<T> => {
    const n = ++count;
    await hooks.before?.(operation, argument, n);
    const result = await run();
    await hooks.after?.(operation, argument, n);
    return result;
  };
  return {
    ...inner,
    makeDirectory: (p) => step("makeDirectory", p, () => inner.makeDirectory(p)),
    writeTemporary: (b) => step("writeTemporary", "", () => inner.writeTemporary(b)),
    publish: (r, t) => step("publish", t, () => inner.publish(r, t)),
    removeTemporary: (r) => step("removeTemporary", r.path, () => inner.removeTemporary(r)),
  };
}

export function errno(code: string): Error {
  return Object.assign(new Error(`injected ${code}`), { code });
}

/** The mutating operations of a clean run in an empty directory, in order. */
export async function cleanRunOperations(run: (fileSystem: ProjectFileSystem, root: string) => Promise<unknown>): Promise<Array<[MutatingOperation, string]>> {
  const root = tempDir();
  const operations: Array<[MutatingOperation, string]> = [];
  const { createProjectFileSystem } = await import("../src/initialization/project-file-system.js");
  await run(instrument(createProjectFileSystem(root), { before: (op, arg) => void operations.push([op, arg]) }), root);
  return operations;
}

/** Every distributed resource (all kinds), as Core hands them to an integration source. */
export async function bundledAllResources(): Promise<BundledResource[]> {
  const listed = await listMethodologyResources();
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

/**
 * A Core-local integration source that behaves like an agent adapter without being one: it
 * installs every `skill` resource at its logical path, with the directories those paths need.
 * It names no file and no count, so it follows whatever the distributed methodology lists.
 */
export function skillSource(id = "test-agent"): IntegrationSource {
  return {
    id,
    contribute: (resources) => {
      const skills = resources.filter((r) => r.kind === "skill");
      const directories = new Set<string>();
      for (const skill of skills) {
        const parts = skill.path.split("/").slice(0, -1);
        for (let i = 1; i <= parts.length; i++) directories.add(parts.slice(0, i).join("/"));
      }
      return { directories: [...directories].sort(), files: skills.map((s) => ({ path: s.path, kind: s.kind, content: s.bytes })) };
    },
  };
}

/** What `skillSource` installs from the bundled methodology: its directories and files, sorted by path. */
export async function skillSourceTree(): Promise<{ directories: string[]; files: string[] }> {
  const contribution = skillSource().contribute(await bundledAllResources());
  return { directories: [...contribution.directories].sort(), files: contribution.files.map((f) => f.path).sort() };
}
