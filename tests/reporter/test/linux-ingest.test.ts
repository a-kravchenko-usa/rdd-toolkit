import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { BUNDLE_FORMAT, makeBundle, parseBundle, type Bundle } from "../src/bundle.js";
import { checkExclusions, parseExclusions } from "../src/exclusions.js";
import { EXCLUSIONS_PATH, ingestBundle } from "../src/ingest.js";
import { describeTestedState } from "../src/git.js";
import { parseReport, REPORT_PATH } from "../src/report.js";
import { findVariant, VARIANTS, variantTestId } from "../src/variants.js";
import { LINUX_SCOPE } from "../src/linux-scope.js";
import { imageFor } from "../src/linux.js";
import { discoverWorkspaces } from "../src/workspaces.js";
import { Fixture, passing } from "./fixture.js";

let fixture: Fixture | undefined;
afterEach(() => {
  fixture?.cleanup();
  fixture = undefined;
});

const logs: string[] = [];
const T1 = "2026-12-20T10:00:00+00:00";
const ws = (dir: string, executed: Bundle["workspaces"][number]["executed"], notExecuted: string[] = []): Bundle["workspaces"][number] => ({ dir, name: dir, executed, notExecuted, loadFailures: [], vitestExit: 0, noResult: false });

function repo(): { f: Fixture; bundle: (variant: string, workspaces: Bundle["workspaces"], complete?: boolean) => Bundle } {
  const f = (fixture = new Fixture());
  f.workspace("packages/a", { "a.test.js": passing("alpha works") });
  f.write(EXCLUSIONS_PATH, JSON.stringify({ format: 1, exclusions: [] }));
  f.commit();
  const state = describeTestedState(f.root, ["tests/status"]);
  return { f, bundle: (variant, workspaces, complete = true) => makeBundle(variant, state, complete, { node: "v22.12.0" }, workspaces) };
}
const readReport = (f: Fixture) => parseReport(readFileSync(path.join(f.root, REPORT_PATH), "utf8"));

describe("the Linux variants (plan §5)", () => {
  it("names the variants of the plan and the Ubuntu one, each with its tier, and only the two CI variants have no local container", () => {
    expect(VARIANTS.map((v) => v.name)).toEqual(["linux-arm64", "linux-arm64-node20", "linux-arm64-node24", "linux-x64-emulated", "linux-ubuntu-arm64", "linux-x64", "linux-arm64-ci"]);
    expect(VARIANTS.filter((v) => v.platform === undefined).map((v) => v.name)).toEqual(["linux-x64", "linux-arm64-ci"]);
    expect(findVariant("linux-x64-emulated")).toMatchObject({ tier: "V2", architecture: "x64", platform: "linux/amd64" });
    expect(findVariant("linux-x64")).toMatchObject({ tier: "V3" });
    expect(() => findVariant("linux-arm32")).toThrow(/Unknown variant/);
    expect(variantTestId("linux-arm64", "packages/a::a.test.js::alpha works")).toBe("[linux-arm64] packages/a::a.test.js::alpha works");
    expect(imageFor(findVariant("linux-arm64-node20"))).toBe("node:20.19.0-bookworm");
    // Ubuntu runs in the image of the installed-package verification, as its own user (AC-013).
    expect(imageFor(findVariant("linux-ubuntu-arm64"))).toBe("rdd-linux-ubuntu-24.04-arm64-node22.12.0");
    expect(findVariant("linux-ubuntu-arm64")).toMatchObject({ user: "rdd", tier: "V1", architecture: "arm64" });
    // The default scope names workspaces that exist in this repository.
    expect(LINUX_SCOPE.filter((dir) => !discoverWorkspaces(path.resolve(import.meta.dirname, "..", "..", "..")).some((workspace) => workspace.dir === dir))).toEqual([]);
  });
});

describe("the result bundle", () => {
  it("is read back as written, and anything unexpected is refused", () => {
    const { bundle } = repo();
    const made = bundle("linux-arm64", [ws("packages/a", [{ testId: "packages/a::a.test.js::alpha works", outcome: "passed", executedAt: T1 }])]);
    expect(parseBundle(JSON.stringify(made))).toEqual(made);
    expect(() => parseBundle("not json")).toThrow(/not valid JSON/);
    expect(() => parseBundle(JSON.stringify({ ...made, format: "other" }))).toThrow(new RegExp(BUNDLE_FORMAT));
    expect(() => parseBundle(JSON.stringify({ ...made, revision: "" }))).toThrow(/lacks/);
    expect(() => parseBundle(JSON.stringify({ ...made, workspaces: [{ dir: "x", executed: [{ testId: "t", outcome: "skipped", executedAt: T1 }], notExecuted: [], loadFailures: [] }] }))).toThrow(/malformed/);
  });
});

describe("recording a Linux run (FR-018)", () => {
  it("records each result under the identity of its variant and leaves the macOS identity untouched", () => {
    const { f, bundle } = repo();
    const macId = "packages/a::a.test.js::alpha works";
    const summary = ingestBundle({ repoRoot: f.root, bundle: bundle("linux-arm64", [ws("packages/a", [{ testId: macId, outcome: "passed", executedAt: T1 }])]), variant: "linux-arm64", log: (l) => logs.push(l) });
    expect(summary).toMatchObject({ passed: 1, failed: 0, exitCode: 0 });
    const report = readReport(f);
    expect([...report.results.keys()]).toEqual([`[linux-arm64] ${macId}`]);
    expect(report.results.get(`[linux-arm64] ${macId}`)).toMatchObject({ outcome: "passed", executedAt: T1, tree: "clean" });
  });

  it("keeps variants apart: a failure on one variant never overwrites another's pass", () => {
    const { f, bundle } = repo();
    const id = "packages/a::a.test.js::alpha works";
    ingestBundle({ repoRoot: f.root, bundle: bundle("linux-arm64", [ws("packages/a", [{ testId: id, outcome: "passed", executedAt: T1 }])]), variant: "linux-arm64", log: () => undefined });
    const failed = ingestBundle({ repoRoot: f.root, bundle: bundle("linux-x64-emulated", [ws("packages/a", [{ testId: id, outcome: "failed", executedAt: T1, failure: "boom" }])]), variant: "linux-x64-emulated", log: () => undefined });
    expect(failed.exitCode).toBe(1);
    const report = readReport(f);
    expect(report.results.get(`[linux-arm64] ${id}`)?.outcome).toBe("passed");
    expect(report.results.get(`[linux-x64-emulated] ${id}`)?.outcome).toBe("failed");
    expect(report.failedAttempts.map((a) => a.testId)).toEqual([`[linux-x64-emulated] ${id}`]);
  });

  it("refuses a bundle made for another variant, an unknown variant, and a tree that is no longer the one that ran, and records nothing", () => {
    const { f, bundle } = repo();
    const made = bundle("linux-arm64", [ws("packages/a", [{ testId: "packages/a::a.test.js::alpha works", outcome: "passed", executedAt: T1 }])]);
    expect(ingestBundle({ repoRoot: f.root, bundle: made, variant: "linux-x64-emulated", log: () => undefined }).exitCode).toBe(2);
    expect(ingestBundle({ repoRoot: f.root, bundle: { ...made, variant: "linux-sparc" }, variant: "linux-sparc", log: () => undefined }).exitCode).toBe(2);
    f.write("packages/a/changed.txt", "the tree changed after the run");
    expect(ingestBundle({ repoRoot: f.root, bundle: made, variant: "linux-arm64", log: () => undefined }).exitCode).toBe(2);
    expect(() => readFileSync(path.join(f.root, REPORT_PATH), "utf8")).toThrow();
  });

  it("is preserved when the existing report cannot be parsed", () => {
    const { f, bundle } = repo();
    mkdirSync(path.join(f.root, "tests/status"), { recursive: true });
    writeFileSync(path.join(f.root, REPORT_PATH), "<<<<<<< conflict\n");
    const made = bundle("linux-arm64", [ws("packages/a", [])]);
    expect(ingestBundle({ repoRoot: f.root, bundle: made, variant: "linux-arm64", log: () => undefined }).exitCode).toBe(2);
    expect(readFileSync(path.join(f.root, REPORT_PATH), "utf8")).toBe("<<<<<<< conflict\n");
  });
});

describe("the exclusion list, checked in both directions (plan §5)", () => {
  const id = "packages/a::a.test.js::needs a macOS tool";
  const list = parseExclusions(JSON.stringify({ format: 1, exclusions: [{ testId: id, reason: "uses /usr/bin/sandbox-exec, which exists only on macOS" }] }));

  it("passes when the skipped tests are exactly the listed ones", () => {
    const { bundle } = repo();
    expect(checkExclusions(bundle("linux-arm64", [ws("packages/a", [], [id])]), list)).toEqual({ unlisted: [], executedButListed: [] });
  });

  it("fails for a skipped test that is not listed", () => {
    const { bundle } = repo();
    expect(checkExclusions(bundle("linux-arm64", [ws("packages/a", [], [id, "packages/a::a.test.js::forgotten"])]), list)?.unlisted).toEqual(["packages/a::a.test.js::forgotten"]);
  });

  it("fails for a listed test that was executed", () => {
    const { bundle } = repo();
    expect(checkExclusions(bundle("linux-arm64", [ws("packages/a", [{ testId: id, outcome: "passed", executedAt: T1 }])]), list)?.executedButListed).toEqual([id]);
  });

  it("proves nothing for a run that vitest arguments narrowed, and ignores a listed test of a workspace that did not run", () => {
    const { bundle } = repo();
    expect(checkExclusions(bundle("linux-arm64", [ws("packages/a", [], [])], false), list)).toBeUndefined();
    expect(checkExclusions(bundle("linux-arm64", [ws("packages/b", [{ testId: "packages/b::b.test.js::x", outcome: "passed", executedAt: T1 }])]), list)).toEqual({ unlisted: [], executedButListed: [] });
  });

  it("makes the recording report the problem and exit non-zero, while still recording the real results", () => {
    const { f, bundle } = repo();
    const summary = ingestBundle({ repoRoot: f.root, bundle: bundle("linux-arm64", [ws("packages/a", [{ testId: "packages/a::a.test.js::alpha works", outcome: "passed", executedAt: T1 }], ["packages/a::a.test.js::forgotten"])]), variant: "linux-arm64", log: () => undefined });
    expect(summary.exitCode).toBe(1);
    expect(summary.exclusionProblems).toEqual([`skipped but not in ${EXCLUSIONS_PATH}: packages/a::a.test.js::forgotten`]);
    expect(readReport(f).results.size).toBe(1);
  });

  it("refuses a list that is malformed or names a test twice, or gives no reason", () => {
    expect(() => parseExclusions("{}")).toThrow(/format 1/);
    expect(() => parseExclusions(JSON.stringify({ format: 1, exclusions: [{ testId: id, reason: "" }] }))).toThrow(/reason/);
    expect(() => parseExclusions(JSON.stringify({ format: 1, exclusions: [{ testId: id, reason: "a" }, { testId: id, reason: "b" }] }))).toThrow(/Duplicate/);
  });
});
