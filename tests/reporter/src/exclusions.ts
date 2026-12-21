import { readFileSync } from "node:fs";
import type { Bundle } from "./bundle.js";

/**
 * The tests that are not run on Linux, each with its reason (`tests/linux-exclusions.json`, Story v2.2/004, plan §5). Every one is
 * excluded by an explicit platform condition in the test itself; the list only records them and is checked against what a complete
 * Linux run actually skipped, in both directions.
 */
export interface Exclusion {
  /** The identity of the test in the form of the macOS suites, without a variant. */
  testId: string;
  reason: string;
}

export function parseExclusions(text: string): Exclusion[] {
  const data = JSON.parse(text) as { format?: unknown; exclusions?: unknown };
  if (data.format !== 1 || !Array.isArray(data.exclusions)) throw new Error("tests/linux-exclusions.json is not of format 1");
  const seen = new Set<string>();
  return data.exclusions.map((entry: { testId?: unknown; reason?: unknown }) => {
    if (typeof entry.testId !== "string" || entry.testId.length === 0 || typeof entry.reason !== "string" || entry.reason.trim().length === 0) throw new Error("An exclusion needs a test identity and a reason");
    if (seen.has(entry.testId)) throw new Error(`Duplicate exclusion: ${entry.testId}`);
    seen.add(entry.testId);
    return { testId: entry.testId, reason: entry.reason };
  });
}

export function readExclusions(file: string): Exclusion[] {
  return parseExclusions(readFileSync(file, "utf8"));
}

export interface ExclusionCheck {
  /** Tests the run skipped that the list does not name. */
  unlisted: string[];
  /** Tests the list names that the run executed. */
  executedButListed: string[];
}

/**
 * Compares the tests a run skipped with the list, in both directions. Only a complete run (no vitest argument narrowed it) and only
 * the workspaces it ran are compared; a narrowed run proves nothing about what is excluded.
 */
export function checkExclusions(bundle: Bundle, exclusions: readonly Exclusion[]): ExclusionCheck | undefined {
  if (!bundle.complete) return undefined;
  const ran = new Set(bundle.workspaces.map((ws) => ws.dir));
  const listed = new Map(exclusions.map((entry) => [entry.testId, entry] as const));
  const skipped = new Set(bundle.workspaces.flatMap((ws) => ws.notExecuted));
  const executed = new Set(bundle.workspaces.flatMap((ws) => ws.executed.map((test) => test.testId)));
  const unlisted = [...skipped].filter((id) => !listed.has(id)).sort();
  const executedButListed = exclusions.filter((entry) => ran.has(entry.testId.split("::")[0] ?? "") && executed.has(entry.testId)).map((entry) => entry.testId).sort();
  return { unlisted, executedButListed };
}
