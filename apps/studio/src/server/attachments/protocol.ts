import { IMAGE_FRAME_KIND, IMAGE_LIMITS_REACHED, IMAGE_REFUSALS } from "../../shared/attachments.js";
import type { ImageClientMessage, ImageLimit, ImageRefusal, ImageServerMessage } from "../../shared/attachments.js";

// Story v2.1/011 (plan section 4; FR-022, NFR-3): the messages of image attachments on the authenticated channel, and the strict validation of
// everything the page may send. A message is accepted only with a known type, exactly the keys of its shape and valid values; anything else is
// refused, and a refusal closes that connection (the connection decides). No message carries a path, a stored name or content.

export { IMAGE_FRAME_KIND };

/** The prefix by which a text message belongs to image attachments (the page serializes `type` first). */
export const IMAGE_MESSAGE_PREFIX = /^\{"type":"image-/;

const SESSION_ID = /^[0-9a-f]{32}$/;
/** A transfer's number, chosen by the page for each connection. */
const MAX_ID = 2 ** 31 - 1;
/** The longest header of a chunk frame: `{"id":2147483647,"seq":99999999999}` is 39 bytes. */
const MAX_HEADER_BYTES = 64;
/** The largest declared size that is a valid message; whether it is allowed is the store's decision. */
const MAX_DECLARED_BYTES = 2 ** 40;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isWhole = (value: unknown, max: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max;
const hasKeys = (value: Record<string, unknown>, keys: readonly string[]): boolean => {
  const present = Object.keys(value);
  return present.length === keys.length && keys.every((key) => present.includes(key));
};

/** Validates one text message of the page; undefined when it is not exactly one of the three. */
export function parseImageMessage(text: string): ImageClientMessage | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!isRecord(value)) return undefined;
  const { type, id } = value;
  if (!isWhole(id, MAX_ID) || id < 1) return undefined;
  if (type === "image-begin") {
    const { session, size } = value;
    if (!hasKeys(value, ["type", "id", "session", "size"]) || typeof session !== "string" || !SESSION_ID.test(session) || !isWhole(size, MAX_DECLARED_BYTES)) return undefined;
    return { type, id, session, size };
  }
  if (type === "image-end" || type === "image-abort") return hasKeys(value, ["type", "id"]) ? { type, id } : undefined;
  return undefined;
}

export interface ImageChunk {
  readonly id: number;
  readonly seq: number;
  readonly body: Buffer;
}

/** A chunk frame: the kind byte, the header's length (4 bytes, big-endian), the JSON header `{id, seq}`, then the bytes. Undefined when it is not exactly that. */
export function parseImageFrame(data: Buffer, chunkBytes: number): ImageChunk | undefined {
  if (data.length < 5 || data[0] !== IMAGE_FRAME_KIND) return undefined;
  const length = data.readUInt32BE(1);
  if (length > MAX_HEADER_BYTES || 5 + length > data.length) return undefined;
  let header: unknown;
  try {
    header = JSON.parse(data.subarray(5, 5 + length).toString("utf8"));
  } catch {
    return undefined;
  }
  if (!isRecord(header) || !hasKeys(header, ["id", "seq"])) return undefined;
  const { id, seq } = header;
  const body = data.subarray(5 + length);
  if (!isWhole(id, MAX_ID) || id < 1 || !isWhole(seq, MAX_ID) || body.length > chunkBytes) return undefined;
  return { id, seq, body };
}

export const encodeReady = (id: number): string => JSON.stringify({ type: "image-ready", id } satisfies ImageServerMessage);
export const encodeDelivered = (id: number): string => JSON.stringify({ type: "image-result", id, outcome: "delivered" } satisfies ImageServerMessage);
export function encodeRefused(id: number, reason: ImageRefusal, which?: ImageLimit): string {
  return JSON.stringify(which === undefined ? ({ type: "image-result", id, outcome: "refused", reason } satisfies ImageServerMessage) : ({ type: "image-result", id, outcome: "refused", reason, which } satisfies ImageServerMessage));
}

export { IMAGE_LIMITS_REACHED, IMAGE_REFUSALS };
