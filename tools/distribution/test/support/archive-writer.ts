import zlib from "node:zlib";

/** One entry of a synthetic archive. Every field can be set to something a safe archive would never have. */
export interface EntrySpec {
  readonly path: string;
  readonly content?: Buffer | string;
  /** The ustar type flag. Default `0`. */
  readonly type?: string;
  readonly mode?: number;
  readonly uid?: number;
  readonly gid?: number;
  readonly uname?: string;
  readonly gname?: string;
  readonly linkname?: string;
  readonly mtime?: number;
  /** The exact bytes of the 100-byte name field (the path is then ignored for it). */
  readonly rawName?: Buffer;
}

export interface TarOptions {
  /** Number of zero blocks at the end. Default 2. */
  readonly endBlocks?: number;
  /** Bytes written after the end blocks. */
  readonly trailing?: Buffer;
  /** Changes a header after it is built. */
  readonly patch?: (header: Buffer, index: number) => void;
  /** Recompute the header checksum after `patch`. Default true. */
  readonly recompute?: boolean;
  /** Cut the body of the last entry short by this many bytes (but keep its declared size). */
  readonly truncateBy?: number;
}

function put(header: Buffer, offset: number, length: number, value: string | Buffer): void {
  const bytes = typeof value === "string" ? Buffer.from(value, "utf8") : value;
  if (bytes.length > length) throw new Error(`a header field of ${String(length)} bytes cannot hold ${String(bytes.length)} bytes`);
  bytes.copy(header, offset);
}

function octal(value: number, digits: number): string {
  return `${value.toString(8).padStart(digits, "0")}\0`;
}

export function setChecksum(header: Buffer): void {
  header.fill(0x20, 148, 156);
  let sum = 0;
  for (const byte of header) sum += byte;
  header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148, "latin1");
}

/** Splits a long path into the ustar prefix and name fields. */
function splitPath(path: string): { prefix: string; name: string } {
  if (Buffer.byteLength(path) <= 100) return { prefix: "", name: path };
  const cut = path.lastIndexOf("/", 100);
  if (cut <= 0) throw new Error("the path is too long for a ustar header");
  return { prefix: path.slice(0, cut), name: path.slice(cut + 1) };
}

/** Builds an uncompressed ustar archive. */
export function buildTar(specs: readonly EntrySpec[], options: TarOptions = {}): Buffer {
  const blocks: Buffer[] = [];
  specs.forEach((spec, index) => {
    const body = spec.content === undefined ? Buffer.alloc(0) : Buffer.from(spec.content);
    const header = Buffer.alloc(512);
    const { prefix, name } = splitPath(spec.path);
    put(header, 0, 100, spec.rawName ?? name);
    put(header, 100, 8, octal(spec.mode ?? 0o644, 7));
    put(header, 108, 8, octal(spec.uid ?? 0, 7));
    put(header, 116, 8, octal(spec.gid ?? 0, 7));
    put(header, 124, 12, octal(body.length, 11));
    put(header, 136, 12, octal(spec.mtime ?? 499162500, 11));
    header.write(spec.type ?? "0", 156, "latin1");
    put(header, 157, 100, spec.linkname ?? "");
    header.write("ustar\0", 257, "latin1");
    header.write("00", 263, "latin1");
    put(header, 265, 32, spec.uname ?? "");
    put(header, 297, 32, spec.gname ?? "");
    put(header, 345, 155, prefix);
    options.patch?.(header, index);
    if (options.recompute !== false) setChecksum(header);
    blocks.push(header);
    const padded = Buffer.alloc(Math.ceil(body.length / 512) * 512);
    body.copy(padded);
    blocks.push(index === specs.length - 1 && options.truncateBy ? padded.subarray(0, Math.max(0, padded.length - options.truncateBy)) : padded);
  });
  for (let i = 0; i < (options.endBlocks ?? 2); i += 1) blocks.push(Buffer.alloc(512));
  if (options.trailing) blocks.push(options.trailing);
  return Buffer.concat(blocks);
}

export function gzip(bytes: Buffer): Buffer {
  return zlib.gzipSync(bytes, { level: 9 });
}

/** Builds a gzip-compressed ustar archive. */
export function buildArchive(specs: readonly EntrySpec[], options: TarOptions = {}): Buffer {
  return gzip(buildTar(specs, options));
}
