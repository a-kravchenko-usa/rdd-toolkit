import { accessSync, constants, lstatSync, mkdirSync, rmdirSync } from "node:fs";
import path from "node:path";

// Story v2.2/005, plan PD-16 (FR-006, amended): the ONE folder of the platform in which a launcher is made. There is no choice of it anywhere. It is checked without following a link;
// when it is absent and its parent is there, exactly it is made, by one non-recursive operation with the user's default permissions, and nothing else.

/** `<home>/Applications` on macOS; the user's application menu folder on Linux (`XDG_DATA_HOME` only when absolute). */
export function launcherFolder(platform: NodeJS.Platform, dataHome: string | undefined, home: string): string {
  if (platform === "darwin") return path.join(home, "Applications");
  const base = dataHome !== undefined && path.isAbsolute(dataHome) ? dataHome : path.join(home, ".local", "share");
  return path.join(base, "applications");
}

export type FolderState = "usable" | "absent" | "parent-absent" | "link" | "not-writable";

const stats = (file: string) => {
  try {
    return lstatSync(file);
  } catch {
    return undefined;
  }
};

const writable = (folder: string): boolean => {
  try {
    accessSync(folder, constants.W_OK | constants.X_OK);
    return true;
  } catch {
    return false;
  }
};

export function folderState(folder: string): FolderState {
  const found = stats(folder);
  if (found === undefined) {
    const parent = stats(path.dirname(folder));
    if (parent === undefined) return "parent-absent";
    if (parent.isSymbolicLink()) return "link";
    return parent.isDirectory() ? "absent" : "parent-absent";
  }
  if (found.isSymbolicLink() || !found.isDirectory()) return "link";
  return writable(folder) ? "usable" : "not-writable";
}

/** Makes exactly this folder. Throws when it cannot, or when something appeared there meanwhile. */
export function makeFolder(folder: string): void {
  mkdirSync(folder);
}

/** Removes a folder this attempt made, only if it is still empty. */
export function removeMadeFolder(folder: string): void {
  try {
    rmdirSync(folder);
  } catch {
    // Not empty, or gone: it is left as it is
  }
}
