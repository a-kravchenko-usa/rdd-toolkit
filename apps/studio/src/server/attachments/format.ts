// Story v2.1/011 (plan 2.3, FR-004): which image formats are taken, judged from the first bytes only. The name and the declared type of a
// dropped file are never an input. Pure.

export type ImageFormat = "png" | "jpeg" | "gif" | "webp";

/** The bytes that decide the format; a first chunk shorter than this cannot be judged unless it is the whole file. */
export const SNIFF_BYTES = 12;

const EXTENSIONS: Readonly<Record<ImageFormat, string>> = { png: "png", jpeg: "jpg", gif: "gif", webp: "webp" };

const startsWith = (bytes: Uint8Array, signature: readonly number[], at = 0): boolean => signature.every((byte, index) => bytes[at + index] === byte);
const ascii = (text: string): number[] => [...text].map((character) => character.charCodeAt(0));

/** The format of an image whose first bytes are `bytes`, or undefined when they are not those of PNG, JPEG, GIF or WebP. */
export function sniff(bytes: Uint8Array): ImageFormat | undefined {
  if (bytes.length >= 8 && startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (bytes.length >= 3 && startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (bytes.length >= 6 && (startsWith(bytes, ascii("GIF87a")) || startsWith(bytes, ascii("GIF89a")))) return "gif";
  if (bytes.length >= 12 && startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return "webp";
  return undefined;
}

export const extensionOf = (format: ImageFormat): string => EXTENSIONS[format];
