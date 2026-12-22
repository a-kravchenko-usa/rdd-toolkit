import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { describeTestedState } from "./git.js";
import { applyRun, emptyReport, parseReport, renderReport, REPORT_PATH, type TestResult } from "./report.js";
import { parseVitestJson, type ExecutedTest } from "./vitest-json.js";
import type { Workspace } from "./workspaces.js";

export interface RunOptions {
  repoRoot: string;
  workspaces: readonly Workspace[];
  /** Extra arguments forwarded to `vitest run` in every workspace (file filters, `-t`, ...). */
  vitestArgs?: readonly string[];
  /** Test files left out of a run, per workspace directory and relative to it (the listed complex infrastructure tests). */
  exclude?: ReadonlyMap<string, readonly string[]>;
  /** Repo-relative path of the report. */
  reportPath?: string;
  /** Repo-relative paths ignored when fingerprinting the working tree. */
  excludeFromTree?: readonly string[];
  /** `inherit` shows vitest output live; `ignore` silences it (used by fixture tests). */
  stdio?: "inherit" | "ignore";
  log?: (line: string) => void;
}

export interface RunSummary {
  passed: number;
  failed: number;
  notExecuted: string[];
  loadFailures: string[];
  /** Workspaces whose vitest run produced no usable result. */
  crashed: string[];
  /**
   * Workspaces whose vitest run ended with a non-zero status (or by a signal) although none of its executed tests failed and no test file failed to load, for
   * example a failing global teardown (Issue `Q-025`). Their executed tests are recorded as they ran; the run is not successful.
   */
  abnormalExit: string[];
  /** 0 all executed tests passed and every vitest run exited with 0, 1 test or load failures or a non-zero vitest exit, 2 reporter/infrastructure error (nothing written). */
  exitCode: 0 | 1 | 2;
}

export class ReporterError extends Error {}

function vitestEntry(): string {
  const require = createRequire(import.meta.url);
  return path.join(path.dirname(require.resolve("vitest/package.json")), "vitest.mjs");
}

function cleanEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith("VITEST")) delete env[key];
  return env;
}

function runVitest(cwd: string, jsonFile: string, extra: readonly string[], stdio: "inherit" | "ignore"): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [vitestEntry(), "run", "--passWithNoTests", "--reporter=default", "--reporter=json", `--outputFile.json=${jsonFile}`, ...extra],
      { cwd, env: cleanEnv(), stdio },
    );
    child.on("error", reject);
    child.on("close", (code) => resolve(code));
  });
}

function readReport(file: string): ReturnType<typeof emptyReport> {
  if (!existsSync(file)) return emptyReport();
  return parseReport(readFileSync(file, "utf8"));
}

export interface ExecutedWorkspace {
  dir: string;
  name: string;
  executed: ExecutedTest[];
  notExecuted: string[];
  loadFailures: string[];
  /** Vitest's own exit status; null when it ended by a signal. */
  vitestExit: number | null;
  /** True when vitest produced no usable JSON output. */
  noResult: boolean;
}

/** Runs vitest in each selected workspace, in order, and parses its output. Records nothing. */
export async function executeWorkspaces(opts: Pick<RunOptions, "repoRoot" | "workspaces" | "vitestArgs" | "exclude" | "stdio" | "log">): Promise<ExecutedWorkspace[]> {
  const log = opts.log ?? ((line: string) => console.log(line));
  // Vitest reports real paths (e.g. /private/var on macOS), so compare against real paths.
  const realRepoRoot = realpathSync(opts.repoRoot);
  const tmp = mkdtempSync(path.join(os.tmpdir(), "rdd-test-run-"));
  const out: ExecutedWorkspace[] = [];
  try {
    for (const [index, ws] of opts.workspaces.entries()) {
      const jsonFile = path.join(tmp, `${index}.json`);
      const workspaceRoot = path.join(realRepoRoot, ws.dir);
      log(`\n=== ${ws.dir} (${ws.name})`);
      const excluded = (opts.exclude?.get(ws.dir) ?? []).flatMap((file) => ["--exclude", file]);
      const code = await runVitest(workspaceRoot, jsonFile, [...excluded, ...(opts.vitestArgs ?? [])], opts.stdio ?? "inherit");
      if (!existsSync(jsonFile)) {
        out.push({ dir: ws.dir, name: ws.name, executed: [], notExecuted: [], loadFailures: [], vitestExit: code, noResult: true });
        continue;
      }
      const parsed = parseVitestJson(JSON.parse(readFileSync(jsonFile, "utf8")), { repoRoot: realRepoRoot, workspaceDir: ws.dir, workspaceRoot, home: os.homedir() });
      out.push({ dir: ws.dir, name: ws.name, ...parsed, vitestExit: code, noResult: false });
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return out;
}

/**
 * Executes the tests of each workspace with vitest, then records the actual outcomes in the
 * status report. Results of tests that did not execute are preserved untouched.
 * Nothing is written when the report cannot be parsed, identities collide, or the working
 * tree changed during the run (the executed state would be ambiguous).
 */
export async function runAndRecord(opts: RunOptions): Promise<RunSummary> {
  const log = opts.log ?? ((line: string) => console.log(line));
  const reportFile = path.join(opts.repoRoot, opts.reportPath ?? REPORT_PATH);
  const excludes = opts.excludeFromTree ?? [path.dirname(opts.reportPath ?? REPORT_PATH)];

  // Fail before executing anything if the existing report cannot be preserved faithfully.
  try {
    readReport(reportFile);
  } catch (error) {
    log(`\nReporter error: ${error instanceof Error ? error.message : String(error)}`);
    return { passed: 0, failed: 0, notExecuted: [], loadFailures: [], crashed: [], abnormalExit: [], exitCode: 2 };
  }
  const before = describeTestedState(opts.repoRoot, excludes);
  const summary: RunSummary = { passed: 0, failed: 0, notExecuted: [], loadFailures: [], crashed: [], abnormalExit: [], exitCode: 0 };
  const run: Array<TestResult & { failure?: string }> = [];
  try {
    for (const ws of await executeWorkspaces(opts)) {
      if (ws.noResult) {
        summary.crashed.push(`${ws.dir} (vitest exit code ${String(ws.vitestExit)})`);
        continue;
      }
      summary.notExecuted.push(...ws.notExecuted);
      summary.loadFailures.push(...ws.loadFailures);
      let failedHere = ws.loadFailures.length > 0;
      for (const t of ws.executed) {
        run.push({ ...t, ...before });
        if (t.outcome === "passed") summary.passed++;
        else {
          summary.failed++;
          failedHere = true;
        }
      }
      // The report alone must never make a run successful: vitest's own status also counts (a failing global teardown, an unhandled error after the tests).
      // A failed test or a test file that did not load already fails the run and is reported as such; anything else is reported here.
      if (ws.vitestExit !== 0 && !failedHere) summary.abnormalExit.push(`${ws.dir} (vitest exit ${ws.vitestExit === null ? "by a signal" : `code ${String(ws.vitestExit)}`})`);
    }

    const ids = new Set<string>();
    for (const r of run) {
      if (ids.has(r.testId)) throw new ReporterError(`Duplicate test identity in one run: ${r.testId}. Test names must be unique within a file.`);
      ids.add(r.testId);
    }
    const after = describeTestedState(opts.repoRoot, excludes);
    if (after.revision !== before.revision || after.tree !== before.tree) {
      throw new ReporterError("The working tree changed while tests were running; the tested state is ambiguous, so no results were recorded.");
    }
    const next = applyRun(readReport(reportFile), run);
    mkdirSync(path.dirname(reportFile), { recursive: true });
    const staging = `${reportFile}.tmp`;
    writeFileSync(staging, renderReport(next));
    renameSync(staging, reportFile);
  } catch (error) {
    if (error instanceof ReporterError || error instanceof Error) {
      log(`\nReporter error: ${error.message}`);
      summary.exitCode = 2;
      return summary;
    }
    throw error;
  }

  log(`\nRecorded ${summary.passed + summary.failed} executed tests (${summary.passed} passed, ${summary.failed} failed) at ${before.revision.slice(0, 12)} / ${before.tree}.`);
  if (opts.exclude !== undefined) {
    const left = opts.workspaces.reduce((n, ws) => n + (opts.exclude?.get(ws.dir)?.length ?? 0), 0);
    log(`Left out ${left} listed complex infrastructure test files (tests/complex-tests.json).`);
  }
  if (summary.notExecuted.length > 0) log(`Not executed (skipped, todo or filtered out; previous results preserved): ${summary.notExecuted.length}`);
  for (const f of summary.loadFailures) log(`Test file failed to load (its tests were not executed): ${f}`);
  for (const c of summary.crashed) log(`No result produced: ${c}`);
  for (const a of summary.abnormalExit) log(`Vitest ended with a non-zero status although no test failed (the executed tests were recorded as they ran): ${a}`);
  summary.exitCode = summary.failed > 0 || summary.loadFailures.length > 0 || summary.crashed.length > 0 || summary.abnormalExit.length > 0 ? 1 : 0;
  return summary;
}
