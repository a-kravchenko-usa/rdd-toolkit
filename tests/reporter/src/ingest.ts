import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Bundle } from "./bundle.js";
import { checkExclusions, readExclusions } from "./exclusions.js";
import { describeTestedState } from "./git.js";
import { applyRun, emptyReport, parseReport, renderReport, REPORT_PATH, type TestResult } from "./report.js";
import { findVariant, variantTestId } from "./variants.js";

export const EXCLUSIONS_PATH = "tests/linux-exclusions.json";

export interface IngestOptions {
  repoRoot: string;
  bundle: Bundle;
  /** The variant the caller asks for; it must be the one the bundle was made for. */
  variant: string;
  reportPath?: string;
  exclusionsPath?: string;
  /** Repo-relative paths ignored when fingerprinting the working tree. */
  excludeFromTree?: readonly string[];
  log?: (line: string) => void;
}

export interface IngestSummary {
  passed: number;
  failed: number;
  notExecuted: number;
  loadFailures: string[];
  crashed: string[];
  abnormalExit: string[];
  exclusionProblems: string[];
  exitCode: 0 | 1 | 2;
}

/**
 * Records the results of a Linux run under their variant. The bundle's tested state is the one the host took of the copied tree; it
 * must still be the state of the working tree, otherwise the results would be attributed to code they did not run against.
 */
export function ingestBundle(opts: IngestOptions): IngestSummary {
  const log = opts.log ?? ((line: string) => console.log(line));
  const summary: IngestSummary = { passed: 0, failed: 0, notExecuted: 0, loadFailures: [], crashed: [], abnormalExit: [], exclusionProblems: [], exitCode: 0 };
  const fail = (message: string): IngestSummary => {
    log(`\nReporter error: ${message}`);
    summary.exitCode = 2;
    return summary;
  };
  const { bundle } = opts;
  try {
    findVariant(opts.variant);
  } catch (error) {
    return fail((error as Error).message);
  }
  if (bundle.variant !== opts.variant) return fail(`The bundle was made for the variant "${bundle.variant}", not "${opts.variant}"; nothing was recorded.`);
  const reportFile = path.join(opts.repoRoot, opts.reportPath ?? REPORT_PATH);
  let previous;
  try {
    previous = existsSync(reportFile) ? parseReport(readFileSync(reportFile, "utf8")) : emptyReport();
  } catch (error) {
    return fail((error as Error).message);
  }
  const current = describeTestedState(opts.repoRoot, opts.excludeFromTree ?? [path.dirname(opts.reportPath ?? REPORT_PATH)]);
  if (current.revision !== bundle.revision || current.tree !== bundle.tree) {
    return fail("The working tree is no longer the state the bundle was run against; the tested state is ambiguous, so no results were recorded.");
  }

  const run: Array<TestResult & { failure?: string }> = [];
  const ids = new Set<string>();
  for (const ws of bundle.workspaces) {
    if (ws.noResult) {
      summary.crashed.push(`${ws.dir} (vitest exit code ${String(ws.vitestExit)})`);
      continue;
    }
    summary.notExecuted += ws.notExecuted.length;
    summary.loadFailures.push(...ws.loadFailures);
    let failedHere = ws.loadFailures.length > 0;
    for (const test of ws.executed) {
      const testId = variantTestId(bundle.variant, test.testId);
      if (ids.has(testId)) return fail(`Duplicate test identity in one run: ${testId}.`);
      ids.add(testId);
      run.push({ testId, outcome: test.outcome, executedAt: test.executedAt, revision: bundle.revision, tree: bundle.tree, ...(test.failure === undefined ? {} : { failure: test.failure }) });
      if (test.outcome === "passed") summary.passed++;
      else {
        summary.failed++;
        failedHere = true;
      }
    }
    if (ws.vitestExit !== 0 && !failedHere) summary.abnormalExit.push(`${ws.dir} (vitest exit ${ws.vitestExit === null ? "by a signal" : `code ${String(ws.vitestExit)}`})`);
  }

  const exclusionsFile = path.join(opts.repoRoot, opts.exclusionsPath ?? EXCLUSIONS_PATH);
  if (bundle.complete) {
    try {
      const check = checkExclusions(bundle, readExclusions(exclusionsFile));
      for (const id of check?.unlisted ?? []) summary.exclusionProblems.push(`skipped but not in ${EXCLUSIONS_PATH}: ${id}`);
      for (const id of check?.executedButListed ?? []) summary.exclusionProblems.push(`in ${EXCLUSIONS_PATH} but executed: ${id}`);
    } catch (error) {
      return fail((error as Error).message);
    }
  }

  const next = applyRun(previous, run);
  mkdirSync(path.dirname(reportFile), { recursive: true });
  const staging = `${reportFile}.tmp`;
  writeFileSync(staging, renderReport(next));
  renameSync(staging, reportFile);

  log(`\nRecorded ${summary.passed + summary.failed} executed tests of ${bundle.variant} (${summary.passed} passed, ${summary.failed} failed) at ${bundle.revision.slice(0, 12)} / ${bundle.tree}.`);
  if (summary.notExecuted > 0) log(`Not executed (skipped, todo or filtered out; previous results preserved): ${summary.notExecuted}`);
  for (const f of summary.loadFailures) log(`Test file failed to load (its tests were not executed): ${f}`);
  for (const c of summary.crashed) log(`No result produced: ${c}`);
  for (const a of summary.abnormalExit) log(`Vitest ended with a non-zero status although no test failed (the executed tests were recorded as they ran): ${a}`);
  for (const p of summary.exclusionProblems) log(`Exclusion list: ${p}`);
  summary.exitCode = summary.failed > 0 || summary.loadFailures.length > 0 || summary.crashed.length > 0 || summary.abnormalExit.length > 0 || summary.exclusionProblems.length > 0 ? 1 : 0;
  return summary;
}
