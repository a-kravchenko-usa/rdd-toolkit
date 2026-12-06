import { describe, expect, it } from "vitest";
import { decodeCell, encodeCell } from "../src/encoding.js";
import { makeTestId } from "../src/identity.js";
import {
  MAX_FAILED_ATTEMPTS_PER_TEST,
  ReportParseError,
  applyRun,
  emptyReport,
  parseReport,
  renderReport,
  type TestResult,
} from "../src/report.js";
import { compareInstants, formatTimestamp, isTimestamp } from "../src/time.js";
import { sanitizeFailure } from "../src/vitest-json.js";

const REV = "a".repeat(40);
const result = (testId: string, executedAt: string, outcome: "passed" | "failed" = "passed", failure?: string): TestResult & { failure?: string } => ({
  testId,
  outcome,
  executedAt,
  revision: REV,
  tree: "clean",
  ...(failure === undefined ? {} : { failure }),
});

describe("identity and encoding", () => {
  it("builds stable repository-wide identities with POSIX paths", () => {
    expect(makeTestId("apps/cli", "test/smoke.test.ts", ["suite", "inner"], "does x")).toBe(
      "apps/cli::test/smoke.test.ts::suite > inner > does x",
    );
  });

  it("round-trips table-breaking characters exactly", () => {
    for (const value of ["a | b", "100% sure", " lead", "trail ", "new\nline", "tab\there", "%7C literal"]) {
      const encoded = encodeCell(value);
      expect(encoded).not.toMatch(/[|\n\r\t]/);
      expect(decodeCell(encoded)).toBe(value);
    }
  });
});

describe("timestamps", () => {
  it("formats explicit UTC offsets", () => {
    const d = new Date(Date.UTC(2026, 11, 5, 18, 3, 43));
    expect(formatTimestamp(d, 180)).toBe("2026-12-05T21:03:43+03:00");
    expect(formatTimestamp(d, -330)).toBe("2026-12-05T12:33:43-05:30");
    expect(formatTimestamp(d, 0)).toBe("2026-12-05T18:03:43+00:00");
  });

  it("compares instants across offsets, not strings", () => {
    expect(compareInstants("2026-12-05T21:00:00+03:00", "2026-12-05T18:00:00+00:00")).toBe(0);
    expect(compareInstants("2026-12-05T21:00:00+03:00", "2026-12-05T19:00:00+00:00")).toBeLessThan(0);
    expect(isTimestamp("2026-12-05T21:00:00")).toBe(false);
    expect(isTimestamp("2026-12-05T21:00:00+03:00")).toBe(true);
  });
});

describe("failure sanitising", () => {
  it("keeps one short line and removes local paths", () => {
    const text = sanitizeFailure("Error: bad in /Users/me/repo/file.ts\n  at stack", [["/Users/me/repo", "<repo>"]]);
    expect(text).toBe("Error: bad in <repo>/file.ts");
    expect(sanitizeFailure("x".repeat(500), [])).toHaveLength(200);
  });
});

describe("report rendering and parsing", () => {
  it("is deterministic: independent of insertion order, LF only, no generation time", () => {
    const a = applyRun(emptyReport(), [result("b::t::two", "2026-12-05T10:00:00+00:00"), result("a::t::one", "2026-12-05T10:00:00+00:00")]);
    const b = applyRun(emptyReport(), [result("a::t::one", "2026-12-05T10:00:00+00:00"), result("b::t::two", "2026-12-05T10:00:00+00:00")]);
    const text = renderReport(a);
    expect(text).toBe(renderReport(b));
    expect(text).not.toContain("\r");
    expect(text.indexOf("a::t::one")).toBeLessThan(text.indexOf("b::t::two"));
    expect(text.endsWith("\n")).toBe(true);
  });

  it("round-trips results and failed attempts, including special characters", () => {
    const report = applyRun(emptyReport(), [
      result("w::f.test.ts::a | b > 100%", "2026-12-05T10:00:00+03:00", "failed", "Error: x | y\nmore"),
    ]);
    const parsed = parseReport(renderReport(report));
    expect(renderReport(parsed)).toBe(renderReport(report));
    expect(parsed.results.get("w::f.test.ts::a | b > 100%")?.outcome).toBe("failed");
    expect(parsed.failedAttempts[0]?.failure).toBe("Error: x | y\nmore");
  });

  it("refuses to parse anything it cannot preserve faithfully", () => {
    const good = renderReport(applyRun(emptyReport(), [result("w::f::t", "2026-12-05T10:00:00+00:00")]));
    expect(() => parseReport(`<<<<<<< HEAD\n${good}`)).toThrow(ReportParseError);
    expect(() => parseReport(good.replace("| passed |", "| maybe |"))).toThrow(/Unknown outcome/);
    expect(() => parseReport(good.replace("2026-12-05T10:00:00+00:00", "yesterday"))).toThrow(/Invalid timestamp/);
    expect(() => parseReport(good.replace("| clean |", "|"))).toThrow(/Malformed row/);
    expect(() => parseReport("# nothing")).toThrow(/Missing section/);
    const row = good.split("\n").find((l) => l.startsWith("| w::f::t"));
    expect(() => parseReport(good.replace(row ?? "", `${row}\n${row}`))).toThrow(/Duplicate/);
  });
});

describe("applying a run", () => {
  it("updates executed tests and preserves the recorded result of every other test", () => {
    const first = applyRun(emptyReport(), [result("w::f::a", "2026-12-05T10:00:00+00:00"), result("w::f::b", "2026-12-05T10:00:00+00:00")]);
    const second = applyRun(first, [{ ...result("w::f::a", "2026-12-05T11:00:00+00:00"), revision: "b".repeat(40) }]);
    expect(second.results.get("w::f::a")?.revision).toBe("b".repeat(40));
    expect(second.results.get("w::f::b")).toEqual(first.results.get("w::f::b"));
  });

  it("keeps the later actual execution when an older one arrives", () => {
    const first = applyRun(emptyReport(), [result("w::f::a", "2026-12-05T12:00:00+03:00", "failed", "x")]);
    const second = applyRun(first, [result("w::f::a", "2026-12-05T08:00:00+00:00", "passed")]);
    expect(second.results.get("w::f::a")?.executedAt).toBe("2026-12-05T12:00:00+03:00");
    expect(second.results.get("w::f::a")?.outcome).toBe("failed");
  });

  it("retains a failed attempt after a rerun passes, and does not duplicate it", () => {
    const failed = applyRun(emptyReport(), [result("w::f::a", "2026-12-05T10:00:00+00:00", "failed", "boom")]);
    const rerun = applyRun(failed, [result("w::f::a", "2026-12-05T10:05:00+00:00", "passed")]);
    expect(rerun.results.get("w::f::a")?.outcome).toBe("passed");
    expect(rerun.failedAttempts).toHaveLength(1);
    expect(applyRun(rerun, [result("w::f::a", "2026-12-05T10:00:00+00:00", "failed", "boom")]).failedAttempts).toHaveLength(1);
  });

  it("bounds retained failed attempts per test, keeping the most recent", () => {
    let report = emptyReport();
    for (let i = 0; i < MAX_FAILED_ATTEMPTS_PER_TEST + 3; i++) {
      report = applyRun(report, [result("w::f::a", `2026-12-05T10:${String(i).padStart(2, "0")}:00+00:00`, "failed", `f${i}`)]);
    }
    expect(report.failedAttempts).toHaveLength(MAX_FAILED_ATTEMPTS_PER_TEST);
    expect(report.failedAttempts.at(-1)?.failure).toBe(`f${MAX_FAILED_ATTEMPTS_PER_TEST + 2}`);
    expect(report.failedAttempts[0]?.failure).toBe("f3");
  });
});
