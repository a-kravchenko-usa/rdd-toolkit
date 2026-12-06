import { constants } from "node:fs";
import { access, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { RddFailure } from "./failure.js";

export interface ResolveWorkingDirectoryOptions {
  /** A directory requested by the user; relative paths resolve against `base`. */
  requested?: string;
  /** The directory relative paths resolve against. Defaults to the process working directory. */
  base?: string;
}

/**
 * Resolves the directory a command operates on to an absolute, canonical path.
 *
 * `.` and `..` segments are resolved lexically first (as a shell's `cd` does), then symbolic
 * links are resolved. The directory must exist and be readable and searchable. Nothing is
 * created or repaired, ancestors are never searched, and no project metadata is read.
 */
export async function resolveWorkingDirectory(
  options: ResolveWorkingDirectoryOptions = {},
): Promise<string> {
  const { requested } = options;
  if (requested === "") {
    throw new RddFailure("usage", "working directory must not be empty");
  }

  let base = options.base;
  if (base === undefined) {
    try {
      base = process.cwd();
    } catch {
      throw new RddFailure("operational", "current working directory is not accessible");
    }
  }

  const target = path.resolve(base, requested ?? ".");
  const shown = JSON.stringify(target);

  let canonical: string;
  try {
    canonical = await realpath(target);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new RddFailure("operational", `working directory does not exist: ${shown}`);
    }
    throw new RddFailure("operational", `working directory is not accessible: ${shown}`);
  }

  try {
    if (!(await stat(canonical)).isDirectory()) {
      throw new RddFailure("operational", `working directory is not a directory: ${shown}`);
    }
    await access(canonical, constants.R_OK | constants.X_OK);
  } catch (error) {
    if (error instanceof RddFailure) throw error;
    throw new RddFailure("operational", `working directory is not accessible: ${shown}`);
  }

  return canonical;
}
