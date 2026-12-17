// Writes small gzip tarballs for tests: crafted archives that the package-safety rules must refuse.
import { gzipSync } from "node:zlib";

export interface Entry {
  path: string;
  data?: string;
  /** "0" file, "5" directory, "2" symbolic link, "1" hard link, "3" character device. */
  type?: string;
  linkname?: string;
}

function header(entry: Entry, size: number): Buffer {
  const block = Buffer.alloc(512);
  block.write(entry.path, 0, 100, "utf8");
  block.write("0000644\0", 100);
  block.write("0000000\0", 108);
  block.write("0000000\0", 116);
  block.write(`${size.toString(8).padStart(11, "0")}\0`, 124);
  block.write("00000000000\0", 136);
  block.write("        ", 148);
  block.write(entry.type ?? "0", 156);
  if (entry.linkname) block.write(entry.linkname, 157, 100, "utf8");
  block.write("ustar\0", 257);
  block.write("00", 263);
  let sum = 0;
  for (const byte of block) sum += byte;
  block.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
  return block;
}

export function makeTarball(entries: readonly Entry[]): Buffer {
  const parts: Buffer[] = [];
  for (const entry of entries) {
    const data = Buffer.from(entry.data ?? "");
    parts.push(header(entry, data.length), data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  parts.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(parts));
}

export const goodPackageJson = (name = "@rdd-toolkit/public-documentation", version = "1.0.0", extra: Record<string, unknown> = {}): string =>
  JSON.stringify({ name, version, license: "MIT", type: "module", private: true, exports: { ".": "./dist/index.js" }, dependencies: { unified: "11.0.5" }, ...extra });

export const goodEntries = (extra: Entry[] = [], pkg = goodPackageJson()): Entry[] => [
  { path: "package/package.json", data: pkg },
  { path: "package/rdd-artifact.json", data: JSON.stringify({ package: "@rdd-toolkit/public-documentation", version: "1.0.0", producedBy: { release: "presentation-1", commit: "a".repeat(40) }, contracts: { documentationFormat: 1 } }) },
  { path: "package/documentation.json", data: "{}" },
  { path: "package/dist/index.js", data: "export const x = 1;\n" },
  { path: "package/content/a.md", data: "## A {#a}\n" },
  ...extra,
];
