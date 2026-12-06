import { RESOURCE_KINDS, isMethodologyVersion, isValidLogicalPath } from "@rdd-toolkit/methodology";
import type { ResourceKind } from "@rdd-toolkit/methodology";

/** The project manifest, relative to the project root. */
export const PROJECT_MANIFEST_PATH = ".rdd/manifest.json";

/** The directories every initialized project has, parents before children. */
export const PROJECT_DIRECTORIES: readonly string[] = Object.freeze([
  "knowledge",
  "knowledge/fundamental",
  "knowledge/ongoing",
  ".rdd",
]);

/** The manifest format this Toolkit reads and writes. */
export const PROJECT_MANIFEST_FORMAT_VERSION = 1;

/** A resource installed into a project: its project-relative path, kind and installed bytes' size and SHA-256. */
export interface ProjectResource {
  readonly path: string;
  readonly kind: ResourceKind;
  readonly size: number;
  readonly sha256: string;
}

/** A selected integration and the resources it installed. */
export interface ProjectIntegration {
  readonly id: string;
  readonly resources: readonly ProjectResource[];
}

export interface ProjectManifest {
  readonly formatVersion: number;
  readonly methodologyVersion: string;
  readonly toolkitVersion: string;
  readonly integrations: readonly ProjectIntegration[];
  readonly resources: readonly ProjectResource[];
}

/** The text is not a valid project manifest. The reason names fields or project-relative paths only. */
export class ProjectManifestFormatError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "ProjectManifestFormatError";
  }
}

const MANIFEST_KEYS = ["formatVersion", "methodologyVersion", "toolkitVersion", "integrations", "resources"];
const RESOURCE_KEYS = ["path", "kind", "size", "sha256"];
const INTEGRATION_KEYS = ["id", "resources"];
const CHECKSUM = /^[0-9a-f]{64}$/;
const INTEGRATION_ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const NUMERIC = "(?:0|[1-9][0-9]*)";
const PRERELEASE_PART = "(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)";
const BUILD_PART = "[0-9A-Za-z-]+";
const TOOLKIT_VERSION = new RegExp(
  `^${NUMERIC}\\.${NUMERIC}\\.${NUMERIC}(?:-${PRERELEASE_PART}(?:\\.${PRERELEASE_PART})*)?(?:\\+${BUILD_PART}(?:\\.${BUILD_PART})*)?$`,
);

/** True for a semantic version as npm writes it: `MAJOR.MINOR.PATCH` with optional `-prerelease` and `+build` parts. */
export function isToolkitVersion(value: unknown): value is string {
  return typeof value === "string" && TOOLKIT_VERSION.test(value);
}

/** True for a lowercase kebab-case integration identifier (the CLI command-name pattern). */
export function isIntegrationId(value: unknown): value is string {
  return typeof value === "string" && INTEGRATION_ID.test(value);
}

function show(value: unknown): string {
  const text = typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
  const shown = JSON.stringify(text);
  return shown.length > 80 ? `${shown.slice(0, 77)}..."` : shown;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkKeys(value: Record<string, unknown>, expected: readonly string[], where: string): void {
  const keys = Object.keys(value);
  for (const key of expected) {
    if (!keys.includes(key)) throw new ProjectManifestFormatError(`${where} is missing "${key}"`);
  }
  for (const key of keys) {
    if (!expected.includes(key)) throw new ProjectManifestFormatError(`${where} has an unknown field ${show(key)}`);
  }
}

function reserved(path: string): boolean {
  const lower = path.toLowerCase();
  return lower === ".rdd" || lower.startsWith(".rdd/");
}

function validateResource(value: unknown, where: string): ProjectResource {
  if (!isPlainObject(value)) throw new ProjectManifestFormatError(`${where} is not an object`);
  checkKeys(value, RESOURCE_KEYS, where);
  const { path, kind, size, sha256 } = value;
  if (!isValidLogicalPath(path)) throw new ProjectManifestFormatError(`${where}.path is not a valid path: ${show(path)}`);
  if (reserved(path)) throw new ProjectManifestFormatError(`${where}.path is reserved for the Toolkit: ${show(path)}`);
  if (typeof kind !== "string" || !(RESOURCE_KINDS as readonly string[]).includes(kind)) {
    throw new ProjectManifestFormatError(`${where}.kind is not a valid kind: ${show(kind)}`);
  }
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size < 0) {
    throw new ProjectManifestFormatError(`${where}.size must be a non-negative integer`);
  }
  if (typeof sha256 !== "string" || !CHECKSUM.test(sha256)) {
    throw new ProjectManifestFormatError(`${where}.sha256 must be 64 lowercase hexadecimal characters`);
  }
  return { path, kind: kind as ResourceKind, size, sha256 };
}

function validateResources(value: unknown, where: string, seen: Map<string, string>): ProjectResource[] {
  if (!Array.isArray(value)) throw new ProjectManifestFormatError(`${where} is not an array`);
  const resources = value.map((item, index) => validateResource(item, `${where}[${index}]`));
  for (let i = 0; i < resources.length; i++) {
    const current = resources[i] as ProjectResource;
    const previous = resources[i - 1];
    if (previous !== undefined) {
      if (previous.path === current.path) throw new ProjectManifestFormatError(`duplicate path: ${show(current.path)}`);
      if (previous.path > current.path) {
        throw new ProjectManifestFormatError(`${where} is not sorted by path: ${show(current.path)} follows ${show(previous.path)}`);
      }
    }
    const other = seen.get(current.path.toLowerCase());
    if (other !== undefined) {
      if (other === current.path) throw new ProjectManifestFormatError(`duplicate path: ${show(current.path)}`);
      throw new ProjectManifestFormatError(`paths differ only by case: ${show(other)} and ${show(current.path)}`);
    }
    seen.set(current.path.toLowerCase(), current.path);
  }
  return resources;
}

function validateManifest(value: unknown): ProjectManifest {
  if (!isPlainObject(value)) throw new ProjectManifestFormatError("manifest is not an object");
  if (!Object.keys(value).includes("formatVersion")) throw new ProjectManifestFormatError('manifest is missing "formatVersion"');
  const format = value["formatVersion"];
  if (typeof format !== "number" || !Number.isSafeInteger(format) || format < 1) {
    throw new ProjectManifestFormatError("formatVersion must be a positive integer");
  }
  if (format > PROJECT_MANIFEST_FORMAT_VERSION) throw new ProjectManifestFormatError(`unsupported format version ${format}`);
  checkKeys(value, MANIFEST_KEYS, "manifest");

  const methodologyVersion = value["methodologyVersion"];
  if (typeof methodologyVersion !== "string") throw new ProjectManifestFormatError("methodologyVersion is not a string");
  if (!isMethodologyVersion(methodologyVersion)) {
    throw new ProjectManifestFormatError(`methodologyVersion is malformed: ${show(methodologyVersion)}`);
  }
  const toolkitVersion = value["toolkitVersion"];
  if (typeof toolkitVersion !== "string") throw new ProjectManifestFormatError("toolkitVersion is not a string");
  if (!isToolkitVersion(toolkitVersion)) {
    throw new ProjectManifestFormatError(`toolkitVersion is malformed: ${show(toolkitVersion)}`);
  }

  const seen = new Map<string, string>();
  const resources = validateResources(value["resources"], "resources", seen);

  const list = value["integrations"];
  if (!Array.isArray(list)) throw new ProjectManifestFormatError("integrations is not an array");
  const integrations: ProjectIntegration[] = [];
  list.forEach((item, index) => {
    const where = `integrations[${index}]`;
    if (!isPlainObject(item)) throw new ProjectManifestFormatError(`${where} is not an object`);
    checkKeys(item, INTEGRATION_KEYS, where);
    const id = item["id"];
    if (!isIntegrationId(id)) throw new ProjectManifestFormatError(`${where}.id is not a valid identifier: ${show(id)}`);
    const previous = integrations[index - 1];
    if (previous !== undefined) {
      if (previous.id === id) throw new ProjectManifestFormatError(`duplicate integration id: ${show(id)}`);
      if (previous.id > id) {
        throw new ProjectManifestFormatError(`integrations are not sorted by id: ${show(id)} follows ${show(previous.id)}`);
      }
    }
    integrations.push({ id, resources: validateResources(item["resources"], `${where}.resources`, seen) });
  });

  return { formatVersion: format, methodologyVersion, toolkitVersion, integrations, resources };
}

/** Strictly validates manifest text. Throws {@link ProjectManifestFormatError} naming the first problem. Any valid JSON layout is accepted. */
export function parseProjectManifest(text: string): ProjectManifest {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ProjectManifestFormatError("manifest is not valid JSON");
  }
  return validateManifest(value);
}

const orderedResource = (r: ProjectResource): ProjectResource => ({ path: r.path, kind: r.kind, size: r.size, sha256: r.sha256 });

/**
 * Deterministic serialization: fixed key order, two-space indentation and a final LF. The
 * manifest is validated first, so an invalid manifest can never be written.
 */
export function serializeProjectManifest(manifest: ProjectManifest): string {
  const valid = validateManifest(manifest);
  const ordered = {
    formatVersion: valid.formatVersion,
    methodologyVersion: valid.methodologyVersion,
    toolkitVersion: valid.toolkitVersion,
    integrations: valid.integrations.map((i) => ({ id: i.id, resources: i.resources.map(orderedResource) })),
    resources: valid.resources.map(orderedResource),
  };
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
