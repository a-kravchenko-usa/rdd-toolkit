import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { RequiredDisclosure } from "../src/contract.js";
import { BY_HAND_ITEMS, checkConsistency, loadEvidence } from "../src/evidence.js";
import type { EvidenceSet, GateRecord, RunRecord } from "../src/evidence.js";
import { sha256OfBytes } from "../src/inventory.js";
import { recordBrowserCheck, recordNotRun } from "../src/records.js";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// Story v2/002, slice 6 (PD-8): the statement's new claim forms and the consistency rules that bind them to evidence.
// The disclosure list here is synthetic: the real statement text is the Product Owner's to review (gate PA-2).

const temporary: string[] = [];
afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

const D = "d".repeat(64);
const OTHER = "e".repeat(64);
const NEW_DISCLOSURES: RequiredDisclosure[] = ["studio-guarantees", "studio-browsers", "studio-wildcard-port", "bundled-methodology-scope"].map((id) => ({ id, description: `Synthetic text of the disclosure ${id}.` }));
const disclosures = [...contract.disclosures, ...NEW_DISCLOSURES];

type Claim = { type: string; fields: Record<string, string> };
function lineOf(claim: Claim): string {
  const sentence = canonicalSentence(claim, disclosures) as string;
  return `- ${sentence} <!-- claim: ${claim.type}${Object.entries(claim.fields).map(([key, value]) => ` ${key}=${value}`).join("")} -->`;
}
const statementOf = (...claims: Claim[]): string => `# Platforms\n\n${[...claims, ...disclosures.map((item) => ({ type: "disclosure", fields: { id: item.id } }))].map(lineOf).join("\n")}\n`;

const MAC = { os: "macOS", "os-version": "27.2.1", arch: "arm64" };
const verified: Claim = { type: "verified", fields: { ...MAC, node: "24.22.2", npm: "11.19.1" } };
const studio: Claim = { type: "studio", fields: { ...MAC, node: "24.22.2" } };
const REASON = "the_complete_matrix_is_deferred_to_the_integration_Story";
const notRerunNode: Claim = { type: "not-rerun", fields: { target: "node-20.19.0", reason: REASON } };
const notRerunNode22: Claim = { type: "not-rerun", fields: { target: "node-22.12.0", reason: REASON } };
const notRerunLinux: Claim = { type: "not-rerun", fields: { target: "linux", reason: REASON } };
const windows: Claim = { type: "windows", fields: {} };
const browsers: Claim = { type: "studio-browsers", fields: { browser: "Safari", version: "26.2", "os-version": "27.2.1" } };
const loopbackIsolation: Claim = { type: "isolation", fields: { evidence: "E4", claim: "no_connection_to_any_non-loopback_address_was_made_by_the_commands_of_the_macOS_run_(they_ran_inside_a_block_that_permits_loopback_only,_shown_effective_by_a_positive_control)" } };

const nodeRun = (digest = D): RunRecord => ({ kind: "node", artifactSha256: digest, ...MAC, osVersion: "27.2.1", node: "24.22.2", npm: "11.19.1", result: "passed" });
const studioRun = (extra: Partial<RunRecord> = {}): RunRecord => ({ kind: "studio", artifactSha256: D, ...MAC, osVersion: "27.2.1", node: "24.22.2", npm: "11.19.1", result: "passed", isolation: { evidence: "E4", positiveControl: true, observation: "block" }, ...extra });
const notRun = (kind: "node" | "linux", reason = "the complete matrix is deferred to the integration Story", digest = D, node = kind === "node" ? "20.19.0" : "none"): RunRecord => ({ kind, artifactSha256: digest, os: "none", osVersion: "none", arch: "none", node, npm: "none", result: "not-run", reason });
/** The by-hand record form of Story v2/012 (slice 10): every by-hand item recorded; this setup is the record of a check in which every item passed. */
const ALL_PASSED = Object.fromEntries(BY_HAND_ITEMS.map((item) => [item, "passed"]));
const browserRun = (extra: Partial<RunRecord> = {}): RunRecord => ({ kind: "browser", artifactSha256: D, os: "macOS", osVersion: "27.2.1", arch: "arm64", node: "none", npm: "none", result: "passed", browser: "Safari", browserVersion: "26.2", items: ALL_PASSED, ...extra });
const gate = (sequence: number, name: string): GateRecord => ({ sequence, gate: name, argv: ["npm", "run", name], exitStatus: 0, signal: null, observed: true, passed: true, startedAt: "t", endedAt: "t", stdoutFile: "x", stderrFile: "y" });
const RECORDS = [gate(1, "statement-fingerprint"), gate(2, "build"), gate(3, "pack"), gate(4, "lint"), gate(5, "typecheck"), gate(6, "npm-test"), gate(7, "safeguard")];

function check(statement: string, evidence: Partial<EvidenceSet> = {}, digest = D) {
  const set: EvidenceSet = { artifactSha256: digest, statementFingerprint: sha256OfBytes(Buffer.from(statement)), records: RECORDS, runs: [nodeRun(digest), studioRun(), notRun("node"), notRun("node", undefined, digest, "22.12.0"), notRun("linux")], ...evidence };
  return checkConsistency({ statementText: statement, tarballSha256: digest, evidence: set, disclosures });
}
const codes = (findings: { code: string }[]): string[] => findings.map((finding) => finding.code);
const GOOD = statementOf(verified, studio, notRerunNode, notRerunNode22, notRerunLinux, windows);

describe("the new claim forms have one wording each", () => {
  it("words the Studio verification, the runs that were not repeated, and the by-hand browser check", () => {
    expect(canonicalSentence(studio, disclosures)).toBe("Studio: verified on macOS 27.2.1 (arm64) with Node.js 24.22.2, started from the installed package; the checks of Studio's page, channel, observation, documents, refusals, records, search and Working Tree ran with every non-loopback connection blocked, and its terminal, command, archive and continuous-session checks ran without that block.");
    expect(canonicalSentence(notRerunNode, disclosures)).toBe("Not re-run for this candidate: the macOS run under Node.js 20.19.0 (the complete matrix is deferred to the integration Story).");
    expect(canonicalSentence(notRerunLinux, disclosures)).toBe("Not re-run for this candidate: the Linux run (the complete matrix is deferred to the integration Story).");
    expect(canonicalSentence({ type: "not-rerun", fields: { target: "windows", reason: "x" } }, disclosures)).toBe("Not re-run for this candidate: ? (x).");
    expect(canonicalSentence(browsers, disclosures)).toBe("Studio's page was checked by hand in Safari 26.2 on macOS 27.2.1.");
  });

  it("accepts a statement of canonical claims and every disclosure, and flags a sentence that says more than its claim", () => {
    expect(checkStatementForm(parseStatement(GOOD), disclosures)).toEqual([]);
    const stronger = GOOD.replace("Studio: verified on macOS", "Studio: fully verified on macOS");
    expect(codes(checkStatementForm(parseStatement(stronger), disclosures))).toEqual(["non-canonical-claim"]);
  });

  it("reports an absent new disclosure like any other", () => {
    const without = statementOf(verified, windows).split("\n").filter((line) => !line.includes("id=studio-guarantees")).join("\n");
    expect(checkStatementForm(parseStatement(without), disclosures).map((finding) => finding.message)).toContain('the required disclosure "studio-guarantees" is absent');
  });
});

describe("the Studio claim needs a passed Studio run with an effective block", () => {
  it("is supported by one, and by nothing else", () => {
    expect(codes(check(GOOD))).toEqual([]);
    expect(codes(check(GOOD, { runs: [nodeRun(), notRun("node"), notRun("node", undefined, D, "22.12.0"), notRun("linux")] }))).toContain("unsupported-claim");
  });

  it.each([
    ["a failed run", { result: "failed" as const }],
    ["a run without the positive control", { isolation: { evidence: "E4" as const, positiveControl: false, observation: "x" } }],
    ["a run with weaker isolation evidence", { isolation: { evidence: "E2" as const, positiveControl: false, observation: "x" } }],
    ["another Node version", { node: "22.12.0" }],
    ["another OS version", { osVersion: "26.0" }],
  ])("is not supported by %s", (_label, extra) => {
    const findings = check(statementOf(studio, notRerunNode, notRerunLinux, windows), { runs: [studioRun(extra), notRun("node"), notRun("linux")] });
    expect(codes(findings)).toEqual(["unsupported-claim"]);
  });

  it("is not supported by a Studio run bound to another artifact, and a binding failure stands alone", () => {
    expect(codes(check(GOOD, { artifactSha256: OTHER }, D))).toEqual(["no-evidence-for-digest"]);
    const findings = check(GOOD, { runs: [nodeRun(), studioRun({ artifactSha256: OTHER }), notRun("node"), notRun("node", undefined, D, "22.12.0"), notRun("linux")] });
    expect(codes(findings)).toEqual(["unsupported-claim"]);
  });
});

describe("a run that was not repeated is stated, never implied (PD-8)", () => {
  it("passes when each run that was not made is stated, has its record with the same reason, and the Node version that was run is verified", () => {
    expect(codes(check(GOOD))).toEqual([]);
  });

  it("fails when the claim has no record, a record with another reason, a record of another version, or the run was made after all", () => {
    const only22 = [nodeRun(), studioRun(), notRun("node", undefined, D, "22.12.0"), notRun("linux")];
    expect(codes(check(GOOD, { runs: only22 }))).toEqual(["unsupported-claim"]);
    expect(codes(check(GOOD, { runs: [nodeRun(), studioRun(), notRun("node", "another reason"), notRun("node", undefined, D, "22.12.0"), notRun("linux")] }))).toEqual(["unsupported-claim"]);
    const made = nodeRun();
    expect(codes(check(GOOD, { runs: [{ ...made, node: "20.19.0" }, nodeRun(), studioRun(), notRun("node"), notRun("node", undefined, D, "22.12.0"), notRun("linux")] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(GOOD, { runs: [nodeRun(), studioRun(), notRun("node"), notRun("node", undefined, D, "22.12.0")] }))).toEqual(["unsupported-claim"]);
  });

  it("the multi-Node and Linux gates may be absent only together with their claims", () => {
    const withoutClaims = statementOf(verified, studio, windows);
    const missing = check(withoutClaims, { runs: [nodeRun(), studioRun()] });
    expect(missing.filter((finding) => finding.code === "required-gate-missing").map((finding) => finding.path)).toEqual(["linux", "multi-node"]);
    expect(codes(check(GOOD))).not.toContain("required-gate-missing");
    const oneClaim = check(statementOf(verified, studio, notRerunNode, windows), { runs: [nodeRun(), studioRun(), notRun("node")] });
    expect(oneClaim.filter((finding) => finding.code === "required-gate-missing").map((finding) => finding.path)).toEqual(["linux"]);
  });

  it("the multi-Node gate run for the one Node version needs no claim for itself, and the others are still stated", () => {
    const records = [...RECORDS, gate(8, "multi-node")];
    expect(codes(check(GOOD, { records }))).toEqual([]);
    const silent = check(statementOf(verified, studio, notRerunLinux, windows), { records, runs: [nodeRun(), studioRun(), notRun("linux")] });
    expect(codes(silent)).toEqual([]);
  });

  it("a candidate with the full matrix evidence still passes unchanged: both gates recorded, no not-re-run claim", () => {
    const full = statementOf(verified, windows, { type: "linux", fields: { outcome: "not-verified", reason: "no_container_available" } });
    const linuxNot: RunRecord = { kind: "linux", artifactSha256: D, os: "linux", osVersion: "none", arch: "none", node: "none", npm: "none", result: "not-run", outcome: "not-verified", reason: "no container available" };
    const records = [...RECORDS, gate(8, "multi-node"), gate(9, "linux")];
    expect(codes(check(full, { records, runs: [nodeRun(), linuxNot] }))).toEqual([]);
  });

  it("a statement with no pack record is not judged on absent gates (the older evidence shapes keep their meaning)", () => {
    expect(codes(check(statementOf(verified, windows, { type: "linux", fields: { outcome: "not-verified", reason: "no_container_available" } }), { records: [], runs: [nodeRun(), { kind: "linux", artifactSha256: D, os: "linux", osVersion: "none", arch: "none", node: "none", npm: "none", result: "not-run", outcome: "not-verified", reason: "no container available" }] }))).toEqual([]);
  });
});

describe("the by-hand browser claim needs a by-hand record bound to the same SHA-256", () => {
  const statement = statementOf(studio, notRerunNode, notRerunLinux, windows, browsers);
  const runs = (extra: RunRecord[]): RunRecord[] => [studioRun(), notRun("node"), notRun("linux"), ...extra];

  it("is supported by a passed record of the same browser, version and OS version", () => {
    expect(codes(check(statement, { runs: runs([browserRun()]) }))).toEqual([]);
  });

  it.each([
    ["no record", []],
    ["a failed check", [browserRun({ result: "failed" })]],
    ["another browser", [browserRun({ browser: "Chrome" })]],
    ["another version", [browserRun({ browserVersion: "25.0" })]],
    ["another OS version", [browserRun({ osVersion: "26.0" })]],
    ["a record of another artifact", [browserRun({ artifactSha256: OTHER })]],
    // Story v2/012, slice 10 (VC-06): a record whose items are not all `passed`, or that has none, supports no browser claim.
    ["a passed record with an item that failed", [browserRun({ items: { ...ALL_PASSED, "BH-10": "failed" } })]],
    ["a passed record with an item not checked", [browserRun({ items: { ...ALL_PASSED, "BH-05": "not-checked" } })]],
    ["a passed record with an item missing", [browserRun({ items: Object.fromEntries(Object.entries(ALL_PASSED).filter(([item]) => item !== "BH-03")) })]],
    ["a passed record that has no items at all (the form before the checklist)", [Object.fromEntries(Object.entries(browserRun()).filter(([key]) => key !== "items")) as unknown as RunRecord]],
  ])("is not supported by %s", (_label, extra) => {
    expect(codes(check(statement, { runs: runs(extra) }))).toEqual(["unsupported-claim"]);
  });

  it("says which item is not passed when the record of the named browser has a failed or missing item", () => {
    const findings = check(statement, { runs: runs([browserRun({ items: { ...ALL_PASSED, "BH-10": "failed", "BH-05": "not-checked" } })]) });
    expect(findings).toHaveLength(1);
    expect(findings[0]?.message).toContain("has a failed or missing item record (BH-05, BH-10)");
  });
});

describe("the isolation claim for the loopback-permitting block", () => {
  it("needs the strongest evidence and its positive control, like any claim that no connection was made", () => {
    const statement = statementOf(verified, studio, notRerunNode, notRerunNode22, notRerunLinux, windows, loopbackIsolation);
    expect(codes(check(statement))).toEqual([]);
    const weak = check(statement, { runs: [nodeRun(), studioRun({ isolation: { evidence: "E4", positiveControl: false, observation: "x" } }), notRun("node"), notRun("node", undefined, D, "22.12.0"), notRun("linux")] });
    expect(codes(weak)).toContain("unsupported-claim");
    const wrongEvidence: Claim = { type: "isolation", fields: { evidence: "E2", claim: loopbackIsolation.fields["claim"] ?? "" } };
    expect(codes(check(statementOf(verified, studio, notRerunNode, notRerunNode22, notRerunLinux, windows, wrongEvidence)))).toContain("unsupported-claim");
  });
});

describe("the records written by the tool", () => {
  const evidenceDirectory = (): string => {
    const directory = mkdtempSync(path.join(os.tmpdir(), "dist-records-"));
    temporary.push(directory);
    return directory;
  };

  it("writes a not-run record with its reason, bound to one digest, and the consistency gate reads it back", () => {
    const directory = evidenceDirectory();
    recordNotRun({ evidenceDirectory: directory, artifactSha256: D, kind: "node", node: "20.19.0", reason: "the complete matrix is deferred to the integration Story" });
    recordNotRun({ evidenceDirectory: directory, artifactSha256: D, kind: "node", node: "22.12.0", reason: "the complete matrix is deferred to the integration Story" });
    recordNotRun({ evidenceDirectory: directory, artifactSha256: D, kind: "linux", reason: "the complete matrix is deferred to the integration Story" });
    recordBrowserCheck({ evidenceDirectory: directory, artifactSha256: D, browser: "Safari", browserVersion: "26.2", osVersion: "27.2.1", arch: "arm64", result: "passed", items: ALL_PASSED });
    const stored = JSON.parse(readFileSync(path.join(directory, "runs", "node-20.19.0-not-run.json"), "utf8")) as RunRecord;
    expect(stored).toMatchObject({ kind: "node", node: "20.19.0", artifactSha256: D, result: "not-run", reason: "the complete matrix is deferred to the integration Story" });
    writeStudio(directory);
    const evidence = loadEvidence(directory);
    expect(evidence.runs.map((run) => run.kind).sort()).toEqual(["browser", "linux", "node", "node", "studio"]);
    const statement = statementOf(studio, notRerunNode, notRerunNode22, notRerunLinux, windows, browsers);
    expect(codes(checkConsistency({ statementText: statement, tarballSha256: D, evidence: { ...evidence, statementFingerprint: sha256OfBytes(Buffer.from(statement)), records: [...RECORDS, gate(8, "multi-node")] }, disclosures }))).toEqual([]);
  });

  it("refuses a not-run record without a reason", () => {
    expect(() => recordNotRun({ evidenceDirectory: evidenceDirectory(), artifactSha256: D, kind: "linux", reason: "  " })).toThrow("needs its reason");
  });

  function writeStudio(directory: string): void {
    const file = path.join(directory, "artifact.json");
    // The artifact record is what binds the directory to a digest.
    writeFileSyncJson(file, { sha256: D });
    writeFileSyncJson(path.join(directory, "runs", "studio.json"), studioRun());
  }
});

function writeFileSyncJson(file: string, value: unknown): void {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}
