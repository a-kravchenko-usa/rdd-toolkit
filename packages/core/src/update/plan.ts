import { sha256Hex } from "@rdd-toolkit/methodology";
import { serializeProjectManifest } from "@rdd-toolkit/schemas";
import type { ProjectIntegration, ProjectManifest, ProjectResource } from "@rdd-toolkit/schemas";
import { RddFailure } from "../failure.js";
import { parentOf } from "../initialization/entry-examination.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import { decide } from "./decide.js";
import type { Recorded, Target } from "./decide.js";
import { createExaminer } from "./examine.js";
import type { Listings } from "../initialization/entry-examination.js";
import type { AdmittedTargets, PlanCounts, PlanDirectory, PlanEntry, PlanRole, TargetFile } from "./types.js";

// The plan of an update (spec FR-005 to FR-009, FR-012): the decision for every planned path, the
// directories to create and the resulting manifest. It reads the project through the examiner and
// writes nothing.

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** What the plan identifier binds for one entry besides the entry itself. */
export interface EntryFacts {
  readonly entry: PlanEntry;
  readonly recorded: { readonly role: PlanRole; readonly size: number; readonly sha256: string } | null;
  readonly target: { readonly role: PlanRole; readonly size: number; readonly sha256: string } | null;
}

export interface BuiltPlan {
  readonly entries: readonly PlanEntry[];
  readonly facts: readonly EntryFacts[];
  readonly directories: readonly PlanDirectory[];
  readonly counts: PlanCounts;
  /** Only when the plan has no conflict: the manifest the update would write, and its exact text. */
  readonly resulting?: { readonly manifest: ProjectManifest; readonly text: string };
}

export interface PlanInput {
  readonly fileSystem: ProjectFileSystem;
  readonly listings: Listings;
  readonly manifest: ProjectManifest;
  readonly targets: AdmittedTargets;
  readonly bundledVersion: string;
  readonly toolkitVersion: string;
}

interface RecordedEntry {
  readonly kind: ProjectResource["kind"];
  readonly role: PlanRole;
  readonly size: number;
  readonly sha256: string;
}

/** The records of the manifest by path, each with its role: the core resources, then each integration's. */
function recordedByPath(manifest: ProjectManifest): Map<string, RecordedEntry> {
  const result = new Map<string, RecordedEntry>();
  for (const resource of manifest.resources) result.set(resource.path, { kind: resource.kind, role: { owner: "core", kind: resource.kind }, size: resource.size, sha256: resource.sha256 });
  for (const integration of manifest.integrations) {
    for (const resource of integration.resources) {
      result.set(resource.path, { kind: resource.kind, role: { owner: integration.id, kind: resource.kind }, size: resource.size, sha256: resource.sha256 });
    }
  }
  return result;
}

function allTargets(targets: AdmittedTargets): TargetFile[] {
  return [...targets.core, ...targets.integrations.flatMap((integration) => integration.files)].sort((a, b) => byText(a.path, b.path));
}

export async function buildPlan(input: PlanInput): Promise<BuiltPlan> {
  const examiner = createExaminer(input.fileSystem, input.listings);
  const recorded = recordedByPath(input.manifest);
  const targetFiles = allTargets(input.targets);
  const targetPaths = new Set(targetFiles.map((file) => file.path));

  const facts: EntryFacts[] = [];
  for (const file of targetFiles) {
    const record = recorded.get(file.path);
    const target: Target = { role: { owner: file.integration ?? "core", kind: file.kind }, size: file.bytes.length, sha256: sha256Hex(file.bytes) };
    const before: Recorded | undefined = record === undefined ? undefined : { role: record.role, size: record.size, sha256: record.sha256 };
    const state = await examiner.file(file.path, target, before);
    const decision = decide({ recorded: before, target, state });
    let replacement: PlanEntry["replacement"];
    if (decision.action === "replace") {
      const metadata = await examiner.metadata(file.path);
      if (metadata === undefined) throw new RddFailure("operational", "the project changed while the update was being planned; nothing was changed");
      replacement = metadata;
    }
    const entry: PlanEntry = {
      path: file.path,
      kind: file.kind,
      origin: file.origin,
      ...(file.integration === undefined ? {} : { integration: file.integration }),
      action: decision.action,
      reason: decision.reason,
      ...(replacement === undefined ? {} : { replacement }),
    };
    facts.push({ entry, recorded: before ?? null, target: { role: target.role, size: target.size, sha256: target.sha256 } });
  }
  // A recorded path that the target does not contain is retired without being examined (FR-018, BR-9).
  for (const [path, record] of recorded) {
    if (targetPaths.has(path)) continue;
    const entry: PlanEntry = {
      path,
      kind: record.kind,
      origin: "recorded",
      ...(record.role.owner === "core" ? {} : { integration: record.role.owner }),
      action: "retire",
      reason: { kind: "retired" },
    };
    facts.push({ entry, recorded: { role: record.role, size: record.size, sha256: record.sha256 }, target: null });
  }
  facts.sort((a, b) => byText(a.entry.path, b.entry.path));
  const entries = facts.map((fact) => fact.entry);

  const directories = await plannedDirectories(entries, examiner);
  const counts = countsOf(entries, directories.length);
  const conflicts = entries.some((entry) => entry.action === "conflict");
  if (conflicts) return { entries, facts, directories, counts };
  return { entries, facts, directories, counts, resulting: resultingManifest(input, facts) };
}

/** The directories the created files need: every absent ancestor, with the first file (in path order) that needs it. */
async function plannedDirectories(entries: readonly PlanEntry[], examiner: ReturnType<typeof createExaminer>): Promise<PlanDirectory[]> {
  const needed = new Map<string, string>();
  for (const entry of entries) {
    if (entry.action !== "create") continue;
    const segments = entry.path.split("/");
    for (let length = 1; length < segments.length; length++) {
      const directory = segments.slice(0, length).join("/");
      if (needed.has(directory)) continue;
      if ((await examiner.directory(directory)).kind === "absent") needed.set(directory, entry.path);
    }
  }
  return [...needed.entries()]
    .sort((a, b) => byText(a[0], b[0]))
    .map(([path, neededFor]) => ({ path, neededFor, parent: needed.has(parentOf(path)) ? ("created-by-this-plan" as const) : ("exists" as const) }));
}

function countsOf(entries: readonly PlanEntry[], directories: number): PlanCounts {
  const counts = { replace: 0, create: 0, current: 0, keep: 0, leave: 0, retire: 0, conflict: 0, directories };
  for (const entry of entries) counts[entry.action]++;
  return counts;
}

/**
 * The manifest the update would write (FR-012): newly verified records for `replace`, `create` and
 * `current` (the target's kind, size and checksum), preserved baseline records for `keep`, nothing
 * for `leave` and `retire`, and one record per previously recorded integration.
 */
function resultingManifest(input: PlanInput, facts: readonly EntryFacts[]): { manifest: ProjectManifest; text: string } {
  const core: ProjectResource[] = [];
  const integrations = new Map<string, ProjectResource[]>(input.manifest.integrations.map((integration) => [integration.id, []]));
  for (const fact of facts) {
    const { entry } = fact;
    let record: ProjectResource | undefined;
    let owner: string | undefined;
    if (entry.action === "replace" || entry.action === "create" || entry.action === "current") {
      if (fact.target === null) continue;
      record = { path: entry.path, kind: fact.target.role.kind, size: fact.target.size, sha256: fact.target.sha256 };
      owner = fact.target.role.owner;
    } else if (entry.action === "keep") {
      if (fact.recorded === null) continue;
      record = { path: entry.path, kind: fact.recorded.role.kind, size: fact.recorded.size, sha256: fact.recorded.sha256 };
      owner = fact.recorded.role.owner;
    }
    if (record === undefined || owner === undefined) continue;
    if (owner === "core") core.push(record);
    else integrations.get(owner)?.push(record);
  }
  const manifest: ProjectManifest = {
    formatVersion: input.manifest.formatVersion,
    methodologyVersion: input.bundledVersion,
    toolkitVersion: input.toolkitVersion,
    integrations: [...integrations.entries()]
      .sort((a, b) => byText(a[0], b[0]))
      .map(([id, resources]): ProjectIntegration => ({ id, resources: resources.sort((a, b) => byText(a.path, b.path)) })),
    resources: core.sort((a, b) => byText(a.path, b.path)),
  };
  return { manifest, text: serializeProjectManifest(manifest) };
}
