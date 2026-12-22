import type { RasterFormat } from "../../shared/image-format.js";

// Story v2.1/011 (plan 2.3, FR-004): which image formats are taken as attachments, judged from the first bytes only (`shared/image-format.ts`, which the
// Preview's images use too). Pure.

export { SNIFF_BYTES, sniff } from "../../shared/image-format.js";
export type ImageFormat = RasterFormat;

const EXTENSIONS: Readonly<Record<ImageFormat, string>> = { png: "png", jpeg: "jpg", gif: "gif", webp: "webp" };

export const extensionOf = (format: ImageFormat): string => EXTENSIONS[format];
