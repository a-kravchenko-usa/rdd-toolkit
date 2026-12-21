import { chmodSync, closeSync, constants, fstatSync, mkdirSync, readdirSync, readSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isRoot, tempDir } from "./initialization-helpers.js";

// Story v2.2/004, slice 3 (plan §2.1, FR-004, FR-005, AC-004, AC-005): the Linux counterpart of macOS's `O_NOFOLLOW_ANY`. The open goes one
// component at a time through held folders and refuses a link in ANY component. Linux only: the mechanism does not exist elsewhere.

const state = vi.hoisted(() => ({ procBroken: false }));
vi.mock("node:fs", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs")>();
  return {
    ...original,
    statSync: (target: unknown, ...rest: unknown[]) => {
      if (state.procBroken && String(target).startsWith("/proc/self/fd")) throw Object.assign(new Error("ENOENT: no such file or directory"), { code: "ENOENT" });
      return (original.statSync as (...args: unknown[]) => unknown)(target, ...rest);
    },
  };
});

const { linuxOpen, linuxSupported } = await import("../src/initialization/linux-file-system.js");

const linux = process.platform === "linux";
const FILE = constants.O_RDONLY | constants.O_NONBLOCK;
const FOLDER = constants.O_RDONLY | constants.O_DIRECTORY;

afterEach(() => {
  state.procBroken = false;
  vi.unstubAllGlobals();
});

function codeOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as NodeJS.ErrnoException).code ?? "NO-CODE";
  }
  return "OPENED";
}

function readAll(fd: number): string {
  const buffer = Buffer.alloc(64);
  const count = readSync(fd, buffer, 0, 64, 0);
  closeSync(fd);
  return buffer.subarray(0, count).toString("utf8");
}

describe.skipIf(!linux)("linuxOpen: every kind of component (plan §8.2)", () => {
  function tree(): string {
    const base = tempDir("rdd-linux-open-");
    mkdirSync(path.join(base, "a", "b"), { recursive: true });
    writeFileSync(path.join(base, "a", "b", "file.txt"), "inside");
    writeFileSync(path.join(base, "plain.txt"), "plain");
    const outside = tempDir("rdd-linux-outside-");
    writeFileSync(path.join(outside, "secret.txt"), "outside");
    symlinkSync(outside, path.join(base, "link-to-folder"));
    symlinkSync(path.join(base, "plain.txt"), path.join(base, "link-to-file"));
    symlinkSync(outside, path.join(base, "a", "b", "deep-link"));
    return base;
  }

  it("opens a file and a folder through folders, by an absolute path and by a relative one, and returns what the path names", () => {
    const base = tree();
    expect(readAll(linuxOpen(path.join(base, "a", "b", "file.txt"), FILE))).toBe("inside");
    const folder = linuxOpen(path.join(base, "a", "b"), FOLDER);
    expect(fstatSync(folder).isDirectory()).toBe(true);
    closeSync(folder);
    const here = process.cwd();
    try {
      process.chdir(base);
      expect(readAll(linuxOpen("a/b/file.txt", FILE))).toBe("inside");
      const dot = linuxOpen(".", FOLDER);
      expect(fstatSync(dot).ino).toBe(statSync(base).ino);
      closeSync(dot);
    } finally {
      process.chdir(here);
    }
  });

  it("refuses a link as the last component, with a file's flags and with a folder's, and a link in the middle, whatever it points to", () => {
    const base = tree();
    expect(codeOf(() => linuxOpen(path.join(base, "link-to-file"), FILE))).toBe("ELOOP");
    expect(codeOf(() => linuxOpen(path.join(base, "link-to-folder"), FOLDER))).toBe("ELOOP");
    expect(codeOf(() => linuxOpen(path.join(base, "link-to-folder", "secret.txt"), FILE))).toBe("ELOOP");
    expect(codeOf(() => linuxOpen(path.join(base, "a", "b", "deep-link", "secret.txt"), FILE))).toBe("ELOOP");
    expect(codeOf(() => linuxOpen(path.join(base, "a", "b", "deep-link"), FOLDER))).toBe("ELOOP");
  });

  it("reports a missing name, a file used as a folder and a folder opened as a file as the system does", () => {
    const base = tree();
    expect(codeOf(() => linuxOpen(path.join(base, "a", "missing", "x"), FILE))).toBe("ENOENT");
    expect(codeOf(() => linuxOpen(path.join(base, "a", "nothing.txt"), FILE))).toBe("ENOENT");
    expect(codeOf(() => linuxOpen(path.join(base, "plain.txt", "x"), FILE))).toBe("ENOTDIR");
    expect(codeOf(() => linuxOpen(path.join(base, "plain.txt"), FOLDER))).toBe("ENOTDIR");
    const folderAsFile = linuxOpen(path.join(base, "a"), FILE);
    expect(fstatSync(folderAsFile).isDirectory()).toBe(true);
    closeSync(folderAsFile);
  });

  it.skipIf(isRoot)("passes a parent that can be searched but not read, as macOS does", () => {
    const base = tree();
    chmodSync(path.join(base, "a"), 0o111);
    try {
      expect(readAll(linuxOpen(path.join(base, "a", "b", "file.txt"), FILE))).toBe("inside");
      expect(codeOf(() => readdirSync(path.join(base, "a")))).toBe("EACCES");
    } finally {
      chmodSync(path.join(base, "a"), 0o755);
    }
  });

  it("never opens a path with an empty, `.` or `..` name, and leaves no descriptor behind in any case", () => {
    const base = tree();
    const open = (): number => readdirSync("/proc/self/fd").length;
    const before = open();
    for (const bad of [`${base}/a/../plain.txt`, `${base}//a/b`, `${base}/./a`]) expect(codeOf(() => linuxOpen(bad, FILE)), bad).toBe("EINVAL");
    for (const target of [path.join(base, "link-to-folder", "secret.txt"), path.join(base, "a", "missing", "x"), path.join(base, "plain.txt", "x")]) codeOf(() => linuxOpen(target, FILE));
    closeSync(linuxOpen(path.join(base, "a", "b", "file.txt"), FILE));
    expect(open()).toBe(before);
  });
});

describe.skipIf(!linux)("linuxSupported: a capability, never a guess (FR-004)", () => {
  it("is true here, and false without /proc, on an unlisted processor and on another platform", () => {
    expect(linuxSupported()).toBe(true);
    state.procBroken = true;
    expect(linuxSupported(), "/proc/self/fd does not lead to a folder").toBe(false);
    state.procBroken = false;
    const arch = Object.getOwnPropertyDescriptor(process, "arch");
    Object.defineProperty(process, "arch", { value: "ia32", configurable: true });
    try {
      expect(linuxSupported(), "an unlisted processor").toBe(false);
    } finally {
      if (arch !== undefined) Object.defineProperty(process, "arch", arch);
    }
    const platform = Object.getOwnPropertyDescriptor(process, "platform");
    Object.defineProperty(process, "platform", { value: "win32", configurable: true });
    try {
      expect(linuxSupported(), "another platform").toBe(false);
    } finally {
      if (platform !== undefined) Object.defineProperty(process, "platform", platform);
    }
    expect(linuxSupported()).toBe(true);
  });

  it("makes observation unsupported without it, so that nothing is opened by a weaker path", async () => {
    const { isObservationSupported } = await import("../src/initialization/project-file-system.js");
    expect(isObservationSupported({ platform: "linux", release: "6.1.0" })).toBe(true);
    state.procBroken = true;
    expect(isObservationSupported({ platform: "linux", release: "6.1.0" })).toBe(false);
    state.procBroken = false;
    expect(isObservationSupported({ platform: "win32", release: "10.0" })).toBe(false);
    expect(isObservationSupported({ platform: "freebsd", release: "14.0" })).toBe(false);
  });
});

describe.skipIf(linux)("linuxSupported off Linux", () => {
  it("is false", () => {
    expect(linuxSupported()).toBe(false);
  });
});
