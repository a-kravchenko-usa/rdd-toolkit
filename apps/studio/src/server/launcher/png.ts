import { crc32 } from "node:zlib";
import { ICON_BYTES, ICON_MAX, ICON_MIN } from "../../shared/launcher.js";
import type { IconRefusal } from "../../shared/launcher.js";

// Story v2.2/005, plan PD-10 (FR-005, FR-026): what is accepted as a launcher's icon, decided from the bytes alone, before any system tool sees them. The file's name and declared type are
// never looked at. Nothing is decompressed: the signature, every chunk's length, type and checksum, the header's size and the end of the file.

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const TYPE = /^[A-Za-z]{4}$/;

export type PngCheck = { readonly ok: true; readonly side: number } | { readonly ok: false; readonly reason: IconRefusal };

export function checkPng(bytes: Buffer): PngCheck {
  const refused = (reason: IconRefusal): PngCheck => ({ ok: false, reason });
  if (bytes.length < SIGNATURE.length || !bytes.subarray(0, SIGNATURE.length).equals(SIGNATURE)) return refused("not-png");
  if (bytes.length > ICON_BYTES) return refused("too-many-bytes");
  let at = SIGNATURE.length;
  let width = 0;
  let height = 0;
  let data = false;
  let animated = false;
  let first = true;
  for (;;) {
    if (at + 12 > bytes.length) return refused("incomplete");
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString("latin1", at + 4, at + 8);
    const end = at + 12 + length;
    if (!TYPE.test(type) || end > bytes.length || crc32(bytes.subarray(at + 4, end - 4)) !== bytes.readUInt32BE(end - 4)) return refused("incomplete");
    if (first !== (type === "IHDR")) return refused("incomplete");
    if (first) {
      if (length !== 13) return refused("incomplete");
      width = bytes.readUInt32BE(at + 8);
      height = bytes.readUInt32BE(at + 12);
      first = false;
    }
    if (type === "acTL") animated = true;
    if (type === "IDAT") data = true;
    at = end;
    if (type === "IEND") break;
  }
  // nothing may follow the end of the image
  if (at !== bytes.length || !data) return refused("incomplete");
  if (animated) return refused("animated");
  if (width !== height) return refused("not-square");
  if (width < ICON_MIN) return refused("too-small");
  if (width > ICON_MAX) return refused("too-large");
  return { ok: true, side: width };
}
