import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { ArchiveRejection, readArchive } from "../src/tar.js";
import { buildArchive, buildTar, gzip } from "./support/archive-writer.js";
import { isolatedNpmEnv, npm } from "./support/npm-env.js";

vi.setConfig({ testTimeout: 60_000 });

const temporary: string[] = [];
afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

function rejection(action: () => unknown): ArchiveRejection {
  try {
    action();
  } catch (error) {
    if (error instanceof ArchiveRejection) return error;
    throw error;
  }
  throw new Error("the archive was accepted");
}

const two = [
  { path: "package/a.js", content: "export {};\n" },
  { path: "package/dir/b.js", content: "x".repeat(700), mode: 0o755 },
];

describe("the strict reader reads well-formed archives (FR-008, plan §4.5 step 1)", () => {
  it("returns every entry with its fields and content, in order", () => {
    const entries = readArchive(buildArchive(two));
    expect(entries.map((entry) => entry.path)).toEqual(["package/a.js", "package/dir/b.js"]);
    expect(entries[0]).toMatchObject({ type: "0", mode: 0o644, uid: 0, gid: 0, uname: "", gname: "", size: 11, pathIsUtf8: true, pathHasEmbeddedNul: false });
    expect(entries[1]).toMatchObject({ mode: 0o755, size: 700 });
    expect(entries[1]?.content.toString()).toBe("x".repeat(700));
    expect(entries.map((entry) => entry.index)).toEqual([0, 1]);
  });

  it("joins a ustar prefix and name", () => {
    const long = `package/${"d".repeat(60)}/${"e".repeat(60)}/file.js`;
    expect(readArchive(buildArchive([{ path: long, content: "1" }]))[0]?.path).toBe(long);
  });

  it("accepts an empty archive and trailing zero bytes after the end marker", () => {
    expect(readArchive(buildArchive([]))).toEqual([]);
    expect(readArchive(buildArchive(two, { trailing: Buffer.alloc(1024) }))).toHaveLength(2);
  });

  it("reads what npm itself packs (real npm output, offline)", () => {
    const home = mkdtempSync(path.join(os.tmpdir(), "dist-tar-"));
    temporary.push(home);
    const packageDir = path.join(home, "pkg");
    mkdirSync(path.join(packageDir, "lib"), { recursive: true });
    mkdirSync(path.join(home, "out"));
    writeFileSync(path.join(packageDir, "package.json"), JSON.stringify({ name: "sample", version: "1.2.3", files: ["lib"] }));
    writeFileSync(path.join(packageDir, "lib", "a.js"), "export {};\n");
    npm(["pack", "--pack-destination", path.join(home, "out")], { cwd: packageDir, env: isolatedNpmEnv(home) });
    const entries = readArchive(readFileSync(path.join(home, "out", "sample-1.2.3.tgz")));
    expect(entries.map((entry) => entry.path).sort()).toEqual(["package/lib/a.js", "package/package.json"]);
    for (const entry of entries) {
      expect(entry).toMatchObject({ type: "0", uid: 0, gid: 0, uname: "", gname: "" });
      expect([0o644, 0o755]).toContain(entry.mode);
    }
  });
});

describe("the strict reader rejects malformed archives and names the reason (AC-008)", () => {
  it("rejects data that is not gzip, a truncated stream and data after the stream", () => {
    expect(rejection(() => readArchive(Buffer.from("plain text, not gzip"))).code).toBe("not-gzip");
    const good = buildArchive(two);
    expect(rejection(() => readArchive(good.subarray(0, good.length - 6))).code).toBe("truncated-gzip");
    expect(rejection(() => readArchive(Buffer.concat([good, Buffer.from("garbage")]))).code).toBe("not-gzip");
  });

  it("rejects an archive that decompresses past the cap", () => {
    expect(rejection(() => readArchive(buildArchive(two), { maxDecompressedBytes: 1024 })).code).toBe("decompressed-too-large");
  });

  it("rejects a wrong header checksum and a missing ustar magic", () => {
    const wrongChecksum = rejection(() => readArchive(buildArchive(two, { patch: (header) => header.write("0000001\0", 148, "latin1"), recompute: false })));
    expect(wrongChecksum.code).toBe("bad-header-checksum");
    expect(rejection(() => readArchive(buildArchive(two, { patch: (header) => header.write("xxxxx", 257, "latin1") }))).code).toBe("bad-magic");
  });

  it("rejects a missing or incomplete end marker and data after it", () => {
    expect(rejection(() => readArchive(buildArchive(two, { endBlocks: 0 }))).code).toBe("missing-end-marker");
    expect(rejection(() => readArchive(buildArchive(two, { endBlocks: 1 }))).code).toBe("missing-end-marker");
    expect(rejection(() => readArchive(buildArchive(two, { trailing: Buffer.from("tail") }))).code).toBe("data-after-end");
  });

  it("rejects an entry whose data is cut short and a header cut inside a block", () => {
    expect(rejection(() => readArchive(buildArchive(two, { truncateBy: 512, endBlocks: 0 }))).code).toBe("truncated");
    expect(rejection(() => readArchive(gzip(buildTar(two, { endBlocks: 0 }).subarray(0, 1024 + 100)))).code).toBe("truncated");
  });

  it("rejects a binary number encoding, a non-octal field and an empty size", () => {
    const patch = (action: (header: Buffer) => void) => buildArchive(two, { patch: (header, index) => index === 0 && action(header) });
    expect(rejection(() => readArchive(patch((header) => void (header[124] = 0x80)))).code).toBe("unsupported-number-encoding");
    expect(rejection(() => readArchive(patch((header) => header.write("12x45678901\0", 124, "latin1")))).code).toBe("bad-header-field");
    expect(rejection(() => readArchive(patch((header) => header.fill(0, 124, 136)))).code).toBe("bad-header-field");
  });

  it("names the entry (never a file location) in the rejection", () => {
    const error = rejection(() => readArchive(buildArchive(two, { patch: (header, index) => index === 1 && header.write("12x45678901\0", 124, "latin1") })));
    expect(error.entry).toBe("package/dir/b.js");
    expect(error.message).not.toContain(os.tmpdir());
  });
});
