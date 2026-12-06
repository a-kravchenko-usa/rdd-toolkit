/**
 * Logical paths, storage names and methodology versions.
 *
 * A logical path is the path a resource has in the methodology it came from. It is the only
 * identifier callers use. The storage form is a reversible mapping that keeps the directory
 * structure but never produces a name or directory that an agent would load by itself.
 */

const SEGMENT = /^\.?[A-Za-z0-9][A-Za-z0-9._-]*$/;
const VERSION = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const STORAGE_SUFFIX = ".resource";

/**
 * True for a non-empty, `/`-separated path whose segments each start with an optional dot
 * followed by a letter or digit. This rejects `.`, `..`, empty segments, leading or trailing
 * separators, absolute paths, backslashes, percent signs, control characters (including NUL),
 * spaces and non-ASCII characters. A valid segment never starts with `_`, which keeps the
 * storage mapping injective.
 */
export function isValidLogicalPath(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) return false;
  return value.split("/").every((segment) => SEGMENT.test(segment));
}

/** True for `MAJOR.MINOR.PATCH`: integers without leading zeros, no pre-release or build suffix. */
export function isMethodologyVersion(value: unknown): value is string {
  return typeof value === "string" && VERSION.test(value);
}

/**
 * Maps a logical path to its storage path (always `/`-separated): a leading `.` of each
 * segment becomes `_` and `.resource` is appended to the file name.
 */
export function toStoragePath(logicalPath: string): string {
  if (!isValidLogicalPath(logicalPath)) {
    throw new RangeError("not a valid logical path");
  }
  const segments = logicalPath.split("/").map((segment) => (segment.startsWith(".") ? `_${segment.slice(1)}` : segment));
  const last = segments.length - 1;
  segments[last] = `${segments[last]}${STORAGE_SUFFIX}`;
  return segments.join("/");
}

/**
 * Inverse of {@link toStoragePath}. Returns `undefined` for anything that the mapping cannot
 * have produced, so an unexpected stored file is never mistaken for a resource.
 */
export function fromStoragePath(storagePath: string): string | undefined {
  if (typeof storagePath !== "string" || !storagePath.endsWith(STORAGE_SUFFIX)) return undefined;
  const withoutSuffix = storagePath.slice(0, storagePath.length - STORAGE_SUFFIX.length);
  const logical = withoutSuffix
    .split("/")
    .map((segment) => (segment.startsWith("_") ? `.${segment.slice(1)}` : segment))
    .join("/");
  if (!isValidLogicalPath(logical)) return undefined;
  return toStoragePath(logical) === storagePath ? logical : undefined;
}
