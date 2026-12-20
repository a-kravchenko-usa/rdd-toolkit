// Story v2.1/011 (plan section 4): the vocabulary the server and the page share about image attachments: the binary frame kind, the numbers the
// page also needs, and the fixed classes of refusal. Types and constants only, so the page and the server cannot drift apart (the limits are
// the approved ones of decision D-3; the server may lower them only for a test).

const KIB = 1024;
const MIB = 1024 * KIB;

/** The page's binary frame that carries a piece of a dropped image. (Kind 1 is terminal output, 2 and 3 document content, 16 and 17 document saves.) */
export const IMAGE_FRAME_KIND = 18;

/** The bounds the user can be told about; the server holds the same values (`attachments/limits.ts` reads them from here). */
export const IMAGE_LIMITS = {
  imageBytes: 10 * MIB,
  imagesPerTerminal: 20,
  bytesPerTerminal: 100 * MIB,
  bytesPerInstance: 200 * MIB,
  chunkBytes: 256 * KIB,
} as const;

/** Why an image was not attached. No message carries a path, a stored name or content. */
export type ImageRefusal = "unsupported" | "too-large" | "limit" | "no-paste" | "storage" | "ended" | "unavailable" | "busy" | "invalid";
export const IMAGE_REFUSALS: readonly ImageRefusal[] = ["unsupported", "too-large", "limit", "no-paste", "storage", "ended", "unavailable", "busy", "invalid"];

/** Which limit was reached, for the refusal `limit`. */
export type ImageLimit = "images" | "terminal" | "instance";
export const IMAGE_LIMITS_REACHED: readonly ImageLimit[] = ["images", "terminal", "instance"];

/** The messages of the page's three text kinds, as the page serializes them (`type` first, so that the server can route by prefix). */
export type ImageClientMessage =
  | { readonly type: "image-begin"; readonly id: number; readonly session: string; readonly size: number }
  | { readonly type: "image-end"; readonly id: number }
  | { readonly type: "image-abort"; readonly id: number };

export type ImageServerMessage =
  | { readonly type: "image-ready"; readonly id: number }
  | { readonly type: "image-result"; readonly id: number; readonly outcome: "delivered" }
  | { readonly type: "image-result"; readonly id: number; readonly outcome: "refused"; readonly reason: ImageRefusal; readonly which?: ImageLimit };
