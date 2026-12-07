import { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH } from "@rdd-toolkit/schemas";
import type { ResourceKind } from "@rdd-toolkit/methodology";
import type {
  AdoptionBlocking,
  AdoptionFileEntry,
  AdoptionFileState,
  AdoptionInspection,
  AdoptionManifestConflict,
  AdoptionPathEntry,
  AdoptionPathState,
  UnverifiableReason,
} from "./adoption-types.js";
import { codeOf, examineEntry, parentOf } from "./entry-examination.js";
import type { EntryExamination, Listings } from "./entry-examination.js";
import { MANIFEST_DIRECTORY } from "./manifest-examination.js";
import { orderPlannedEntries } from "./plan.js";
import type { PlannedEntry } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";
import type { InitializationConflict, InitializationIntegration, InstallableResource } from "./types.js";

/** What the walk knows about a directory, so entries beneath it can be classified without touching the filesystem. */
type DirectoryState = "real" | "absent" | "problem";

interface FileSubject {
  readonly path: string;
  readonly kind: ResourceKind;
  readonly bytes: Uint8Array;
  readonly integration?: string;
}

const byPath = (a: { path: string }, b: { path: string }): number => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

const KNOWLEDGE_DIRECTORIES: readonly string[] = PROJECT_DIRECTORIES.filter((d) => d !== MANIFEST_DIRECTORY);

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function reasonOf(found: Extract<EntryExamination, { kind: "problem" }>): UnverifiableReason {
  switch (found.reason) {
    case "symbolic":
      return { kind: "symbolic" };
    case "wrong-type":
      return { kind: "wrong-type" };
    case "case-variant":
      return found.detail === undefined ? { kind: "case-variant" } : { kind: "case-variant", name: found.detail };
    case "cannot-examine":
      return { kind: "cannot-examine", code: found.detail ?? "UNKNOWN" };
  }
}

/**
 * Read-only inspection (FR-005 to FR-007, FR-009; plan §1.4). Examines exactly the planned set,
 * in path order, parents first: the core `governing` and `template` resources, each selected
 * integration's files, the three knowledge directories, `.rdd` and the manifest path. Nothing
 * inside `knowledge/fundamental/` or `knowledge/ongoing/` is opened, listed or traversed. A
 * file whose size differs from the bundled size is never read, and an equal-size file is read
 * at most to the bundled size. Nothing about a non-identical file is retained but its path,
 * kind, state and reason.
 */
export async function inspectProject(
  fileSystem: ProjectFileSystem,
  listings: Listings,
  methodologyVersion: string,
  resources: readonly InstallableResource[],
  integrations: readonly InitializationIntegration[],
): Promise<AdoptionInspection> {
  const subjects = new Map<string, FileSubject>();
  const planned: PlannedEntry[] = PROJECT_DIRECTORIES.map((directory): PlannedEntry => ({ path: directory, type: "directory" }));
  for (const resource of resources) {
    subjects.set(resource.path, { path: resource.path, kind: resource.kind, bytes: resource.bytes });
    planned.push({ path: resource.path, type: "file" });
  }
  for (const integration of integrations) {
    for (const directory of integration.directories) planned.push({ path: directory, type: "directory", integration: integration.id });
    for (const file of integration.files) {
      subjects.set(file.path, { path: file.path, kind: file.kind, bytes: file.content, integration: integration.id });
      planned.push({ path: file.path, type: "file", integration: integration.id });
    }
  }
  planned.push({ path: PROJECT_MANIFEST_PATH, type: "file" });

  const entries = orderPlannedEntries(planned);
  const parents = new Set(entries.map((e) => parentOf(e.path)));
  const directories = new Map<string, DirectoryState>();
  const fileEntries = new Map<string, AdoptionFileEntry>();
  const pathEntries = new Map<string, AdoptionPathEntry>();
  const manifestConflicts: AdoptionManifestConflict[] = [];

  const fileEntry = (subject: FileSubject, state: AdoptionFileState, reason?: UnverifiableReason): AdoptionFileEntry => ({
    path: subject.path,
    kind: subject.kind,
    state,
    ...(reason === undefined ? {} : { reason }),
    ...(subject.integration === undefined ? {} : { integration: subject.integration }),
  });
  const pathEntry = (path: string, type: AdoptionPathEntry["type"], state: AdoptionPathState, reason?: UnverifiableReason): AdoptionPathEntry => ({
    path,
    type,
    state,
    ...(reason === undefined ? {} : { reason }),
  });

  /** The bundled size decides first; only an equal-size file is read, and never beyond that size. */
  const classifyFile = async (subject: FileSubject, size: number): Promise<AdoptionFileEntry> => {
    if (size !== subject.bytes.length) return fileEntry(subject, "customized");
    try {
      const found = await fileSystem.readPrefix(subject.path, subject.bytes.length);
      return fileEntry(subject, sameBytes(found, subject.bytes) ? "identical" : "customized");
    } catch (error) {
      return fileEntry(subject, "unverifiable", { kind: "cannot-read", code: codeOf(error) });
    }
  };

  for (const entry of entries) {
    const parent = parentOf(entry.path);
    const parentState = parent === "" ? "real" : (directories.get(parent) ?? "real");
    const isManifestDirectory = entry.path === MANIFEST_DIRECTORY;
    const isManifestFile = entry.path === PROJECT_MANIFEST_PATH;
    const subject = subjects.get(entry.path);

    // An absent directory contains nothing; a directory that cannot be verified is not entered. Neither needs the filesystem.
    let found: EntryExamination;
    let derived = false;
    if (parentState === "absent") {
      found = { kind: "absent" };
    } else if (parentState === "problem") {
      found = { kind: "problem", reason: "cannot-examine" };
      derived = true;
    } else {
      const listing = await listings.get(parent);
      found = await examineEntry(fileSystem, listings, entry.path, entry.type, listing.ok ? listing.names : [], parents.has(entry.path));
    }
    const reason = (): UnverifiableReason => (derived ? { kind: "parent", path: parent } : reasonOf(found as Extract<EntryExamination, { kind: "problem" }>));

    if (entry.type === "directory") {
      directories.set(entry.path, found.kind === "absent" ? "absent" : found.kind === "problem" ? "problem" : "real");
      const state: AdoptionPathState = found.kind === "absent" ? "absent" : found.kind === "problem" ? "unverifiable" : "present";
      if (isManifestDirectory || KNOWLEDGE_DIRECTORIES.includes(entry.path)) {
        pathEntries.set(entry.path, pathEntry(entry.path, "directory", state, found.kind === "problem" ? reason() : undefined));
      }
      if (isManifestDirectory && found.kind === "problem" && !derived) {
        manifestConflicts.push({ path: entry.path, type: "directory", conflict: conflictOf(found) });
      }
      continue;
    }

    if (isManifestFile) {
      if (found.kind === "problem") {
        pathEntries.set(entry.path, pathEntry(entry.path, "manifest", "unverifiable", reason()));
        if (!derived) manifestConflicts.push({ path: entry.path, type: "file", conflict: conflictOf(found) });
      } else if (found.kind === "absent") {
        pathEntries.set(entry.path, pathEntry(entry.path, "manifest", "absent"));
      } else {
        // Something exists at the manifest path although the examination found none: a concurrent run published it.
        pathEntries.set(entry.path, pathEntry(entry.path, "manifest", "present"));
        manifestConflicts.push({ path: entry.path, type: "file", conflict: { reason: "cannot-examine", detail: "EEXIST" }, appeared: true });
      }
      continue;
    }

    if (subject === undefined) continue;
    if (found.kind === "absent") fileEntries.set(entry.path, fileEntry(subject, "absent"));
    else if (found.kind === "problem") fileEntries.set(entry.path, fileEntry(subject, "unverifiable", reason()));
    else if (found.kind === "directory") fileEntries.set(entry.path, fileEntry(subject, "unverifiable", { kind: "wrong-type" }));
    else fileEntries.set(entry.path, await classifyFile(subject, found.size));
  }

  const core = resources.map((r) => fileEntries.get(r.path)).filter((e): e is AdoptionFileEntry => e !== undefined).sort(byPath);
  const selected = integrations
    .map((i) => ({
      id: i.id,
      files: i.files.map((f) => fileEntries.get(f.path)).filter((e): e is AdoptionFileEntry => e !== undefined).sort(byPath),
    }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const governing = core.filter((e) => e.kind === "governing");
  const blocking: AdoptionBlocking[] = [];
  if (manifestConflicts.length > 0) blocking.push({ kind: "manifest-path", conflicts: manifestConflicts });
  // D-1: the methodology is recognized when at least one governing resource is byte-identical to the bundle.
  if (!governing.some((e) => e.state === "identical")) {
    blocking.push({ kind: "methodology-not-recognized", noneFound: governing.every((e) => e.state === "absent"), governing });
  }

  const structure = KNOWLEDGE_DIRECTORIES.map((d) => pathEntries.get(d)).filter((e): e is AdoptionPathEntry => e !== undefined);
  const manifestPath = [MANIFEST_DIRECTORY, PROJECT_MANIFEST_PATH].map((p) => pathEntries.get(p)).filter((e): e is AdoptionPathEntry => e !== undefined);
  return { methodologyVersion, resources: core, integrations: selected, structure, manifestPath, blocking };
}

function conflictOf(found: Extract<EntryExamination, { kind: "problem" }>): InitializationConflict {
  return found.detail === undefined ? { reason: found.reason } : { reason: found.reason, detail: found.detail };
}
