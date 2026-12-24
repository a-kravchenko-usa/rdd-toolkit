import { randomBytes } from "node:crypto";
import { closeSync, constants, fstatSync, linkSync, lstatSync, mkdirSync, openSync, readSync, renameSync, unlinkSync, writeSync } from "node:fs";
import path from "node:path";
import { isChoice, type Choice } from "../../shared/theme.js";

// Story v3.1/007 (plan, 4.1 and 4.2; FR-016, FR-021; the constitution's section 6, the per-user theme setting): the one file of the user's choice, outside every project. This is the only module
// that touches it. It never follows a link, never changes or removes what it does not recognize as Studio's own, and holds nothing but the word.
//
// What remains open: between the last look at the file and the rename, another program could still put a different file there. After a crash one draft of a few bytes can stay; it holds
// the theme word only.

export const THEME_FILE = "theme.json";
const LARGEST_BYTES = 1024;

export type ThemeFile =
  | { readonly status: "missing" }
  | { readonly status: "own"; readonly theme: Choice; readonly device: number; readonly inode: number }
  /** Something that Studio did not write and leaves as it is. */
  | { readonly status: "not-own" };

const codeOf = (error: unknown): string | undefined => (error as NodeJS.ErrnoException).code;
const mine = (uid: number): boolean => uid === process.getuid?.();

/** The folder itself must be a real folder of this user: not a link to one. */
function folderState(folder: string): "missing" | "own" | "not-own" {
  try {
    const found = lstatSync(folder);
    return found.isDirectory() && mine(found.uid) ? "own" : "not-own";
  } catch (error) {
    return codeOf(error) === "ENOENT" ? "missing" : "not-own";
  }
}

function recognized(bytes: Buffer): Choice | undefined {
  try {
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (typeof value !== "object" || value === null || Array.isArray(value) || Object.keys(value).join() !== "theme") return undefined;
    const theme = (value as { theme: unknown }).theme;
    return isChoice(theme) ? theme : undefined;
  } catch {
    return undefined;
  }
}

/** Looks at the setting. Never throws. */
export function readThemeFile(folder: string): ThemeFile {
  const state = folderState(folder);
  if (state !== "own") return { status: state };
  let descriptor: number;
  try {
    // without following a link, and without waiting on a pipe that stands in the file's place
    descriptor = openSync(path.join(folder, THEME_FILE), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (error) {
    return { status: codeOf(error) === "ENOENT" ? "missing" : "not-own" };
  }
  try {
    const found = fstatSync(descriptor);
    if (!found.isFile() || !mine(found.uid) || found.size > LARGEST_BYTES) return { status: "not-own" };
    const bytes = Buffer.alloc(LARGEST_BYTES + 1);
    const length = readSync(descriptor, bytes, 0, bytes.length, 0);
    const theme = length > LARGEST_BYTES ? undefined : recognized(bytes.subarray(0, length));
    return theme === undefined ? { status: "not-own" } : { status: "own", theme, device: found.dev, inode: found.ino };
  } catch {
    return { status: "not-own" };
  } finally {
    closeSync(descriptor);
  }
}

/** A step between the draft and its publication, at which a test lets another writer in. */
export interface WriteSteps {
  readonly beforePublish?: () => void;
}

/** Writes the choice. True when the file now holds it; false when it cannot be remembered, with what was there left as it was. Never throws. */
export function writeThemeFile(folder: string, theme: Choice, steps: WriteSteps = {}): boolean {
  let draft: string | undefined;
  try {
    // exactly this one folder is made when it is missing
    if (folderState(folder) === "missing") mkdirSync(folder, { mode: 0o700 });
    if (folderState(folder) !== "own") return false;
    const file = path.join(folder, THEME_FILE);
    // twice: another writer of Studio may publish between the look and the publication
    for (let attempt = 0; attempt < 2; attempt++) {
      const found = readThemeFile(folder);
      if (found.status === "not-own") return false;
      draft = path.join(folder, `${THEME_FILE}.${randomBytes(8).toString("hex")}.draft`);
      const descriptor = openSync(draft, "wx", 0o600);
      try {
        writeSync(descriptor, `${JSON.stringify({ theme })}\n`);
      } finally {
        closeSync(descriptor);
      }
      steps.beforePublish?.();
      if (found.status === "missing") {
        try {
          // a link never overwrites
          linkSync(draft, file);
          return true;
        } catch (error) {
          if (codeOf(error) !== "EEXIST") return false;
        }
      } else {
        const again = readThemeFile(folder);
        if (again.status === "own" && again.device === found.device && again.inode === found.inode) {
          renameSync(draft, file);
          return true;
        }
      }
      unlinkSync(draft);
      draft = undefined;
    }
    return false;
  } catch {
    return false;
  } finally {
    if (draft !== undefined) {
      try {
        unlinkSync(draft);
      } catch {
        // renamed into place, or already gone
      }
    }
  }
}
