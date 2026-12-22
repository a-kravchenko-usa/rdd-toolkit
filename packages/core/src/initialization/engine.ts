import { PROJECT_DIRECTORIES, PROJECT_MANIFEST_FORMAT_VERSION, PROJECT_MANIFEST_PATH, isToolkitVersion, serializeProjectManifest } from "@rdd-toolkit/schemas";
import path from "node:path";
import { apply } from "./apply.js";
import { runCompletion } from "./completion.js";
import { manifestIntegrations, readBundled, resolveSources, resourceRecord, validateIntegrations } from "./bundled.js";
import { INITIAL_VERSION_DIRECTORIES, INITIAL_VERSION_METHODOLOGY, INITIAL_VERSION_NAME, INITIAL_VERSION_PATH, decideFundamentalKeep, decideInitialVersion, isCalendarDay } from "./initial-version.js";
import type { InitialVersionDecision } from "./initial-version.js";
import { examineManifest } from "./manifest-examination.js";
import { INSTALLED_RESOURCE_KINDS, classifyPlan, createListings } from "./plan.js";
import type { PlannedEntry } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";
import type { InitializationIntegration, InitializationPlanEntry, InitializationRequest, InitializationResult, InstallableResource } from "./types.js";

function validateRequest(request: InitializationRequest): void {
  if (typeof request.root !== "string" || !path.isAbsolute(request.root)) throw new Error("the project root must be an absolute path");
  if (!isToolkitVersion(request.toolkitVersion)) throw new Error("the Toolkit version is not a valid version");
  if (request.dryRun !== undefined && typeof request.dryRun !== "boolean") throw new Error("dryRun must be a boolean");
  if (request.initialVersion !== undefined && !isCalendarDay(request.initialVersion.created)) throw new Error("initialVersion.created must be a calendar day written as YYYY-MM-DD");
  if (request.integrations !== undefined || request.integrationSources !== undefined) {
    validateIntegrations(request.integrations ?? [], request.integrationSources ?? []);
  }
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

/**
 * Applies the first-version decision to the classified plan. An entry that did not exist when the
 * version was examined stays a creation even if something has appeared since, so the exclusive
 * creation fails instead of adopting it; a half-written version is a conflict at its folder.
 */
function withInitialVersion(classified: readonly InitializationPlanEntry[], decision: InitialVersionDecision): InitializationPlanEntry[] {
  if (decision.kind === "register") {
    return classified.map((entry) => (entry.action === "unchanged" && decision.absent.has(entry.path) ? { ...entry, action: "create" as const } : entry));
  }
  if (decision.kind === "incomplete") {
    const refusal: InitializationPlanEntry = { path: INITIAL_VERSION_PATH, type: "directory", action: "conflict", conflict: { reason: "incomplete-initial-version" } };
    return [...classified, refusal].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }
  return [...classified];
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
  if (recorded !== undefined) {
    // Story v3/002: in an initialized project a selection of integrations is a request to add or complete them.
    if (sources.length > 0 || (request.integrations ?? []).length > 0) return runCompletion(request, fileSystem, recorded);
    return { status: "already-initialized", root, methodologyVersion: recorded.methodologyVersion };
  }

  const everything = await readBundled(request.methodology, sources.length > 0);
  const bundled = { version: everything.version, resources: everything.resources.filter((r) => INSTALLED_RESOURCE_KINDS.includes(r.kind)) };
  const integrations = [...(request.integrations ?? []), ...resolveSources(sources, everything.resources)];
  const manifestBytes = new TextEncoder().encode(
    serializeProjectManifest({
      formatVersion: PROJECT_MANIFEST_FORMAT_VERSION,
      methodologyVersion: bundled.version,
      toolkitVersion: request.toolkitVersion,
      integrations: manifestIntegrations(integrations),
      resources: bundled.resources.map(resourceRecord),
    }),
  );

  const base = plannedEntries(bundled.resources, integrations, manifestBytes);
  const decision: InitialVersionDecision =
    request.initialVersion !== undefined && bundled.version === INITIAL_VERSION_METHODOLOGY
      ? await decideInitialVersion(fileSystem, listings, base, request.initialVersion.created)
      : { kind: "none" };
  // A new empty project's version decision carries the placeholder of knowledge/fundamental/ itself; any other run adds it only where it creates that folder.
  const keep = decision.kind === "register" ? undefined : await decideFundamentalKeep(fileSystem, listings);
  const installed = keep === undefined ? base : [...base, keep];
  const planned = decision.kind === "register" ? [...base, ...decision.entries] : installed;
  const plan = withInitialVersion(await classifyPlan(fileSystem, listings, planned), decision);
  const registering = decision.kind === "register" && !plan.some((entry) => entry.action === "conflict");

  if (request.signal?.aborted === true) return { status: "interrupted", root, created: [], leftovers: [], integrationPaths: {} };

  if (request.dryRun === true) return { status: "previewed", root, methodologyVersion: bundled.version, plan, ...(registering ? { initialVersion: INITIAL_VERSION_NAME } : {}) };
  if (plan.some((entry) => entry.action === "conflict")) return { status: "refused", root, plan };

  const strict = new Set(decision.kind === "register" ? INITIAL_VERSION_DIRECTORIES : []);
  const result = await apply(fileSystem, root, request.signal, bundled.version, plan, new Map(planned.map((e) => [e.path, e.bytes])), strict);
  return registering && result.status === "initialized" ? { ...result, initialVersion: INITIAL_VERSION_NAME } : result;
}

