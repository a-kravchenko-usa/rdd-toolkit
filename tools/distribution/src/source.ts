import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";
import type { SourceReader } from "./finding.js";

/** Reads repository-relative regular files only; a path that leaves the repository or is not a plain file gives undefined. */
export function repositorySource(root: string): SourceReader {
  return (relative) => {
    if (relative.startsWith("/") || relative.split("/").includes("..")) return undefined;
    const file = path.join(root, relative);
    try {
      if (!lstatSync(file).isFile()) return undefined;
      return readFileSync(file);
    } catch {
      return undefined;
    }
  };
}
