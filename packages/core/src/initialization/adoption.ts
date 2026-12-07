import path from "node:path";
import { PROJECT_MANIFEST_FORMAT_VERSION, PROJECT_MANIFEST_PATH, isToolkitVersion, serializeProjectManifest } from "@rdd-toolkit/schemas";
import { inspectProject } from "./adoption-inspection.js";
import type { AdoptionInspection, AdoptionRequest, AdoptionResult } from "./adoption-types.js";
import { apply } from "./apply.js";
import { manifestIntegrations, readBundled, resolveSources, resourceRecord, validateIntegrations } from "./bundled.js";
import { createListings } from "./entry-examination.js";
import { MANIFEST_DIRECTORY, examineManifest } from "./manifest-examination.js";
import { INSTALLED_RESOURCE_KINDS } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";
import type { InitializationIntegration, InitializationPlanEntry } from "./types.js";

/** A request that cannot be valid is a programming error in the caller, never a user error. */
function validateRequest(request: AdoptionRequest): void {
  if (typeof request.root !== "string" || !path.isAbsolute(request.root)) throw new Error("the project root must be an absolute path");
  if (!isToolkitVersion(request.toolkitVersion)) throw new Error("the Toolkit version is not a valid version");
  if (request.confirm !== undefined && typeof request.confirm !== "boolean") throw new Error("confirm must be a boolean");
  if (request.integrationSources !== undefined) validateIntegrations([], request.integrationSources);
}

/**
 * The adoption procedure (plan §1.3). Every call inspects afresh (BR-6). All filesystem access
 * goes through `fileSystem`. The order is part of the contract: manifest examination, verified
 * bundled read, source resolution, inspection, recognition and blocking findings, the
 * interruption check, then the mode. A run never constructs or serializes a manifest until
 * the mode is a confirmed run with no blocking finding, so a blocked project always gets its
 * inspection and refusal. The write is the shared `apply` of initialization, so the commit
 * point (the manifest's publication), the parent re-checks, the ownership-checked cleanup and
 * the failure and concurrency model are the ones `rdd init` has.
 */
export async function runAdoption(request: AdoptionRequest, fileSystem: ProjectFileSystem): Promise<AdoptionResult> {
  validateRequest(request);
  const { root } = request;
  const confirm = request.confirm === true;
  const sources = request.integrationSources ?? [];
  const listings = createListings(fileSystem);

  const recorded = await examineManifest(fileSystem, listings);
  if (recorded !== undefined) return { status: "already-initialized", root, methodologyVersion: recorded.methodologyVersion };

  const everything = await readBundled(request.methodology, sources.length > 0);
  const resources = everything.resources.filter((r) => INSTALLED_RESOURCE_KINDS.includes(r.kind));
  const integrations = resolveSources(sources, everything.resources);

  const inspection = await inspectProject(fileSystem, listings, everything.version, resources, integrations);

  if (request.signal?.aborted === true) return { status: "interrupted", root, confirm, created: [], leftovers: [] };

  if (!confirm) return { status: "inspected", root, inspection };
  if (inspection.blocking.length > 0) return { status: "refused", root, inspection };

  // FR-010: record only what the inspection verified as identical, with init's own record builders.
  const identical = new Set([...inspection.resources, ...inspection.integrations.flatMap((i) => i.files)].filter((e) => e.state === "identical").map((e) => e.path));
  const recordedIntegrations: InitializationIntegration[] = integrations.map((i) => ({ ...i, files: i.files.filter((f) => identical.has(f.path)) }));
  const manifestBytes = new TextEncoder().encode(
    serializeProjectManifest({
      formatVersion: PROJECT_MANIFEST_FORMAT_VERSION,
      methodologyVersion: everything.version,
      toolkitVersion: request.toolkitVersion,
      integrations: manifestIntegrations(recordedIntegrations),
      resources: resources.filter((r) => identical.has(r.path)).map(resourceRecord),
    }),
  );

  const result = await apply(fileSystem, root, request.signal, everything.version, writePlan(inspection), new Map([[PROJECT_MANIFEST_PATH, manifestBytes]]));
  switch (result.status) {
    case "initialized":
      return { status: "adopted", root, inspection, created: result.created, leftovers: result.leftovers };
    case "failed":
      return { status: "failed", root, failure: result.failure, created: result.created, leftovers: result.leftovers };
    case "interrupted":
      return { status: "interrupted", root, confirm: true, created: result.created, leftovers: result.leftovers };
    default:
      throw new Error(`unexpected apply result: ${result.status}`);
  }
}

/** The whole write set (FR-012, D-3): `.rdd/` when absent, and the manifest. */
function writePlan(inspection: AdoptionInspection): InitializationPlanEntry[] {
  const directory = inspection.manifestPath.find((e) => e.path === MANIFEST_DIRECTORY);
  return [
    { path: MANIFEST_DIRECTORY, type: "directory", action: directory?.state === "absent" ? "create" : "unchanged" },
    { path: PROJECT_MANIFEST_PATH, type: "file", action: "create" },
  ];
}
