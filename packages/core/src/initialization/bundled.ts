import { getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "../methodology.js";
import { RddFailure, isRddFailure } from "../failure.js";
import { RESOURCE_KINDS, isValidLogicalPath, sha256Hex } from "@rdd-toolkit/methodology";
import type { MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";
import { isIntegrationId } from "@rdd-toolkit/schemas";
import type { ProjectIntegration, ProjectResource } from "@rdd-toolkit/schemas";
import { MANIFEST_DIRECTORY } from "./manifest-examination.js";
import { INSTALLED_RESOURCE_KINDS } from "./plan.js";
import type { InitializationIntegration, InstallableResource, IntegrationSource } from "./types.js";

// The bundled methodology as the verified read returns it, and the integration contributions
// resolved from it. Shared by initialization and adoption (Story 005, slice 1: a pure move out of engine.ts).

const reservedPath = (p: string): boolean => p.toLowerCase() === MANIFEST_DIRECTORY || p.toLowerCase().startsWith(`${MANIFEST_DIRECTORY}/`);

/** Syntax of one integration's identifier. A violation is a programming error in the caller, not a user error. */
function validateIntegrationId(id: unknown): void {
  if (!isIntegrationId(id as string)) throw new Error(`invalid integration id: ${JSON.stringify(id)}`);
}

/** Syntax of one integration's paths, kinds and contents. A violation is a programming error, not a user error. */
export function validateIntegrationContent(integration: InitializationIntegration): void {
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
export function validateIntegrations(integrations: readonly InitializationIntegration[], sources: readonly IntegrationSource[]): void {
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


/** FR-013: reads the version and every needed resource through Core's verified access, before any write. */
export async function readBundled(location: MethodologyLocation | undefined, readAllKinds: boolean): Promise<{ version: string; resources: InstallableResource[] }> {
  try {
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
export function resolveSources(sources: readonly IntegrationSource[], resources: readonly InstallableResource[]): InitializationIntegration[] {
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


/** One manifest record for a resource: its path, kind, size and the SHA-256 of its bytes. */
export function resourceRecord(r: { readonly path: string; readonly kind: ResourceKind; readonly bytes: Uint8Array }): ProjectResource {
  return { path: r.path, kind: r.kind, size: r.bytes.length, sha256: sha256Hex(r.bytes) };
}

export const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** The manifest's integration records: sorted by id, each with its resources sorted by path. */
export function manifestIntegrations(integrations: readonly InitializationIntegration[]): ProjectIntegration[] {
  return [...integrations]
    .sort((a, b) => byText(a.id, b.id))
    .map((i) => ({
      id: i.id,
      resources: [...i.files]
        .sort((a, b) => byText(a.path, b.path))
        .map((f) => ({ path: f.path, kind: f.kind, size: f.content.length, sha256: sha256Hex(f.content) })),
    }));
}

