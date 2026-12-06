import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RddFailure, resolveWorkingDirectory } from "../src/index.js";

let root: string;

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-core-wd-")));
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

const dir = (...parts: string[]): string => {
  const full = path.join(root, ...parts);
  mkdirSync(full, { recursive: true });
  return full;
};

async function failureOf(promise: Promise<unknown>): Promise<RddFailure> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(RddFailure);
    return error as RddFailure;
  }
  throw new Error("expected resolution to fail");
}

describe("resolveWorkingDirectory: accepted", () => {
  it("defaults to the process working directory", async () => {
    vi.spyOn(process, "cwd").mockReturnValue(dir("here"));
    expect(await resolveWorkingDirectory()).toBe(path.join(root, "here"));
    expect(await resolveWorkingDirectory({ requested: undefined })).toBe(path.join(root, "here"));
  });

  it("resolves a relative request against the given base", async () => {
    dir("a", "b");
    expect(await resolveWorkingDirectory({ base: path.join(root, "a"), requested: "b" })).toBe(path.join(root, "a", "b"));
  });

  it("accepts an absolute request, ignoring the base", async () => {
    expect(await resolveWorkingDirectory({ base: "/", requested: dir("abs") })).toBe(path.join(root, "abs"));
  });

  it("normalizes . and .. segments", async () => {
    dir("a", "b");
    dir("c");
    expect(await resolveWorkingDirectory({ base: root, requested: "a/./b/../../c" })).toBe(path.join(root, "c"));
  });

  it("resolves .. lexically, before following symbolic links", async () => {
    const real = dir("real", "inner");
    dir("sibling");
    symlinkSync(real, path.join(root, "link"));
    // Through the link, "link/.." is "real" physically but "root" lexically; the rule is lexical.
    expect(await resolveWorkingDirectory({ base: root, requested: "link/../sibling" })).toBe(path.join(root, "sibling"));
  });

  it("supports spaces and non-ASCII characters", async () => {
    const odd = dir("with space", "Привіт-世界-é");
    expect(await resolveWorkingDirectory({ requested: odd })).toBe(odd);
  });

  it("returns the canonical path of a symlink to a directory", async () => {
    const real = dir("real");
    symlinkSync(real, path.join(root, "link"));
    expect(await resolveWorkingDirectory({ base: root, requested: "link" })).toBe(real);
  });

  it("resolves a nested directory to itself, ignoring marker files and ancestors", async () => {
    dir(".git");
    dir(".rdd");
    writeFileSync(path.join(root, ".rdd", "manifest.json"), "{}");
    const nested = dir("a", "b", "c");
    expect(await resolveWorkingDirectory({ requested: nested })).toBe(nested);
  });

  it("does not create or modify anything", async () => {
    await expect(resolveWorkingDirectory({ base: root, requested: "missing" })).rejects.toBeInstanceOf(RddFailure);
    expect(() => realpathSync(path.join(root, "missing"))).toThrow();
  });
});

describe("resolveWorkingDirectory: rejected", () => {
  it("rejects an empty request as a usage failure", async () => {
    const failure = await failureOf(resolveWorkingDirectory({ requested: "" }));
    expect(failure.category).toBe("usage");
    expect(failure.message).toBe("working directory must not be empty");
  });

  it("rejects a missing path as an operational failure naming the path", async () => {
    const failure = await failureOf(resolveWorkingDirectory({ base: root, requested: "missing" }));
    expect(failure.category).toBe("operational");
    expect(failure.message).toBe(`working directory does not exist: ${JSON.stringify(path.join(root, "missing"))}`);
  });

  it("rejects a file", async () => {
    writeFileSync(path.join(root, "file.txt"), "x");
    const failure = await failureOf(resolveWorkingDirectory({ base: root, requested: "file.txt" }));
    expect(failure.category).toBe("operational");
    expect(failure.message).toBe(`working directory is not a directory: ${JSON.stringify(path.join(root, "file.txt"))}`);
  });

  it("rejects a symbolic link to a file", async () => {
    writeFileSync(path.join(root, "file.txt"), "x");
    symlinkSync(path.join(root, "file.txt"), path.join(root, "link"));
    const failure = await failureOf(resolveWorkingDirectory({ base: root, requested: "link" }));
    expect(failure.message).toContain("is not a directory");
  });

  it("rejects a dangling symbolic link as missing", async () => {
    symlinkSync(path.join(root, "gone"), path.join(root, "dangling"));
    const failure = await failureOf(resolveWorkingDirectory({ base: root, requested: "dangling" }));
    expect(failure.message).toContain("does not exist");
  });

  it("rejects a symbolic link loop as not accessible", async () => {
    symlinkSync(path.join(root, "b"), path.join(root, "a"));
    symlinkSync(path.join(root, "a"), path.join(root, "b"));
    const failure = await failureOf(resolveWorkingDirectory({ base: root, requested: "a" }));
    expect(failure.message).toContain("is not accessible");
  });

  it("rejects a directory without read and search permission", async () => {
    // Running as root would make this meaningless; fail visibly instead of skipping.
    expect(process.getuid?.()).not.toBe(0);
    const locked = dir("locked");
    chmodSync(locked, 0o000);
    try {
      const failure = await failureOf(resolveWorkingDirectory({ base: root, requested: "locked" }));
      expect(failure.category).toBe("operational");
      expect(failure.message).toBe(`working directory is not accessible: ${JSON.stringify(locked)}`);
    } finally {
      chmodSync(locked, 0o755);
    }
  });

  it("rejects a path component that is too long as not accessible", async () => {
    const failure = await failureOf(resolveWorkingDirectory({ base: root, requested: "x".repeat(300) }));
    expect(failure.message).toContain("is not accessible");
  });

  it("fails when the process working directory has been deleted", async () => {
    const gone = path.join(root, "gone");
    const failure = await failureOf(resolveWorkingDirectory({ base: gone }));
    expect(failure.category).toBe("operational");
    expect(failure.message).toContain("does not exist");
  });

  it("fails when the process working directory cannot be read", async () => {
    vi.spyOn(process, "cwd").mockImplementation(() => {
      throw new Error("uv_cwd");
    });
    const failure = await failureOf(resolveWorkingDirectory());
    expect(failure.category).toBe("operational");
    expect(failure.message).toBe("current working directory is not accessible");
  });
});
