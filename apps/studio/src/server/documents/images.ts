import { crc32 } from "node:zlib";
import type { ImageFormat } from "../../shared/documents.js";
import { sniff } from "../../shared/image-format.js";

// Story v2.4/005, plan §3.2 (FR-004; spec section 10, PC-2): whether the bytes of a file have the complete structure of one of the five image formats the
// Preview shows. The file's content decides, never its name. These are STRUCTURAL checks: picture data is never decoded, so they do not detect every
// corruption; a file that passes is shown as the browser draws it. They exist because a browser reports a truncated raster image as loaded. Pure, and
// linear in the size of the file.

export type ImageCheck = { readonly ok: true; readonly format: ImageFormat } | { readonly ok: false; readonly reason: "unsupported-format" | "too-large" };

/** The size in pixels of a complete raster image, or `undefined` when its structure is not complete. */
type Size = { readonly pixels: number } | undefined;

const be16 = (b: Uint8Array, at: number): number => ((b[at] ?? 0) << 8) | (b[at + 1] ?? 0);
const le16 = (b: Uint8Array, at: number): number => (b[at] ?? 0) | ((b[at + 1] ?? 0) << 8);
const le24 = (b: Uint8Array, at: number): number => le16(b, at) | ((b[at + 2] ?? 0) << 16);
const be32 = (b: Uint8Array, at: number): number => be16(b, at) * 0x10000 + be16(b, at + 2);
const le32 = (b: Uint8Array, at: number): number => le16(b, at) + le16(b, at + 2) * 0x10000;
const word = (b: Uint8Array, at: number): string => String.fromCharCode(b[at] ?? 0, b[at + 1] ?? 0, b[at + 2] ?? 0, b[at + 3] ?? 0);

/** Every chunk's length and checksum, `IHDR` first, `IDAT` present and `IEND` reached. Bytes after `IEND` are allowed. */
function png(b: Uint8Array): Size {
  let at = 8;
  let pixels = 0;
  let data = false;
  for (let first = true; ; first = false) {
    if (at + 12 > b.length) return undefined;
    const length = be32(b, at);
    if (length > b.length - at - 12) return undefined;
    const type = word(b, at + 4);
    if (crc32(b.subarray(at + 4, at + 8 + length)) !== be32(b, at + 8 + length)) return undefined;
    if (first) {
      if (type !== "IHDR" || length !== 13) return undefined;
      pixels = be32(b, at + 8) * be32(b, at + 12);
      if (pixels === 0) return undefined;
    }
    if (type === "IDAT") data = true;
    if (type === "IEND") return data ? { pixels } : undefined;
    at += 12 + length;
  }
}

/** A frame header: the markers C0 to CF, but the three that are tables or reserved. */
const isFrameMarker = (marker: number): boolean => marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

/** Segments well formed up to the image data, a frame header that gives the size, and an end marker after the data. */
function jpeg(b: Uint8Array): Size {
  let at = 2;
  let pixels = 0;
  for (;;) {
    if (b[at] !== 0xff) return undefined;
    while (b[at] === 0xff) at++;
    const marker = b[at++];
    if (marker === undefined || marker === 0x00 || marker === 0xd8 || marker === 0xd9) return undefined;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = be16(b, at);
    if (length < 2 || at + length > b.length) return undefined;
    if (isFrameMarker(marker)) {
      if (length < 8) return undefined;
      pixels = be16(b, at + 3) * be16(b, at + 5);
      if (pixels === 0) return undefined;
    }
    at += length;
    if (marker === 0xda) break;
  }
  if (pixels === 0) return undefined;
  // inside coded data an FF is followed by 00 or a restart marker, so this pair is the end marker
  for (let end = b.indexOf(0xff, at); end >= 0 && end + 1 < b.length; end = b.indexOf(0xff, end + 1)) if (b[end + 1] === 0xd9) return { pixels };
  return undefined;
}

/** The sub-blocks that begin at `at`, each a length and its bytes, up to the empty one; the offset after it, or `undefined`. */
function subBlocks(b: Uint8Array, at: number): number | undefined {
  for (;;) {
    const length = b[at];
    if (length === undefined) return undefined;
    at += 1 + length;
    if (length === 0) return at;
  }
}

const colourTable = (packed: number): number => ((packed & 0x80) === 0 ? 0 : 3 * 2 ** ((packed & 0x07) + 1));

/** The screen, then extensions and at least one image, all complete, up to the trailer. */
function gif(b: Uint8Array): Size {
  if (b.length < 13) return undefined;
  const screen = le16(b, 6) * le16(b, 8);
  let largest = 0;
  let at: number | undefined = 13 + colourTable(b[10] ?? 0);
  while (at !== undefined && at < b.length) {
    const block = b[at];
    if (block === 0x3b) return largest === 0 ? undefined : { pixels: Math.max(screen, largest) };
    if (block === 0x21) at = subBlocks(b, at + 2);
    else if (block === 0x2c) {
      if (at + 10 > b.length) return undefined;
      largest = Math.max(largest, le16(b, at + 5) * le16(b, at + 7));
      // the descriptor, its own colour table, the code size, then the data
      at = subBlocks(b, at + 10 + colourTable(b[at + 9] ?? 0) + 1);
    } else return undefined;
  }
  return undefined;
}

/** The RIFF size fits the file, every chunk in it is complete, and there is an image chunk with a readable header. */
function webp(b: Uint8Array): Size {
  const end = 8 + le32(b, 4);
  if (end > b.length) return undefined;
  let canvas = 0;
  let image = 0;
  for (let at = 12; at < end; ) {
    if (at + 8 > end) return undefined;
    const type = word(b, at);
    const length = le32(b, at + 4);
    const data = at + 8;
    if (length > end - data) return undefined;
    if (type === "VP8X") {
      if (length < 10) return undefined;
      canvas = (le24(b, data + 4) + 1) * (le24(b, data + 7) + 1);
    } else if (type === "VP8 ") {
      if (length < 10 || b[data + 3] !== 0x9d || b[data + 4] !== 0x01 || b[data + 5] !== 0x2a) return undefined;
      image = Math.max(image, (le16(b, data + 6) & 0x3fff) * (le16(b, data + 8) & 0x3fff));
    } else if (type === "VP8L") {
      if (length < 5 || b[data] !== 0x2f) return undefined;
      const bits = le32(b, data + 1);
      image = Math.max(image, ((bits & 0x3fff) + 1) * ((Math.floor(bits / 0x4000) & 0x3fff) + 1));
    } else if (type === "ANMF") {
      if (length < 16) return undefined;
      image = Math.max(image, (le24(b, data + 6) + 1) * (le24(b, data + 9) + 1));
    }
    at = data + length + (length % 2);
  }
  return image === 0 ? undefined : { pixels: Math.max(canvas, image) };
}


/** The offset after a document type declaration that begins at `at`, its internal subset, quoted values and comments included; `-1` when it does not end. */
function afterDoctype(text: string, at: number): number {
  let depth = 0;
  for (let index = at + "<!DOCTYPE".length; index < text.length; index++) {
    const character = text[index];
    if (character === '"' || character === "'") {
      index = text.indexOf(character, index + 1);
      if (index < 0) return -1;
    } else if (text.startsWith("<!--", index)) {
      const close = text.indexOf("-->", index + 4);
      if (close < 0) return -1;
      index = close + 2;
    } else if (character === "[") depth++;
    else if (character === "]") depth--;
    else if (character === ">" && depth <= 0) return index + 1;
  }
  return -1;
}

/** Valid UTF-8 whose first element, after an optional byte-order mark, XML declaration, comments and document type, is `svg`. */
function isSvg(bytes: Uint8Array): boolean {
  let text: string;
  try {
    // the decoder takes a byte-order mark away
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return false;
  }
  let at = 0;
  if (/^<\?xml[ \t\r\n]/.test(text)) {
    const close = text.indexOf("?>");
    if (close < 0) return false;
    at = close + 2;
  }
  for (;;) {
    while (at < text.length && " \t\r\n".includes(text.charAt(at))) at++;
    if (text.startsWith("<!--", at)) {
      const close = text.indexOf("-->", at + 4);
      if (close < 0) return false;
      at = close + 3;
    } else if (text.startsWith("<!DOCTYPE", at)) {
      at = afterDoctype(text, at);
      if (at < 0) return false;
    } else return text.startsWith("<svg", at) && /[ \t\r\n/>]/.test(text.charAt(at + 4));
  }
}

const RASTER = { png, jpeg, gif, webp } as const;

/** The format of an image the Preview can be given, or why it cannot: no complete structure of a supported format, or a raster image of too many pixels. */
export function checkImage(bytes: Uint8Array, maxPixels: number): ImageCheck {
  const raster = sniff(bytes);
  if (raster === undefined) return isSvg(bytes) ? { ok: true, format: "svg" } : { ok: false, reason: "unsupported-format" };
  const size = RASTER[raster](bytes);
  if (size === undefined) return { ok: false, reason: "unsupported-format" };
  return size.pixels > maxPixels ? { ok: false, reason: "too-large" } : { ok: true, format: raster };
}
