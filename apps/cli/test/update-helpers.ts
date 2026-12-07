import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENT_ADAPTERS, agentIntegrationSources } from "@rdd-toolkit/agents";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";

// Fixtures of the `rdd update` suites (Story 007, slice 7): an earlier project synthesized around the bundled
// methodology. No file of the bundle is named here: the files are whatever the bundle and the adapter contribute.

export interface ProjectFile {
  readonly path: string;
  readonly kind: "governing" | "template" | "skill";
  /** The integration that contributes the file; absent for a core file. */
  readonly owner?: string;
  /** What the bundle (or the adapter) writes today. */
  readonly bundled: Uint8Array;
  /** What the earlier project holds and records. */
  readonly older: Uint8Array;
}

const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const withMarker = (bytes: Uint8Array, marker: string): Uint8Array => Buffer.concat([Buffer.from(bytes), Buffer.from(`\n<!-- ${marker} -->\n`)]);

/** Every file a project of `integrations` holds from the bundle, with its bundled and its earlier bytes. */
export async function projectFiles(integrations: readonly string[]): Promise<ProjectFile[]> {
  const listed = await listMethodologyResources();
  const resources = await Promise.all(listed.map(async (resource) => ({ path: resource.path, kind: resource.kind, bytes: await readMethodologyResource(resource.path) })));
  const files: ProjectFile[] = resources
    .filter((resource) => resource.kind === "governing" || resource.kind === "template")
    .map((resource) => ({ path: resource.path, kind: resource.kind as "governing" | "template", bundled: resource.bytes, older: withMarker(resource.bytes, "an earlier version") }));
  for (const source of agentIntegrationSources(integrations, AGENT_ADAPTERS)) {
    for (const file of source.contribute(resources).files) {
      files.push({ path: file.path, kind: file.kind as "template" | "skill", owner: source.id, bundled: file.content, older: withMarker(file.content, "an earlier version") });
    }
  }
  return files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

export interface EarlierProjectOptions {
  readonly integrations?: readonly string[];
  /** The methodology version the manifest records. Default `1.0.0`. */
  readonly version?: string;
  /** Per path: write something else than the older bytes on disk (the record stays the older bytes). */
  readonly disk?: Readonly<Record<string, Uint8Array | null>>;
  /** Paths to leave out of the manifest although the file exists on disk. */
  readonly unrecorded?: readonly string[];
}

/** Writes an earlier project into `root`: every file at its older bytes on disk and in the manifest (format 1). */
export async function writeEarlierProject(root: string, options: EarlierProjectOptions = {}): Promise<ProjectFile[]> {
  const integrations = options.integrations ?? [];
  const files = await projectFiles(integrations);
  const record = (file: ProjectFile): { path: string; kind: string; size: number; sha256: string } => ({ path: file.path, kind: file.kind, size: file.older.length, sha256: sha256(file.older) });
  const recorded = files.filter((file) => !(options.unrecorded ?? []).includes(file.path));
  for (const file of files) {
    const disk = options.disk?.[file.path];
    if (disk === null) continue;
    const target = path.join(root, ...file.path.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, disk ?? file.older);
  }
  const manifest = {
    formatVersion: 1,
    methodologyVersion: options.version ?? "1.0.0",
    toolkitVersion: "0.0.0",
    integrations: integrations.map((id) => ({ id, resources: recorded.filter((file) => file.owner === id).map(record) })).sort((a, b) => (a.id < b.id ? -1 : 1)),
    resources: recorded.filter((file) => file.owner === undefined).map(record),
  };
  mkdirSync(path.join(root, ".rdd"), { recursive: true });
  writeFileSync(path.join(root, ".rdd", "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return files;
}

export const readText = (root: string, relative: string): string => readFileSync(path.join(root, ...relative.split("/")), "utf8");
export const readBytes = (root: string, relative: string): Buffer => readFileSync(path.join(root, ...relative.split("/")));

import { snapshot } from "./init-helpers.js";

/**
 * A snapshot that ignores the modification time of `.rdd` itself: the coordination state of a confirmed run is created and
 * removed inside it, which changes that time, and nothing else, by design (the files in it are compared as usual).
 */
export function stableSnapshot(root: string): string[] {
  return snapshot(root).map((line) => (line.startsWith(".rdd|d|") ? line.replace(/\|[0-9.]+\|$/, "|") : line));
}

// ---- Process-level state comparison (slice 8) ----

import { readdirSync } from "node:fs";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { tempDir } from "./init-helpers.js";

/** The state of the managed files (a digest each, or `absent`) and the manifest text of a project. */
export interface ManagedState {
  readonly files: Readonly<Record<string, string>>;
  readonly manifest: string;
}

export function managedState(root: string, files: readonly ProjectFile[]): ManagedState {
  const entries = files.map((file) => {
    try {
      return [file.path, sha256(readBytes(root, file.path))] as const;
    } catch {
      return [file.path, "absent"] as const;
    }
  });
  return { files: Object.fromEntries(entries), manifest: readText(root, ".rdd/manifest.json") };
}

/** The names in `.rdd`, sorted. */
export const rddEntries = (root: string): string[] => readdirSync(path.join(root, ".rdd")).sort();

/** The temporary files of a run, by name, in `.rdd`. */
export const temporaryNames = (root: string): string[] => rddEntries(root).filter((name) => /^init-[0-9a-f]{16}\.tmp$/.test(name));

/** A new earlier project with the `claude-code` integration, its home directory, its files and the identifier of its preview. */
export async function earlierClaudeProject(): Promise<{ root: string; home: string; files: ProjectFile[]; identifier: string; before: ManagedState }> {
  const root = tempDir("rdd-cli-up-proj-");
  const home = tempDir("rdd-cli-up-home-");
  const files = await writeEarlierProject(root, { integrations: ["claude-code"] });
  const preview = await exec(binPath, ["update", "--cwd", root], { env: cleanEnv({ HOME: home, USERPROFILE: home, PATH: "/nonexistent-directory" }) });
  const identifier = /^Plan identifier: ([0-9a-f]{64})$/m.exec(preview.stdout)?.[1] ?? "";
  if (identifier === "") throw new Error(`the preview of the fixture printed no identifier: ${preview.stdout}${preview.stderr}`);
  return { root, home, files, identifier, before: managedState(root, files) };
}

/** The state an uninterrupted confirmed update leaves, for a project made by {@link earlierClaudeProject}. */
export async function referenceState(): Promise<ManagedState> {
  const project = await earlierClaudeProject();
  const run = await exec(binPath, ["update", "--cwd", project.root, "--confirm", project.identifier], { env: cleanEnv({ HOME: project.home, USERPROFILE: project.home, PATH: "/nonexistent-directory" }) });
  if (run.code !== 0) throw new Error(`the reference update failed: ${run.stderr}`);
  return managedState(project.root, project.files);
}
