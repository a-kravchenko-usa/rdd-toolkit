// A strict reader of gzip-compressed tar archives as `npm pack` writes them (ustar, with pax and GNU long names).
import { gunzipSync } from "node:zlib";

export type EntryType = "file" | "directory" | "symlink" | "hardlink" | "other";

export interface TarEntry {
  path: string;
  type: EntryType;
  mode: number;
  data: Buffer;
}

const text = (block: Buffer, start: number, length: number): string => {
  const end = block.indexOf(0, start);
  return block.toString("utf8", start, end >= 0 && end < start + length ? end : start + length);
};
const octal = (block: Buffer, start: number, length: number): number => {
  const value = text(block, start, length).trim();
  return value === "" ? 0 : Number.parseInt(value, 8);
};

function typeOf(flag: string): EntryType {
  if (flag === "0" || flag === "" || flag === "\0" || flag === "7") return "file";
  if (flag === "5") return "directory";
  if (flag === "2") return "symlink";
  if (flag === "1") return "hardlink";
  return "other";
}

function paxPath(data: Buffer): string | undefined {
  let offset = 0;
  let found: string | undefined;
  while (offset < data.length) {
    const space = data.indexOf(0x20, offset);
    if (space < 0) break;
    const length = Number.parseInt(data.toString("utf8", offset, space), 10);
    if (!Number.isFinite(length) || length <= 0) break;
    const record = data.toString("utf8", space + 1, offset + length - 1);
    const equals = record.indexOf("=");
    if (record.slice(0, equals) === "path") found = record.slice(equals + 1);
    offset += length;
  }
  return found;
}

/** Every entry of a `.tgz`, in archive order. Throws on a malformed archive. */
export function readTarball(bytes: Buffer): TarEntry[] {
  const tar = gunzipSync(bytes);
  const entries: TarEntry[] = [];
  let offset = 0;
  let longName: string | undefined;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const size = octal(header, 124, 12);
    const flag = String.fromCharCode(header[156]!);
    const data = tar.subarray(offset + 512, offset + 512 + size);
    if (data.length !== size) throw new Error("truncated archive");
    offset += 512 + Math.ceil(size / 512) * 512;
    if (flag === "x" || flag === "L") {
      longName = flag === "x" ? paxPath(data) : data.toString("utf8").replace(/\0+$/, "");
      continue;
    }
    if (flag === "g") continue;
    const prefix = text(header, 345, 155);
    const name = text(header, 0, 100);
    const path = longName ?? (prefix ? `${prefix}/${name}` : name);
    longName = undefined;
    entries.push({ path, type: typeOf(flag), mode: octal(header, 100, 8), data: Buffer.from(data) });
  }
  return entries;
}
