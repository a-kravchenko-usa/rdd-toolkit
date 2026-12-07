import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { isRoot, snapshot, tempDir, write } from "./initialization-helpers.js";
import {
  DIGEST_BUFFER_BYTES,
  TEMPORARY_FILE_NAME,
  createProjectFileSystem,
  isSafeReadSegment,
} from "../src/initialization/project-file-system.js";

// Story 006, slice 2 (plan PD-3, PD-9): the port's read-path containment contract, its read-only
// `digest` operation and the shared temporary-file name. Every open file handle is observed, so the
// size of every read request and of the buffer behind it can be asserted.

const trace = vi.hoisted(() => ({ opens: 0, reads: [] as Array<{ length: number; buffer: number }> }));
vi.mock("node:fs/promises", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...original,
    open: async (...args: Parameters<typeof original.open>) => {
      trace.opens++;
      const handle = await original.open(...args);
      return new Proxy(handle, {
        get(target, property) {
          if (property === "read") {
            return (buffer: Uint8Array, offset: number, length: number, position: number) => {
              trace.reads.push({ length, buffer: buffer.byteLength });
              return target.read(buffer, offset, length, position);
            };
          }
          const value: unknown = Reflect.get(target, property, target);
          return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(target) : value;
        },
      });
    },
  };
});

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const sha = (data: Uint8Array): string => createHash("sha256").update(data).digest("hex");
const fileOf = (size: number): Uint8Array => Uint8Array.from({ length: size }, (_unused, index) => (index * 7 + 3) % 251);

function port(): { root: string; fileSystem: ReturnType<typeof createProjectFileSystem> } {
  const root = tempDir();
  return { root, fileSystem: createProjectFileSystem(root) };
}

describe("isSafeReadSegment", () => {
  it.each([
    ["release 3", true],
    ["001-café", true],
    ["notes (old)", true],
    [".hidden", true],
    ["_x", true],
    ["a\\b", true],
    ["tab\there", true],
    ["new\nline", true],
    ["-dash", true],
    ["", false],
    [".", false],
    ["..", false],
    ["a/b", false],
    ["/a", false],
    ["a\0b", false],
  ])("%j is %s", (segment, expected) => {
    expect(isSafeReadSegment(segment)).toBe(expected);
  });
});

describe("the read-path contract (plan PD-3)", () => {
  const ACCEPTED = ["release 3", "001-café", "notes (old)", ".hidden", "_x", "a\\b", "tab\there", "new\nline", "x y.md"];

  it("accepts every safe folder name for inspection, listing, reading and digesting", async () => {
    const { root, fileSystem } = port();
    for (const name of ACCEPTED) {
      write(root, `${name}/inside.md`, "abc");
      write(root, `${name}.md`, "abc");
    }
    for (const name of ACCEPTED) {
      expect((await fileSystem.inspect(name))?.type, name).toBe("directory");
      expect(await fileSystem.listNames(name), name).toEqual(["inside.md"]);
      expect(new TextDecoder().decode(await fileSystem.readPrefix(`${name}/inside.md`, 10)), name).toBe("abc");
      expect((await fileSystem.digest(`${name}.md`, 10)).sha256, name).toBe(sha(bytes("abc")));
    }
  });

  const REFUSED = ["/etc/passwd", "/a", "../x", "a/../b", ".", "..", "a//b", "a/", "a\0b", "./a", "a/./b"];

  it("refuses every unsafe form on every read operation with EINVAL, touching nothing", async () => {
    const { root, fileSystem } = port();
    const outside = tempDir("rdd-core-read-outside-");
    write(root, "present/file.txt", "x");
    const before = [snapshot(root), snapshot(outside)];
    const opensBefore = trace.opens;
    for (const bad of [...REFUSED, outside, path.join(outside, "x")]) {
      for (const operation of [
        () => fileSystem.inspect(bad),
        () => fileSystem.listNames(bad),
        () => fileSystem.readPrefix(bad, 4),
        () => fileSystem.digest(bad, 4),
      ]) {
        await expect(operation(), bad).rejects.toMatchObject({ code: "EINVAL", message: expect.stringContaining("invalid project path") });
      }
    }
    await expect(fileSystem.readPrefix("", 1)).rejects.toMatchObject({ code: "EINVAL" });
    await expect(fileSystem.digest("", 1)).rejects.toMatchObject({ code: "EINVAL" });
    expect(trace.opens).toBe(opensBefore);
    expect([snapshot(root), snapshot(outside)]).toEqual(before);
  });

  it("names the root itself with the empty path, for inspect and list only", async () => {
    const { root, fileSystem } = port();
    write(root, "a.txt", "x");
    expect((await fileSystem.inspect(""))?.type).toBe("directory");
    expect(await fileSystem.listNames("")).toEqual(["a.txt"]);
  });

  it("refuses every path when the root is not in normalized form, because the candidate is changed by normalization", async () => {
    const { root } = port();
    mkdirSync(path.join(root, "sub"));
    write(root, "a.txt", "x");
    const unnormalized = createProjectFileSystem(`${root}/sub/..`);
    await expect(unnormalized.inspect("a.txt")).rejects.toMatchObject({ code: "EINVAL" });
    await expect(unnormalized.readPrefix("a.txt", 1)).rejects.toMatchObject({ code: "EINVAL" });
    await expect(unnormalized.digest("a.txt", 1)).rejects.toMatchObject({ code: "EINVAL" });
  });

  it("accepts a root written with a trailing separator", async () => {
    const { root } = port();
    write(root, "a.txt", "x");
    const withSeparator = createProjectFileSystem(`${root}/`);
    expect((await withSeparator.inspect("a.txt"))?.type).toBe("file");
  });

  it("never follows a link at the final component, for every read operation", async () => {
    const { root, fileSystem } = port();
    const outside = tempDir("rdd-core-read-outside-");
    write(outside, "secret.txt", "secret");
    symlinkSync(path.join(outside, "secret.txt"), path.join(root, "link"));
    symlinkSync(outside, path.join(root, "dirlink"));
    expect((await fileSystem.inspect("link"))?.type).toBe("symbolic");
    await expect(fileSystem.readPrefix("link", 4)).rejects.toMatchObject({ code: expect.stringMatching(/ELOOP|EMLINK/) });
    await expect(fileSystem.digest("link", 4)).rejects.toMatchObject({ code: expect.stringMatching(/ELOOP|EMLINK/) });
    await expect(fileSystem.listNames("dirlink")).rejects.toMatchObject({ code: "ENOTDIR" });
  });

  it("keeps the strict logical-path rule on every write operation", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".rdd"));
    const fileSystem = createProjectFileSystem(root);
    const record = await fileSystem.writeTemporary(bytes("x"));
    const before = snapshot(root);
    for (const name of ["a b", "é", "_x", "a\\b", "release 3", "a/", ""]) {
      await expect(fileSystem.makeDirectory(name), name).rejects.toThrow(/invalid project path/);
      await expect(fileSystem.publish(record, name), name).rejects.toThrow(/invalid project path/);
    }
    expect(snapshot(root)).toEqual(before);
    await fileSystem.makeDirectory("logical-name");
    await fileSystem.publish(record, "result.txt");
    await fileSystem.removeTemporary(record);
    expect(snapshot(root).some((line) => line.startsWith("logical-name"))).toBe(true);
  });

  it("gives the same results for every logical path as before", async () => {
    const { root, fileSystem } = port();
    write(root, "knowledge/ongoing/v1/ISSUES.md", "hello");
    expect(await fileSystem.inspect("knowledge/ongoing/v1/ISSUES.md")).toEqual({ type: "file", size: 5 });
    expect(await fileSystem.inspect("knowledge/missing")).toBeUndefined();
    expect(await fileSystem.listNames("knowledge/ongoing")).toEqual(["v1"]);
    expect(new TextDecoder().decode(await fileSystem.readPrefix("knowledge/ongoing/v1/ISSUES.md", 3))).toBe("hel");
  });
});

describe("the shared temporary-file name", () => {
  it("matches exactly the names the port creates", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".rdd"));
    const fileSystem = createProjectFileSystem(root);
    const record = await fileSystem.writeTemporary(bytes("x"));
    expect(path.posix.dirname(record.path)).toBe(".rdd");
    expect(TEMPORARY_FILE_NAME.test(path.posix.basename(record.path))).toBe(true);
    await fileSystem.removeTemporary(record);
    for (const other of ["init-0123456789abcdef.tmp", ]) expect(TEMPORARY_FILE_NAME.test(other)).toBe(true);
    for (const other of ["init-0123456789ABCDEF.tmp", "init-0123456789abcde.tmp", "init-0123456789abcdef0.tmp", "init-0123456789abcdef.tmp ", "x-init-0123456789abcdef.tmp", "init-0123456789abcdef.tmp.bak", ".rdd/init-0123456789abcdef.tmp"]) {
      expect(TEMPORARY_FILE_NAME.test(other), other).toBe(false);
    }
  });
});

describe("digest (plan PD-9)", () => {
  const SIZES = [0, 1, DIGEST_BUFFER_BYTES - 1, DIGEST_BUFFER_BYTES, DIGEST_BUFFER_BYTES + 1, Math.floor(DIGEST_BUFFER_BYTES * 3.5)];

  it.each(SIZES.map((size, index) => [index, size]))("hashes a file (size case %i of %i bytes) exactly, with the limit at, below and above its size", async (_index, size) => {
    const { root, fileSystem } = port();
    const content = fileOf(size);
    writeFileSync(path.join(root, "f.bin"), content);
    expect(await fileSystem.digest("f.bin", size)).toEqual({ bytes: size, sha256: sha(content), more: false });
    expect(await fileSystem.digest("f.bin", size + 5)).toEqual({ bytes: size, sha256: sha(content), more: false });
    if (size > 0) {
      expect(await fileSystem.digest("f.bin", size - 1)).toEqual({ bytes: size - 1, sha256: sha(content.subarray(0, size - 1)), more: true });
    }
    expect(await fileSystem.digest("f.bin", 0)).toEqual({ bytes: 0, sha256: sha(new Uint8Array()), more: size > 0 });
  });

  it("allocates only the fixed buffer, whatever the limit, and never asks for more than one buffer", async () => {
    const { root, fileSystem } = port();
    writeFileSync(path.join(root, "f.bin"), fileOf(DIGEST_BUFFER_BYTES * 2 + 10));
    trace.reads.length = 0;
    await fileSystem.digest("f.bin", Number.MAX_SAFE_INTEGER);
    expect(trace.reads.length).toBeGreaterThan(1);
    for (const read of trace.reads) {
      expect(read.buffer).toBe(DIGEST_BUFFER_BYTES);
      expect(read.length).toBeLessThanOrEqual(DIGEST_BUFFER_BYTES);
    }
    writeFileSync(path.join(root, "small.bin"), bytes("tiny"));
    trace.reads.length = 0;
    expect(await fileSystem.digest("small.bin", Number.MAX_SAFE_INTEGER)).toEqual({ bytes: 4, sha256: sha(bytes("tiny")), more: false });
    expect(trace.reads.every((read) => read.buffer === DIGEST_BUFFER_BYTES)).toBe(true);
  });

  it("issues a real read request for a zero-length file, asking for one byte", async () => {
    const { root, fileSystem } = port();
    writeFileSync(path.join(root, "empty"), "");
    trace.reads.length = 0;
    await fileSystem.digest("empty", 0);
    expect(trace.reads).toEqual([{ length: 1, buffer: DIGEST_BUFFER_BYTES }]);
  });

  it.skipIf(isRoot)("fails for an unreadable file, including a zero-length one", async () => {
    const { root, fileSystem } = port();
    writeFileSync(path.join(root, "empty"), "");
    writeFileSync(path.join(root, "full"), "content");
    chmodSync(path.join(root, "empty"), 0o000);
    chmodSync(path.join(root, "full"), 0o000);
    await expect(fileSystem.digest("empty", 0)).rejects.toMatchObject({ code: "EACCES" });
    await expect(fileSystem.digest("full", 100)).rejects.toMatchObject({ code: "EACCES" });
    await expect(fileSystem.readPrefix("empty", 1)).rejects.toMatchObject({ code: "EACCES" });
  });

  it("refuses a directory and a missing file, and a limit that is not a non-negative safe integer", async () => {
    const { root, fileSystem } = port();
    mkdirSync(path.join(root, "dir"));
    await expect(fileSystem.digest("dir", 1)).rejects.toMatchObject({ code: "EINVAL" });
    await expect(fileSystem.digest("missing", 1)).rejects.toMatchObject({ code: "ENOENT" });
    for (const limit of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
      await expect(fileSystem.digest("dir", limit), String(limit)).rejects.toThrow(/non-negative safe integer/);
    }
  });

  it("changes nothing", async () => {
    const { root, fileSystem } = port();
    writeFileSync(path.join(root, "f.bin"), fileOf(100));
    const before = snapshot(root);
    await fileSystem.digest("f.bin", 100);
    expect(snapshot(root)).toEqual(before);
  });
});
