import { OBSERVED_AREAS } from "../observation/areas.js";
import type { DocumentLimits } from "./limits.js";

// Story v2/005, plan §2.2, FR-004: the validation of a wire path. NOTHING is decoded on the server (the page decodes a link target once, FR-032): the
// server accepts only normalized, project-relative paths and refuses every other form identically, as *outside the project or not reachable*.

import type { DocumentKind } from "../../shared/documents.js";
export type { DocumentKind };

/** The one declaration of the Knowledge area's name used here: the observed area (still declared once, in `observation/areas.ts`). */
const KNOWLEDGE: string | undefined = OBSERVED_AREAS[0];

/** A C0 or C1 control character, or a backslash (FR-004): never part of a project-relative path as the page sends it. */
function hasControlOrBackslash(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f) || code === 0x5c) return true;
  }
  return false;
}
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** The segments of a valid wire path, or `undefined` when it is empty, absolute, too long, or holds NUL, a control character, a backslash, an empty, `.` or `..` segment or a lone surrogate. */
export function validateWirePath(value: unknown, limits: Pick<DocumentLimits, "maxPathBytes" | "maxSegmentBytes">): string[] | undefined {
  if (typeof value !== "string" || value === "" || value.startsWith("/")) return undefined;
  if (LONE_SURROGATE.test(value) || hasControlOrBackslash(value)) return undefined;
  if (Buffer.byteLength(value, "utf8") > limits.maxPathBytes) return undefined;
  const segments = value.split("/");
  for (const segment of segments) {
    if (segment === "" || segment === "." || segment === "..") return undefined;
    if (Buffer.byteLength(segment, "utf8") > limits.maxSegmentBytes) return undefined;
  }
  return segments;
}

/** FR-001: a regular `.md` file inside `knowledge/` is a Knowledge document; any other file inside it is a read-only Knowledge file; anything else is a linked project file. */
export function kindOf(segments: readonly string[]): DocumentKind {
  if (segments[0] !== KNOWLEDGE || segments.length < 2) return "linked-file";
  return (segments[segments.length - 1] ?? "").endsWith(".md") ? "knowledge-document" : "knowledge-file";
}
