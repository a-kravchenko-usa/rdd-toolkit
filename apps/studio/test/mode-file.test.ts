import { execFileSync } from "node:child_process";
import { chmodSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MODE_FILE, readModeFile, writeModeFile } from "../src/server/mode/file.js";
import { ModeService } from "../src/server/mode/service.js";
import { THEME_FILE, readThemeFile, writeThemeFile } from "../src/server/theme/file.js";
import { cleanupRoots, settingsRoot } from "./clients.js";

// Story v3.2/002, slice 13 (VC-06; FR-008, FR-059, FR-060, NFR-2; AC-051): the file of the user's choice of presentation, every accepted and refused case, byte for byte, and what an instance makes of it.
// Every folder here is the test's own. How the shared module is made is pinned by `theme-guards.test.ts`.

afterEach(cleanupRoots);

const fresh = (): { folder: string; file: string } => {
  const folder = path.join(settingsRoot(), "RDD Toolkit");
  return { folder, file: path.join(folder, MODE_FILE) };
};
const made = (content?: string | Buffer): { folder: string; file: string } => {
  const place = fresh();
  mkdirSync(place.folder, { mode: 0o700 });
  if (content !== undefined) writeFileSync(place.file, content, { mode: 0o600 });
  return place;
};
const mode = (target: string): number => statSync(target).mode & 0o777;
/** What a refused choice comes to: not remembered, this instance has it all the same, and the next one opens in the world. */
function refuses(folder: string): void {
  const service = new ModeService(folder);
  expect(service.current()).toBe("world");
  expect(service.choose("workbench")).toBe(false);
  expect(service.current(), "the running Studio keeps it").toBe("workbench");
  expect(new ModeService(folder).current(), "the next start").toBe("world");
}

describe("the file of the mode", () => {
  it("is missing until a choice is made: looking, and a service that only serves, make nothing", () => {
    const { folder } = fresh();
    expect(readModeFile(folder)).toEqual({ status: "missing" });
    expect(new ModeService(folder).current()).toBe("world");
    expect(readdirSync(path.dirname(folder))).toEqual([]);
  });

  it("is written as exactly the word, private, into a folder that is made when it is missing, with no draft left", () => {
    const { folder, file } = fresh();
    for (const word of ["workbench", "world"] as const) {
      expect(writeModeFile(folder, word)).toBe(true);
      expect(readFileSync(file, "utf8")).toBe(`{"mode":"${word}"}\n`);
      expect(readModeFile(folder)).toMatchObject({ status: "own", word });
      expect([mode(folder), mode(file), readdirSync(folder)]).toEqual([0o700, 0o600, [MODE_FILE]]);
    }
  });

  it("makes only that one folder: without its parent nothing is remembered", () => {
    const base = settingsRoot();
    refuses(path.join(base, "absent", "RDD Toolkit"));
    expect(readdirSync(base)).toEqual([]);
  });

  it("stands beside the theme's: neither choice touches the other's file, and neither file is taken for the other", () => {
    const { folder, file } = fresh();
    expect(writeThemeFile(folder, "dark")).toBe(true);
    const theme = path.join(folder, THEME_FILE);
    const before = [readFileSync(theme, "utf8"), lstatSync(theme).ino];
    expect(writeModeFile(folder, "workbench")).toBe(true);
    expect([readFileSync(theme, "utf8"), lstatSync(theme).ino]).toEqual(before);
    const own = [readFileSync(file, "utf8"), lstatSync(file).ino];
    expect(writeThemeFile(folder, "light")).toBe(true);
    expect([readFileSync(file, "utf8"), lstatSync(file).ino]).toEqual(own);
    expect(readdirSync(folder).sort()).toEqual([MODE_FILE, THEME_FILE]);
    writeFileSync(file, '{"theme":"dark"}\n');
    writeFileSync(theme, '{"mode":"workbench"}\n');
    expect([readModeFile(folder), readThemeFile(folder)]).toEqual([{ status: "not-own" }, { status: "not-own" }]);
  });

  it("is recognized with other spacing, up to 1 KiB", () => {
    const { folder } = made(`  { "mode" : "workbench" }${" ".repeat(900)}`);
    expect(new ModeService(folder).current()).toBe("workbench");
  });

  it.each([
    ["damaged", '{"mode":'],
    ["empty", ""],
    ["an unknown word", '{"mode":"serious"}\n'],
    ["a word in another case", '{"mode":"Workbench"}\n'],
    ["a word that every object has", '{"mode":"constructor"}\n'],
    ["another key beside it", '{"mode":"workbench","x":1}\n'],
    ["a list", '["workbench"]\n'],
    ["someone's notes", "my notes\n"],
    ["not UTF-8", Buffer.from([0x7b, 0xff, 0x7d])],
    ["over the limit", `{"mode":"workbench"}${" ".repeat(1100)}`],
  ])("leaves a file that is %s as it is, and remembers nothing", (_case, content) => {
    const { folder, file } = made(content);
    expect(readModeFile(folder)).toEqual({ status: "not-own" });
    refuses(folder);
    expect(readFileSync(file)).toEqual(Buffer.from(content));
    expect(readdirSync(folder)).toEqual([MODE_FILE]);
  });

  it("never follows or replaces a link, to a good file or to nothing", () => {
    for (const target of ['{"mode":"workbench"}\n', undefined]) {
      const { folder, file } = made();
      const elsewhere = path.join(settingsRoot(), "elsewhere.json");
      if (target !== undefined) writeFileSync(elsewhere, target);
      symlinkSync(elsewhere, file);
      refuses(folder);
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
      refuses(folder);
      expect(readdirSync(folder)).toEqual([MODE_FILE]);
    }
  });

  it("uses no folder that is a link or a file", () => {
    const real = made('{"mode":"workbench"}\n');
    const linked = path.join(settingsRoot(), "link");
    symlinkSync(real.folder, linked);
    const file = path.join(settingsRoot(), "file");
    writeFileSync(file, "kept");
    for (const folder of [linked, file]) refuses(folder);
    expect([readFileSync(real.file, "utf8"), readFileSync(file, "utf8")]).toEqual(['{"mode":"workbench"}\n', "kept"]);
  });

  // the administrator of a container may write anywhere: there the folder's mode refuses nothing
  it.skipIf(process.getuid?.() === 0)("remembers nothing in a folder that cannot be written, and leaves what is there", () => {
    const { folder, file } = made('{"mode":"world"}\n');
    chmodSync(folder, 0o500);
    try {
      refuses(folder);
      expect(readFileSync(file, "utf8")).toBe('{"mode":"world"}\n');
    } finally {
      chmodSync(folder, 0o700);
    }
  });
});

describe("the mode as an instance serves it", () => {
  it("is the last choice of any Studio of the user, read anew each time", () => {
    const { folder } = fresh();
    const [one, other] = [new ModeService(folder), new ModeService(folder)];
    expect(one.choose("workbench")).toBe(true);
    expect([one.current(), other.current()]).toEqual(["workbench", "workbench"]);
    expect(other.choose("world")).toBe(true);
    expect([one.current(), other.current()]).toEqual(["world", "world"]);
  });

  it("is this instance's own after a choice that could not be written, until one can be", () => {
    const { folder, file } = made("someone's notes");
    const service = new ModeService(folder);
    expect([service.choose("workbench"), service.current()]).toEqual([false, "workbench"]);
    rmSync(file);
    expect(service.current(), "nothing was written by looking").toBe("workbench");
    expect(readdirSync(folder)).toEqual([]);
    expect([service.choose("world"), service.current()]).toEqual([true, "world"]);
    writeFileSync(file, '{"mode":"workbench"}\n');
    expect(service.current(), "from then on the file counts again").toBe("workbench");
  });
});
