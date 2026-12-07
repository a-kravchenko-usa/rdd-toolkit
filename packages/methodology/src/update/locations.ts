/**
 * The identity of a location set: which paths a methodology distribution may write into a project
 * through an update, and as which kind. It is deliberately independent of the resources' contents,
 * sizes and of the methodology version, so a content-only version keeps the identity while any
 * added, removed, renamed or re-kinded location changes it. It is not a methodology resource and
 * does not change the resource-set identity of any methodology version.
 */

import { sha256Hex } from "../checksum.js";
import type { ResourceKind } from "../manifest.js";

/** One location of a distribution: a logical path and the kind the distribution gives it. */
export interface UpdateLocation {
  readonly path: string;
  readonly kind: ResourceKind;
}

/**
 * SHA-256 of `rdd-update-locations-v1\n` followed by `<path>\0<kind>\n` for every location in
 * code-unit path order (the order of the input does not matter). A location listed twice is
 * refused, because a set has no ambiguity to resolve.
 */
export function updateLocationSetIdentity(entries: readonly UpdateLocation[]): string {
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (let index = 1; index < sorted.length; index++) {
    if (sorted[index]?.path === sorted[index - 1]?.path) throw new RangeError("a location is listed more than once");
  }
  const text = sorted.reduce((accumulated, entry) => `${accumulated}${entry.path}\0${entry.kind}\n`, "rdd-update-locations-v1\n");
  return sha256Hex(text);
}
