// Source declarations (`public-documentation/sources.json`; Story v3/004, FR-015, plan §1.4) and drift: a declared
// source whose bytes differ from the digest recorded when its page was last verified. Read-only.
import { createHash } from "node:crypto";
import { showFile } from "./git.js";
import { WORKSPACE } from "./paths.js";

export interface PageSources {
  sources: { path: string; sha256: string }[];
  verified?: { record: string; revision: string };
  reason?: string;
}

export interface SourceDeclarations {
  basis: string;
  pages: Record<string, PageSources>;
}

export const SOURCES_FILE = `${WORKSPACE}/sources.json`;

/** The declarations at a revision, or null when none exist there. */
export function declarationsAt(root: string, revision: string): SourceDeclarations | null {
  const bytes = showFile(root, revision, SOURCES_FILE);
  return bytes ? (JSON.parse(bytes.toString("utf8")) as SourceDeclarations) : null;
}

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** Every declared source whose bytes at `revision` differ from its recorded digest, as `<page>: <path>`. */
export function driftAt(root: string, revision: string, declarations: SourceDeclarations): string[] {
  const drift: string[] = [];
  for (const [page, entry] of Object.entries(declarations.pages).sort(([a], [b]) => a.localeCompare(b))) {
    for (const source of entry.sources) {
      const bytes = showFile(root, revision, source.path);
      if (!bytes || sha256(bytes) !== source.sha256) drift.push(`${page}: ${source.path}`);
    }
  }
  return drift;
}

/** Declared sources whose bytes differ between two revisions, as `<path>`. */
export function changedBetween(root: string, from: string, to: string, declarations: SourceDeclarations): string[] {
  const paths = [...new Set(Object.values(declarations.pages).flatMap((entry) => entry.sources.map((source) => source.path)))].sort();
  return paths.filter((path) => {
    const a = showFile(root, from, path);
    const b = showFile(root, to, path);
    return (a ? sha256(a) : null) !== (b ? sha256(b) : null);
  });
}
