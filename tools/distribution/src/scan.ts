import type { ScanPatterns, ScanSubstitution } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding } from "./finding.js";
import { packageRelative } from "./inventory.js";
import type { ArchiveEntry } from "./tar.js";

/** The values of the build machine the scan looks for. They are read at run time, never stored. */
export interface ScanContext {
  readonly repositoryRoot: string;
  readonly repositoryRealPath: string;
  readonly homeDirectory: string;
  readonly userName: string;
}

export interface ScanReport {
  readonly findings: Finding[];
  /** Substitutions that were not searched for, with the reason. */
  readonly skipped: string[];
  /** What the scan is, in words, for every report. */
  readonly scope: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function valueOf(substitution: ScanSubstitution, context: ScanContext): string {
  switch (substitution.source) {
    case "repository-root":
      return context.repositoryRoot;
    case "repository-real-path":
      return context.repositoryRealPath;
    case "home-directory":
      return context.homeDirectory;
    case "user-name":
      return context.userName;
  }
}

/**
 * The bounded scan of FR-009. It looks in every entry's content, name and archive metadata for
 * the listed patterns only: the build machine's repository path, home directory path and user
 * name, and credential-shaped content. It is detection of those patterns. It is **not** a proof
 * that no other secret or personal datum exists, and its report says so. A finding never repeats
 * the matched text.
 */
export function scanArchive(entries: readonly ArchiveEntry[], patterns: ScanPatterns, context: ScanContext): ScanReport {
  const skipped: string[] = [];
  const searches: { id: string; test: (text: string) => boolean }[] = [];
  const seenValues = new Set<string>();
  for (const substitution of patterns.substitutions) {
    const value = valueOf(substitution, context);
    if (value.length < substitution.minLength) {
      skipped.push(`${substitution.id}: not searched (the value is empty or shorter than ${String(substitution.minLength)} characters)`);
      continue;
    }
    if (seenValues.has(`${substitution.wholeToken ? "t" : "s"}:${value}`)) continue;
    seenValues.add(`${substitution.wholeToken ? "t" : "s"}:${value}`);
    if (substitution.wholeToken) {
      const expression = new RegExp(`(?<![A-Za-z0-9_-])${escapeRegExp(value)}(?![A-Za-z0-9_-])`);
      searches.push({ id: substitution.id, test: (text) => expression.test(text) });
    } else {
      searches.push({ id: substitution.id, test: (text) => text.includes(value) });
    }
  }
  for (const pattern of patterns.patterns) {
    const expression = new RegExp(pattern.regex);
    searches.push({ id: pattern.id, test: (text) => expression.test(text) });
  }

  const findings: Finding[] = [];
  for (const entry of entries) {
    const relative = packageRelative(entry.path);
    const places: readonly [string, string][] = [
      ["content", entry.content.toString("utf8")],
      ["name", entry.path],
      ["metadata", [entry.uname, entry.gname, entry.linkname].join("\n")],
    ];
    for (const search of searches) {
      for (const [where, text] of places) {
        if (search.test(text)) {
          findings.push({ code: `scan-${search.id}`, path: relative, message: `the entry's ${where} matches the "${search.id}" pattern` });
        }
      }
    }
  }
  return {
    findings: sortFindings(findings),
    skipped,
    scope: `The scan detects only the patterns listed in scan-patterns.json (version ${String(patterns.version)}); it does not prove that no other secret or personal datum is present.`,
  };
}
