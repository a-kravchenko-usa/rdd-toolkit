import { decodeCell, encodeCell } from "./encoding.js";
import { compareInstants, isTimestamp } from "./time.js";

export type Outcome = "passed" | "failed";

/** The tested state: an exact commit, plus the working-tree state it ran against. */
export interface TestedState {
  /** Full commit hash of HEAD at execution time. */
  revision: string;
  /** `clean`, or `dirty:<fingerprint>` when uncommitted changes were present. */
  tree: string;
}

export interface TestResult extends TestedState {
  testId: string;
  outcome: Outcome;
  /** ISO 8601 timestamp with UTC offset. */
  executedAt: string;
}

export interface FailedAttempt extends TestedState {
  testId: string;
  executedAt: string;
  /** Single-line, truncated failure summary. */
  failure: string;
}

export interface Report {
  results: Map<string, TestResult>;
  failedAttempts: FailedAttempt[];
}

/** Maximum failed attempts retained per test. */
export const MAX_FAILED_ATTEMPTS_PER_TEST = 10;

export const REPORT_PATH = "tests/status/TEST-STATUS.md";

const RESULTS_HEADING = "## Latest results";
const FAILED_HEADING = "## Failed attempts";

export function emptyReport(): Report {
  return { results: new Map(), failedAttempts: [] };
}

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function attemptKey(a: Pick<FailedAttempt, "testId" | "executedAt" | "revision" | "tree">): string {
  return [a.testId, a.executedAt, a.revision, a.tree].join("\u0000");
}

/** Renders the report. Output is a pure function of the data: sorted, LF-only, no generation time. */
export function renderReport(report: Report): string {
  const results = [...report.results.values()].sort((a, b) => compareText(a.testId, b.testId));
  const attempts = [...report.failedAttempts].sort(
    (a, b) => compareText(a.testId, b.testId) || compareInstants(a.executedAt, b.executedAt) || compareText(attemptKey(a), attemptKey(b)),
  );
  const lines: string[] = [
    "# Test Status",
    "",
    "<!-- GENERATED FILE. Produced by the repository test reporter (`npm run test`); do not edit by hand. See tests/README.md. -->",
    "",
    "Latest recorded execution of each test, tied to the commit and working-tree state it ran against. It is not proof that the whole current revision passes: tests that were not executed keep their last recorded result. Skipped and interrupted tests are never recorded as passed.",
    "",
    RESULTS_HEADING,
    "",
    "| Test | Outcome | Executed | Revision | Working tree |",
    "|------|---------|----------|----------|--------------|",
    ...results.map(
      (r) => `| ${encodeCell(r.testId)} | ${r.outcome} | ${r.executedAt} | ${r.revision} | ${encodeCell(r.tree)} |`,
    ),
    "",
    FAILED_HEADING,
    "",
    `Every failed execution is retained (most recent ${MAX_FAILED_ATTEMPTS_PER_TEST} per test), even after a later rerun passes.`,
    "",
    "| Test | Executed | Revision | Working tree | Failure |",
    "|------|----------|----------|--------------|---------|",
    ...attempts.map(
      (a) => `| ${encodeCell(a.testId)} | ${a.executedAt} | ${a.revision} | ${encodeCell(a.tree)} | ${encodeCell(a.failure)} |`,
    ),
    "",
  ];
  return lines.join("\n");
}

export class ReportParseError extends Error {}

function tableRows(lines: string[], heading: string, columns: number): string[][] {
  const start = lines.indexOf(heading);
  if (start === -1) throw new ReportParseError(`Missing section "${heading}"`);
  const rows: string[][] = [];
  let seenHeader = 0;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.startsWith("## ")) break;
    if (!line.startsWith("|")) continue;
    if (seenHeader < 2) {
      seenHeader++;
      continue;
    }
    const cells = line.slice(1, line.endsWith("|") ? -1 : undefined).split("|").map((c) => c.trim());
    if (cells.length !== columns) {
      throw new ReportParseError(`Malformed row in "${heading}": ${line}`);
    }
    rows.push(cells);
  }
  return rows;
}

/** Parses a previously generated report. Throws instead of guessing on anything unexpected. */
export function parseReport(text: string): Report {
  if (/^(<<<<<<<|=======|>>>>>>>)/m.test(text)) {
    throw new ReportParseError("The report contains unresolved merge conflict markers");
  }
  const lines = text.split("\n");
  const report = emptyReport();
  for (const cells of tableRows(lines, RESULTS_HEADING, 5)) {
    const [id, outcome, executedAt, revision, tree] = cells as [string, string, string, string, string];
    const testId = decodeCell(id);
    if (outcome !== "passed" && outcome !== "failed") {
      throw new ReportParseError(`Unknown outcome "${outcome}" for ${testId}`);
    }
    if (!isTimestamp(executedAt)) throw new ReportParseError(`Invalid timestamp "${executedAt}" for ${testId}`);
    if (report.results.has(testId)) throw new ReportParseError(`Duplicate result row for ${testId}`);
    report.results.set(testId, { testId, outcome, executedAt, revision, tree: decodeCell(tree) });
  }
  for (const cells of tableRows(lines, FAILED_HEADING, 5)) {
    const [id, executedAt, revision, tree, failure] = cells as [string, string, string, string, string];
    if (!isTimestamp(executedAt)) throw new ReportParseError(`Invalid timestamp "${executedAt}" in failed attempts`);
    report.failedAttempts.push({
      testId: decodeCell(id),
      executedAt,
      revision,
      tree: decodeCell(tree),
      failure: decodeCell(failure),
    });
  }
  return report;
}

/**
 * Folds the results of one run into a report. Only executed tests are touched.
 * A test's row is replaced only by an execution that is not older than the recorded one.
 * Failed executions are also retained as failed attempts.
 */
export function applyRun(
  previous: Report,
  run: ReadonlyArray<TestResult & { failure?: string }>,
): Report {
  const results = new Map(previous.results);
  const attempts = new Map(previous.failedAttempts.map((a) => [attemptKey(a), a] as const));
  for (const r of run) {
    const { failure, ...result } = r;
    const existing = results.get(result.testId);
    if (!existing || compareInstants(result.executedAt, existing.executedAt) >= 0) {
      results.set(result.testId, result);
    }
    if (result.outcome === "failed") {
      const attempt: FailedAttempt = {
        testId: result.testId,
        executedAt: result.executedAt,
        revision: result.revision,
        tree: result.tree,
        failure: failure ?? "",
      };
      attempts.set(attemptKey(attempt), attempt);
    }
  }
  const byTest = new Map<string, FailedAttempt[]>();
  for (const a of attempts.values()) {
    const list = byTest.get(a.testId) ?? [];
    list.push(a);
    byTest.set(a.testId, list);
  }
  const failedAttempts: FailedAttempt[] = [];
  for (const list of byTest.values()) {
    list.sort((a, b) => compareInstants(a.executedAt, b.executedAt) || compareText(attemptKey(a), attemptKey(b)));
    failedAttempts.push(...list.slice(-MAX_FAILED_ATTEMPTS_PER_TEST));
  }
  return { results, failedAttempts };
}
