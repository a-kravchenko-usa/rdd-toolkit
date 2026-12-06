import { constants } from "node:fs";
import { lstat, open, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import {
  ManifestFormatError,
  isValidLogicalPath,
  methodologyLocation,
  parseManifest,
  sha256Hex,
  toStoragePath,
} from "@rdd-toolkit/methodology";
import type { Manifest, MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";
import { RddFailure } from "./failure.js";

/** A distributed methodology resource as the manifest declares it. */
export interface MethodologyResource {
  readonly path: string;
  readonly kind: ResourceKind;
  readonly size: number;
  readonly sha256: string;
}

function quote(value: string): string {
  const shown = value.length > 100 ? `${value.slice(0, 97)}...` : value;
  return JSON.stringify(shown);
}

/** Reads and validates the manifest. Nothing is cached: every operation sees the files as they are now. */
async function loadManifest(location: MethodologyLocation): Promise<Manifest> {
  let text: string;
  try {
    text = await readFile(location.manifestPath, "utf8");
  } catch {
    throw new RddFailure("operational", "methodology manifest cannot be read");
  }
  try {
    return parseManifest(text);
  } catch (error) {
    const reason = error instanceof ManifestFormatError ? error.message : "unreadable content";
    throw new RddFailure("operational", `methodology manifest is invalid: ${reason}`);
  }
}

/** The methodology version declared by the manifest. */
export async function getMethodologyVersion(location: MethodologyLocation = methodologyLocation): Promise<string> {
  return (await loadManifest(location)).methodologyVersion;
}

/** The distributed resources, sorted by logical path, exactly as the manifest lists them. */
export async function listMethodologyResources(
  location: MethodologyLocation = methodologyLocation,
): Promise<readonly MethodologyResource[]> {
  const manifest = await loadManifest(location);
  return manifest.resources.map((r) => ({ path: r.path, kind: r.kind, size: r.size, sha256: r.sha256 }));
}

function isGoneError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
}

/**
 * The exact bytes of one listed resource, verified against the manifest.
 *
 * Checks run in a fixed order: the syntax of the path (no filesystem access), the manifest, the
 * path's membership in the manifest, then the resource itself. A caller's invalid or unlisted
 * path is a `usage` failure; a damaged manifest or resource is an `operational` failure.
 * Unverified content is never returned and nothing is repaired.
 */
export async function readMethodologyResource(
  logicalPath: string,
  location: MethodologyLocation = methodologyLocation,
): Promise<Uint8Array> {
  if (typeof logicalPath !== "string" || !isValidLogicalPath(logicalPath)) {
    throw new RddFailure(
      "usage",
      typeof logicalPath === "string" ? `invalid methodology resource path: ${quote(logicalPath)}` : "invalid methodology resource path",
    );
  }

  const manifest = await loadManifest(location);
  const entry = manifest.resources.find((r) => r.path === logicalPath);
  if (entry === undefined) {
    throw new RddFailure("usage", `methodology resource is not listed: ${quote(logicalPath)}`);
  }

  const name = quote(logicalPath);
  const segments = toStoragePath(logicalPath).split("/");
  const stored = path.join(location.resourceRoot, ...segments);
  const notRegular = new RddFailure("operational", `methodology resource is not a regular file: ${name}`);
  const unreadable = new RddFailure("operational", `methodology resource cannot be read: ${name}`);
  const mismatch = new RddFailure("operational", `methodology resource does not match the manifest: ${name}`);

  let information;
  try {
    information = await lstat(stored);
  } catch (error) {
    if (isGoneError(error)) throw new RddFailure("operational", `methodology resource is missing: ${name}`);
    throw unreadable;
  }
  if (information.isSymbolicLink() || !information.isFile()) throw notRegular;

  // A link in an intermediate directory would lead outside the resource root.
  try {
    const expected = path.join(await realpath(location.resourceRoot), ...segments);
    if ((await realpath(stored)) !== expected) throw notRegular;
  } catch (error) {
    if (error === notRegular) throw error;
    throw unreadable;
  }

  if (information.size !== entry.size) throw mismatch;

  let content: Buffer;
  try {
    const handle = await open(stored, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      if (!(await handle.stat()).isFile()) throw notRegular;
      content = await handle.readFile();
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error === notRegular) throw error;
    throw unreadable;
  }

  if (content.length !== entry.size || sha256Hex(content) !== entry.sha256) throw mismatch;
  return new Uint8Array(content);
}
