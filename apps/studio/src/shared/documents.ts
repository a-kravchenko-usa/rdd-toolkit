import type { Language } from "@rdd-toolkit/core";
import type { RasterFormat } from "./image-format.js";

// Story v2/005 (plan §4): the vocabulary the server and the page share about documents: the fixed classes of reason, the kinds, the shape of a content header
// and the binary frame kinds. Types and constants only; no behavior, so the page and the server cannot drift apart.

/** The fixed classes of reason (FR-002) and the two states of the instance: every refusal is one of these and names nothing else. */
export type RefusalReason = "not-found" | "outside" | "symbolic" | "protected" | "too-large" | "not-text" | "not-regular" | "unreadable" | "busy" | "stopping";

/** The three kinds of document (FR-001). */
export type DocumentKind = "knowledge-document" | "knowledge-file" | "linked-file";

export type LineEnding = "lf" | "crlf" | "none";

export type ReadOnlyReason = "released-version" | "knowledge-file" | "linked-file" | "permission" | "links" | "owner" | "line-endings";

/** Why a save or a recreation did not happen (FR-021): plain classes the page words; none names a path, a size or anything outside the project. */
export type CannotSaveReason =
  /** The document stands beneath a version recorded `Released` (Story v2/011, FR-019): nothing was written. */
  | "released-version"
  | "not-allowed"
  | "text-changed-form"
  | "folder-changed"
  | "busy"
  | "exists"
  | "stopping"
  | "permission"
  | "no-space"
  | "folder-missing"
  | "not-atomic"
  | "io";

/** What the page needs to know about a document it was given (the JSON header of the `doc-content` frame; the exact bytes follow it). */
export interface ContentHeader {
  readonly id: number;
  readonly path: string;
  readonly kind: DocumentKind;
  /** SHA-256 of the exact bytes, 64 lowercase hexadecimal characters (FR-023). */
  readonly version: string;
  readonly editable: boolean;
  readonly readOnly?: ReadOnlyReason;
  readonly lineEnding: LineEnding;
  readonly bom: boolean;
  readonly language: Language;
  readonly size: number;
}

/** Binary frame kinds. Server to page: 2 `doc-content`, 3 `doc-conflict`, 5 `doc-image`. Page to server: 16 `doc-save`, 17 `doc-recreate`. (Kind 1 is terminal output.) */
export const FRAME_KIND = { content: 2, conflict: 3, image: 5, save: 16, recreate: 17 } as const;

/** The formats of the images Preview shows (Story v2.4/005, FR-004), as the server judged them from the bytes. */
export type ImageFormat = RasterFormat | "svg";

export const IMAGE_FORMATS: readonly ImageFormat[] = ["png", "jpeg", "gif", "webp", "svg"];

/** Why a project image was not sent: a class of reason a document has, or content that is none of the formats. */
export type ImageRefusal = RefusalReason | "unsupported-format";

/** The JSON header of a `doc-image` frame; the exact bytes of the file follow it. */
export interface ImageHeader {
  readonly id: number;
  readonly format: ImageFormat;
  readonly size: number;
}

/** One link's outcome as the server decided it (FR-033). Never says anything about a location outside the project. */
export type LinkOutcome = { readonly state: "opens"; readonly kind: DocumentKind } | { readonly state: "not-found" } | { readonly state: "blocked"; readonly reason: RefusalReason };

/** The most targets the page may ask about in one rendering, and the bounds of the cross-document anchor check (NFR-3). */
export const LINK_TARGETS_MAX = 1_000;
export const ANCHOR_DOCUMENTS_MAX = 16;
export const ANCHOR_BYTES_MAX = 4 * 1024 * 1024;
