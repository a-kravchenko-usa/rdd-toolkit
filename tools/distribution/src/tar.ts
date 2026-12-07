import zlib from "node:zlib";

/** Largest decompressed size the reader accepts (plan §4.5 step 1). */
export const MAX_DECOMPRESSED_BYTES = 64 * 1024 * 1024;

const BLOCK = 512;

/** One entry of an archive, as found. Nothing is extracted and nothing is normalized except decoding. */
export interface ArchiveEntry {
  /** Position of the entry's header, counting entries from zero. */
  readonly index: number;
  /** `prefix/name` (ustar), decoded as UTF-8 with replacement characters where the bytes are invalid. */
  readonly path: string;
  /** False when the name bytes are not valid UTF-8. */
  readonly pathIsUtf8: boolean;
  /** True when a NUL byte is followed by more name bytes. */
  readonly pathHasEmbeddedNul: boolean;
  /** The ustar type flag as one character; a regular file is `0` (a NUL flag is reported as `0`). */
  readonly type: string;
  /** The permission and special bits (`& 0o7777`). */
  readonly mode: number;
  readonly uid: number;
  readonly gid: number;
  readonly uname: string;
  readonly gname: string;
  readonly linkname: string;
  readonly size: number;
  readonly mtime: number;
  readonly content: Buffer;
}

/** The archive is malformed or unreadable. The reason never contains a file location. */
export class ArchiveRejection extends Error {
  constructor(
    readonly code: string,
    reason: string,
    readonly entry?: string,
  ) {
    super(reason);
    this.name = "ArchiveRejection";
  }
}

export interface ReadOptions {
  /** Decompressed size cap in bytes. Defaults to {@link MAX_DECOMPRESSED_BYTES}. */
  readonly maxDecompressedBytes?: number;
}

function field(block: Buffer, offset: number, length: number): { text: string; valid: boolean; embeddedNul: boolean } {
  const bytes = block.subarray(offset, offset + length);
  const nul = bytes.indexOf(0);
  const used = nul === -1 ? bytes : bytes.subarray(0, nul);
  const embeddedNul = nul !== -1 && bytes.subarray(nul).some((byte) => byte !== 0);
  let valid = true;
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(used);
  } catch {
    valid = false;
    text = new TextDecoder("utf-8", { fatal: false }).decode(used);
  }
  return { text, valid, embeddedNul };
}

function octal(block: Buffer, offset: number, length: number, name: string, allowEmpty: boolean, entry: string): number {
  const bytes = block.subarray(offset, offset + length);
  if ((bytes[0] ?? 0) & 0x80) {
    throw new ArchiveRejection("unsupported-number-encoding", `the ${name} field uses a binary number encoding`, entry);
  }
  const text = bytes.toString("latin1").replace(/[\0 ]+$/g, "").replace(/^[\0 ]+/g, "");
  if (text === "") {
    if (allowEmpty) return 0;
    throw new ArchiveRejection("bad-header-field", `the ${name} field is empty`, entry);
  }
  if (!/^[0-7]+$/.test(text)) {
    throw new ArchiveRejection("bad-header-field", `the ${name} field is not an octal number`, entry);
  }
  return Number.parseInt(text, 8);
}

function isZeroBlock(block: Buffer): boolean {
  for (const byte of block) if (byte !== 0) return false;
  return true;
}

function describe(index: number): string {
  return `entry ${String(index)}`;
}

/**
 * Reads a gzip-compressed ustar archive strictly (plan §4.5 step 1): the gzip stream must be a
 * single well-formed stream with nothing after it, the decompressed size is capped, every header
 * has a correct checksum and the ustar magic, every body is complete, and the archive ends with
 * two zero blocks followed by nothing but zero bytes. It never extracts or touches the filesystem.
 * Anything else throws {@link ArchiveRejection}.
 */
export function readArchive(bytes: Buffer, options: ReadOptions = {}): ArchiveEntry[] {
  const cap = options.maxDecompressedBytes ?? MAX_DECOMPRESSED_BYTES;
  let raw: Buffer;
  try {
    raw = zlib.gunzipSync(bytes, { maxOutputLength: cap });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ERR_BUFFER_TOO_LARGE") {
      throw new ArchiveRejection("decompressed-too-large", `the archive decompresses to more than ${String(cap)} bytes`);
    }
    if (code === "Z_BUF_ERROR") throw new ArchiveRejection("truncated-gzip", "the gzip stream is truncated");
    throw new ArchiveRejection("not-gzip", "the file is not a well-formed gzip stream, or has data after it");
  }

  const entries: ArchiveEntry[] = [];
  let offset = 0;
  let index = 0;
  let ended = false;
  while (offset < raw.length) {
    const header = raw.subarray(offset, offset + BLOCK);
    if (header.length < BLOCK) throw new ArchiveRejection("truncated", "the archive ends inside a header block");
    if (isZeroBlock(header)) {
      const second = raw.subarray(offset + BLOCK, offset + 2 * BLOCK);
      if (second.length < BLOCK || !isZeroBlock(second)) {
        throw new ArchiveRejection("missing-end-marker", "the archive's end marker is not two zero blocks");
      }
      for (const byte of raw.subarray(offset + 2 * BLOCK)) {
        if (byte !== 0) throw new ArchiveRejection("data-after-end", "the archive has data after its end marker");
      }
      ended = true;
      break;
    }

    const who = describe(index);
    const magic = header.subarray(257, 262).toString("latin1");
    if (magic !== "ustar") throw new ArchiveRejection("bad-magic", "the header lacks the ustar magic", who);
    const stored = octal(header, 148, 8, "checksum", false, who);
    let sum = 0;
    for (let i = 0; i < BLOCK; i += 1) sum += i >= 148 && i < 156 ? 0x20 : (header[i] ?? 0);
    if (sum !== stored) throw new ArchiveRejection("bad-header-checksum", "the header checksum is wrong", who);

    const name = field(header, 0, 100);
    const prefix = field(header, 345, 155);
    const path = prefix.text === "" ? name.text : `${prefix.text}/${name.text}`;
    const size = octal(header, 124, 12, "size", false, path);
    const typeByte = header[156] ?? 0;
    const type = typeByte === 0 ? "0" : String.fromCharCode(typeByte);
    const bodyStart = offset + BLOCK;
    const bodyEnd = bodyStart + size;
    const padded = bodyStart + Math.ceil(size / BLOCK) * BLOCK;
    if (padded > raw.length) throw new ArchiveRejection("truncated", "the archive ends inside an entry's data", path);

    entries.push({
      index,
      path,
      pathIsUtf8: name.valid && prefix.valid,
      pathHasEmbeddedNul: name.embeddedNul || prefix.embeddedNul,
      type,
      mode: octal(header, 100, 8, "mode", false, path) & 0o7777,
      uid: octal(header, 108, 8, "uid", true, path),
      gid: octal(header, 116, 8, "gid", true, path),
      uname: field(header, 265, 32).text,
      gname: field(header, 297, 32).text,
      linkname: field(header, 157, 100).text,
      size,
      mtime: octal(header, 136, 12, "mtime", true, path),
      content: Buffer.from(raw.subarray(bodyStart, bodyEnd)),
    });
    offset = padded;
    index += 1;
  }
  if (!ended) throw new ArchiveRejection("missing-end-marker", "the archive has no end marker");
  return entries;
}
