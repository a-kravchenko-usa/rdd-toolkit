import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { BY_HAND_ITEMS } from "../src/evidence.js";
import type { RunRecord } from "../src/evidence.js";
import { run } from "../src/run.js";

// Story v2/012, slice 10 (FR-014, AC-014; VC-05): `record-browser --items`. The by-hand record carries the outcome of every by-hand item, is bound to the digest, an overall `passed` is
// refused unless every item passed, and an unknown or missing item or value is refused. Nothing here drives a browser.

const D = "d".repeat(64);
const temporary: string[] = [];
afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

function workspace(): { evidence: string; items: (value: unknown) => string } {
  const directory = mkdtempSync(path.join(os.tmpdir(), "dist-by-hand-"));
  temporary.push(directory);
  return {
    evidence: path.join(directory, "evidence"),
    items: (value) => {
      const file = path.join(directory, `items-${String(Math.random()).slice(2)}.json`);
      writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
      return file;
    },
  };
}

const outcomes = (override: Record<string, string> = {}): Record<string, string> => ({ ...Object.fromEntries(BY_HAND_ITEMS.map((item) => [item, "passed"])), ...override });

async function record(args: { evidence: string; items?: string; result?: string; sha?: string }): Promise<{ code: number; out: string; err: string }> {
  let out = "";
  let err = "";
  const argv = ["record-browser", "--sha256", args.sha ?? D, "--evidence", args.evidence, "--browser", "Chrome", "--version", "158.0", "--os-version", "27.2.1", "--arch", "arm64", "--result", args.result ?? "passed", ...(args.items === undefined ? [] : ["--items", args.items])];
  const code = await run(argv, { stdout: (text) => (out += text), stderr: (text) => (err += text) });
  return { code, out, err };
}

const written = (evidence: string): RunRecord | undefined => (existsSync(path.join(evidence, "runs", "browser-chrome.json")) ? (JSON.parse(readFileSync(path.join(evidence, "runs", "browser-chrome.json"), "utf8")) as RunRecord) : undefined);

describe("record-browser --items", () => {
  it("records a passed check with every item passed, bound to the digest, with browser, version, OS version and architecture", async () => {
    const w = workspace();
    const result = await record({ evidence: w.evidence, items: w.items(outcomes()) });
    expect(result).toMatchObject({ code: 0, out: "browser Chrome 158.0: passed\n" });
    expect(written(w.evidence)).toMatchObject({ kind: "browser", artifactSha256: D, browser: "Chrome", browserVersion: "158.0", osVersion: "27.2.1", arch: "arm64", result: "passed", items: outcomes() });
  });

  it("refuses an overall passed unless every item passed, naming the items, and writes nothing", async () => {
    const w = workspace();
    for (const outcome of ["failed", "not-checked"]) {
      const result = await record({ evidence: w.evidence, items: w.items(outcomes({ "BH-10": outcome, "BH-05": "not-checked" })) });
      expect(result.code).toBe(2);
      expect(result.err).toContain('an overall "passed" needs every item passed; not passed: BH-05, BH-10');
      expect(written(w.evidence)).toBeUndefined();
    }
  });

  it("records an overall failed check with each item's own outcome, so that a failed item is never recorded as passed", async () => {
    const w = workspace();
    expect((await record({ evidence: w.evidence, items: w.items(outcomes({ "BH-10": "failed", "BH-05": "not-checked" })), result: "failed" })).code).toBe(0);
    expect(written(w.evidence)).toMatchObject({ result: "failed", items: outcomes({ "BH-10": "failed", "BH-05": "not-checked" }) });
  });

  it.each([
    ["an unknown outcome", outcomes({ "BH-01": "maybe" }), /the outcome of BH-01 must be "passed", "failed" or "not-checked"/],
    ["a non-text outcome", outcomes({ "BH-01": true as never }), /the outcome of BH-01 must be/],
    ["an unknown item", { ...outcomes(), "BH-99": "passed" }, /unknown by-hand item "BH-99"/],
    ["a missing item", Object.fromEntries(Object.entries(outcomes()).filter(([item]) => item !== "BH-07")), /lack BH-07/],
    ["a list instead of an object", ["passed"], /must be an object/],
  ])("refuses %s and writes nothing", async (_label, items, message) => {
    const w = workspace();
    const result = await record({ evidence: w.evidence, items: w.items(items) });
    expect(result.code).toBe(2);
    expect(result.err).toMatch(message);
    expect(written(w.evidence)).toBeUndefined();
  });

  it("requires the checklist: no --items, a file that is not there, or a file that is not JSON is a usage error", async () => {
    const w = workspace();
    expect((await record({ evidence: w.evidence })).code).toBe(2);
    expect((await record({ evidence: w.evidence, items: path.join(w.evidence, "nowhere.json") })).err).toContain("--items must name a readable JSON file");
    expect((await record({ evidence: w.evidence, items: w.items("not json") })).err).toContain("--items must name a readable JSON file");
    expect(written(w.evidence)).toBeUndefined();
  });

  it("lists the eleven items of the checklist, in order, and no others", () => {
    expect([...BY_HAND_ITEMS]).toEqual(["BH-01", "BH-02", "BH-03", "BH-04", "BH-05", "BH-06", "BH-07", "BH-08", "BH-09", "BH-10", "BH-11"]);
  });
});
