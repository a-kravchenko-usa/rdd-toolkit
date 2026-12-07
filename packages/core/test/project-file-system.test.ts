import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { isRoot, snapshot, tempDir, write } from "./initialization-helpers.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { TemporaryRecord } from "../src/initialization/project-file-system.js";

const forced = vi.hoisted(() => ({ value: undefined as Buffer | undefined }));
vi.mock("node:crypto", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:crypto")>();
  return { ...original, randomBytes: (size: number) => (forced.value !== undefined ? forced.value : original.randomBytes(size)) };
});

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

function projectWithRdd(): { root: string; port: ReturnType<typeof createProjectFileSystem> } {
  const root = tempDir();
  mkdirSync(path.join(root, ".rdd"));
  return { root, port: createProjectFileSystem(root) };
}

const INVALID = ["/etc/passwd", "../x", "a/../b", ".", "..", "a//b", "a\\b", "a\0b", "a/", "/a", "a b", "é", "_x"];
// Story 006 (plan PD-3): the read operations accept any safe folder name, under the read-path
// containment contract, so these four are valid for reads; every write operation keeps the strict rule.
const READ_ACCEPTED = ["a\\b", "a b", "é", "_x"];
const INVALID_READ = INVALID.filter((name) => !READ_ACCEPTED.includes(name));

describe("paths are project-relative and valid", () => {
  it("rejects every invalid path on every path-taking operation, touching nothing", async () => {
    const { root, port } = projectWithRdd();
    const outside = tempDir("rdd-core-init-outside-");
    const before = [snapshot(root), snapshot(outside)];
    const record = await port.writeTemporary(bytes("x"));
    const withTemporary = snapshot(root);
    for (const bad of [...INVALID_READ, outside, path.join(outside, "x")]) {
      await expect(port.inspect(bad), bad).rejects.toThrow(/invalid project path/);
    }
    for (const bad of [...INVALID_READ, outside, path.join(outside, "x")]) {
      await expect(port.readPrefix(bad, 4), bad).rejects.toThrow(/invalid project path/);
    }
    for (const bad of [...INVALID, outside, path.join(outside, "x")]) {
      await expect(port.makeDirectory(bad), bad).rejects.toThrow(/invalid project path/);
      await expect(port.publish(record, bad), bad).rejects.toThrow(/invalid project path/);
    }
    await expect(port.makeDirectory("")).rejects.toThrow(/invalid project path/);
    await expect(port.readPrefix("", 1)).rejects.toThrow(/invalid project path/);
    expect(snapshot(root)).toEqual(withTemporary);
    expect(snapshot(outside)).toEqual(before[1]);
  });

  it("requires an absolute root", () => {
    expect(() => createProjectFileSystem("relative")).toThrow(/absolute/);
  });

  it("allows the empty path for the root itself, to inspect and list only", async () => {
    const { port } = projectWithRdd();
    expect((await port.inspect(""))?.type).toBe("directory");
    expect(await port.listNames("")).toEqual([".rdd"]);
  });
});

describe("inspection and reading", () => {
  it("inspects without following links and reports types", async () => {
    const root = tempDir();
    const outside = tempDir("rdd-core-init-outside-");
    write(root, "file.txt", "abc");
    mkdirSync(path.join(root, "dir"));
    symlinkSync(outside, path.join(root, "link"));
    const port = createProjectFileSystem(root);
    expect(await port.inspect("file.txt")).toEqual({ type: "file", size: 3 });
    expect((await port.inspect("dir"))?.type).toBe("directory");
    expect((await port.inspect("link"))?.type).toBe("symbolic");
    expect(await port.inspect("missing")).toBeUndefined();
  });

  it("lists names non-recursively and refuses to list through a link or a file", async () => {
    const root = tempDir();
    write(root, "a/b/c.txt", "x");
    write(root, "file.txt", "x");
    symlinkSync(path.join(root, "a"), path.join(root, "link"));
    const port = createProjectFileSystem(root);
    expect((await port.listNames("a")).sort()).toEqual(["b"]);
    await expect(port.listNames("link")).rejects.toMatchObject({ code: "ENOTDIR" });
    await expect(port.listNames("file.txt")).rejects.toMatchObject({ code: "ENOTDIR" });
    await expect(port.listNames("missing")).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("reads a bounded prefix and refuses a link or a directory", async () => {
    const root = tempDir();
    write(root, "file.txt", "0123456789");
    symlinkSync(path.join(root, "file.txt"), path.join(root, "link"));
    mkdirSync(path.join(root, "dir"));
    const port = createProjectFileSystem(root);
    expect(new TextDecoder().decode(await port.readPrefix("file.txt", 4))).toBe("0123");
    expect(new TextDecoder().decode(await port.readPrefix("file.txt", 100))).toBe("0123456789");
    expect((await port.readPrefix("file.txt", 0)).length).toBe(0);
    await expect(port.readPrefix("link", 4)).rejects.toMatchObject({ code: expect.stringMatching(/ELOOP|EMLINK/) });
    await expect(port.readPrefix("dir", 4)).rejects.toMatchObject({ code: "EINVAL" });
  });
});

describe("directories are created one level at a time", () => {
  it("is never recursive: a missing parent fails and creates nothing", async () => {
    const root = tempDir();
    const port = createProjectFileSystem(root);
    await expect(port.makeDirectory("a/b")).rejects.toMatchObject({ code: "ENOENT" });
    expect(readdirSync(root)).toEqual([]);
    await port.makeDirectory("a");
    await port.makeDirectory("a/b");
    expect(lstatSync(path.join(root, "a", "b")).isDirectory()).toBe(true);
  });

  it("fails with EEXIST for anything already there, changing nothing", async () => {
    const root = tempDir();
    write(root, "file.txt", "keep");
    mkdirSync(path.join(root, "dir"));
    symlinkSync(root, path.join(root, "link"));
    const before = snapshot(root);
    const port = createProjectFileSystem(root);
    for (const existing of ["file.txt", "dir", "link"]) await expect(port.makeDirectory(existing), existing).rejects.toMatchObject({ code: "EEXIST" });
    expect(snapshot(root)).toEqual(before);
  });
});

describe("temporary files: creation, ownership and publication", () => {
  it("creates an exclusive, complete temporary file in .rdd and registers it", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("hello"));
    expect(record.path).toMatch(/^\.rdd\/init-[0-9a-f]{16}\.tmp$/);
    expect(readFileSync(path.join(root, ...record.path.split("/")), "utf8")).toBe("hello");
    const stat = lstatSync(path.join(root, ...record.path.split("/")), { bigint: true });
    expect([record.device, record.inode]).toEqual([stat.dev, stat.ino]);
    expect(port.pendingTemporaries()).toEqual([record]);
    expect(await port.verifyTemporary(record)).toBe("intact");
    const second = await port.writeTemporary(bytes("again"));
    expect(second.path).not.toBe(record.path);
    expect(readdirSync(path.join(root, ".rdd")).length).toBe(2);
  });

  it("is a mode without execute bits, and writes an empty file", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(new Uint8Array(0));
    const stat = lstatSync(path.join(root, ...record.path.split("/")));
    expect(stat.size).toBe(0);
    expect(stat.mode & 0o111).toBe(0);
  });

  it("fails when .rdd does not exist, creating nothing", async () => {
    const root = tempDir();
    const port = createProjectFileSystem(root);
    await expect(port.writeTemporary(bytes("x"))).rejects.toMatchObject({ code: "ENOENT" });
    expect(readdirSync(root)).toEqual([]);
    expect(port.pendingTemporaries()).toEqual([]);
  });

  it("never reuses an existing name: an existing file is left unchanged", async () => {
    const { root, port } = projectWithRdd();
    forced.value = Buffer.from("0123456789abcdef", "hex");
    try {
      write(root, ".rdd/init-0123456789abcdef.tmp", "someone else's file");
      const before = snapshot(root);
      await expect(port.writeTemporary(bytes("mine"))).rejects.toMatchObject({ code: "EEXIST" });
      expect(snapshot(root)).toEqual(before);
      expect(port.pendingTemporaries()).toEqual([]);
    } finally {
      forced.value = undefined;
    }
  });

  it("does not write through a link at the temporary name", async () => {
    const { root, port } = projectWithRdd();
    const outside = tempDir("rdd-core-init-outside-");
    write(outside, "victim.txt", "keep");
    forced.value = Buffer.from("fedcba9876543210", "hex");
    try {
      symlinkSync(path.join(outside, "victim.txt"), path.join(root, ".rdd", "init-fedcba9876543210.tmp"));
      await expect(port.writeTemporary(bytes("mine"))).rejects.toMatchObject({ code: "EEXIST" });
      expect(readFileSync(path.join(outside, "victim.txt"), "utf8")).toBe("keep");
    } finally {
      forced.value = undefined;
    }
  });

  it("detects a temporary file replaced by another file with the same name", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("mine"));
    write(root, ".rdd/other", "other");
    renameSync(path.join(root, ".rdd", "other"), path.join(root, ...record.path.split("/")));
    expect(await port.verifyTemporary(record)).toBe("changed");
  });

  it("publishes by creating a hard link: the final name appears complete, the temporary file remains, nothing is replaced", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("final content"));
    await port.publish(record, "result.txt");
    const target = lstatSync(path.join(root, "result.txt"), { bigint: true });
    expect(target.ino).toBe(record.inode);
    expect(readFileSync(path.join(root, "result.txt"), "utf8")).toBe("final content");
    expect(existsSync(path.join(root, ...record.path.split("/")))).toBe(true);
  });

  it("refuses to publish over an existing file, directory or link, changing nothing", async () => {
    const { root, port } = projectWithRdd();
    const outside = tempDir("rdd-core-init-outside-");
    write(root, "file.txt", "user file");
    mkdirSync(path.join(root, "dir"));
    symlinkSync(path.join(outside, "elsewhere"), path.join(root, "dangling"));
    const record = await port.writeTemporary(bytes("mine"));
    const before = [snapshot(root), snapshot(outside)];
    for (const target of ["file.txt", "dir", "dangling"]) await expect(port.publish(record, target), target).rejects.toMatchObject({ code: "EEXIST" });
    expect(snapshot(root)).toEqual(before[0]);
    expect(snapshot(outside)).toEqual(before[1]);
  });

  it("refuses to publish or remove anything that is not a record issued by this port", async () => {
    const { root, port } = projectWithRdd();
    const other = createProjectFileSystem(root);
    const record = await port.writeTemporary(bytes("mine"));
    const foreign = await other.writeTemporary(bytes("theirs"));
    const forged: TemporaryRecord = { path: record.path, device: record.device, inode: record.inode };
    const plant = ".rdd/init-aaaaaaaaaaaaaaaa.tmp";
    write(root, plant, "planted");
    const planted = lstatSync(path.join(root, ...plant.split("/")), { bigint: true });
    const plantedRecord: TemporaryRecord = { path: plant, device: planted.dev, inode: planted.ino };
    const before = snapshot(root);
    for (const bad of [forged, foreign, plantedRecord, { path: "unrelated.txt", device: 0n, inode: 0n }, "x" as unknown as TemporaryRecord]) {
      await expect(port.publish(bad, "target.txt")).rejects.toThrow(/not a temporary file of this run/);
      await expect(port.removeTemporary(bad)).rejects.toThrow(/not a temporary file of this run/);
      await expect(port.verifyTemporary(bad)).rejects.toThrow(/not a temporary file of this run/);
    }
    expect(snapshot(root)).toEqual(before);
    expect(readFileSync(path.join(root, ...plant.split("/")), "utf8")).toBe("planted");
  });

  it("refuses to publish a temporary file that changed, linking nothing", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("mine"));
    write(root, ".rdd/other", "other");
    renameSync(path.join(root, ".rdd", "other"), path.join(root, ...record.path.split("/")));
    await expect(port.publish(record, "result.txt")).rejects.toMatchObject({ code: "ESTALE" });
    expect(existsSync(path.join(root, "result.txt"))).toBe(false);
  });

  it("removes only the file it created: removal drops the record, an absent file counts as removed, a changed one is left alone", async () => {
    const { root, port } = projectWithRdd();
    const a = await port.writeTemporary(bytes("a"));
    await port.removeTemporary(a);
    expect(existsSync(path.join(root, ...a.path.split("/")))).toBe(false);
    expect(port.pendingTemporaries()).toEqual([]);

    const b = await port.writeTemporary(bytes("b"));
    rmSync(path.join(root, ...b.path.split("/")));
    await port.removeTemporary(b);
    expect(port.pendingTemporaries()).toEqual([]);

    const c = await port.writeTemporary(bytes("c"));
    write(root, ".rdd/other", "other");
    renameSync(path.join(root, ".rdd", "other"), path.join(root, ...c.path.split("/")));
    await expect(port.removeTemporary(c)).rejects.toMatchObject({ code: "ESTALE" });
    expect(readFileSync(path.join(root, ...c.path.split("/")), "utf8")).toBe("other");
    expect(port.pendingTemporaries()).toEqual([c]);
  });

  it.skipIf(isRoot)("a permission failure while removing leaves the record pending and the file in place", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("x"));
    chmodSync(path.join(root, ".rdd"), 0o500);
    try {
      await expect(port.removeTemporary(record)).rejects.toMatchObject({ code: expect.stringMatching(/EACCES|EPERM/) });
    } finally {
      chmodSync(path.join(root, ".rdd"), 0o700);
    }
    expect(port.pendingTemporaries()).toEqual([record]);
  });
});
