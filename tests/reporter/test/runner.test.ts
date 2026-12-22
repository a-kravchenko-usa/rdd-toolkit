import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseReport, REPORT_PATH, type Report } from "../src/report.js";
import { runAndRecord, type RunSummary } from "../src/runner.js";
import { discoverWorkspaces, selectWorkspaces } from "../src/workspaces.js";
import { Fixture, failing, passing } from "./fixture.js";

vi.setConfig({ testTimeout: 120_000 });

let fixture: Fixture | undefined;
afterEach(() => {
  logs.length = 0;
  fixture?.cleanup();
  fixture = undefined;
});

const GLOBALS = ["--globals"];
const logs: string[] = [];
const TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/;

async function record(f: Fixture, only?: string[], extra: string[] = []): Promise<RunSummary> {
  const all = discoverWorkspaces(f.root);
  return runAndRecord({
    repoRoot: f.root,
    workspaces: selectWorkspaces(all, only ?? []),
    vitestArgs: [...GLOBALS, ...extra],
    stdio: "ignore",
    log: (line) => logs.push(line),
  });
}

const readReport = (f: Fixture): Report => parseReport(readFileSync(path.join(f.root, REPORT_PATH), "utf8"));
const reportText = (f: Fixture): string => readFileSync(path.join(f.root, REPORT_PATH), "utf8");

function twoWorkspaces(): Fixture {
  const f = (fixture = new Fixture());
  f.workspace("packages/a", { "a.test.js": passing("alpha works") });
  f.workspace("packages/b", { "b.test.js": passing("beta works") });
  f.commit();
  return f;
}

describe("workspace discovery", () => {
  it("finds workspaces with a test script and resolves selectors", () => {
    const f = twoWorkspaces();
    const all = discoverWorkspaces(f.root);
    expect(all.map((w) => w.dir)).toEqual(["packages/a", "packages/b"]);
    expect(selectWorkspaces(all, ["@fixture/b"]).map((w) => w.dir)).toEqual(["packages/b"]);
    expect(() => selectWorkspaces(all, ["nope"])).toThrow(/Unknown workspace/);
  });
});

describe("recording real executions", () => {
  it("records successful executions with identity, timezone-aware timestamp and exact revision", async () => {
    const f = twoWorkspaces();
    const head = f.git("rev-parse", "HEAD");
    const summary = await record(f);
    expect(summary).toMatchObject({ passed: 2, failed: 0, exitCode: 0 });
    const report = readReport(f);
    const a = report.results.get("packages/a::a.test.js::alpha works");
    expect(a).toMatchObject({ outcome: "passed", revision: head, tree: "clean" });
    expect(a?.executedAt).toMatch(TS);
    expect(report.results.size).toBe(2);
  });

  it("records failures as failures, keeps passing tests, and exits non-zero", async () => {
    const f = twoWorkspaces();
    f.write("packages/a/bad.test.js", failing("gamma breaks", "expected 1 to be 2"));
    const summary = await record(f);
    expect(summary).toMatchObject({ passed: 2, failed: 1, exitCode: 1 });
    const report = readReport(f);
    expect(report.results.get("packages/a::bad.test.js::gamma breaks")?.outcome).toBe("failed");
    expect(report.results.get("packages/a::a.test.js::alpha works")?.outcome).toBe("passed");
    expect(report.failedAttempts).toHaveLength(1);
    expect(report.failedAttempts[0]?.failure).toContain("expected 1 to be 2");
    expect(report.failedAttempts[0]?.failure).not.toContain(f.root);
  });

  it("marks uncommitted work as a distinct working-tree state", async () => {
    const f = twoWorkspaces();
    f.write("packages/a/extra.test.js", passing("uncommitted"));
    await record(f);
    expect(readReport(f).results.get("packages/a::extra.test.js::uncommitted")?.tree).toMatch(/^dirty:[0-9a-f]{12}$/);
  });

  it("records a rerun after a fix and still retains the failed attempt", async () => {
    const f = twoWorkspaces();
    f.write("packages/a/bad.test.js", failing("gamma"));
    await record(f);
    f.write("packages/a/bad.test.js", passing("gamma"));
    const rerun = await record(f);
    expect(rerun.exitCode).toBe(0);
    const report = readReport(f);
    expect(report.results.get("packages/a::bad.test.js::gamma")?.outcome).toBe("passed");
    expect(report.failedAttempts.map((a) => a.testId)).toEqual(["packages/a::bad.test.js::gamma"]);
  });

  it("preserves untouched results byte-for-byte on a partial run", async () => {
    const f = twoWorkspaces();
    await record(f);
    const rowB = reportText(f).split("\n").find((l) => l.includes("packages/b::"));
    expect(rowB).toBeDefined();
    await record(f, ["packages/a"]);
    expect(reportText(f).split("\n")).toContain(rowB);
    await record(f, undefined, ["-t", "alpha"]);
    expect(reportText(f).split("\n")).toContain(rowB);
    expect(readReport(f).results.size).toBe(2);
  });

  it("is repeatable: re-running adds no duplicate rows", async () => {
    const f = twoWorkspaces();
    await record(f);
    const first = reportText(f).split("\n").filter((l) => l.startsWith("| packages/")).length;
    await record(f);
    expect(reportText(f).split("\n").filter((l) => l.startsWith("| packages/")).length).toBe(first);
  });

  it("never records skipped tests, and keeps the previous result", async () => {
    const f = twoWorkspaces();
    await record(f);
    const before = reportText(f);
    f.write("packages/a/a.test.js", `test.skip("alpha works", () => {});\n`);
    const summary = await record(f, ["packages/a"]);
    expect(summary.notExecuted).toEqual(["packages/a::a.test.js::alpha works"]);
    expect(reportText(f)).toBe(before);
  });

  it("does not turn an unloadable test file into passes", async () => {
    const f = twoWorkspaces();
    await record(f);
    const before = reportText(f);
    f.write("packages/a/a.test.js", "this is not valid javascript(\n");
    const summary = await record(f, ["packages/a"]);
    expect(summary.exitCode).toBe(1);
    expect(summary.loadFailures).toHaveLength(1);
    expect(reportText(f)).toBe(before);
  });
});

describe("a run that leaves listed test files out (--ordinary)", () => {
  it("runs and records everything but exactly the listed files of the listed workspace, keeping their earlier results", async () => {
    const f = twoWorkspaces();
    f.write("packages/a/heavy.test.js", passing("heavy works"));
    f.write("packages/b/heavy.test.js", passing("same name elsewhere"));
    await record(f);
    const before = reportText(f).split("\n").find((l) => l.includes("packages/a::heavy.test.js"));
    f.write("packages/a/heavy.test.js", failing("heavy works"));
    const all = discoverWorkspaces(f.root);
    const summary = await runAndRecord({ repoRoot: f.root, workspaces: all, vitestArgs: GLOBALS, exclude: new Map([["packages/a", ["heavy.test.js"]]]), stdio: "ignore", log: (line) => logs.push(line) });
    expect(summary).toMatchObject({ passed: 3, failed: 0, exitCode: 0 });
    expect(reportText(f).split("\n")).toContain(before);
    expect(logs.join("\n")).toContain("Left out 1 listed complex infrastructure test files");
  });
});

/** A workspace whose tests all pass but whose global teardown fails, as the suites' leftover-process check does (Issue `Q-025`). */
function failingTeardown(f: Fixture, dir: string): void {
  f.write(`${dir}/vitest.config.mjs`, 'export default { test: { globalSetup: ["./global.mjs"] } };\n');
  f.write(`${dir}/global.mjs`, 'export default function setup() {\n  return () => {\n    process.exitCode = 1;\n    throw new Error("the run left a process running");\n  };\n}\n');
}

const NON_ZERO = /non-zero status although no test failed/;

describe("the exit status of vitest decides the run as well as the report (Q-025)", () => {
  it("a run whose vitest exits with 0 is successful and reports no abnormal exit", async () => {
    const f = twoWorkspaces();
    const summary = await record(f);
    expect(summary).toMatchObject({ passed: 2, failed: 0, crashed: [], abnormalExit: [], loadFailures: [], exitCode: 0 });
    expect(logs.join("\n")).not.toMatch(NON_ZERO);
  });

  it("a failed test keeps its failure report and exit 1, and is not listed again as an abnormal exit, with or without a failing teardown", async () => {
    const f = twoWorkspaces();
    f.write("packages/a/bad.test.js", failing("gamma breaks", "expected 1 to be 2"));
    const alone = await record(f);
    expect(alone).toMatchObject({ passed: 2, failed: 1, abnormalExit: [], exitCode: 1 });
    expect(readReport(f).failedAttempts).toHaveLength(1);
    failingTeardown(f, "packages/a");
    const both = await record(f);
    expect(both).toMatchObject({ passed: 2, failed: 1, abnormalExit: [], exitCode: 1 });
    expect(readReport(f).results.get("packages/a::bad.test.js::gamma breaks")?.outcome).toBe("failed");
    expect(logs.join("\n")).not.toMatch(NON_ZERO);
  });

  it("a non-zero vitest exit with every executed test passing, such as a failing teardown, fails the run, names the workspace and still records the tests as they ran", async () => {
    const f = twoWorkspaces();
    failingTeardown(f, "packages/a");
    const summary = await record(f);
    expect(summary).toMatchObject({ passed: 2, failed: 0, crashed: [], loadFailures: [], abnormalExit: ["packages/a (vitest exit code 1)"], exitCode: 1 });
    expect(logs.join("\n")).toMatch(NON_ZERO);
    const report = readReport(f);
    expect(report.results.get("packages/a::a.test.js::alpha works")?.outcome).toBe("passed");
    expect(report.results.get("packages/b::b.test.js::beta works")?.outcome).toBe("passed");
    expect(report.failedAttempts).toHaveLength(0);
  });

  it("the run is successful again once the teardown no longer fails", async () => {
    const f = twoWorkspaces();
    failingTeardown(f, "packages/a");
    expect((await record(f)).exitCode).toBe(1);
    f.write("packages/a/global.mjs", "export default function setup() {}\n");
    expect(await record(f)).toMatchObject({ abnormalExit: [], exitCode: 0 });
  });
});

describe("reporter safety", () => {
  it("refuses to run when the existing report cannot be parsed, and leaves it untouched", async () => {
    const f = twoWorkspaces();
    f.write(REPORT_PATH, "<<<<<<< HEAD\nconflict\n=======\n>>>>>>> branch\n");
    const summary = await record(f);
    expect(summary.exitCode).toBe(2);
    expect(logs.join("\n")).toContain("merge conflict markers");
    expect(reportText(f)).toContain("<<<<<<< HEAD");
  });

  it("records nothing when the working tree changes during the run", async () => {
    const f = twoWorkspaces();
    f.write("packages/a/mutate.test.js", `import fs from "node:fs";\ntest("mutates tree", () => { fs.appendFileSync(${JSON.stringify(path.join(f.root, "packages/a/a.test.js"))}, "// changed\\n"); });\n`);
    f.commit();
    const summary = await record(f, ["packages/a"]);
    expect(summary.exitCode).toBe(2);
    expect(logs.join("\n")).toContain("working tree changed while tests were running");
    expect(() => reportText(f)).toThrow();
  });

  it("rejects duplicate identities within one run", async () => {
    const f = twoWorkspaces();
    f.write("packages/a/dup.test.js", `${passing("same")}${passing("same")}`);
    const summary = await record(f, ["packages/a"]);
    expect(summary.exitCode).toBe(2);
    expect(logs.join("\n")).toContain("Duplicate test identity");
    expect(() => reportText(f)).toThrow();
  });
});
