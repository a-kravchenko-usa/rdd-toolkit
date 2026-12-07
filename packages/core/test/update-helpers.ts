import { lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { sha256Hex, updateLocationSetIdentity } from "@rdd-toolkit/methodology";
import type { ResourceKind } from "@rdd-toolkit/methodology";
import { serializeProjectManifest } from "@rdd-toolkit/schemas";
import type { ProjectIntegration, ProjectManifest, ProjectResource } from "@rdd-toolkit/schemas";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runUpdate } from "../src/update/engine.js";
import type { EngineResult } from "../src/update/engine.js";
import type { UpdateRequest, UpdateResult } from "../src/index.js";
import { SYNTHETIC, makeMethodology, skillSource, snapshot as snapshotOf, tempDir } from "./initialization-helpers.js";
import type { MethodologySpec } from "./initialization-helpers.js";

// Shared helpers of the update suites (Story 007). They name no methodology file of the real bundle:
// projects are synthesized and fixture methodologies carry their own accepted location set.

export interface SyntheticProject {
  /** The methodology version the manifest records. */
  version: string;
  toolkitVersion?: string;
  resources?: readonly ProjectResource[];
  integrations?: readonly ProjectIntegration[];
}

/** Writes `.rdd/manifest.json` (format 1, as the Toolkit serializes it) into `root`. */
export function writeProjectManifest(root: string, project: SyntheticProject): ProjectManifest {
  const manifest: ProjectManifest = {
    formatVersion: 1,
    methodologyVersion: project.version,
    toolkitVersion: project.toolkitVersion ?? "0.0.0",
    integrations: project.integrations ?? [],
    resources: project.resources ?? [],
  };
  mkdirSync(path.join(root, ".rdd"), { recursive: true });
  writeFileSync(path.join(root, ".rdd", "manifest.json"), serializeProjectManifest(manifest));
  return manifest;
}

/** The accepted location set (a one-element list) of a fixture methodology, as the request seam takes it. */
export function acceptedFor(specs: readonly MethodologySpec[]): string[] {
  return [updateLocationSetIdentity(specs.map((spec) => ({ path: spec.path, kind: spec.kind })))];
}

export interface Traced {
  fileSystem: ProjectFileSystem;
  /** Every project-relative path each operation was called with, in order. */
  calls: { inspect: string[]; inspectMetadata: string[]; listNames: string[]; readPrefix: string[]; digest: string[]; mutating: string[]; digests: Array<[string, number]> };
  /** Every distinct project path any read operation touched. */
  touched(): string[];
}

/** Wraps a port, recording the path of every call, mutating operations included. */
export function traced(inner: ProjectFileSystem): Traced {
  const calls: Traced["calls"] = { inspect: [], inspectMetadata: [], listNames: [], readPrefix: [], digest: [], mutating: [], digests: [] };
  const fileSystem: ProjectFileSystem = {
    ...inner,
    inspect: (p) => (calls.inspect.push(p), inner.inspect(p)),
    inspectMetadata: (p) => (calls.inspectMetadata.push(p), inner.inspectMetadata(p)),
    listNames: (p) => (calls.listNames.push(p), inner.listNames(p)),
    readPrefix: (p, n) => (calls.readPrefix.push(p), inner.readPrefix(p, n)),
    digest: (p, n) => (calls.digest.push(p), calls.digests.push([p, n]), inner.digest(p, n)),
    makeDirectory: (p) => (calls.mutating.push(`makeDirectory ${p}`), inner.makeDirectory(p)),
    writeTemporary: (b, o) => (calls.mutating.push("writeTemporary"), inner.writeTemporary(b, o)),
    publish: (r, t) => (calls.mutating.push(`publish ${t}`), inner.publish(r, t)),
    replace: (r, t) => (calls.mutating.push(`replace ${t}`), inner.replace(r, t)),
    removeTemporary: (r) => (calls.mutating.push(`removeTemporary ${r.path}`), inner.removeTemporary(r)),
    establishCoordination: (o) => (calls.mutating.push("establishCoordination"), inner.establishCoordination(o)),
    releaseCoordination: (r) => (calls.mutating.push("releaseCoordination"), inner.releaseCoordination(r)),
  };
  return {
    fileSystem,
    calls,
    touched: () => [...new Set([...calls.inspect, ...calls.inspectMetadata, ...calls.listNames, ...calls.readPrefix, ...calls.digest])].sort(),
  };
}

/** The project paths the preflight may touch before planning: the root, `.rdd` and the manifest. */
export const MANIFEST_ONLY = ["", ".rdd", ".rdd/manifest.json"];

// ---- A synthetic earlier project around the fixture methodology (Story 007, slice 4) ----

export const encodeText = (text: string): Uint8Array => new TextEncoder().encode(text);
export const olderBytes = (name: string): Uint8Array => encodeText(`older ${name}\n`);

/** What a synthetic project holds at one path: the record in the manifest (if any) and the entry on disk (if any). */
export interface Plant {
  path: string;
  kind: ResourceKind;
  /** The integration that owns the record; absent for the core. */
  owner?: string;
  /** The bytes whose size and checksum the manifest records; `undefined` for an unrecorded path. */
  recorded?: Uint8Array;
  /** What is on disk: bytes, a symbolic link (its target), a directory, or nothing. */
  disk?: Uint8Array | { link: string } | "directory";
}

export function plantProject(root: string, plants: readonly Plant[], options: { version?: string; integrations?: readonly string[]; toolkitVersion?: string } = {}): void {
  const resources: ProjectResource[] = [];
  const byIntegration = new Map<string, ProjectResource[]>((options.integrations ?? []).map((id) => [id, []]));
  for (const plant of plants) {
    if (plant.recorded !== undefined) {
      const record: ProjectResource = { path: plant.path, kind: plant.kind, size: plant.recorded.length, sha256: sha256Hex(plant.recorded) };
      if (plant.owner === undefined) resources.push(record);
      else byIntegration.set(plant.owner, [...(byIntegration.get(plant.owner) ?? []), record]);
    }
    if (plant.disk === undefined) continue;
    const full = path.join(root, ...plant.path.split("/"));
    mkdirSync(path.dirname(full), { recursive: true });
    if (plant.disk === "directory") mkdirSync(full);
    else if ("link" in plant.disk) symlinkSync(plant.disk.link, full);
    else writeFileSync(full, plant.disk);
  }
  const sorted = (list: ProjectResource[]): ProjectResource[] => list.sort((a, b) => (a.path < b.path ? -1 : 1));
  writeProjectManifest(root, {
    version: options.version ?? "0.9.0",
    ...(options.toolkitVersion === undefined ? {} : { toolkitVersion: options.toolkitVersion }),
    resources: sorted(resources),
    integrations: [...byIntegration.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([id, list]) => ({ id, resources: sorted(list) })),
  });
}

/** The permission bits of an existing file. */
export const modeOf = (file: string): number => lstatSync(file).mode & 0o7777;

// ---- Scenarios around the fixture methodology (slices 4 and later) ----

export const [ALPHA, BETA, SKILL] = SYNTHETIC as [MethodologySpec, MethodologySpec, MethodologySpec];
export const TOOLKIT = "0.0.7";

export interface Scenario {
  root: string;
  request: UpdateRequest;
  methodology: ReturnType<typeof makeMethodology>;
}

export function scenario(
  plants: readonly Plant[],
  options: { version?: string; recordedVersion?: string; integrations?: readonly string[]; specs?: readonly MethodologySpec[]; sources?: UpdateRequest["integrationSources"]; toolkitVersion?: string } = {},
): Scenario {
  const specs = options.specs ?? SYNTHETIC;
  const methodology = makeMethodology([...specs], options.version ?? "2.0.0");
  const root = tempDir();
  plantProject(root, plants, { version: options.recordedVersion ?? "0.9.0", integrations: options.integrations ?? ["test-agent"] });
  return {
    root,
    methodology,
    request: { root, toolkitVersion: options.toolkitVersion ?? TOOLKIT, methodology: methodology.location, acceptedLocationSets: acceptedFor(specs), integrationSources: options.sources ?? [skillSource()] },
  };
}

/** Every fixture file recorded at older bytes and on disk, unmodified. */
export const unmodified = (): Plant[] => [
  { path: ALPHA.path, kind: "governing", recorded: olderBytes("alpha"), disk: olderBytes("alpha") },
  { path: BETA.path, kind: "template", recorded: olderBytes("beta"), disk: olderBytes("beta") },
  { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: olderBytes("skill"), disk: olderBytes("skill") },
];

export const override = (plants: Plant[], path: string, change: Partial<Plant>): Plant[] => plants.map((plant) => (plant.path === path ? { ...plant, ...change } : plant));

export async function preview(s: Scenario, fileSystem?: ProjectFileSystem): Promise<UpdateResult> {
  return runUpdate(s.request, fileSystem ?? createProjectFileSystem(s.root));
}

/** The identifier of a scenario's preview. */
export async function identifierOf(s: Scenario): Promise<string> {
  const result = await preview(s);
  if (result.status !== "previewed") throw new Error(`expected a preview, got ${result.status}`);
  return result.identifier;
}

/** A result that is not the application seam (previews and the outcomes decided before it). */
export function settled(result: EngineResult): UpdateResult {
  if (result.status === "apply-reached") throw new Error("the run reached the application");
  return result;
}

/**
 * A snapshot that ignores the modification time of `.rdd` itself: creating and removing the
 * coordination state in it changes that time, and nothing else, by design.
 */
export function stableSnapshot(root: string): string[] {
  return snapshotOf(root).map((line) => (line.startsWith(".rdd|d|") ? line.replace(/\|[0-9.]+\|$/, "|") : line));
}

// ---- The application (slice 6) ----

export type UpdateMutation = "makeDirectory" | "writeTemporary" | "publish" | "replace" | "removeTemporary";

export interface MutationHooks {
  /** Called before the `n`-th project-mutating call of the run (1-based; the coordination operations are not counted). */
  before?(operation: UpdateMutation, argument: string, n: number): void | Promise<void>;
  after?(operation: UpdateMutation, argument: string, n: number): void | Promise<void>;
}

/** Wraps a port so a test can fault, plant or abort at an exact mutating step of the application. */
export function instrumentUpdate(inner: ProjectFileSystem, hooks: MutationHooks): ProjectFileSystem {
  let count = 0;
  const step = async <T>(operation: UpdateMutation, argument: string, run: () => Promise<T>): Promise<T> => {
    const n = ++count;
    await hooks.before?.(operation, argument, n);
    const result = await run();
    await hooks.after?.(operation, argument, n);
    return result;
  };
  return {
    ...inner,
    makeDirectory: (p) => step("makeDirectory", p, () => inner.makeDirectory(p)),
    writeTemporary: (b, o) => step("writeTemporary", "", () => inner.writeTemporary(b, o)),
    publish: (r, t) => step("publish", t, () => inner.publish(r, t)),
    replace: (r, t) => step("replace", t, () => inner.replace(r, t)),
    removeTemporary: (r) => step("removeTemporary", r.path, () => inner.removeTemporary(r)),
  };
}

/** Everything about a tree except modification times: path, type, permission bits and a content digest. */
export function contentTree(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory)) {
      const full = path.join(directory, name);
      const stat = lstatSync(full);
      const relative = path.relative(root, full);
      if (stat.isDirectory()) {
        out.push(`${relative}|d|${stat.mode & 0o7777}`);
        walk(full);
      } else if (stat.isFile()) out.push(`${relative}|f|${stat.mode & 0o7777}|${sha256Hex(readFileSync(full))}`);
      else out.push(`${relative}|o`);
    }
  };
  walk(root);
  return out.sort();
}

/** The bytes of a file, as text. */
export const textOf = (root: string, relative: string): string => readFileSync(path.join(root, ...relative.split("/")), "utf8");

/** A confirmed run (preview first), through the real application. */
export async function applyOf(s: Scenario, fileSystem?: ProjectFileSystem, extra: Partial<UpdateRequest> = {}): Promise<UpdateResult> {
  const identifier = await identifierOf(s);
  return runUpdate({ ...s.request, ...extra, confirm: identifier }, fileSystem ?? createProjectFileSystem(s.root));
}

/** The methodology of another bundle at the same locations (used by the convergence tests). */
export function otherBundle(version = "2.0.0"): { location: ReturnType<typeof makeMethodology>["location"]; accepted: string[] } {
  const specs = [
    { ...ALPHA, content: encodeText("# Alpha, another bundle\n") },
    { ...BETA, content: encodeText("beta, another bundle") },
    { ...SKILL, content: encodeText("skill, another bundle\n") },
  ];
  return { location: makeMethodology(specs, version).location, accepted: acceptedFor(specs) };
}

