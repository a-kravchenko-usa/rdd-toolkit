import { execFileSync } from "node:child_process";
import { chmodSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { THEME_FILE, readThemeFile, writeThemeFile } from "../src/server/theme/file.js";
import { cleanupRoots, settingsRoot } from "./clients.js";

// Story v3.1/007 (T-6; FR-016, FR-017, FR-021): the one file of the user's choice, every accepted and refused case, byte for byte. Every folder here is the test's own.

afterEach(cleanupRoots);

const fresh = (): { folder: string; file: string } => {
  const folder = path.join(settingsRoot(), "RDD Toolkit");
  return { folder, file: path.join(folder, THEME_FILE) };
};
const made = (content?: string | Buffer): { folder: string; file: string } => {
  const place = fresh();
  mkdirSync(place.folder, { mode: 0o700 });
  if (content !== undefined) writeFileSync(place.file, content, { mode: 0o600 });
  return place;
};
const mode = (target: string): number => statSync(target).mode & 0o777;

describe("the theme file", () => {
  it("is missing until a choice is written, and looking makes nothing", () => {
    const { folder } = fresh();
    expect(readThemeFile(folder)).toEqual({ status: "missing" });
    expect(readdirSync(path.dirname(folder))).toEqual([]);
  });

  it("is written as exactly the word, private, into a folder that is made when it is missing, with no draft left", () => {
    const { folder, file } = fresh();
    expect(writeThemeFile(folder, "dark")).toBe(true);
    expect(readFileSync(file, "utf8")).toBe('{"theme":"dark"}\n');
    expect([mode(folder), mode(file), readdirSync(folder)]).toEqual([0o700, 0o600, [THEME_FILE]]);
    for (const word of ["light", "auto"] as const) {
      expect(writeThemeFile(folder, word)).toBe(true);
      expect(readThemeFile(folder)).toMatchObject({ status: "own", theme: word });
      expect([mode(file), readdirSync(folder)]).toEqual([0o600, [THEME_FILE]]);
    }
  });

  it("makes only that one folder: without its parent nothing is remembered", () => {
    const base = settingsRoot();
    expect(writeThemeFile(path.join(base, "absent", "RDD Toolkit"), "dark")).toBe(false);
    expect(readdirSync(base)).toEqual([]);
  });

  it("is recognized with other spacing, up to 1 KiB", () => {
    const { folder } = made(`  { "theme" : "light" }${" ".repeat(900)}`);
    expect(readThemeFile(folder)).toMatchObject({ status: "own", theme: "light" });
  });

  it.each([
    ["damaged", '{"theme":'],
    ["empty", ""],
    ["an unknown word", '{"theme":"system"}\n'],
    ["another key beside it", '{"theme":"dark","x":1}\n'],
    ["a list", '["dark"]\n'],
    ["not UTF-8", Buffer.from([0x7b, 0xff, 0x7d])],
    ["over the limit", `{"theme":"dark"}${" ".repeat(1100)}`],
  ])("leaves a file that is %s as it is, and remembers nothing", (_case, content) => {
    const { folder, file } = made(content);
    expect(readThemeFile(folder)).toEqual({ status: "not-own" });
    expect(writeThemeFile(folder, "light")).toBe(false);
    expect(readFileSync(file)).toEqual(Buffer.from(content));
    expect(readdirSync(folder)).toEqual([THEME_FILE]);
  });

  it("never follows or replaces a link, to a good file or to nothing", () => {
    for (const target of ['{"theme":"dark"}\n', undefined]) {
      const { folder, file } = made();
      const elsewhere = path.join(settingsRoot(), "elsewhere.json");
      if (target !== undefined) writeFileSync(elsewhere, target);
      symlinkSync(elsewhere, file);
      expect(readThemeFile(folder)).toEqual({ status: "not-own" });
      expect(writeThemeFile(folder, "light")).toBe(false);
      expect(lstatSync(file).isSymbolicLink()).toBe(true);
      expect(readdirSync(path.dirname(elsewhere))).toEqual(target === undefined ? [] : ["elsewhere.json"]);
      if (target !== undefined) expect(readFileSync(elsewhere, "utf8")).toBe(target);
    }
  });

  it("leaves a folder or a pipe in the file's place alone, without waiting on it", () => {
    const folderThere = made();
    mkdirSync(folderThere.file);
    const pipeThere = made();
    execFileSync("mkfifo", [pipeThere.file]);
    for (const { folder } of [folderThere, pipeThere]) {
      expect(readThemeFile(folder)).toEqual({ status: "not-own" });
      expect(writeThemeFile(folder, "light")).toBe(false);
      expect(readdirSync(folder)).toEqual([THEME_FILE]);
    }
  });

  it("uses no folder that is a link or a file", () => {
    const real = made('{"theme":"dark"}\n');
    const linked = path.join(settingsRoot(), "link");
    symlinkSync(real.folder, linked);
    const file = path.join(settingsRoot(), "file");
    writeFileSync(file, "kept");
    for (const folder of [linked, file]) {
      expect(readThemeFile(folder)).toEqual({ status: "not-own" });
      expect(writeThemeFile(folder, "light")).toBe(false);
    }
    expect([readFileSync(real.file, "utf8"), readFileSync(file, "utf8")]).toEqual(['{"theme":"dark"}\n', "kept"]);
  });

  it("remembers nothing in a folder that cannot be written, and leaves what is there", () => {
    const { folder, file } = made('{"theme":"dark"}\n');
    chmodSync(folder, 0o500);
    try {
      // the administrator of a container may write anywhere: there the folder's mode refuses nothing
      if (process.getuid?.() !== 0) expect(writeThemeFile(folder, "light")).toBe(false);
      if (process.getuid?.() !== 0) expect(readFileSync(file, "utf8")).toBe('{"theme":"dark"}\n');
    } finally {
      chmodSync(folder, 0o700);
    }
  });

  it("lets the last of two writers win, and never replaces what another put there that is not Studio's", () => {
    const appearing = made();
    let once = true;
    expect(writeThemeFile(appearing.folder, "light", { beforePublish: () => (once ? ((once = false), writeFileSync(appearing.file, '{"theme":"dark"}\n')) : undefined) })).toBe(true);
    expect([readFileSync(appearing.file, "utf8"), readdirSync(appearing.folder)]).toEqual(['{"theme":"light"}\n', [THEME_FILE]]);

    for (const [theirs, remembered] of [['{"theme":"auto"}\n', true], ["someone's notes", false]] as const) {
      const replaced = made('{"theme":"dark"}\n');
      let first = true;
      const swap = (): void => {
        if (!first) return;
        first = false;
        const other = path.join(replaced.folder, "other");
        writeFileSync(other, theirs);
        rmSync(replaced.file);
        execFileSync("mv", [other, replaced.file]);
      };
      expect(writeThemeFile(replaced.folder, "light", { beforePublish: swap })).toBe(remembered);
      expect(readFileSync(replaced.file, "utf8")).toBe(remembered ? '{"theme":"light"}\n' : theirs);
      expect(readdirSync(replaced.folder)).toEqual([THEME_FILE]);
    }
  });
});
