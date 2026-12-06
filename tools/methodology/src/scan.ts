import { lstat, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fromStoragePath, sha256Hex } from "@rdd-toolkit/methodology";
import { ToolFailure } from "./errors.js";

/** Operating-system metadata that is never part of a distribution. */
export const IGNORED_NAMES: ReadonlySet<string> = new Set([".DS_Store"]);

export type StoredType = "file" | "symlink" | "other";

export interface StoredEntry {
  /** The path below the resource root, `/`-separated. */
  readonly stored: string;
  readonly absolute: string;
  readonly type: StoredType;
  /** The logical path the stored name decodes to, if it decodes. */
  readonly logical: string | undefined;
}

export interface StoredScan {
  /** False when the resource root does not exist. */
  readonly rootExists: boolean;
  /** Every stored file, symbolic link and other entry, sorted by stored path. Symbolic links are never followed. */
  readonly entries: readonly StoredEntry[];
}

function codeOf(error: unknown): string | undefined {
  return (error as NodeJS.ErrnoException | undefined)?.code;
}

/** Lists the files stored under the resource root without following links. Nothing is modified. */
export async function scanResourceRoot(root: string): Promise<StoredScan> {
  try {
    const information = await lstat(root);
    if (!information.isDirectory()) throw new ToolFailure("operational", "the resource root is not a directory");
  } catch (error) {
    if (error instanceof ToolFailure) throw error;
    if (codeOf(error) === "ENOENT") return { rootExists: false, entries: [] };
    throw new ToolFailure("operational", "the resource root cannot be read");
  }

  const entries: StoredEntry[] = [];
  async function walk(directory: string, prefix: string): Promise<void> {
    let names;
    try {
      names = await readdir(directory, { withFileTypes: true });
    } catch {
      throw new ToolFailure("operational", `the resource directory "${prefix === "" ? "." : prefix}" cannot be read`);
    }
    names.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const item of names) {
      if (IGNORED_NAMES.has(item.name)) continue;
      const stored = prefix === "" ? item.name : `${prefix}/${item.name}`;
      const absolute = path.join(directory, item.name);
      if (item.isSymbolicLink()) {
        entries.push({ stored, absolute, type: "symlink", logical: fromStoragePath(stored) });
      } else if (item.isDirectory()) {
        await walk(absolute, stored);
      } else if (item.isFile()) {
        entries.push({ stored, absolute, type: "file", logical: fromStoragePath(stored) });
      } else {
        entries.push({ stored, absolute, type: "other", logical: fromStoragePath(stored) });
      }
    }
  }
  await walk(root, "");
  entries.sort((a, b) => (a.stored < b.stored ? -1 : a.stored > b.stored ? 1 : 0));
  return { rootExists: true, entries };
}

export interface FileFacts {
  readonly size: number;
  readonly sha256: string;
}

/** Size and SHA-256 of a regular file. Returns `undefined` when it is not a regular file or cannot be read. */
export async function readFileFacts(absolute: string): Promise<FileFacts | undefined> {
  try {
    if (!(await lstat(absolute)).isFile()) return undefined;
    const bytes = await readFile(absolute);
    return { size: bytes.length, sha256: sha256Hex(bytes) };
  } catch {
    return undefined;
  }
}

/** Reads a file, mapping "does not exist" to `undefined`. Any other failure is an operational failure. */
export async function readTextIfPresent(file: string, what: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (codeOf(error) === "ENOENT") return undefined;
    throw new ToolFailure("operational", `the ${what} cannot be read`);
  }
}
