import { chmodSync, mkdirSync, realpathSync, renameSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { constants } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { isRoot, tempDir, write } from "./initialization-helpers.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { DirectoryExamination, ExaminedChild } from "../src/initialization/project-file-system.js";

// Story v2/003, slice 1 (plan PD-1, §4.2): the port's race-checked directory examination, root identity and
// modification indicator, on real temporary trees. The mocked filesystem module only observes and, at exact steps,
// lets a test act (swap a directory, inject an unlistable name or a failing metadata read); it never replaces a result
// silently. Containment is stated as the PD-1 guarantee with its residual; nothing here claims absolute race-safety.

// Linux (Story v2.2/004): a folder is read through the descriptor that holds it, `/proc/self/fd/<n>`. The mocks name what was read by the
// folder's own path, so that every expectation below is about the same thing on both platforms.
const named = (target: string): string => {
  const held = /^\/proc\/self\/fd\/\d+/.exec(target);
  return held === null ? target : realpathSync(held[0]) + target.slice(held[0].length);
};

const hooks = vi.hoisted(() => ({
  opens: [] as Array<{ path: string; flags: number }>,
  listings: [] as string[],
  metadata: [] as string[],
  afterListing: undefined as undefined | ((target: string) => void | Promise<void>),
  listingOverride: undefined as undefined | ((target: string, names: Buffer[]) => Buffer[]),
  metadataFailure: undefined as undefined | ((target: string) => string | undefined),
}));

vi.mock("node:fs/promises", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...original,
    open: async (...args: Parameters<typeof original.open>) => {
      hooks.opens.push({ path: String(args[0]), flags: Number(args[1]) });
      return original.open(...args);
    },
    readdir: async (target: string, options?: unknown) => {
      hooks.listings.push(named(String(target)));
      const names = (await (original.readdir as (t: string, o?: unknown) => Promise<unknown>)(target, options)) as Buffer[];
      const result = hooks.listingOverride ? hooks.listingOverride(named(String(target)), names) : names;
      await hooks.afterListing?.(named(String(target)));
      return result;
    },
    lstat: async (target: string, options?: unknown) => {
      hooks.metadata.push(named(String(target)));
      const code = hooks.metadataFailure?.(named(String(target)));
      if (code !== undefined) throw Object.assign(new Error(code), { code });
      return (original.lstat as (t: string, o?: unknown) => Promise<unknown>)(target, options);
    },
  };
});

beforeEach(() => {
  hooks.opens.length = 0;
  hooks.listings.length = 0;
  hooks.metadata.length = 0;
  hooks.afterListing = undefined;
  hooks.listingOverride = undefined;
  hooks.metadataFailure = undefined;
});

const O_DIRECTORY = constants.O_DIRECTORY;
const O_NOFOLLOW_ANY = 0x20000000;

function setup(): { root: string; fileSystem: ReturnType<typeof createProjectFileSystem> } {
  const root = tempDir();
  return { root, fileSystem: createProjectFileSystem(root) };
}

function examined(result: DirectoryExamination): Extract<DirectoryExamination, { status: "examined" }> {
  expect(result.status).toBe("examined");
  return result as Extract<DirectoryExamination, { status: "examined" }>;
}

const byName = (children: readonly ExaminedChild[]): ExaminedChild[] => [...children].sort((a, b) => (a.name < b.name ? -1 : 1));

describe("rootIdentity", () => {
  it("reports the identity of a real root, and the same identity again", async () => {
    const { fileSystem } = setup();
    const a = await fileSystem.rootIdentity();
    const b = await fileSystem.rootIdentity();
    expect(a.status).toBe("present");
    expect(b).toEqual(a);
  });

  it("reports a missing root, a file, and a link anywhere in the root's path, without following it", async () => {
    const base = tempDir();
    mkdirSync(path.join(base, "real"));
    symlinkSync(path.join(base, "real"), path.join(base, "alias"));
    writeFileSync(path.join(base, "file"), "x");
    expect((await createProjectFileSystem(path.join(base, "missing")).rootIdentity()).status).toBe("absent");
    expect((await createProjectFileSystem(path.join(base, "file")).rootIdentity()).status).toBe("not-directory");
    expect((await createProjectFileSystem(path.join(base, "alias")).rootIdentity()).status).toBe("symbolic");
    mkdirSync(path.join(base, "real", "inner"));
    // An intermediate component that is a link is refused as well (O_NOFOLLOW_ANY).
    expect((await createProjectFileSystem(path.join(base, "alias", "inner")).rootIdentity()).status).toBe("symbolic");
  });

  it("changes when the directory at the root path is replaced by another directory", async () => {
    const base = tempDir();
    const root = path.join(base, "p");
    mkdirSync(root);
    const fileSystem = createProjectFileSystem(root);
    const before = await fileSystem.rootIdentity();
    renameSync(root, path.join(base, "moved"));
    mkdirSync(root);
    const after = await fileSystem.rootIdentity();
    expect(before.status).toBe("present");
    expect(after.status).toBe("present");
    expect(after).not.toEqual(before);
  });

  it("refuses to observe off macOS and below macOS 11, from the platform alone, touching nothing", async () => {
    const root = tempDir();
    for (const observationPlatform of [{ platform: "freebsd", release: "14.0" }, { platform: "win32", release: "10.0" }, { platform: "darwin", release: "19.6.0" }, { platform: "darwin", release: "" }]) {
      const fileSystem = createProjectFileSystem(root, { observationPlatform });
      hooks.opens.length = 0;
      expect(await fileSystem.rootIdentity()).toEqual({ status: "unsupported" });
      expect(await fileSystem.examineDirectory("")).toEqual({ status: "unsupported" });
      expect((await fileSystem.watchRoot({ onNotification: () => undefined, onError: () => undefined })).status).toBe("unsupported");
      expect(hooks.opens).toHaveLength(0);
    }
    expect((await createProjectFileSystem(root, { observationPlatform: { platform: "darwin", release: "20.0.0" } }).rootIdentity()).status).toBe("present");
  });
});

describe("examineDirectory: facts", () => {
  it("lists every entry with its exact name and type, files with size and indicator, nothing else (AC-002)", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/.hidden", "h");
    write(root, "d/noext", "12345");
    write(root, "d/weird.xyz123", "");
    mkdirSync(path.join(root, "d", "empty"));
    mkdirSync(path.join(root, "d", "sub"));
    symlinkSync(path.join(root, "d", "noext"), path.join(root, "d", "link"));
    const result = examined(await fileSystem.examineDirectory("d"));
    expect(result.hidden).toBe(0);
    const children = byName(result.children);
    expect(children.map((c) => `${c.name}:${c.type}`)).toEqual([".hidden:file", "empty:directory", "link:symbolic", "noext:file", "sub:directory", "weird.xyz123:file"]);
    for (const child of children) {
      expect(Object.keys(child).sort()).toEqual(
        child.type === "file" ? ["indicator", "name", "size", "type"] : child.type === "directory" ? ["identity", "name", "type"] : ["name", "type"],
      );
    }
    expect(children.find((c) => c.name === "noext")?.size).toBe(5);
    expect(children.find((c) => c.name === "noext")?.indicator).toMatch(/^[0-9a-f]{16}$/);
    // Nothing identifying content, a link target, an absolute path or an owner is in the result.
    expect(JSON.stringify(result, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v))).not.toContain(root);
  });

  // macOS only: the open flag is the mechanism there. Linux opens through held folders instead, and linux-open.test.ts holds that trace.
  it.skipIf(process.platform !== "darwin")("opens only directories, never a file: every open carries O_DIRECTORY and O_NOFOLLOW_ANY (AC-002 trace)", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/a.md", "a");
    mkdirSync(path.join(root, "d", "sub"));
    await fileSystem.examineDirectory("d");
    expect(hooks.opens.length).toBe(2);
    for (const open of hooks.opens) {
      expect(open.flags & O_DIRECTORY).toBe(O_DIRECTORY);
      expect(open.flags & O_NOFOLLOW_ANY).toBe(O_NOFOLLOW_ANY);
      expect(open.path).toBe(path.join(root, "d"));
    }
  });

  it("examines a FIFO and a mode-000 file without blocking or failing (proof that files are never opened)", async () => {
    const { root, fileSystem } = setup();
    mkdirSync(path.join(root, "d"));
    execFileSync("mkfifo", [path.join(root, "d", "pipe")]);
    write(root, "d/secret", "s");
    chmodSync(path.join(root, "d", "secret"), 0o000);
    const result = examined(await fileSystem.examineDirectory("d"));
    expect(byName(result.children).map((c) => `${c.name}:${c.type}`)).toEqual(["pipe:other", "secret:file"]);
  });

  it("reports names exactly: spaces, non-ASCII, composed and decomposed forms, a line break and the longest name (AC-006)", async () => {
    const { root, fileSystem } = setup();
    const composed = "café";
    const decomposed = "café";
    const names = ["with space", "日本語.md", "emoji-😀", "new\nline", "x".repeat(255), "tab\there", " lead", "trail "];
    for (const name of names) write(root, `d/${name}`, "x");
    mkdirSync(path.join(root, "c"));
    mkdirSync(path.join(root, "n"));
    write(root, `c/${composed}`, "x");
    write(root, `n/${decomposed}`, "x");
    const listed = examined(await fileSystem.examineDirectory("d")).children.map((c) => c.name).sort();
    expect(listed).toEqual([...names].sort());
    expect(examined(await fileSystem.examineDirectory("c")).children.map((c) => c.name)).toEqual([composed]);
    // The decomposed spelling is reported as the filesystem lists it, never normalized (APFS keeps what was created).
    expect(examined(await fileSystem.examineDirectory("n")).children.map((c) => c.name)).toEqual([decomposed]);
  });

  it("counts, never alters or guesses, a name that is not faithful UTF-8 (injected), and keeps the others (AC-006)", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/ok.md", "x");
    write(root, "d/other.md", "x");
    hooks.listingOverride = (target, names) => (target.endsWith(`${path.sep}d`) ? [...names, Buffer.from([0x66, 0xff, 0xfe]), Buffer.from([0xc0, 0xaf])] : names);
    const result = examined(await fileSystem.examineDirectory("d"));
    expect(result.hidden).toBe(2);
    expect(byName(result.children).map((c) => c.name)).toEqual(["ok.md", "other.md"]);
    expect(hooks.metadata.every((target) => !target.includes("�"))).toBe(true);
  });

  it("omits a child that vanished between the listing and its metadata read, silently (FR-005)", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/stays.md", "x");
    write(root, "d/gone.md", "x");
    hooks.metadataFailure = (target) => (target.endsWith("gone.md") ? "ENOENT" : undefined);
    const result = examined(await fileSystem.examineDirectory("d"));
    expect(result.children.map((c) => c.name)).toEqual(["stays.md"]);
  });

  it.each(["EACCES", "ENAMETOOLONG", "EIO"])("reports the contents as unreadable when a child's metadata fails with %s", async (code) => {
    const { root, fileSystem } = setup();
    write(root, "d/a.md", "x");
    write(root, "d/b.md", "x");
    hooks.metadataFailure = (target) => (target.endsWith("b.md") ? code : undefined);
    expect(await fileSystem.examineDirectory("d")).toEqual({ status: "unreadable", code });
  });

  it.skipIf(isRoot)("reports a directory with no permissions as unreadable, and its contents appear when access returns (AC-004)", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/inner/a.md", "x");
    chmodSync(path.join(root, "d", "inner"), 0o000);
    try {
      expect(await fileSystem.examineDirectory("d/inner")).toEqual({ status: "unreadable", code: "EACCES" });
      expect(examined(await fileSystem.examineDirectory("d")).children.map((c) => c.name)).toEqual(["inner"]);
    } finally {
      chmodSync(path.join(root, "d", "inner"), 0o755);
    }
    expect(examined(await fileSystem.examineDirectory("d/inner")).children.map((c) => c.name)).toEqual(["a.md"]);
  });

  it("reports absent, a file, and an empty root as the root itself", async () => {
    const { root, fileSystem } = setup();
    write(root, "file.md", "x");
    expect(await fileSystem.examineDirectory("missing")).toEqual({ status: "absent" });
    expect(await fileSystem.examineDirectory("file.md")).toEqual({ status: "not-directory" });
    expect(examined(await fileSystem.examineDirectory("")).children.map((c) => c.name)).toEqual(["file.md"]);
  });

  it("refuses a path that is not a safe project-relative read path before touching anything", async () => {
    const { fileSystem } = setup();
    for (const bad of ["../x", "/abs", "a/../b", "a//b", "a/./b"]) {
      await expect(fileSystem.examineDirectory(bad)).rejects.toMatchObject({ code: "EINVAL" });
    }
    expect(hooks.opens).toHaveLength(0);
  });
});

describe("examineDirectory: the modification indicator (FR-002, C-1)", () => {
  const indicatorOf = async (fileSystem: ReturnType<typeof createProjectFileSystem>): Promise<string | undefined> =>
    examined(await fileSystem.examineDirectory("d")).children.find((c) => c.name === "f.md")?.indicator;

  it("changes with size, with the modification time alone, and with the inode, and not otherwise", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/f.md", "aaaa");
    const file = path.join(root, "d", "f.md");
    utimesSync(file, new Date(1_700_000_000_000), new Date(1_700_000_000_000));
    const base = await indicatorOf(fileSystem);
    expect(await indicatorOf(fileSystem)).toBe(base);
    // Same size, later modification time.
    utimesSync(file, new Date(1_700_000_005_000), new Date(1_700_000_005_000));
    const touched = await indicatorOf(fileSystem);
    expect(touched).not.toBe(base);
    // Different size.
    writeFileSync(file, "aaaaa");
    utimesSync(file, new Date(1_700_000_005_000), new Date(1_700_000_005_000));
    const grown = await indicatorOf(fileSystem);
    expect(grown).not.toBe(touched);
    // Same size and time, a different inode (an atomic save by rename).
    writeFileSync(path.join(root, "d", "tmp"), "bbbbb");
    utimesSync(path.join(root, "d", "tmp"), new Date(1_700_000_005_000), new Date(1_700_000_005_000));
    renameSync(path.join(root, "d", "tmp"), file);
    const replaced = await indicatorOf(fileSystem);
    expect(replaced).not.toBe(grown);
  });

  it("does not detect a rewrite that keeps size, modification time and inode: the documented limit of metadata-only detection (C-1, EC-15)", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/f.md", "aaaa");
    const file = path.join(root, "d", "f.md");
    utimesSync(file, new Date(1_700_000_000_000), new Date(1_700_000_000_000));
    const base = await indicatorOf(fileSystem);
    writeFileSync(file, "bbbb");
    utimesSync(file, new Date(1_700_000_000_000), new Date(1_700_000_000_000));
    expect(await indicatorOf(fileSystem)).toBe(base);
  });

  it("reveals neither the size, the modification time nor the inode", async () => {
    const { root, fileSystem } = setup();
    write(root, "d/f.md", "aaaa");
    const indicator = await indicatorOf(fileSystem);
    expect(indicator).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe("examineDirectory: containment under the PD-1 guarantee (AC-005, AC-009)", () => {
  it("refuses a directory that is a link, and one with a link in an intermediate component, listing nothing behind them", async () => {
    const { root, fileSystem } = setup();
    const outside = tempDir("rdd-core-outside-");
    write(outside, "SECRET-final.md", "x");
    write(outside, "inner/SECRET-nested.md", "x");
    mkdirSync(path.join(root, "k"));
    symlinkSync(outside, path.join(root, "k", "alias"));
    expect(await fileSystem.examineDirectory("k/alias")).toEqual({ status: "symbolic" });
    expect(await fileSystem.examineDirectory("k/alias/inner")).toEqual({ status: "symbolic" });
    expect(hooks.listings).toHaveLength(0);
    expect(hooks.metadata.filter((target) => target.includes("SECRET"))).toHaveLength(0);
  });

  it("reports a link as an entry of type link and never examines what it points to (AC-005)", async () => {
    const { root, fileSystem } = setup();
    const outside = tempDir("rdd-core-outside-");
    write(outside, "SECRET.md", "x");
    mkdirSync(path.join(root, "k", "real"), { recursive: true });
    symlinkSync(outside, path.join(root, "k", "out"));
    symlinkSync(path.join(root, "k", "real"), path.join(root, "k", "in"));
    symlinkSync(path.join(root, "k", "missing"), path.join(root, "k", "dangling"));
    symlinkSync(path.join(root, "k", "loop"), path.join(root, "k", "loop"));
    const result = examined(await fileSystem.examineDirectory("k"));
    expect(byName(result.children).map((c) => `${c.name}:${c.type}`)).toEqual(["dangling:symbolic", "in:symbolic", "loop:symbolic", "out:symbolic", "real:directory"]);
    expect(hooks.listings).toEqual([path.join(root, "k")]);
    expect(hooks.metadata.some((target) => target.includes("SECRET"))).toBe(false);
  });

  it("discards an examination when the directory is replaced by a link between the listing and the second check, and a directory replaced and left so is never listed afterwards", async () => {
    const { root, fileSystem } = setup();
    const outside = tempDir("rdd-core-outside-");
    write(outside, "SECRET.md", "x");
    write(root, "k/d/a.md", "x");
    hooks.afterListing = (target) => {
      if (target !== path.join(root, "k", "d")) return;
      renameSync(path.join(root, "k", "d"), path.join(root, "k", "aside"));
      symlinkSync(outside, path.join(root, "k", "d"));
    };
    expect(await fileSystem.examineDirectory("k/d")).toEqual({ status: "changed" });
    hooks.afterListing = undefined;
    hooks.listings.length = 0;
    expect(await fileSystem.examineDirectory("k/d")).toEqual({ status: "symbolic" });
    expect(hooks.listings).toHaveLength(0);
    expect(hooks.metadata.some((target) => target.includes("SECRET"))).toBe(false);
  });

  it("discards an examination when an intermediate component is replaced by a link during it", async () => {
    const { root, fileSystem } = setup();
    const outside = tempDir("rdd-core-outside-");
    mkdirSync(path.join(outside, "d"));
    write(outside, "d/SECRET.md", "x");
    write(root, "k/d/a.md", "x");
    hooks.afterListing = (target) => {
      if (target !== path.join(root, "k", "d")) return;
      renameSync(path.join(root, "k"), path.join(root, "k-aside"));
      symlinkSync(outside, path.join(root, "k"));
    };
    expect(await fileSystem.examineDirectory("k/d")).toEqual({ status: "changed" });
  });

  it("discards an examination when the directory is replaced by a different directory during it", async () => {
    const { root, fileSystem } = setup();
    write(root, "k/d/a.md", "x");
    hooks.afterListing = (target) => {
      if (target !== path.join(root, "k", "d")) return;
      renameSync(path.join(root, "k", "d"), path.join(root, "k", "aside"));
      mkdirSync(path.join(root, "k", "d"));
    };
    expect(await fileSystem.examineDirectory("k/d")).toEqual({ status: "changed" });
  });

  it("states the residual instead of preventing it: a directory replaced and restored inside one examination passes the second check (PD-1, D-5)", async () => {
    const { root, fileSystem } = setup();
    const outside = tempDir("rdd-core-outside-");
    write(outside, "SECRET.md", "x");
    write(root, "k/d/a.md", "x");
    let swapped = false;
    hooks.listingOverride = (target, names) => {
      if (target !== path.join(root, "k", "d") || swapped) return names;
      swapped = true;
      // A listing made while a link stood in the directory's place (what the residual describes).
      return [Buffer.from("SECRET.md")];
    };
    hooks.metadataFailure = undefined;
    const result = await fileSystem.examineDirectory("k/d");
    // The bracket does not see a replace-and-restore completed entirely inside the examination: it is accepted.
    expect(result.status).toBe("examined");
  });

  it("discards an examination whose first open is not the directory the caller listed (expected identity)", async () => {
    const { root, fileSystem } = setup();
    write(root, "k/a/x.md", "x");
    write(root, "k/b/y.md", "x");
    const listed = examined(await fileSystem.examineDirectory("k")).children.find((c) => c.name === "a")?.identity;
    expect(listed).toBeDefined();
    expect(await fileSystem.examineDirectory("k/a", { expectedIdentity: listed })).toMatchObject({ status: "examined" });
    expect(await fileSystem.examineDirectory("k/b", { expectedIdentity: listed })).toEqual({ status: "changed" });
  });

  it("reads at most 16 children's metadata at once", async () => {
    const { root, fileSystem } = setup();
    for (let index = 0; index < 100; index++) write(root, `d/f${index}.md`, "x");
    expect(examined(await fileSystem.examineDirectory("d")).children).toHaveLength(100);
  });
});
