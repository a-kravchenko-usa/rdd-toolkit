import { getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "../methodology.js";
import { RddFailure, isRddFailure } from "../failure.js";
import { RESOURCE_KINDS, isValidLogicalPath, sha256Hex } from "@rdd-toolkit/methodology";
import {
  PROJECT_DIRECTORIES,
  PROJECT_MANIFEST_FORMAT_VERSION,
  PROJECT_MANIFEST_PATH,
  isIntegrationId,
  isToolkitVersion,
  serializeProjectManifest,
} from "@rdd-toolkit/schemas";
import type { ProjectIntegration } from "@rdd-toolkit/schemas";
import path from "node:path";
import { MANIFEST_DIRECTORY, examineManifest } from "./manifest-examination.js";
import { INSTALLED_RESOURCE_KINDS, classifyPlan, codeOf, createListings } from "./plan.js";
import type { PlannedEntry } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";
import type {
  InitializationIntegration,
  InitializationLeftover,
  InitializationPlanEntry,
  InitializationRequest,
  InitializationResult,
  InstallableResource,
  IntegrationPaths,
  IntegrationSource,
} from "./types.js";

const reservedPath = (p: string): boolean => p.toLowerCase() === MANIFEST_DIRECTORY || p.toLowerCase().startsWith(`${MANIFEST_DIRECTORY}/`);

/** Syntax of one integration's identifier. A violation is a programming error in the caller, not a user error. */
function validateIntegrationId(id: unknown): void {
  if (!isIntegrationId(id as string)) throw new Error(`invalid integration id: ${JSON.stringify(id)}`);
}

/** Syntax of one integration's paths, kinds and contents. A violation is a programming error, not a user error. */
function validateIntegrationContent(integration: InitializationIntegration): void {
  if (!Array.isArray(integration.directories as unknown) || !Array.isArray(integration.files as unknown)) {
    throw new Error(`integration ${integration.id}: directories and files must be arrays`);
  }
  const paths = [...integration.directories, ...integration.files.map((f) => f.path)];
  for (const p of paths) {
    if (!isValidLogicalPath(p)) throw new Error(`integration ${integration.id}: invalid path ${JSON.stringify(p)}`);
    if (reservedPath(p)) throw new Error(`integration ${integration.id}: path ${JSON.stringify(p)} is reserved for the Toolkit`);
  }
  for (const file of integration.files) {
    if (!(RESOURCE_KINDS as readonly string[]).includes(file.kind)) throw new Error(`integration ${integration.id}: invalid kind ${JSON.stringify(file.kind)}`);
    if (!(file.content instanceof Uint8Array)) throw new Error(`integration ${integration.id}: the content of ${JSON.stringify(file.path)} is not bytes`);
  }
}

/** Syntax of the integrations and sources of a request; identifiers are unique across both lists. */
function validateIntegrations(integrations: readonly InitializationIntegration[], sources: readonly IntegrationSource[]): void {
  if (!Array.isArray(integrations as unknown)) throw new Error("integrations must be an array");
  if (!Array.isArray(sources as unknown)) throw new Error("integrationSources must be an array");
  const ids = new Set<string>();
  const claim = (id: string): void => {
    validateIntegrationId(id);
    if (ids.has(id)) throw new Error(`duplicate integration id: ${JSON.stringify(id)}`);
    ids.add(id);
  };
  for (const integration of integrations) {
    claim(integration.id);
    validateIntegrationContent(integration);
  }
  for (const source of sources) {
    claim(source.id);
    if (typeof source.contribute !== "function") throw new Error(`integration source ${source.id}: contribute must be a function`);
  }
}

function validateRequest(request: InitializationRequest): void {
  if (typeof request.root !== "string" || !path.isAbsolute(request.root)) throw new Error("the project root must be an absolute path");
  if (!isToolkitVersion(request.toolkitVersion)) throw new Error("the Toolkit version is not a valid version");
  if (request.dryRun !== undefined && typeof request.dryRun !== "boolean") throw new Error("dryRun must be a boolean");
  if (request.integrations !== undefined || request.integrationSources !== undefined) {
    validateIntegrations(request.integrations ?? [], request.integrationSources ?? []);
  }
}

/** FR-013: reads the version and every needed resource through Core's verified access, before any write. */
async function readBundled(request: InitializationRequest, readAllKinds: boolean): Promise<{ version: string; resources: InstallableResource[] }> {
  try {
    const location = request.methodology;
    const version = await getMethodologyVersion(location);
    const listed = (await listMethodologyResources(location)).filter((r) => readAllKinds || INSTALLED_RESOURCE_KINDS.includes(r.kind));
    const resources: InstallableResource[] = [];
    for (const resource of listed) {
      resources.push({ path: resource.path, kind: resource.kind, bytes: await readMethodologyResource(resource.path, location) });
    }
    return { version, resources };
  } catch (error) {
    if (isRddFailure(error) && error.category === "operational") {
      throw new RddFailure("operational", `the bundled methodology cannot be used: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Calls each source with its own copy of the verified resources. An operational failure
 * propagates unchanged (it names the resource and the integration, and precedes any write);
 * every other failure is a programming error in the source.
 */
function resolveSources(sources: readonly IntegrationSource[], resources: readonly InstallableResource[]): InitializationIntegration[] {
  return sources.map((source) => {
    try {
      const contribution = source.contribute(resources.map((r) => ({ path: r.path, kind: r.kind, bytes: new Uint8Array(r.bytes) })));
      if (typeof contribution !== "object" || contribution === null || !Array.isArray(contribution.directories as unknown) || !Array.isArray(contribution.files as unknown)) {
        throw new Error(`integration source ${source.id}: the contribution must hold arrays of directories and files`);
      }
      const integration: InitializationIntegration = { id: source.id, directories: [...contribution.directories], files: [...contribution.files] };
      validateIntegrationContent(integration);
      return integration;
    } catch (error) {
      if (isRddFailure(error)) {
        if (error.category === "operational") throw error;
        throw new Error(`integration source ${source.id} threw a ${error.category} failure: ${error.message}`, { cause: error });
      }
      throw error;
    }
  });
}

function plannedEntries(resources: readonly InstallableResource[], integrations: readonly InitializationIntegration[], manifestBytes: Uint8Array): PlannedEntry[] {
  return [
    ...PROJECT_DIRECTORIES.map((directory): PlannedEntry => ({ path: directory, type: "directory" })),
    ...resources.map((r): PlannedEntry => ({ path: r.path, type: "file", bytes: r.bytes })),
    ...integrations.flatMap((i) => [
      ...i.directories.map((directory): PlannedEntry => ({ path: directory, type: "directory", integration: i.id })),
      ...i.files.map((f): PlannedEntry => ({ path: f.path, type: "file", bytes: f.content, integration: i.id })),
    ]),
    { path: PROJECT_MANIFEST_PATH, type: "file", bytes: manifestBytes },
  ];
}

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** The manifest's integration records: sorted by id, each with its resources sorted by path. */
function manifestIntegrations(integrations: readonly InitializationIntegration[]): ProjectIntegration[] {
  return [...integrations]
    .sort((a, b) => byText(a.id, b.id))
    .map((i) => ({
      id: i.id,
      resources: [...i.files]
        .sort((a, b) => byText(a.path, b.path))
        .map((f) => ({ path: f.path, kind: f.kind, size: f.content.length, sha256: sha256Hex(f.content) })),
    }));
}

/**
 * The initialization procedure (plan §1.4). Every call plans afresh from the filesystem, so a
 * preview can never be applied as a stale plan. All filesystem access goes through
 * `fileSystem`.
 */
export async function runInitialization(request: InitializationRequest, fileSystem: ProjectFileSystem): Promise<InitializationResult> {
  validateRequest(request);
  const root = request.root;
  const sources = request.integrationSources ?? [];
  const listings = createListings(fileSystem);

  const recorded = await examineManifest(fileSystem, listings);
  if (recorded !== undefined) return { status: "already-initialized", root, methodologyVersion: recorded.methodologyVersion };

  const everything = await readBundled(request, sources.length > 0);
  const bundled = { version: everything.version, resources: everything.resources.filter((r) => INSTALLED_RESOURCE_KINDS.includes(r.kind)) };
  const integrations = [...(request.integrations ?? []), ...resolveSources(sources, everything.resources)];
  const manifestBytes = new TextEncoder().encode(
    serializeProjectManifest({
      formatVersion: PROJECT_MANIFEST_FORMAT_VERSION,
      methodologyVersion: bundled.version,
      toolkitVersion: request.toolkitVersion,
      integrations: manifestIntegrations(integrations),
      resources: bundled.resources.map((r) => ({ path: r.path, kind: r.kind, size: r.bytes.length, sha256: sha256Hex(r.bytes) })),
    }),
  );

  const planned = plannedEntries(bundled.resources, integrations, manifestBytes);
  const plan = await classifyPlan(fileSystem, listings, planned);

  if (request.signal?.aborted === true) return { status: "interrupted", root, created: [], leftovers: [], integrationPaths: {} };

  if (request.dryRun === true) return { status: "previewed", root, methodologyVersion: bundled.version, plan };
  if (plan.some((entry) => entry.action === "conflict")) return { status: "refused", root, plan };

  return apply(fileSystem, request, bundled.version, plan, new Map(planned.map((e) => [e.path, e.bytes])));
}

/** A failure while applying the plan, at a project-relative path. */
export class ApplyFault extends Error {
  readonly path: string;
  readonly reason: string;

  constructor(path: string, reason: string) {
    super(`${path}: ${reason}`);
    this.name = "ApplyFault";
    this.path = path;
    this.reason = reason;
  }
}

/** Raised inside the apply loop when the request's signal was aborted before the commit point. */
class Interrupted extends Error {}

const REASONS: Readonly<Record<string, string>> = {
  EACCES: "permission denied (EACCES)",
  ENOSPC: "no space left on device (ENOSPC)",
  EDQUOT: "disk quota exceeded (EDQUOT)",
  EROFS: "read-only file system (EROFS)",
  ENAMETOOLONG: "name too long (ENAMETOOLONG)",
  EEXIST: "an entry appeared at this path after planning (EEXIST)",
};

/** The reason shown for an operating-system error, or `undefined` for something that is not one. */
function describeError(error: unknown): string | undefined {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (typeof code !== "string" || code === "") return undefined;
  return REASONS[code] ?? `cannot be created (${code})`;
}

/**
 * Checks, immediately before a mutation, that the root and every ancestor of `relativePath`
 * is still a real directory (plan §1.5.1). This narrows, and cannot close, the window in which
 * a parent could be swapped (spec §7, situation 4). A failure is reported at `reportedPath`.
 */
async function checkParents(fileSystem: ProjectFileSystem, relativePath: string, reportedPath = relativePath): Promise<void> {
  const segments = relativePath.split("/").slice(0, -1);
  const ancestors = [""];
  for (let i = 1; i <= segments.length; i++) ancestors.push(segments.slice(0, i).join("/"));
  for (const ancestor of ancestors) {
    if ((await fileSystem.inspect(ancestor))?.type !== "directory") throw new ApplyFault(reportedPath, "a parent directory changed after planning");
  }
}

/** A temporary file lives directly in the manifest directory, so its parents are the root and that directory. */
const TEMPORARY_PARENT_CHECK = `${MANIFEST_DIRECTORY}/temporary`;

/**
 * Removes the temporary files this run created, only through their ownership records and only
 * after the parent check. Anything that cannot be confirmed as this run's own is left in place
 * and reported. It never throws.
 */
async function removePendingTemporaries(fileSystem: ProjectFileSystem): Promise<InitializationLeftover[]> {
  const leftovers: InitializationLeftover[] = [];
  for (const record of fileSystem.pendingTemporaries()) {
    try {
      await checkParents(fileSystem, TEMPORARY_PARENT_CHECK);
      await fileSystem.removeTemporary(record);
    } catch (error) {
      let reason = `cannot be removed (${codeOf(error)})`;
      if (error instanceof ApplyFault) reason = error.reason;
      else if (codeOf(error) === "ESTALE") reason = "the file at this path is no longer the one this run created";
      leftovers.push({ path: record.path, reason });
    }
  }
  return leftovers;
}

/**
 * Publishes one file: a complete temporary file is linked to the final name, so the final name
 * never holds a partial file and never replaces anything. The signal is checked before the
 * link; once the link has succeeded the file is published and nothing can undo it.
 */
async function installFile(
  fileSystem: ProjectFileSystem,
  relativePath: string,
  bytes: Uint8Array,
  leftovers: InitializationLeftover[],
  signal: AbortSignal | undefined,
): Promise<void> {
  try {
    await checkParents(fileSystem, TEMPORARY_PARENT_CHECK, relativePath);
    const record = await fileSystem.writeTemporary(bytes);
    if (signal?.aborted === true) throw new Interrupted();
    await checkParents(fileSystem, relativePath);
    await checkParents(fileSystem, record.path, relativePath);
    if ((await fileSystem.verifyTemporary(record)) !== "intact") throw new ApplyFault(relativePath, "the temporary file changed after it was written");
    await fileSystem.publish(record, relativePath);
  } finally {
    // Cleanup never masks the primary outcome; what it could not remove is reported.
    leftovers.push(...(await removePendingTemporaries(fileSystem)));
  }
}

const byPath = (a: InitializationPlanEntry, b: InitializationPlanEntry): number => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/** The label-to-integration map of the entries that belong to an integration. */
const attribution = (entries: readonly InitializationPlanEntry[]): IntegrationPaths =>
  Object.fromEntries(labelled(entries).flatMap(([label, entry]) => (entry.integration === undefined ? [] : [[label, entry.integration] as const])));

/** Sorted by path; a directory is shown with a trailing slash. */
const labelled = (entries: readonly InitializationPlanEntry[]): Array<[string, InitializationPlanEntry]> =>
  [...entries].sort(byPath).map((e) => [e.type === "directory" ? `${e.path}/` : e.path, e]);
const labels = (entries: readonly InitializationPlanEntry[]): string[] => labelled(entries).map(([label]) => label);

/**
 * Plan §1.5: directories, then resources, then the manifest. The manifest's publication is the
 * commit point: before it a failure or an interruption ends the run without a manifest from
 * this run, and from it on the result is always `initialized` (plan §1.5.3).
 */
async function apply(
  fileSystem: ProjectFileSystem,
  request: InitializationRequest,
  methodologyVersion: string,
  plan: readonly InitializationPlanEntry[],
  bytesByPath: ReadonlyMap<string, Uint8Array | undefined>,
): Promise<InitializationResult> {
  const { root, signal } = request;
  const created: InitializationPlanEntry[] = [];
  const unchanged = plan.filter((e) => e.action === "unchanged");
  const leftovers: InitializationLeftover[] = [];
  const creating = plan.filter((e) => e.action === "create");
  const files = creating.filter((e) => e.type === "file");
  const ordered = [...files.filter((e) => e.path !== PROJECT_MANIFEST_PATH), ...files.filter((e) => e.path === PROJECT_MANIFEST_PATH)];
  let current = "";

  try {
    for (const entry of creating.filter((e) => e.type === "directory")) {
      current = entry.path;
      if (signal?.aborted === true) throw new Interrupted();
      await checkParents(fileSystem, entry.path);
      try {
        await fileSystem.makeDirectory(entry.path);
        created.push(entry);
      } catch (error) {
        if (codeOf(error) !== "EEXIST") throw error;
        // Something appeared here after planning: a real directory is accepted as existing, never reported as created.
        if ((await fileSystem.inspect(entry.path))?.type !== "directory") throw new ApplyFault(entry.path, REASONS["EEXIST"] ?? "an entry appeared at this path after planning");
        unchanged.push(entry);
      }
    }

    for (const entry of ordered) {
      current = entry.path;
      if (signal?.aborted === true) throw new Interrupted();
      const before = leftovers.length;
      await installFile(fileSystem, entry.path, bytesByPath.get(entry.path) ?? new Uint8Array(0), leftovers, signal);
      created.push(entry);
      // Before the commit point, a temporary file that cannot be removed stops the run: the filesystem is behaving abnormally.
      if (entry.path !== PROJECT_MANIFEST_PATH && leftovers.length > before) {
        throw new ApplyFault(entry.path, "the file was created, but its temporary file could not be removed");
      }
    }
  } catch (error) {
    const integrationPaths = attribution(created);
    if (error instanceof Interrupted) return { status: "interrupted", root, created: labels(created), leftovers, integrationPaths };
    if (error instanceof ApplyFault) return { status: "failed", root, failure: { path: error.path, reason: error.reason }, created: labels(created), leftovers, integrationPaths };
    const reason = describeError(error);
    if (reason !== undefined) return { status: "failed", root, failure: { path: current, reason }, created: labels(created), leftovers, integrationPaths };
    throw error;
  }

  return {
    status: "initialized",
    root,
    methodologyVersion,
    created: labels(created),
    unchanged: labels(unchanged),
    leftovers,
    integrationPaths: attribution([...created, ...unchanged]),
  };
}
