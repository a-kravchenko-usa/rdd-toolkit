import { describe, expect, it } from "vitest";
import { checkConsistency } from "../src/evidence.js";
import type { EvidenceSet, GateRecord, RunRecord } from "../src/evidence.js";
import { sha256OfBytes } from "../src/inventory.js";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// Story v2/003, slice 6 (PD-8, FR-033, BR-10; gate PA-1, approved 2026-12-08): the one additive required disclosure about
// Studio's observation of `knowledge/`, and the statement that carries it. The wording states the PD-1 guarantee WITH its
// residual and does not extend the acceptance beyond viewing names and metadata.

const D = "d".repeat(64);
const disclosures = contract.disclosures;
const observation = disclosures.find((item) => item.id === "studio-observation");

type Claim = { type: string; fields: Record<string, string> };
function lineOf(claim: Claim): string {
  const sentence = canonicalSentence(claim, disclosures) as string;
  return `- ${sentence} <!-- claim: ${claim.type}${Object.entries(claim.fields).map(([key, value]) => ` ${key}=${value}`).join("")} -->`;
}
const MAC = { os: "macOS", "os-version": "27.2.1", arch: "arm64" };
const verified: Claim = { type: "verified", fields: { ...MAC, node: "24.22.2", npm: "11.19.1" } };
const studio: Claim = { type: "studio", fields: { ...MAC, node: "24.22.2" } };
const REASON = "the_complete_matrix_is_deferred";
const notRerun = (target: string): Claim => ({ type: "not-rerun", fields: { target, reason: REASON } });
const windows: Claim = { type: "windows", fields: {} };
const claimsBeforeDisclosures: Claim[] = [verified, studio, notRerun("node-20.19.0"), notRerun("node-22.12.0"), notRerun("linux"), windows];
const disclosureClaim = (id: string): Claim => ({ type: "disclosure", fields: { id } });
const statementOf = (ids: readonly string[]): string => `# Platforms\n\n${[...claimsBeforeDisclosures, ...ids.map(disclosureClaim)].map(lineOf).join("\n")}\n`;

const gate = (sequence: number, name: string): GateRecord => ({ sequence, gate: name, argv: ["npm", "run", name], exitStatus: 0, signal: null, observed: true, passed: true, startedAt: "t", endedAt: "t", stdoutFile: "x", stderrFile: "y" });
const RECORDS = [gate(1, "statement-fingerprint"), gate(2, "build"), gate(3, "pack"), gate(4, "lint"), gate(5, "typecheck"), gate(6, "npm-test"), gate(7, "safeguard")];
const nodeRun: RunRecord = { kind: "node", artifactSha256: D, ...MAC, osVersion: "27.2.1", node: "24.22.2", npm: "11.19.1", result: "passed" };
const studioRun: RunRecord = { kind: "studio", artifactSha256: D, ...MAC, osVersion: "27.2.1", node: "24.22.2", npm: "11.19.1", result: "passed", isolation: { evidence: "E4", positiveControl: true, observation: "block" } };
const notRun = (kind: "node" | "linux", node: string): RunRecord => ({ kind, artifactSha256: D, os: "none", osVersion: "none", arch: "none", node, npm: "none", result: "not-run", reason: REASON.replace(/_/g, " ") });
const RUNS = [nodeRun, studioRun, notRun("node", "20.19.0"), notRun("node", "22.12.0"), notRun("linux", "none")];

function consistency(statement: string, runs: RunRecord[] = RUNS) {
  const set: EvidenceSet = { artifactSha256: D, statementFingerprint: sha256OfBytes(Buffer.from(statement)), records: RECORDS, runs };
  return checkConsistency({ statementText: statement, tarballSha256: D, evidence: set, disclosures });
}
const codes = (findings: { code: string }[]): string[] => findings.map((finding) => finding.code);
const every = disclosures.map((item) => item.id);
const withoutObservation = every.filter((id) => id !== "studio-observation");

describe("the required disclosure about Studio's observation of the project", () => {
  it("is part of the contract, once, and every statement must carry it", () => {
    expect(disclosures.filter((item) => item.id === "studio-observation")).toHaveLength(1);
    expect(observation).toBeDefined();
    const missing = checkStatementForm(parseStatement(statementOf(withoutObservation)), disclosures);
    expect(missing.map((finding) => finding.message)).toEqual(['the required disclosure "studio-observation" is absent']);
    expect(codes(consistency(statementOf(withoutObservation)))).toContain("missing-disclosure");
  });

  it("keeps every earlier disclosure, unchanged and in the contract: a statement with them plus the new one passes, form and consistency", () => {
    expect(withoutObservation).toEqual(expect.arrayContaining(["engines-range", "npm-versions", "linux-status", "windows", "isolation-evidence", "publication-safeguard-limit", "known-limitations", "studio-guarantees", "studio-platform", "studio-wildcard-port", "studio-browsers", "third-party-code", "bundled-methodology-scope"]));
    const statement = statementOf(every);
    expect(checkStatementForm(parseStatement(statement), disclosures)).toEqual([]);
    expect(codes(consistency(statement))).toEqual([]);
  });

  it("is carried only in its one wording: a changed sentence is not the canonical one", () => {
    const statement = statementOf(every);
    const changed = statement.replace("within about 2 seconds", "within about 5 seconds");
    expect(changed).not.toBe(statement);
    expect(codes(checkStatementForm(parseStatement(changed), disclosures))).toEqual(["non-canonical-claim"]);
  });

  it("states what is seen and how: names, types, sizes and a modification indicator, from metadata only, nothing written, files never opened", () => {
    const text = observation?.description ?? "";
    for (const part of ["names, types, sizes and a modification indicator", "`knowledge/`", "read from file metadata only", "the project view itself reads no file content and writes nothing to the project", "links are never followed and files are never opened"]) expect(text, part).toContain(part);
  });

  it("states the bounds and what is not detected", () => {
    const text = observation?.description ?? "";
    for (const part of ["within about 2 seconds when the system's change notifications work", "within 30 seconds when they do not", "when Studio says its view is not current", "a change that leaves a file's size, modification time and identity unchanged is not detected"]) expect(text, part).toContain(part);
  });

  it("states the containment guarantee WITH its residual, and never claims absolute protection (PD-1, consistency rule)", () => {
    const text = observation?.description ?? "";
    expect(text).toContain("opened only when no part of its path is a link");
    expect(text).toContain("its result is used only when a second check finds the same folder");
    expect(text).toContain("This is not absolute protection");
    expect(text).toContain("a folder replaced by a link and put back within one examination");
    expect(text).toContain("an ancestor of the project folder replaced and put back as the change notifications start");
    expect(text).toContain("a deliberately timed program with write access to the project");
    // The only occurrence of the word "absolute" is the denial; no "race-safe", "race-free" or "guaranteed" claim of containment.
    expect(text.match(/absolute/gi)).toHaveLength(1);
    expect(text).not.toMatch(/race-?(safe|free)|guarantee[sd]? (that )?(no|containment)|fully protected|cannot be bypassed/i);
  });

  it("does not extend the acceptance to later reading or writing of file content, and states the platform it was verified on", () => {
    const text = observation?.description ?? "";
    expect(text).toContain("accepted for viewing names and metadata only and gives no assurance for any later reading or writing of file content");
    expect(text).toContain("Observation is verified on macOS with local volumes only.");
  });
});

describe("the statement makes no browser claim (PA-1 decision 3)", () => {
  it("passes consistency with the by-hand browser disclosure and no browser claim, and the disclosure does not name a browser", () => {
    const statement = statementOf(every);
    expect(parseStatement(statement).claims.filter((claim) => claim.type === "studio-browsers")).toEqual([]);
    expect(codes(consistency(statement))).toEqual([]);
    const text = disclosures.find((item) => item.id === "studio-browsers")?.description ?? "";
    expect(text).toContain("only in the browsers and versions that this statement names");
    expect(text).not.toMatch(/Safari|Chrome|Firefox/);
  });
});
