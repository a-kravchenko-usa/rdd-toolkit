import { FRAME_KIND } from "../../shared/documents.js";
import { LINK_TARGETS_MAX } from "../../shared/documents.js";
import type { CannotSaveReason, ContentHeader, ImageFormat, ImageRefusal, LinkOutcome, ReadOnlyReason, RefusalReason } from "../../shared/documents.js";
import { isTheme } from "../../shared/theme.js";
import type { Theme } from "../../shared/theme.js";

export { FRAME_KIND };
export type { CannotSaveReason, ContentHeader, ImageFormat, ImageRefusal, LinkOutcome, ReadOnlyReason, RefusalReason };

// Story v2/005, plan §4 (PD-3, FR-039, FR-047): the messages of the document surface on the capability-authenticated channel. There is NO HTTP route.
// Page to server: JSON text (`type` FIRST, so that the connection can route a message by its prefix without parsing it twice) and, for a save or a
// recreation, a binary frame carrying the exact bytes. Server to page: JSON text and binary frames (a kind byte first; terminal output is kind 1).
// A message is accepted only with a known type, exactly the keys of its shape, valid values and a bounded size; anything else closes THAT connection.
// The vocabulary (reasons, kinds, the content header, the frame kinds) is shared with the page in `shared/documents.ts`.

/** The prefix by which a text message belongs to the document surface (the page serializes `type` first). */
export const DOCUMENT_MESSAGE_PREFIX = /^\{"type":"(?:doc-|settings-)/;

export type DocumentRequest =
  | { readonly type: "doc-open"; readonly id: number; readonly path: unknown }
  | { readonly type: "doc-check"; readonly id: number; readonly path: unknown }
  /** One image of a Preview (Story v2.4/005): the path is validated exactly as that of `doc-open`. */
  | { readonly type: "doc-image"; readonly id: number; readonly path: unknown }
  /** The link check of one rendering (FR-033): up to 1,000 normalized project paths. `from` is the document being rendered. */
  | { readonly type: "doc-links"; readonly id: number; readonly from: unknown; readonly targets: readonly unknown[] }
  /** The user's choice of theme (FR-036): one of three words; the only setting. */
  | { readonly type: "settings-theme"; readonly id: number; readonly theme: Theme };

export type DocumentReply =
  | { readonly type: "doc-refused"; readonly id: number; readonly reason: RefusalReason }
  | { readonly type: "doc-image-refused"; readonly id: number; readonly reason: ImageRefusal }
  | { readonly type: "doc-version"; readonly id: number; readonly version: string }
  | { readonly type: "doc-saved"; readonly id: number; readonly version: string }
  /** SG-3: the disk holds the new text (`version`); that it is stored could not be confirmed. Never reported as an untouched document. */
  | { readonly type: "doc-written-unconfirmed"; readonly id: number; readonly version: string; readonly reason: CannotSaveReason }
  | { readonly type: "doc-unavailable"; readonly id: number; readonly reason: RefusalReason }
  | { readonly type: "doc-cannot-save"; readonly id: number; readonly reason: CannotSaveReason }
  | { readonly type: "doc-read-only"; readonly id: number; readonly reason: "permission" | "links" | "owner" }
  | { readonly type: "doc-link-outcomes"; readonly id: number; readonly outcomes: readonly LinkOutcome[] }
  | { readonly type: "settings-result"; readonly id: number; readonly remembered: boolean; readonly reason?: "invalid" | "cannot-write" };

/** The header of a `doc-save` frame (the exact text follows it) and of a `doc-recreate` frame. */
export interface SaveRequest {
  readonly kind: "save" | "recreate";
  readonly id: number;
  readonly path: unknown;
  /** The version (SHA-256) the page last loaded or saved; absent for a recreation. */
  readonly base: string | undefined;
  readonly body: Buffer;
}

const SHA256 = /^[0-9a-f]{64}$/;

/** Validates a decoded `doc-save` or `doc-recreate` frame: exactly its keys, a valid id, a version of 64 hexadecimal characters for a save. */
export function parseSaveFrame(frame: DecodedFrame): SaveRequest | undefined {
  if (frame.kind !== FRAME_KIND.save && frame.kind !== FRAME_KIND.recreate) return undefined;
  const header = frame.header;
  if (typeof header !== "object" || header === null || Array.isArray(header)) return undefined;
  const record = header as Record<string, unknown>;
  const save = frame.kind === FRAME_KIND.save;
  const keys = save ? ["id", "path", "base"] : ["id", "path"];
  const actual = Object.keys(record);
  if (actual.length !== keys.length || !keys.every((key) => Object.hasOwn(record, key))) return undefined;
  const id = record["id"];
  if (typeof id !== "number" || !Number.isInteger(id) || id < 0 || id > MAX_ID) return undefined;
  const base = record["base"];
  if (save && (typeof base !== "string" || !SHA256.test(base))) return undefined;
  return { kind: save ? "save" : "recreate", id, path: record["path"], base: save ? (base as string) : undefined, body: frame.body };
}

const REQUEST_KEYS: Readonly<Record<DocumentRequest["type"], readonly string[]>> = { "doc-open": ["id", "path"], "doc-check": ["id", "path"], "doc-image": ["id", "path"], "doc-links": ["id", "from", "targets"], "settings-theme": ["id", "theme"] };
const MAX_ID = 2 ** 31 - 1;

/** Parses one document request; `undefined` when anything about it is not valid. The path is validated separately (its refusal is an answer, not a closed connection). */
export function parseDocumentRequest(text: string): DocumentRequest | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const type = record["type"];
  if (typeof type !== "string" || !Object.hasOwn(REQUEST_KEYS, type)) return undefined;
  const keys = REQUEST_KEYS[type as DocumentRequest["type"]];
  const actual = Object.keys(record).filter((key) => key !== "type");
  if (actual.length !== keys.length || !keys.every((key) => Object.hasOwn(record, key))) return undefined;
  const id = record["id"];
  if (typeof id !== "number" || !Number.isInteger(id) || id < 0 || id > MAX_ID) return undefined;
  if (type === "settings-theme") return isTheme(record["theme"]) ? { type: "settings-theme", id, theme: record["theme"] } : undefined;
  if (type === "doc-links") {
    const targets = record["targets"];
    if (!Array.isArray(targets) || targets.length > LINK_TARGETS_MAX) return undefined;
    return { type: "doc-links", id, from: record["from"], targets };
  }
  return { type: type as "doc-open" | "doc-check" | "doc-image", id, path: record["path"] };
}

export const encodeReply = (reply: DocumentReply): string => JSON.stringify(reply);

/** A binary frame: the kind byte, the header's length (4 bytes, big-endian), the JSON header, then the body. */
export function encodeFrame(kind: number, header: unknown, body: Uint8Array): Buffer {
  const json = Buffer.from(JSON.stringify(header), "utf8");
  const prefix = Buffer.alloc(5);
  prefix[0] = kind;
  prefix.writeUInt32BE(json.length, 1);
  return Buffer.concat([prefix, json, body]);
}

export interface DecodedFrame {
  readonly kind: number;
  readonly header: unknown;
  readonly body: Buffer;
}

/** The inverse of {@link encodeFrame}; `undefined` when the frame is too short, its header is longer than the bound or is not JSON. */
export function decodeFrame(data: Buffer, maxHeaderBytes: number): DecodedFrame | undefined {
  if (data.length < 5) return undefined;
  const length = data.readUInt32BE(1);
  if (length > maxHeaderBytes || 5 + length > data.length) return undefined;
  try {
    return { kind: data[0] ?? 0, header: JSON.parse(data.subarray(5, 5 + length).toString("utf8")) as unknown, body: data.subarray(5 + length) };
  } catch {
    return undefined;
  }
}
