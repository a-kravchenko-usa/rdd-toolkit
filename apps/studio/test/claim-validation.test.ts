import { execFileSync } from "node:child_process";
import { existsSync, ftruncateSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { claimProject, readHolder } from "../src/server/claim.js";
import type { ClaimFileSystem } from "../src/server/claim.js";
import { LOCK_FILE, makeRoot, removeAll } from "./holder.js";

// Story v2/002, slice 2: the lock file is typed, opened and validated safely (PC-3, plan §4.11; FR-012, AC-017).

const created: string[] = [];
afterEach(() => removeAll(created));
// Story v2.2/004: the claim works on macOS (the lock is taken as the file opens) and on Linux (taken at once after, by flock); only another platform refuses.
const claimIt = process.platform === "darwin" || process.platform === "linux" ? it : it.skip;
const lockOf = (root: string): string => path.join(root, LOCK_FILE);
const generic = { pid: undefined, address: undefined };

describe("an unexpected object at the lock path is refused by its type, unopened", () => {
  claimIt("a directory", () => {
    const root = makeRoot(created);
    mkdirSync(lockOf(root));
    expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it is a directory)' });
    expect(lstatSync(lockOf(root)).isDirectory()).toBe(true);
    expect(readHolder(root)).toEqual(generic);
  });

  claimIt("a named pipe: refused without being opened, so nothing hangs", () => {
    const root = makeRoot(created);
    execFileSync("mkfifo", [lockOf(root)]);
    expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it is a named pipe)' });
    expect(lstatSync(lockOf(root)).isFIFO()).toBe(true);
    expect(readHolder(root)).toEqual(generic);
  });

  claimIt("a Unix socket", async () => {
    const root = makeRoot(created);
    const server = net.createServer();
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(lockOf(root), () => resolve());
    });
    try {
      expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it is a socket)' });
      expect(readHolder(root)).toEqual(generic);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  claimIt("every other type, by what the path's own status reports (devices cannot be created without privileges)", () => {
    const root = makeRoot(created);
    writeFileSync(lockOf(root), "");
    const real = lstatSync(lockOf(root));
    const asType = (type: "isCharacterDevice" | "isBlockDevice"): Partial<ClaimFileSystem> => ({
      lstat: (file) => {
        const stats = lstatSync(file);
        if (file !== lockOf(root)) return stats;
        return new Proxy(stats, {
          get: (target, property) => {
            if (property === "isFile") return () => false;
            if (property === type) return () => true;
            if (typeof property === "string" && property.startsWith("is")) return () => false;
            const value = Reflect.get(target, property) as unknown;
            return typeof value === "function" ? (value as () => unknown).bind(target) : value;
          },
        });
      },
    });
    expect(real.isFile()).toBe(true);
    expect(claimProject(root, { fileSystem: asType("isCharacterDevice") })).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it is a character device)' });
    expect(claimProject(root, { fileSystem: asType("isBlockDevice") })).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it is a block device)' });
  });
});

describe("the parent directory is checked before the file", () => {
  claimIt(".rdd replaced by a symbolic link: refused, and nothing is created at the link's target", () => {
    const root = makeRoot(created);
    const elsewhere = path.join(root, "elsewhere");
    mkdirSync(elsewhere);
    rmSync(path.join(root, ".rdd"), { recursive: true });
    symlinkSync(elsewhere, path.join(root, ".rdd"));
    expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd" cannot be used (it is a symbolic link)' });
    expect(readdirSync(elsewhere)).toEqual([]);
  });

  claimIt(".rdd that is a file, or missing: refused with the reason", () => {
    const root = makeRoot(created);
    rmSync(path.join(root, ".rdd"), { recursive: true });
    expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd" cannot be used (ENOENT)' });
    writeFileSync(path.join(root, ".rdd"), "x");
    expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd" cannot be used (it is not a directory)' });
  });

  claimIt(".rdd swapped for another directory between the check and the lock: retried, then the claim stands on the directory that is there", () => {
    const root = makeRoot(created);
    let swapped = false;
    const outcome = claimProject(root, {
      fileSystem: {
        open(file, flags, mode) {
          if (!swapped) {
            swapped = true;
            renameSync(path.join(root, ".rdd"), path.join(root, ".rdd-old"));
            mkdirSync(path.join(root, ".rdd"));
          }
          return openWith(file, flags, mode);
        },
      },
    });
    expect(outcome.status).toBe("claimed");
    if (outcome.status === "claimed") outcome.claim.end();
    expect(existsSync(lockOf(root))).toBe(false);
    expect(existsSync(path.join(root, ".rdd-old", "studio.lock"))).toBe(false);
  });
});

describe("the opened descriptor is validated", () => {
  claimIt("a file that belongs to another user is refused and a file this attempt created is removed", () => {
    const root = makeRoot(created);
    const outcome = claimProject(root, { uid: (process.getuid?.() ?? 0) + 1 });
    expect(outcome).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it belongs to another user)' });
    expect(existsSync(lockOf(root))).toBe(false);
  });

  claimIt("a leftover that cannot be claimed is kept byte for byte", () => {
    const root = makeRoot(created);
    const leftover = '{"format":1,"pid":77}';
    writeFileSync(lockOf(root), leftover);
    expect(claimProject(root, { uid: (process.getuid?.() ?? 0) + 1 }).status).toBe("unavailable");
    expect(readFileSync(lockOf(root), "utf8")).toBe(leftover);
  });

  claimIt("a write that fails after the lock is taken rolls the attempt back", () => {
    const root = makeRoot(created);
    const outcome = claimProject(root, {
      fileSystem: {
        write: () => {
          throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
        },
      },
    });
    expect(outcome).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (ENOSPC)' });
    expect(existsSync(lockOf(root))).toBe(false);
  });

  claimIt("a leftover is restored when its record cannot be written", () => {
    const root = makeRoot(created);
    const leftover = '{"format":1,"pid":88}';
    writeFileSync(lockOf(root), leftover);
    let failed = false;
    const outcome = claimProject(root, {
      fileSystem: {
        // Only the truncation of the new record fails; the restoring one works.
        truncate: (descriptor, length) => {
          if (!failed) {
            failed = true;
            throw Object.assign(new Error("denied"), { code: "EPERM" });
          }
          ftruncateSync(descriptor, length);
        },
      },
    });
    expect(outcome.status).toBe("unavailable");
    expect(readFileSync(lockOf(root), "utf8")).toBe(leftover);
  });
});

describe("the reader shows only what it can parse strictly", () => {
  it.each(["", "{", '{"format":1}', '{"format":1,"pid":3,"address":"http://example.net/"}', '{"format":1,"pid":3,"address":"http://127.0.0.1:99999999/"}'])("shows the generic result for %j", (content) => {
    const root = makeRoot(created);
    writeFileSync(lockOf(root), content);
    expect(readHolder(root)).toEqual(generic);
  });
});

const openWith: ClaimFileSystem["open"] = (file, flags, mode) => openSync(file, flags, mode);
