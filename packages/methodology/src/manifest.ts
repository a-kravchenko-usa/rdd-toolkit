import { sha256Hex } from "./checksum.js";
import { isMethodologyVersion, isValidLogicalPath } from "./paths.js";
import { RESOURCE_KINDS } from "./resource-kinds.js";
import type { ResourceKind } from "./resource-kinds.js";

export { RESOURCE_KINDS } from "./resource-kinds.js";
export type { ResourceKind } from "./resource-kinds.js";

export interface ManifestEntry {
  readonly path: string;
  readonly kind: ResourceKind;
  readonly size: number;
  readonly sha256: string;
}

export interface Manifest {
  readonly methodologyVersion: string;
  readonly resources: readonly ManifestEntry[];
}

/** The text is not a valid manifest. The reason names fields or logical paths, never file locations. */
export class ManifestFormatError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "ManifestFormatError";
  }
}

const MANIFEST_KEYS = ["methodologyVersion", "resources"];
const ENTRY_KEYS = ["path", "kind", "size", "sha256"];
const CHECKSUM = /^[0-9a-f]{64}$/;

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
    if (!keys.includes(key)) throw new ManifestFormatError(`${where} is missing "${key}"`);
  }
  for (const key of keys) {
    if (!expected.includes(key)) throw new ManifestFormatError(`${where} has an unknown field ${show(key)}`);
  }
}

function validateEntry(value: unknown, index: number): ManifestEntry {
  const where = `resources[${index}]`;
  if (!isPlainObject(value)) throw new ManifestFormatError(`${where} is not an object`);
  checkKeys(value, ENTRY_KEYS, where);
  const { path, kind, size, sha256 } = value;
  if (!isValidLogicalPath(path)) throw new ManifestFormatError(`${where} has an invalid logical path: ${show(path)}`);
  if (typeof kind !== "string" || !(RESOURCE_KINDS as readonly string[]).includes(kind)) {
    throw new ManifestFormatError(`${show(path)} has an invalid kind: ${show(kind)}`);
  }
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size < 0) {
    throw new ManifestFormatError(`${show(path)} has an invalid size`);
  }
  if (typeof sha256 !== "string" || !CHECKSUM.test(sha256)) {
    throw new ManifestFormatError(`${show(path)} has an invalid checksum`);
  }
  return { path, kind: kind as ResourceKind, size, sha256 };
}

function validateManifest(value: unknown): Manifest {
  if (!isPlainObject(value)) throw new ManifestFormatError("manifest is not an object");
  checkKeys(value, MANIFEST_KEYS, "manifest");
  const version = value["methodologyVersion"];
  if (typeof version !== "string") throw new ManifestFormatError("methodologyVersion is not a string");
  if (version === "") throw new ManifestFormatError("methodologyVersion is empty");
  if (!isMethodologyVersion(version)) {
    throw new ManifestFormatError(`methodologyVersion is malformed: ${show(version)}`);
  }
  const list = value["resources"];
  if (!Array.isArray(list)) throw new ManifestFormatError("resources is not an array");
  const resources = list.map((item, index) => validateEntry(item, index));

  const lowered = new Map<string, string>();
  for (let i = 0; i < resources.length; i++) {
    const current = resources[i] as ManifestEntry;
    const previous = resources[i - 1];
    if (previous !== undefined) {
      if (previous.path === current.path) throw new ManifestFormatError(`duplicate resource path: ${show(current.path)}`);
      if (previous.path > current.path) {
        throw new ManifestFormatError(`resources are not sorted by path: ${show(current.path)} follows ${show(previous.path)}`);
      }
    }
    const other = lowered.get(current.path.toLowerCase());
    if (other !== undefined) {
      throw new ManifestFormatError(`resource paths differ only by case: ${show(other)} and ${show(current.path)}`);
    }
    lowered.set(current.path.toLowerCase(), current.path);
  }
  return { methodologyVersion: version, resources };
}

/** Strictly validates manifest text. Throws {@link ManifestFormatError} naming the first problem. */
export function parseManifest(text: string): Manifest {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ManifestFormatError("manifest is not valid JSON");
  }
  return validateManifest(value);
}

/**
 * Deterministic serialization: fixed key order, two-space indentation and a final LF. The
 * manifest is validated first, so an invalid manifest can never be written.
 */
export function serializeManifest(manifest: Manifest): string {
  const valid = validateManifest(manifest);
  const ordered = {
    methodologyVersion: valid.methodologyVersion,
    resources: valid.resources.map((r) => ({ path: r.path, kind: r.kind, size: r.size, sha256: r.sha256 })),
  };
  return `${JSON.stringify(ordered, null, 2)}\n`;
}

/**
 * Identity of a resource set: SHA-256 over a fixed header line followed by one line per
 * resource, in path order, of `<path>\0<kind>\0<sha256>\n`. It covers paths, kinds and
 * checksums, and excludes the methodology version and sizes (implied by the checksums).
 */
export function resourceSetIdentity(entries: ReadonlyArray<Pick<ManifestEntry, "path" | "kind" | "sha256">>): string {
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const text = sorted.reduce((accumulated, e) => `${accumulated}${e.path}\0${e.kind}\0${e.sha256}\n`, "rdd-methodology-identity-v1\n");
  return sha256Hex(text);
}
