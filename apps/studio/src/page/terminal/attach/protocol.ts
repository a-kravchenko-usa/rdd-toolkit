import { IMAGE_FRAME_KIND, IMAGE_LIMITS, IMAGE_LIMITS_REACHED, IMAGE_REFUSALS } from "../../../shared/attachments.js";
import type { ImageClientMessage, ImageLimit, ImageRefusal, ImageServerMessage } from "../../../shared/attachments.js";

// Story v2.1/011 (plan 5.1; FR-003, FR-007, FR-022): what the page sends and understands about image attachments, and the words of every failure. Pure.
// The numbers are the server's own (`shared/attachments.ts` is the one place they are written), so the page cannot show a limit that the server does not hold.

export { IMAGE_FRAME_KIND, IMAGE_LIMITS };

/** Why a dropped file was not attached: a class the server answered, or one that arises in the page itself. */
export type Cause = "unsupported" | "too-large" | "limit-images" | "limit-terminal" | "limit-instance" | "no-paste" | "storage" | "ended" | "busy" | "invalid" | "lost" | "no-capability";

/**
 * The sentence of one failed file, and the short phrase used when several files of one drop failed. The first ten are the Product Owner's approved wording (the Sandbox
 * decisions of 2026-12-19); `busy` and `invalid` are classes the server has that the Sandbox did not list, worded in the same form. The short `phrase` of a cause is what follows "N is" or "N are" in the
 * notice of a drop with several failures: the Sandbox's phrases for the causes that are not about the file itself did not read after "are" ("2 are could not be stored"), so those are worded to.
 */
export const WORDS: Readonly<Record<Cause, { readonly sentence: string; readonly phrase: string }>> = {
  unsupported: { sentence: "Not attached: only PNG, JPEG, GIF and WebP images can be attached.", phrase: "not PNG, JPEG, GIF or WebP" },
  "too-large": { sentence: "Not attached: the image is larger than 10 MiB.", phrase: "larger than 10 MiB" },
  "limit-images": { sentence: "Not attached: this terminal already holds 20 images, its limit.", phrase: "over this terminal's 20-image limit" },
  "limit-terminal": { sentence: "Not attached: this terminal's images would pass 100 MiB, its limit.", phrase: "over this terminal's 100 MiB limit" },
  "limit-instance": { sentence: "Not attached: all of Studio's images would pass 200 MiB, its limit.", phrase: "over Studio's 200 MiB limit" },
  "no-paste": { sentence: "Not attached: this terminal's program is not accepting pasted input right now.", phrase: "refused because the program is not accepting pasted input" },
  storage: { sentence: "Not attached: Studio could not store the image.", phrase: "not stored" },
  ended: { sentence: "Not attached: this terminal has ended.", phrase: "refused because the terminal has ended" },
  lost: { sentence: "Not attached: the connection to Studio was lost.", phrase: "lost with the connection" },
  "no-capability": { sentence: "Not attached: this browser window cannot use terminals. Stop Studio and run rdd studio again.", phrase: "refused because this browser window cannot use terminals" },
  busy: { sentence: "Not attached: Studio is receiving other images right now. Try again in a moment.", phrase: "refused because Studio was busy with other images" },
  invalid: { sentence: "Not attached: the image could not be read completely.", phrase: "not read completely" },
};

/** The cause the page shows for a refusal of the server. */
export function causeOf(reason: ImageRefusal, which?: ImageLimit): Cause {
  switch (reason) {
    case "limit":
      return which === "terminal" ? "limit-terminal" : which === "instance" ? "limit-instance" : "limit-images";
    case "unavailable":
      return "ended";
    default:
      return reason;
  }
}

/** The one notice of a drop: the sentence of a single failure, or the count with each cause once. Success has no words at all (FR-007). */
export function noticeOf(failures: readonly Cause[], total: number): string | undefined {
  if (failures.length === 0) return undefined;
  if (failures.length === 1 && total === 1) return WORDS[failures[0] as Cause].sentence;
  const counts = new Map<Cause, number>();
  for (const cause of failures) counts.set(cause, (counts.get(cause) ?? 0) + 1);
  const parts = [...counts].map(([cause, n]) => `${String(n)} ${n === 1 ? "is" : "are"} ${WORDS[cause].phrase}`);
  return `Not attached: ${String(failures.length)} of ${String(total)} files. ${parts.join("; ")}.`;
}

// What the page sends -------------------------------------------------------------------------------------------------------------------

export const encodeBegin = (id: number, session: string, size: number): string => JSON.stringify({ type: "image-begin", id, session, size } satisfies ImageClientMessage);
export const encodeEnd = (id: number): string => JSON.stringify({ type: "image-end", id } satisfies ImageClientMessage);
export const encodeAbort = (id: number): string => JSON.stringify({ type: "image-abort", id } satisfies ImageClientMessage);

/** A chunk frame: the kind byte, the header's length (4 bytes, big-endian), the JSON header `{id, seq}`, then the bytes. */
export function encodeChunk(id: number, seq: number, body: Uint8Array): Uint8Array {
  const header = new TextEncoder().encode(JSON.stringify({ id, seq }));
  const frame = new Uint8Array(5 + header.length + body.length);
  frame[0] = IMAGE_FRAME_KIND;
  new DataView(frame.buffer).setUint32(1, header.length);
  frame.set(header, 5);
  frame.set(body, 5 + header.length);
  return frame;
}

// What the page understands ---------------------------------------------------------------------------------------------------------------

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 1;

/** The server's two image messages in their exact shape; undefined for anything else. */
export function parseImageServerMessage(value: unknown): ImageServerMessage | undefined {
  if (!isRecord(value)) return undefined;
  const { type, id } = value;
  if (!isId(id)) return undefined;
  if (type === "image-ready") return { type, id };
  if (type !== "image-result") return undefined;
  if (value["outcome"] === "delivered") return { type, id, outcome: "delivered" };
  const { reason, which } = value;
  if (value["outcome"] !== "refused" || typeof reason !== "string" || !(IMAGE_REFUSALS as readonly string[]).includes(reason)) return undefined;
  if (which === undefined) return { type, id, outcome: "refused", reason: reason as ImageRefusal };
  if (typeof which !== "string" || !(IMAGE_LIMITS_REACHED as readonly string[]).includes(which)) return undefined;
  return { type, id, outcome: "refused", reason: reason as ImageRefusal, which: which as ImageLimit };
}
