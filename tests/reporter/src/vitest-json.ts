import path from "node:path";
import { makeTestId } from "./identity.js";
import { formatTimestamp } from "./time.js";
import type { Outcome } from "./report.js";

export interface ExecutedTest {
  testId: string;
  outcome: Outcome;
  executedAt: string;
  failure?: string;
}

export interface ParsedVitestRun {
  /** Tests that actually executed and passed or failed. */
  executed: ExecutedTest[];
  /** Tests that did not execute (skipped, todo, disabled); never recorded. */
  notExecuted: string[];
  /** Test files that failed to load, so their tests have no identity or result. */
  loadFailures: string[];
}

interface JsonAssertion {
  ancestorTitles?: string[];
  title?: string;
  status?: string;
  failureMessages?: string[];
}

interface JsonFile {
  name?: string;
  status?: string;
  startTime?: number;
  message?: string;
  assertionResults?: JsonAssertion[];
}

export function sanitizeFailure(message: string, replacements: ReadonlyArray<readonly [string, string]>, max = 200): string {
  let text = message;
  for (const [from, to] of replacements) if (from) text = text.split(from).join(to);
  const first = text.split("\n").map((l) => l.trim()).find((l) => l.length > 0) ?? "";
  const oneLine = first.replace(/\s+/g, " ");
  return oneLine.length > max ? `${oneLine.slice(0, max - 1)}…` : oneLine;
}

/** Converts the output of `vitest --reporter=json` into executed results with stable identities. */
export function parseVitestJson(
  json: unknown,
  opts: { repoRoot: string; workspaceDir: string; workspaceRoot: string; home?: string; offsetMinutes?: number },
): ParsedVitestRun {
  const files = (json as { testResults?: JsonFile[] }).testResults;
  if (!Array.isArray(files)) throw new Error("Unrecognised vitest JSON output: missing testResults");
  const replacements: Array<readonly [string, string]> = [[opts.repoRoot, "<repo>"]];
  if (opts.home) replacements.push([opts.home, "~"]);
  const parsed: ParsedVitestRun = { executed: [], notExecuted: [], loadFailures: [] };
  for (const file of files) {
    const relative = path.relative(opts.workspaceRoot, file.name ?? "");
    const tests = file.assertionResults ?? [];
    if (tests.length === 0 && file.status === "failed") {
      parsed.loadFailures.push(`${opts.workspaceDir}::${relative}: ${sanitizeFailure(file.message ?? "", replacements)}`);
      continue;
    }
    if (typeof file.startTime !== "number") throw new Error(`Missing startTime for ${relative}`);
    const executedAt = formatTimestamp(new Date(file.startTime), opts.offsetMinutes);
    for (const test of tests) {
      const testId = makeTestId(opts.workspaceDir, relative, test.ancestorTitles ?? [], test.title ?? "");
      if (test.status === "passed") parsed.executed.push({ testId, outcome: "passed", executedAt });
      else if (test.status === "failed") {
        parsed.executed.push({
          testId,
          outcome: "failed",
          executedAt,
          failure: sanitizeFailure((test.failureMessages ?? []).join("\n"), replacements),
        });
      } else parsed.notExecuted.push(testId);
    }
  }
  return parsed;
}
