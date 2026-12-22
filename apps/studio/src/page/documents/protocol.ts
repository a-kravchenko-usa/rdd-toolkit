import { FRAME_KIND, IMAGE_FORMATS } from "../../shared/documents.js";
import type { CannotSaveReason, ContentHeader, ImageFormat, ImageRefusal, LinkOutcome, ReadOnlyReason, RefusalReason } from "../../shared/documents.js";

// Story v2/005, plan §2.3, §4 (PD-3, FR-047): the page's side of the document protocol on the live channel. Pure: it encodes what the page sends and decodes
// and validates what it receives, and holds the fixed words of each refusal (FR-002). Nothing here touches the network.

export type { CannotSaveReason, ContentHeader, LinkOutcome, ReadOnlyReason, RefusalReason };

/** One fixed sentence per class of reason (FR-002); none names a location outside the project or depends on whether anything exists there (BR-8). */
export const REFUSAL_WORDS: Readonly<Record<RefusalReason, string>> = {
  "not-found": "This file was not found.",
  outside: "This is outside the project or cannot be reached.",
  symbolic: "This path goes through a symbolic link, which Studio does not follow.",
  protected: "This file is protected: Studio does not show files of this kind.",
  "too-large": "This file is too large to show.",
  "not-text": "This file is not text.",
  "not-regular": "This is not a regular file.",
  unreadable: "This file cannot be read.",
  busy: "Studio is busy. Try again in a moment.",
  stopping: "Studio is stopping.",
};

export const CANNOT_SAVE_WORDS: Readonly<Record<CannotSaveReason, string>> = {
  "not-allowed": "This text cannot be saved to this document.",
  "text-changed-form": "The line endings or byte-order mark of the text differ from the file, so it was not saved.",
  "folder-changed": "The folder was replaced while saving, so nothing was written.",
  "released-version": "Its version is recorded Released, so nothing was written.",
  busy: "Studio is busy; saving will be retried.",
  exists: "Something already exists at this path, so nothing was created.",
  stopping: "Studio is stopping.",
  permission: "You do not have permission to write this file.",
  "no-space": "There is no space left on the disk.",
  "folder-missing": "The folder of this document is no longer there.",
  "not-atomic": "The file could not be replaced safely (for example across disks), so it was not saved.",
  io: "The disk reported an error.",
};

export const READ_ONLY_WORDS: Readonly<Record<ReadOnlyReason, string>> = {
  "released-version": "Studio does not change released history; a terminal or another editor can.",
  "knowledge-file": "A Knowledge file that is not Markdown is shown but never edited.",
  "linked-file": "A file outside Knowledge is shown read-only.",
  permission: "The file is not writable (its permissions forbid it), so Studio does not replace it.",
  links: "The file has more than one hard link, so replacing it would separate its names.",
  owner: "The file belongs to another user, so a replacement would not.",
  "line-endings": "The file mixes line endings, so it cannot be edited without changing bytes you did not touch.",
};

/** The fixed words of the instance being gone or the capability lost (FR-019, FR-047). */
export const STOPPED_WORDS = "Studio has stopped. Your unsaved text stays on this page; copy it before you close the tab.";
export const RESTART_WORDS = "Documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here. Your unsaved text stays on this page.";

// ---- what the page sends

export const encodeOpen = (id: number, path: string): string => JSON.stringify({ type: "doc-open", id, path });
export const encodeCheck = (id: number, path: string): string => JSON.stringify({ type: "doc-check", id, path });
export const encodeImage = (id: number, path: string): string => JSON.stringify({ type: "doc-image", id, path });
export const encodeLinks = (id: number, from: string, targets: readonly string[]): string => JSON.stringify({ type: "doc-links", id, from, targets });
export const encodeTheme = (id: number, theme: string): string => JSON.stringify({ type: "settings-theme", id, theme });

function frame(kind: number, header: unknown, body: Uint8Array): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(header));
  const out = new Uint8Array(5 + json.length + body.length);
  out[0] = kind;
  new DataView(out.buffer).setUint32(1, json.length);
  out.set(json, 5);
  out.set(body, 5 + json.length);
  return out;
}

export const encodeSave = (id: number, path: string, base: string, body: Uint8Array): Uint8Array => frame(FRAME_KIND.save, { id, path, base }, body);
export const encodeRecreate = (id: number, path: string, body: Uint8Array): Uint8Array => frame(FRAME_KIND.recreate, { id, path }, body);

// ---- what the page receives

export type DocumentFrame =
  | { readonly kind: "content"; readonly header: ContentHeader; readonly bytes: Uint8Array }
  | { readonly kind: "conflict"; readonly id: number; readonly version: string; readonly bytes: Uint8Array }
  | { readonly kind: "image"; readonly id: number; readonly format: ImageFormat; readonly bytes: Uint8Array };

const SHA256 = /^[0-9a-f]{64}$/;
const REASONS: ReadonlySet<string> = new Set(Object.keys(REFUSAL_WORDS));
const CANNOT: ReadonlySet<string> = new Set(Object.keys(CANNOT_SAVE_WORDS));
const IMAGE_REASONS: ReadonlySet<string> = new Set([...Object.keys(REFUSAL_WORDS), "unsupported-format"]);
const FORMATS: ReadonlySet<string> = new Set(IMAGE_FORMATS);

/** Decodes a binary document frame (kinds 2, 3 and 5); `undefined` for anything else or anything malformed. Terminal output (kind 1) is not this module's. */
export function decodeDocumentFrame(data: ArrayBuffer | Uint8Array): DocumentFrame | undefined {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (bytes.length < 5 || (bytes[0] !== FRAME_KIND.content && bytes[0] !== FRAME_KIND.conflict && bytes[0] !== FRAME_KIND.image)) return undefined;
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(1);
  if (5 + length > bytes.length) return undefined;
  let header: unknown;
  try {
    header = JSON.parse(new TextDecoder().decode(bytes.subarray(5, 5 + length)));
  } catch {
    return undefined;
  }
  if (typeof header !== "object" || header === null) return undefined;
  const record = header as Record<string, unknown>;
  const body = bytes.subarray(5 + length);
  if (bytes[0] === FRAME_KIND.image) {
    // a frame that does not hold the whole file is not an image
    return typeof record["id"] === "number" && typeof record["format"] === "string" && FORMATS.has(record["format"]) && record["size"] === body.length ? { kind: "image", id: record["id"], format: record["format"] as ImageFormat, bytes: body } : undefined;
  }
  if (bytes[0] === FRAME_KIND.conflict) {
    return typeof record["id"] === "number" && typeof record["version"] === "string" && SHA256.test(record["version"]) ? { kind: "conflict", id: record["id"], version: record["version"], bytes: body } : undefined;
  }
  const valid =
    typeof record["id"] === "number" &&
    typeof record["path"] === "string" &&
    typeof record["version"] === "string" &&
    SHA256.test(record["version"]) &&
    typeof record["editable"] === "boolean" &&
    typeof record["bom"] === "boolean" &&
    typeof record["size"] === "number" &&
    (record["lineEnding"] === "lf" || record["lineEnding"] === "crlf" || record["lineEnding"] === "none") &&
    (record["kind"] === "knowledge-document" || record["kind"] === "knowledge-file" || record["kind"] === "linked-file") &&
    typeof record["language"] === "string";
  return valid ? { kind: "content", header: record as unknown as ContentHeader, bytes: body } : undefined;
}

export type DocumentReply =
  | { readonly type: "doc-refused"; readonly id: number; readonly reason: RefusalReason }
  | { readonly type: "doc-image-refused"; readonly id: number; readonly reason: ImageRefusal }
  | { readonly type: "doc-version"; readonly id: number; readonly version: string }
  | { readonly type: "doc-saved"; readonly id: number; readonly version: string }
  | { readonly type: "doc-written-unconfirmed"; readonly id: number; readonly version: string; readonly reason: CannotSaveReason }
  | { readonly type: "doc-unavailable"; readonly id: number; readonly reason: RefusalReason }
  | { readonly type: "doc-cannot-save"; readonly id: number; readonly reason: CannotSaveReason }
  | { readonly type: "doc-read-only"; readonly id: number; readonly reason: "permission" | "links" | "owner" }
  | { readonly type: "doc-link-outcomes"; readonly id: number; readonly outcomes: readonly LinkOutcome[] }
  | { readonly type: "settings-result"; readonly id: number; readonly remembered: boolean; readonly reason?: "invalid" | "cannot-write" };

/** The message types the page accepts as document replies. */
export const REPLY_TYPES: ReadonlySet<string> = new Set(["doc-refused", "doc-image-refused", "doc-version", "doc-saved", "doc-written-unconfirmed", "doc-unavailable", "doc-cannot-save", "doc-read-only", "doc-link-outcomes", "settings-result"]);

/** Validates one decoded text message from the server; `undefined` when it is not a well-formed document reply. */
export function parseDocumentReply(value: unknown): DocumentReply | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const r = value as Record<string, unknown>;
  const id = r["id"];
  if (typeof id !== "number" || typeof r["type"] !== "string" || !REPLY_TYPES.has(r["type"])) return undefined;
  const reason = r["reason"];
  const version = r["version"];
  switch (r["type"]) {
    case "doc-image-refused":
      return typeof reason === "string" && IMAGE_REASONS.has(reason) ? { type: "doc-image-refused", id, reason: reason as ImageRefusal } : undefined;
    case "doc-refused":
    case "doc-unavailable":
      return typeof reason === "string" && REASONS.has(reason) ? ({ type: r["type"], id, reason } as DocumentReply) : undefined;
    case "doc-version":
    case "doc-saved":
      return typeof version === "string" && SHA256.test(version) ? ({ type: r["type"], id, version } as DocumentReply) : undefined;
    case "doc-written-unconfirmed":
      return typeof version === "string" && SHA256.test(version) && typeof reason === "string" && CANNOT.has(reason) ? { type: "doc-written-unconfirmed", id, version, reason: reason as CannotSaveReason } : undefined;
    case "doc-cannot-save":
      return typeof reason === "string" && CANNOT.has(reason) ? { type: "doc-cannot-save", id, reason: reason as CannotSaveReason } : undefined;
    case "doc-read-only":
      return reason === "permission" || reason === "links" || reason === "owner" ? { type: "doc-read-only", id, reason } : undefined;
    case "doc-link-outcomes": {
      const outcomes: unknown = r["outcomes"];
      if (!Array.isArray(outcomes)) return undefined;
      const valid = outcomes.every((entry: unknown) => {
        const o = entry as { state?: unknown; kind?: unknown; reason?: unknown } | null;
        if (typeof o !== "object" || o === null) return false;
        if (o.state === "not-found") return true;
        if (o.state === "opens") return o.kind === "knowledge-document" || o.kind === "knowledge-file" || o.kind === "linked-file";
        return o.state === "blocked" && typeof o.reason === "string" && REASONS.has(o.reason);
      });
      return valid ? { type: "doc-link-outcomes", id, outcomes: outcomes as LinkOutcome[] } : undefined;
    }
    case "settings-result":
      return typeof r["remembered"] === "boolean" ? { type: "settings-result", id, remembered: r["remembered"], ...(r["reason"] === "invalid" || r["reason"] === "cannot-write" ? { reason: r["reason"] } : {}) } : undefined;
    default:
      return undefined;
  }
}

export { FRAME_KIND };
