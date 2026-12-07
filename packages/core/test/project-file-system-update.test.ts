import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isRoot, snapshot, tempDir, write } from "./initialization-helpers.js";
import { UPDATE_LOCK_PATH, createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { TemporaryRecord } from "../src/initialization/project-file-system.js";

// Story 007, slice 2: the additive port capabilities for updates (plan PD-3, PD-4): `inspectMetadata`,
// the `mode` of `writeTemporary`, `replace`, and the coordination transitions A0 to A4.

type Hook = (original: (...args: never[]) => unknown, ...args: unknown[]) => unknown;

const hooks = vi.hoisted(() => ({ link: undefined, unlink: undefined, lstat: undefined, readdir: undefined, open: undefined, rename: undefined }) as Record<string, Hook | undefined>);

vi.mock("node:fs/promises", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs/promises")>();
  const wrap =
    (name: string) =>
    (...args: unknown[]): unknown => {
      const hook = hooks[name];
      const real = (original as unknown as Record<string, (...a: unknown[]) => unknown>)[name] as (...a: never[]) => unknown;
      return hook === undefined ? real(...(args as never[])) : hook(real, ...args);
    };
  return { ...original, link: wrap("link"), unlink: wrap("unlink"), lstat: wrap("lstat"), readdir: wrap("readdir"), open: wrap("open"), rename: wrap("rename") };
});

afterEach(() => {
  for (const name of Object.keys(hooks)) hooks[name] = undefined;
});

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

function projectWithRdd(): { root: string; port: ReturnType<typeof createProjectFileSystem> } {
  const root = tempDir();
  mkdirSync(path.join(root, ".rdd"));
  return { root, port: createProjectFileSystem(root) };
}

const fullPath = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const errno = (code: string): Error => Object.assign(new Error(`injected ${code}`), { code });
const distFile = path.resolve(import.meta.dirname, "../dist/initialization/project-file-system.js");

/** Runs a script in a child process whose file-creation mask is `mask`; the test runner's own mask is never changed. */
function underMask(mask: number, body: string): unknown {
  const script = `process.umask(${mask}); const { createProjectFileSystem } = await import(${JSON.stringify(pathToFileURL(distFile).href)}); ${body}`;
  return JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" }));
}

describe("inspectMetadata", () => {
  it("reports type, size, permission bits and link count, never following links", async () => {
    const { root, port } = projectWithRdd();
    write(root, "file.txt", "four");
    chmodSync(path.join(root, "file.txt"), 0o600);
    expect(await port.inspectMetadata("file.txt")).toEqual({ type: "file", size: 4, mode: 0o600, links: 1 });
    linkSync(path.join(root, "file.txt"), path.join(root, "second.txt"));
    expect((await port.inspectMetadata("file.txt"))?.links).toBe(2);
    mkdirSync(path.join(root, "dir"));
    expect((await port.inspectMetadata("dir"))?.type).toBe("directory");
    symlinkSync(path.join(root, "file.txt"), path.join(root, "link"));
    expect(await port.inspectMetadata("link")).toMatchObject({ type: "symbolic" });
  });

  it.each([0o644, 0o600, 0o444, 0o664, 0o755])("reports the bits %o exactly", async (mode) => {
    const { root, port } = projectWithRdd();
    write(root, "f", "x");
    chmodSync(path.join(root, "f"), mode);
    expect((await port.inspectMetadata("f"))?.mode).toBe(mode);
  });

  it("reports a set-user-ID, set-group-ID and sticky bit as part of the bits", async () => {
    const { root, port } = projectWithRdd();
    write(root, "f", "x");
    chmodSync(path.join(root, "f"), 0o4755);
    expect((await port.inspectMetadata("f"))?.mode).toBe(0o4755);
  });

  it("returns undefined when nothing exists, and refuses an unsafe path with EINVAL without touching anything", async () => {
    const { root, port } = projectWithRdd();
    expect(await port.inspectMetadata("missing")).toBeUndefined();
    const before = snapshot(root);
    for (const bad of ["../x", "a/../b", "/etc", "a//b"]) await expect(port.inspectMetadata(bad), bad).rejects.toMatchObject({ code: "EINVAL" });
    expect(snapshot(root)).toEqual(before);
  });

  it("allows the empty path for the root", async () => {
    const { port } = projectWithRdd();
    expect((await port.inspectMetadata(""))?.type).toBe("directory");
  });
});

describe("writeTemporary with a mode", () => {
  it("is unchanged without an option: the default creation bits, and the received bits are reported", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("x"));
    expect(record.mode).toBe(lstatSync(fullPath(root, record.path)).mode & 0o7777);
  });

  it("requests the bits and reports the bits actually received", async () => {
    const { root, port } = projectWithRdd();
    const mask = process.umask();
    for (const requested of [0o600, 0o644, 0o444]) {
      const record = await port.writeTemporary(bytes("x"), { mode: requested });
      expect(record.mode).toBe(requested & ~mask & 0o777);
      expect(lstatSync(fullPath(root, record.path)).mode & 0o7777).toBe(record.mode);
    }
  });

  it("never gives the file more than was requested, under any mask (checked in a child process under masks 022 and 077)", () => {
    const body = `
      import("node:fs").then(async (fs) => {
        const os = await import("node:os"); const path = await import("node:path");
        const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rdd-mask-")));
        fs.mkdirSync(path.join(root, ".rdd"));
        const port = createProjectFileSystem(root);
        const out = {};
        for (const requested of [0o644, 0o664, 0o600, 0o444]) out[requested.toString(8)] = (await port.writeTemporary(new Uint8Array(1), { mode: requested })).mode.toString(8);
        fs.rmSync(root, { recursive: true, force: true });
        console.log(JSON.stringify(out));
      });`;
    expect(underMask(0o022, body)).toEqual({ "644": "644", "664": "644", "600": "600", "444": "444" });
    expect(underMask(0o077, body)).toEqual({ "644": "600", "664": "600", "600": "600", "444": "400" });
  });

  it.each([0o1000, 0o4755, -1, 1.5, Number.NaN])("refuses the invalid request %s before creating anything", async (mode) => {
    const { root, port } = projectWithRdd();
    const before = snapshot(root);
    await expect(port.writeTemporary(bytes("x"), { mode })).rejects.toThrow(RangeError);
    expect(snapshot(root)).toEqual(before);
    expect(port.pendingTemporaries()).toEqual([]);
  });

  it("still creates exclusively: an existing file at the name is never reused", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("a"), { mode: 0o600 });
    expect(existsSync(fullPath(root, record.path))).toBe(true);
    expect(readdirSync(path.join(root, ".rdd"))).toHaveLength(1);
  });
});

describe("replace", () => {
  it("replaces an existing file with the temporary file's content and permission bits, atomically (the temporary's identity becomes the target's)", async () => {
    const { root, port } = projectWithRdd();
    write(root, "doc.md", "old content");
    chmodSync(path.join(root, "doc.md"), 0o600);
    const record = await port.writeTemporary(bytes("new content"), { mode: 0o600 });
    await port.replace(record, "doc.md");
    expect(readFileSync(path.join(root, "doc.md"), "utf8")).toBe("new content");
    const stat = lstatSync(path.join(root, "doc.md"), { bigint: true });
    expect(stat.ino).toBe(record.inode);
    expect(Number(stat.mode & 0o7777n)).toBe(record.mode);
    expect(existsSync(fullPath(root, record.path))).toBe(false);
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
  });

  it("drops the record once the replacement happened: it cannot be used again", async () => {
    const { root, port } = projectWithRdd();
    write(root, "doc.md", "old");
    const record = await port.writeTemporary(bytes("new"));
    await port.replace(record, "doc.md");
    expect(port.pendingTemporaries()).toEqual([]);
    await expect(port.replace(record, "doc.md")).rejects.toThrow(/not a temporary file of this run/);
    await expect(port.removeTemporary(record)).rejects.toThrow(/not a temporary file of this run/);
  });

  it("also creates when nothing exists at the target (the call itself never decides whether to replace)", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("fresh"));
    await port.replace(record, "new.md");
    expect(readFileSync(path.join(root, "new.md"), "utf8")).toBe("fresh");
  });

  it("refuses a record of another port, a forged record and a record whose file was changed (ESTALE), replacing nothing", async () => {
    const { root, port } = projectWithRdd();
    const other = createProjectFileSystem(root);
    write(root, "doc.md", "old");
    const foreign = await other.writeTemporary(bytes("foreign"));
    const forged: TemporaryRecord = { path: foreign.path, device: foreign.device, inode: foreign.inode };
    await expect(port.replace(foreign, "doc.md")).rejects.toThrow(/not a temporary file of this run/);
    await expect(port.replace(forged, "doc.md")).rejects.toThrow(/not a temporary file of this run/);
    const record = await port.writeTemporary(bytes("mine"));
    rmSync(fullPath(root, record.path));
    write(root, record.path, "swapped in");
    await expect(port.replace(record, "doc.md")).rejects.toMatchObject({ code: "ESTALE" });
    rmSync(fullPath(root, record.path));
    await expect(port.replace(record, "doc.md")).rejects.toMatchObject({ code: "ESTALE" });
    expect(readFileSync(path.join(root, "doc.md"), "utf8")).toBe("old");
    expect(port.pendingTemporaries()).toEqual([record]);
  });

  it("refuses an invalid target path, replacing nothing", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("x"));
    const before = snapshot(root);
    for (const bad of ["", "/etc/passwd", "../x", "a/../b", ".", "a//b", "a\\b", "a b"]) await expect(port.replace(record, bad), bad).rejects.toThrow(/invalid project path/);
    expect(snapshot(root)).toEqual(before);
  });

  it("fails on a directory at the target, leaving the directory and the temporary file", async () => {
    const { root, port } = projectWithRdd();
    mkdirSync(path.join(root, "dir"));
    write(root, "dir/inside", "keep");
    const record = await port.writeTemporary(bytes("x"));
    await expect(port.replace(record, "dir")).rejects.toMatchObject({ code: expect.stringMatching(/^(EISDIR|ENOTEMPTY|EEXIST|EPERM)$/) });
    expect(readFileSync(path.join(root, "dir", "inside"), "utf8")).toBe("keep");
    expect(existsSync(fullPath(root, record.path))).toBe(true);
    expect(port.pendingTemporaries()).toEqual([record]);
  });

  it("replaces a link at the target without following it", async () => {
    const { root, port } = projectWithRdd();
    const outside = tempDir("rdd-core-init-outside-");
    write(outside, "victim.txt", "keep");
    symlinkSync(path.join(outside, "victim.txt"), path.join(root, "link.md"));
    const record = await port.writeTemporary(bytes("new"));
    await port.replace(record, "link.md");
    expect(lstatSync(path.join(root, "link.md")).isFile()).toBe(true);
    expect(readFileSync(path.join(root, "link.md"), "utf8")).toBe("new");
    expect(readFileSync(path.join(outside, "victim.txt"), "utf8")).toBe("keep");
  });

  it("leaves other hard links of the old file with the old content", async () => {
    const { root, port } = projectWithRdd();
    write(root, "doc.md", "old");
    linkSync(path.join(root, "doc.md"), path.join(root, "other-name.md"));
    const record = await port.writeTemporary(bytes("new"));
    await port.replace(record, "doc.md");
    expect(readFileSync(path.join(root, "doc.md"), "utf8")).toBe("new");
    expect(readFileSync(path.join(root, "other-name.md"), "utf8")).toBe("old");
  });

  it("fails with ENOENT when the target's directory is missing, keeping the record and the temporary file", async () => {
    const { root, port } = projectWithRdd();
    const record = await port.writeTemporary(bytes("x"));
    await expect(port.replace(record, "missing/doc.md")).rejects.toMatchObject({ code: "ENOENT" });
    expect(existsSync(fullPath(root, record.path))).toBe(true);
    expect(port.pendingTemporaries()).toEqual([record]);
  });

  it("keeps the record when the system refuses the replacement (an injected failure)", async () => {
    const { root, port } = projectWithRdd();
    write(root, "doc.md", "old");
    const record = await port.writeTemporary(bytes("new"));
    hooks["rename"] = () => {
      throw errno("EXDEV");
    };
    await expect(port.replace(record, "doc.md")).rejects.toMatchObject({ code: "EXDEV" });
    hooks["rename"] = undefined;
    expect(readFileSync(path.join(root, "doc.md"), "utf8")).toBe("old");
    expect(port.pendingTemporaries()).toEqual([record]);
    await port.removeTemporary(record);
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
  });
});

describe("coordination: the clean path (A0 to A4)", () => {
  it("establishes the state from a complete temporary file, records ownership and leaves no temporary file", async () => {
    const { root, port } = projectWithRdd();
    expect(await port.establishCoordination()).toEqual({ status: "established" });
    const held = port.heldCoordination();
    expect(held?.path).toBe(UPDATE_LOCK_PATH);
    const stat = lstatSync(fullPath(root, UPDATE_LOCK_PATH), { bigint: true });
    expect(stat.isFile()).toBe(true);
    expect([held?.device, held?.inode]).toEqual([stat.dev, stat.ino]);
    expect(readdirSync(path.join(root, ".rdd"))).toEqual(["update.lock"]);
    expect(port.pendingTemporaries()).toEqual([]);
    expect(stat.nlink).toBe(1n);
  });

  it("writes fixed text that names its purpose and points to the help, with no time, process, user or host data", async () => {
    const { root, port } = projectWithRdd();
    await port.establishCoordination();
    const text = readFileSync(fullPath(root, UPDATE_LOCK_PATH), "utf8");
    expect(text).toContain('"rdd update --help"');
    expect(text).toContain("coordination state");
    const second = projectWithRdd();
    await second.port.establishCoordination();
    expect(readFileSync(fullPath(second.root, UPDATE_LOCK_PATH), "utf8")).toBe(text);
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}|pid|\/Users\/|\/private\//i);
    expect(text).not.toContain(root);
  });

  it("releases only what it published, once: the state disappears and the record is dropped", async () => {
    const { root, port } = projectWithRdd();
    await port.establishCoordination();
    const held = port.heldCoordination();
    expect(held).toBeDefined();
    expect(await port.releaseCoordination(held as NonNullable<typeof held>)).toEqual({ status: "released" });
    expect(existsSync(fullPath(root, UPDATE_LOCK_PATH))).toBe(false);
    expect(port.heldCoordination()).toBeUndefined();
    await expect(port.releaseCoordination(held as NonNullable<typeof held>)).rejects.toThrow(/not the coordination state of this run/);
  });

  it("refuses to release a record that is not the one held", async () => {
    const { port } = projectWithRdd();
    await port.establishCoordination();
    const held = port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>;
    await expect(port.releaseCoordination({ ...held })).rejects.toThrow(/not the coordination state of this run/);
    expect(port.heldCoordination()).toBe(held);
  });

  it("can be established again after a release", async () => {
    const { port } = projectWithRdd();
    await port.establishCoordination();
    await port.releaseCoordination(port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>);
    expect(await port.establishCoordination()).toEqual({ status: "established" });
  });
});

describe("coordination: what is already there (A0) and what appears (A2)", () => {
  it.each([
    ["a file", (root: string) => write(root, ".rdd/update.lock", "someone's")],
    ["a directory", (root: string) => mkdirSync(path.join(root, ".rdd", "update.lock"))],
    ["a link", (root: string) => symlinkSync("elsewhere", path.join(root, ".rdd", "update.lock"))],
    ["an empty file", (root: string) => write(root, ".rdd/update.lock", "")],
  ])("refuses at once when the name exists as %s, creating nothing and touching nothing", async (_name, plant) => {
    const { root, port } = projectWithRdd();
    plant(root);
    const before = snapshot(root);
    expect(await port.establishCoordination()).toEqual({ status: "present", name: UPDATE_LOCK_PATH });
    expect(snapshot(root)).toEqual(before);
    expect(port.heldCoordination()).toBeUndefined();
    expect(port.pendingTemporaries()).toEqual([]);
  });

  it.each(["Update.lock", "UPDATE.LOCK", "update.LOCK"])("refuses at once when a name differing only by letter case exists: %s", async (variant) => {
    const { root, port } = projectWithRdd();
    write(root, `.rdd/${variant}`, "x");
    const before = snapshot(root);
    expect(await port.establishCoordination()).toEqual({ status: "present", name: `.rdd/${variant}` });
    expect(snapshot(root)).toEqual(before);
    expect(port.heldCoordination()).toBeUndefined();
  });

  it("one port's state refuses a second port, which never removes it", async () => {
    const { root, port } = projectWithRdd();
    const second = createProjectFileSystem(root);
    await port.establishCoordination();
    expect(await second.establishCoordination()).toEqual({ status: "present", name: UPDATE_LOCK_PATH });
    expect(second.heldCoordination()).toBeUndefined();
    expect(existsSync(fullPath(root, UPDATE_LOCK_PATH))).toBe(true);
    await port.releaseCoordination(port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>);
    expect(await second.establishCoordination()).toEqual({ status: "established" });
  });

  it("is unavailable, with the code, when .rdd cannot be listed (missing, or not a directory)", async () => {
    const root = tempDir();
    const port = createProjectFileSystem(root);
    expect(await port.establishCoordination()).toEqual({ status: "unavailable", code: "ENOENT" });
    writeFileSync(path.join(root, ".rdd"), "a file");
    expect(await port.establishCoordination()).toEqual({ status: "unavailable", code: "ENOTDIR" });
    expect(readFileSync(path.join(root, ".rdd"), "utf8")).toBe("a file");
  });

  it("does not start when the signal is already aborted, creating nothing", async () => {
    const { root, port } = projectWithRdd();
    const before = snapshot(root);
    expect(await port.establishCoordination({ signal: AbortSignal.abort() })).toEqual({ status: "interrupted" });
    expect(snapshot(root)).toEqual(before);
  });

  it("a name that appears between the listing and the link is not replaced: the run is told it is present and its temporary file is removed", async () => {
    const { root, port } = projectWithRdd();
    hooks["link"] = (real, ...args) => {
      writeFileSync(path.join(root, ".rdd", "update.lock"), "raced");
      return real(...(args as never[]));
    };
    expect(await port.establishCoordination()).toEqual({ status: "present", name: UPDATE_LOCK_PATH });
    expect(readFileSync(path.join(root, ".rdd", "update.lock"), "utf8")).toBe("raced");
    expect(readdirSync(path.join(root, ".rdd"))).toEqual(["update.lock"]);
    expect(port.heldCoordination()).toBeUndefined();
    expect(port.pendingTemporaries()).toEqual([]);
  });
});

describe("coordination: faults and interruption at each transition", () => {
  it("A1: a temporary file that cannot be created is unavailable, with nothing left", async () => {
    const { root, port } = projectWithRdd();
    hooks["open"] = () => {
      throw errno("EACCES");
    };
    expect(await port.establishCoordination()).toEqual({ status: "unavailable", code: "EACCES" });
    hooks["open"] = undefined;
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
    expect(port.pendingTemporaries()).toEqual([]);
  });

  it("A1: a write that fails after the file exists removes that file and is unavailable", async () => {
    const { root, port } = projectWithRdd();
    hooks["open"] = async (real, ...args) => {
      const handle = (await real(...(args as never[]))) as { write: () => Promise<never> };
      return new Proxy(handle, { get: (target, key) => (key === "write" ? () => Promise.reject(errno("ENOSPC")) : Reflect.get(target, key) as unknown) });
    };
    expect(await port.establishCoordination()).toEqual({ status: "unavailable", code: "ENOSPC" });
    hooks["open"] = undefined;
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
    expect(port.pendingTemporaries()).toEqual([]);
  });

  it("A2: a signal that arrives after the temporary file exists removes it and publishes nothing", async () => {
    const { root, port } = projectWithRdd();
    const controller = new AbortController();
    hooks["open"] = async (real, ...args) => {
      const handle = await real(...(args as never[]));
      controller.abort();
      return handle;
    };
    expect(await port.establishCoordination({ signal: controller.signal })).toEqual({ status: "interrupted" });
    hooks["open"] = undefined;
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
    expect(port.heldCoordination()).toBeUndefined();
  });

  it("A2: a link error other than EEXIST, with nothing published, is unavailable and removes the temporary file", async () => {
    const { root, port } = projectWithRdd();
    hooks["link"] = () => {
      throw errno("EMLINK");
    };
    expect(await port.establishCoordination()).toEqual({ status: "unavailable", code: "EMLINK" });
    hooks["link"] = undefined;
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
    expect(port.heldCoordination()).toBeUndefined();
    expect(port.pendingTemporaries()).toEqual([]);
  });

  it("A2: an error that arrives after the link was made is resolved by identity: the state is published and owned", async () => {
    const { root, port } = projectWithRdd();
    hooks["link"] = async (real, ...args) => {
      await real(...(args as never[]));
      throw errno("EIO");
    };
    expect(await port.establishCoordination()).toEqual({ status: "established" });
    hooks["link"] = undefined;
    const held = port.heldCoordination();
    expect(held).toBeDefined();
    expect(readdirSync(path.join(root, ".rdd"))).toEqual(["update.lock"]);
    expect(await port.releaseCoordination(held as NonNullable<typeof held>)).toEqual({ status: "released" });
  });

  it("A2: a different file at the lock name after an ambiguous error is not mistaken for this run's state", async () => {
    const { root, port } = projectWithRdd();
    hooks["link"] = () => {
      writeFileSync(path.join(root, ".rdd", "update.lock"), "someone else's");
      throw errno("EIO");
    };
    expect(await port.establishCoordination()).toEqual({ status: "unavailable", code: "EIO" });
    hooks["link"] = undefined;
    expect(readFileSync(path.join(root, ".rdd", "update.lock"), "utf8")).toBe("someone else's");
    expect(port.heldCoordination()).toBeUndefined();
    expect(port.pendingTemporaries()).toEqual([]);
  });

  it("A3: a temporary name that cannot be removed leaves the state owned and reports the leftover", async () => {
    const { root, port } = projectWithRdd();
    hooks["unlink"] = () => {
      throw errno("EPERM");
    };
    expect(await port.establishCoordination()).toEqual({ status: "temporary-not-removed", code: "EPERM" });
    hooks["unlink"] = undefined;
    const held = port.heldCoordination();
    expect(held).toBeDefined();
    const pending = port.pendingTemporaries();
    expect(pending).toHaveLength(1);
    expect(readdirSync(path.join(root, ".rdd")).sort()).toEqual(["update.lock", path.basename(pending[0]?.path ?? "")].sort());
    expect(await port.releaseCoordination(held as NonNullable<typeof held>)).toEqual({ status: "released" });
    expect(port.pendingTemporaries()).toHaveLength(1);
    await port.removeTemporary(pending[0] as TemporaryRecord);
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
  });

  it("A3v: a name differing only by letter case that appears beside the state is reported, and the state stays owned for release", async () => {
    const { root, port } = projectWithRdd();
    let listings = 0;
    hooks["readdir"] = async (real, ...args) => {
      const names = (await real(...(args as never[]))) as string[];
      return ++listings >= 2 ? [...names, "Update.Lock"] : names;
    };
    expect(await port.establishCoordination()).toEqual({ status: "variant", name: ".rdd/Update.Lock" });
    hooks["readdir"] = undefined;
    const held = port.heldCoordination();
    expect(held).toBeDefined();
    expect(await port.releaseCoordination(held as NonNullable<typeof held>)).toEqual({ status: "released" });
    expect(readdirSync(path.join(root, ".rdd"))).toEqual([]);
  });

  it("A3v: a listing that fails after publication is unavailable, and the state stays owned for release", async () => {
    const { port } = projectWithRdd();
    let listings = 0;
    hooks["readdir"] = async (real, ...args) => {
      if (++listings >= 2) throw errno("EIO");
      return real(...(args as never[]));
    };
    expect(await port.establishCoordination()).toEqual({ status: "unavailable", code: "EIO" });
    hooks["readdir"] = undefined;
    expect(port.heldCoordination()).toBeDefined();
  });
});

describe("coordination: release", () => {
  it("leaves a file that is no longer the one published, and reports it as changed", async () => {
    const { root, port } = projectWithRdd();
    await port.establishCoordination();
    const held = port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>;
    rmSync(fullPath(root, UPDATE_LOCK_PATH));
    write(root, UPDATE_LOCK_PATH, "someone else's");
    expect(await port.releaseCoordination(held)).toEqual({ status: "changed" });
    expect(readFileSync(fullPath(root, UPDATE_LOCK_PATH), "utf8")).toBe("someone else's");
    expect(port.heldCoordination()).toBeUndefined();
  });

  it("reports a state that someone removed during the run as absent", async () => {
    const { root, port } = projectWithRdd();
    await port.establishCoordination();
    const held = port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>;
    rmSync(fullPath(root, UPDATE_LOCK_PATH));
    expect(await port.releaseCoordination(held)).toEqual({ status: "absent" });
  });

  it("leaves the state and reports the code when it cannot be removed, and still drops the record", async () => {
    const { root, port } = projectWithRdd();
    await port.establishCoordination();
    const held = port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>;
    hooks["unlink"] = () => {
      throw errno("EACCES");
    };
    expect(await port.releaseCoordination(held)).toEqual({ status: "failed", code: "EACCES" });
    hooks["unlink"] = undefined;
    expect(existsSync(fullPath(root, UPDATE_LOCK_PATH))).toBe(true);
    expect(port.heldCoordination()).toBeUndefined();
  });

  it("removes only the exact name it published, never a name that differs only by letter case (the unlink call is checked, so the result is the same on every volume)", async () => {
    const { root, port } = projectWithRdd();
    await port.establishCoordination();
    const held = port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>;
    const removed: string[] = [];
    hooks["unlink"] = (real, ...args) => {
      removed.push(String(args[0]));
      return real(...(args as never[]));
    };
    expect(await port.releaseCoordination(held)).toEqual({ status: "released" });
    hooks["unlink"] = undefined;
    expect(removed).toEqual([fullPath(root, UPDATE_LOCK_PATH)]);
    expect(path.basename(removed[0] ?? "")).toBe("update.lock");
  });

  it("an interrupted-before-lock and a refused-by-lock state leave nothing to release", async () => {
    const { port } = projectWithRdd();
    expect(port.heldCoordination()).toBeUndefined();
    expect(await port.establishCoordination({ signal: AbortSignal.abort() })).toMatchObject({ status: "interrupted" });
    expect(port.heldCoordination()).toBeUndefined();
  });
});

describe("the new operations are the only ones that replace or coordinate", () => {
  it("leave every existing operation's behavior untouched: publish still never replaces", async () => {
    const { root, port } = projectWithRdd();
    write(root, "doc.md", "user file");
    const record = await port.writeTemporary(bytes("mine"));
    await expect(port.publish(record, "doc.md")).rejects.toMatchObject({ code: "EEXIST" });
    expect(readFileSync(path.join(root, "doc.md"), "utf8")).toBe("user file");
  });

  it.skipIf(isRoot)("a file mode of 000 is reported by inspectMetadata without being read", async () => {
    const { root, port } = projectWithRdd();
    write(root, "locked", "secret");
    chmodSync(path.join(root, "locked"), 0o000);
    expect((await port.inspectMetadata("locked"))?.mode).toBe(0);
  });
});

