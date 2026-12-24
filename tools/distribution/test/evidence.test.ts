import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { checkConsistency, isCombinedCommand } from "../src/evidence.js";
import type { EvidenceSet, GateRecord, RunRecord } from "../src/evidence.js";
import { runGate } from "../src/gate.js";
import { sha256OfBytes } from "../src/inventory.js";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { UsageFailure } from "../src/errors.js";
import { contract } from "./support/fixture.js";

const temporary: string[] = [];
const tempDir = (): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "dist-evidence-"));
  temporary.push(directory);
  return directory;
};
afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

const D = "a".repeat(64);
const disclosures = contract.disclosures;

type Claim = { type: string; fields: Record<string, string> };
function lineOf(claim: Claim): string {
  const sentence = canonicalSentence(claim, disclosures) as string;
  const fields = Object.entries(claim.fields).map(([key, value]) => ` ${key}=${value}`).join("");
  return `- ${sentence} <!-- claim: ${claim.type}${fields} -->`;
}
const verified = (node: string): Claim => ({ type: "verified", fields: { os: "macOS", "os-version": "26.2", arch: "arm64", node, npm: "11.19.1" } });
const disclosureClaims: Claim[] = disclosures.map((item) => ({ type: "disclosure", fields: { id: item.id } }));
const statementOf = (...claims: Claim[]): string => `# Platforms\n\n${[...claims, ...disclosureClaims].map(lineOf).join("\n")}\n`;
const ENV = { distribution: "debian-12", arch: "arm64", node: "24.22.2", tier: "V1" };
const linuxNot: Claim = { type: "linux", fields: { outcome: "not-verified", reason: "no_container_available" } };
const windows: Claim = { type: "windows", fields: {} };

const notVerifiedRun = (digest = D, reason = "no container available"): RunRecord => ({ kind: "linux", artifactSha256: digest, os: "linux", osVersion: "none", arch: "none", node: "none", npm: "none", result: "not-run", outcome: "not-verified", reason });
const nodeRun = (node: string, digest = D): RunRecord => ({ kind: "node", artifactSha256: digest, os: "macOS", osVersion: "26.2", arch: "arm64", node, npm: "11.19.1", result: "passed" });
const gate = (sequence: number, name: string, extra: Partial<GateRecord> = {}): GateRecord => ({
  sequence,
  gate: name,
  argv: ["npm", "run", name],
  exitStatus: 0,
  signal: null,
  observed: true,
  passed: true,
  startedAt: "t",
  endedAt: "t",
  stdoutFile: "x",
  stderrFile: "y",
  ...extra,
});

function check(statement: string, evidence: Partial<EvidenceSet> = {}, digest = D) {
  const set: EvidenceSet = { artifactSha256: digest, statementFingerprint: sha256OfBytes(Buffer.from(statement)), records: [], runs: [nodeRun("24.22.2", digest), notVerifiedRun(digest)], ...evidence };
  return checkConsistency({ statementText: statement, tarballSha256: digest, evidence: set, disclosures });
}
const codes = (findings: { code: string }[]): string[] => findings.map((finding) => finding.code);
const GOOD = statementOf(verified("24.22.2"), linuxNot, windows);

describe("the statement's grammar and wording (FR-016, FR-020, AC-016, AC-020)", () => {
  it("accepts a statement made only of canonical, tagged claims and every required disclosure", () => {
    expect(checkStatementForm(parseStatement(GOOD), disclosures)).toEqual([]);
    expect(codes(check(GOOD))).toEqual([]);
  });

  it("gives each claim type exactly one wording, as strong as its evidence allows", () => {
    expect(canonicalSentence(verified("20.19.0"), disclosures)).toBe("Command line tested on macOS 26.2 (arm64) with Node.js 20.19.0 and npm 11.19.1.");
    // Story v2.2/004 (FR-016, FR-017): a Linux claim names the distribution release, the processor, the Node.js version and the tier, and says what the tier is.
    expect(canonicalSentence({ type: "linux", fields: { ...ENV, outcome: "partial", passed: "30", failed: "0", excluded: "2" } }, disclosures)).toBe("Command line partly tested on Debian 12 (arm64, in a container) with Node.js 24.22.2: 30 checks passed, 0 failed, 2 excluded.");
    expect(canonicalSentence({ type: "linux", fields: { ...ENV, outcome: "full" } }, disclosures)).toBe("Command line tested on Debian 12 (arm64, in a container) with Node.js 24.22.2.");
    expect(canonicalSentence({ type: "linux", fields: { ...ENV, distribution: "ubuntu-24.04", arch: "x64", tier: "V2", outcome: "full" } }, disclosures)).toBe("Command line tested on Ubuntu 24.04 (x64, emulated in a container on arm64) with Node.js 24.22.2.");
    expect(canonicalSentence({ type: "linux", fields: { ...ENV, arch: "x64", tier: "V3", outcome: "full" } }, disclosures)).toContain("(x64, native)");
    expect(canonicalSentence(windows, disclosures)).toBe("Windows: not supported and not verified.");
    expect(canonicalSentence({ type: "disclosure", fields: { id: "windows" } }, disclosures)).toBe("Windows is not supported and not verified.");
    expect(canonicalSentence({ type: "unknown", fields: {} }, disclosures)).toBeUndefined();
  });

  it("fails on a sentence that is not canonical, an untagged claim and a missing disclosure, each with its own reason", () => {
    const altered = GOOD.replace("Command line tested on macOS", "Command line fully tested on macOS");
    expect(codes(checkStatementForm(parseStatement(altered), disclosures))).toEqual(["non-canonical-claim"]);
    const untagged = `${GOOD}- Linux is fully supported\n`;
    expect(codes(checkStatementForm(parseStatement(untagged), disclosures))).toEqual(["untagged-claim"]);
    const missing = GOOD.split("\n").filter((line) => !line.includes("claim: disclosure id=windows")).join("\n");
    const findings = checkStatementForm(parseStatement(missing), disclosures);
    expect(findings.map((finding) => [finding.code, finding.message])).toEqual([["missing-disclosure", 'the required disclosure "windows" is absent']]);
  });

  it("contains no digest of the artifact (the statement never holds its own results)", () => {
    expect(GOOD).not.toMatch(/\b[0-9a-f]{64}\b/);
  });
});

describe("the consistency gate: every kind of failure has its own reason code (AC-020, SC-006 units)", () => {
  it("unsupported-claim: a verified Node version no passed run supports", () => {
    const statement = statementOf(verified("24.22.2"), verified("20.19.0"), linuxNot, windows);
    const findings = check(statement);
    expect(codes(findings)).toEqual(["unsupported-claim"]);
    expect(findings[0]?.message).toContain("node=20.19.0");
  });

  it("a claim that lists several Node.js versions needs evidence for each of them, and names the one that has none", () => {
    const listed = verified("20.19.0,22.12.0,24.22.2");
    expect(canonicalSentence(listed, disclosures)).toBe("Command line tested on macOS 26.2 (arm64) with Node.js 20.19.0, 22.12.0 and 24.22.2 and npm 11.19.1.");
    const statement = statementOf(listed, linuxNot, windows);
    const all = [nodeRun("20.19.0"), nodeRun("22.12.0"), nodeRun("24.22.2"), notVerifiedRun(D)];
    expect(codes(check(statement, { runs: all }))).toEqual([]);
    const findings = check(statement, { runs: all.filter((run) => run.node !== "22.12.0") });
    expect(codes(findings)).toEqual(["unsupported-claim"]);
    expect(findings[0]?.message).toContain("node=22.12.0");
    const linuxListed: Claim = { type: "linux", fields: { ...ENV, node: "20.19.0,24.22.2", outcome: "full" } };
    const run: RunRecord = { kind: "linux", artifactSha256: D, os: "linux", osVersion: "x", arch: "arm64", node: "24.22.2", npm: "10", result: "passed", outcome: "full", counts: { passed: 42, failed: 0, excluded: 0 }, distribution: "debian-12", tier: "V1" };
    expect(codes(check(statementOf(verified("24.22.2"), linuxListed, windows), { runs: [nodeRun("24.22.2"), run] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(statementOf(verified("24.22.2"), linuxListed, windows), { runs: [nodeRun("24.22.2"), run, { ...run, node: "20.19.0" }] }))).toEqual([]);
  });

  it("unsupported-claim: full Linux verification with an excluded check, and an outcome no Linux run has", () => {
    const run: RunRecord = { kind: "linux", artifactSha256: D, os: "linux", osVersion: "x", arch: "arm64", node: "24.22.2", npm: "10", result: "passed", outcome: "partial", counts: { passed: 30, failed: 0, excluded: 2 }, distribution: "debian-12", tier: "V1" };
    const full = statementOf(verified("24.22.2"), { type: "linux", fields: { ...ENV, outcome: "full" } }, windows);
    expect(codes(check(full, { runs: [nodeRun("24.22.2"), run] }))).toEqual(["unsupported-claim"]);
    const partial = statementOf(verified("24.22.2"), { type: "linux", fields: { ...ENV, outcome: "partial", passed: "30", failed: "0", excluded: "2" } }, windows);
    expect(codes(check(partial, { runs: [nodeRun("24.22.2"), run] }))).toEqual([]);
    expect(codes(check(statementOf(verified("24.22.2"), linuxNot, windows), { runs: [nodeRun("24.22.2"), run] }))).toEqual(["unsupported-claim"]);
  });

  it("unsupported-claim: a full Linux claim for a Node version no Linux run covers", () => {
    const run: RunRecord = { kind: "linux", artifactSha256: D, os: "linux", osVersion: "x", arch: "arm64", node: "24.22.2", npm: "10", result: "passed", outcome: "full", counts: { passed: 42, failed: 0, excluded: 0 }, distribution: "debian-12", tier: "V1" };
    const other = statementOf(verified("24.22.2"), { type: "linux", fields: { ...ENV, node: "20.19.0", outcome: "full" } }, windows);
    expect(codes(check(other, { runs: [nodeRun("24.22.2"), run] }))).toEqual(["unsupported-claim"]);
    const same = statementOf(verified("24.22.2"), { type: "linux", fields: { ...ENV, outcome: "full" } }, windows);
    expect(codes(check(same, { runs: [nodeRun("24.22.2"), run] }))).toEqual([]);
  });

  it("unsupported-claim: a Linux claim whose distribution, processor or tier is not the run's, however strong the run (Story v2.2/004, FR-016, FR-017)", () => {
    const run: RunRecord = { kind: "linux", artifactSha256: D, os: "linux", osVersion: "x", arch: "arm64", node: "24.22.2", npm: "10", result: "passed", outcome: "full", counts: { passed: 42, failed: 0, excluded: 0 }, distribution: "debian-12", tier: "V1" };
    for (const wrong of [{ distribution: "ubuntu-24.04" }, { arch: "x64", tier: "V3" }, { tier: "V3" }]) {
      const statement = statementOf(verified("24.22.2"), { type: "linux", fields: { ...ENV, ...wrong, outcome: "full" } }, windows);
      expect(codes(check(statement, { runs: [nodeRun("24.22.2"), run] })), JSON.stringify(wrong)).toEqual(["unsupported-claim"]);
    }
  });

  it("reads the processor names a Linux kernel reports, aarch64 and x86_64, as the statement's arm64 and x64, and refuses every other processor", () => {
    const ran = (arch: string, tier: "V1" | "V2"): RunRecord => ({ kind: "linux", artifactSha256: D, os: "linux", osVersion: "x", arch, node: "24.22.2", npm: "10", result: "passed", outcome: "full", counts: { passed: 68, failed: 0, excluded: 0 }, distribution: "debian-12", tier, studio: { passed: 22, failed: 0 }, isolation: { evidence: "E4", positiveControl: true, observation: "x" } });
    const claimed = (arch: string, tier: string): string => statementOf(verified("24.22.2"), { type: "linux", fields: { ...ENV, arch, tier, outcome: "full" } }, { type: "studio-linux", fields: { ...ENV, arch, tier } }, windows);
    const judged = (statement: string, run: RunRecord): string[] => codes(check(statement, { runs: [nodeRun("24.22.2"), run] }));
    expect(judged(claimed("arm64", "V1"), ran("aarch64", "V1"))).toEqual([]);
    expect(judged(claimed("x64", "V2"), ran("x86_64", "V2"))).toEqual([]);
    // the tier is made to fit the claim, so that the processor alone decides
    for (const other of ["x86_64", "x64", "armv7l", "aarch64_be", "AARCH64", "none", ""]) expect(judged(claimed("arm64", "V1"), ran(other, "V1")), other).toEqual(["unsupported-claim", "unsupported-claim"]);
    for (const other of ["aarch64", "arm64", "i686", "riscv64", "none", ""]) expect(judged(claimed("x64", "V2"), ran(other, "V2")), other).toEqual(["unsupported-claim", "unsupported-claim"]);
  });

  it("non-canonical-claim: a Linux claim without its distribution release, processor, Node.js version or tier, the old form, and a tier that does not fit the processor", () => {
    const run: RunRecord = { kind: "linux", artifactSha256: D, os: "linux", osVersion: "x", arch: "arm64", node: "24.22.2", npm: "10", result: "passed", outcome: "full", counts: { passed: 42, failed: 0, excluded: 0 }, distribution: "debian-12", tier: "V1" };
    const incomplete = [
      { outcome: "full", node: "24.22.2" },
      { ...ENV, outcome: "full", distribution: "fedora-40" },
      { ...ENV, outcome: "full", arch: "ia32" },
      { ...ENV, outcome: "full", tier: "V4" },
      { ...ENV, outcome: "full", node: "24" },
      { ...ENV, outcome: "full", tier: "V2" },
      { ...ENV, arch: "x64", outcome: "full", tier: "V1" },
    ];
    for (const fields of incomplete) {
      const claim: Claim = { type: "linux", fields };
      expect(canonicalSentence(claim, disclosures), JSON.stringify(fields)).toBeUndefined();
      const statement = statementOf(verified("24.22.2"), claim, windows);
      expect(codes(check(statement, { runs: [nodeRun("24.22.2"), run] })), JSON.stringify(fields)).toContain("non-canonical-claim");
    }
  });

  it("supports the installed-Studio claim only from a passed Linux run of exactly that environment whose Studio checks all passed and whose network block held (Story v2.2/004)", () => {
    const studioLinux: Claim = { type: "studio-linux", fields: ENV };
    const run: RunRecord = { kind: "linux", artifactSha256: D, os: "linux", osVersion: "x", arch: "arm64", node: "24.22.2", npm: "10", result: "passed", outcome: "full", counts: { passed: 60, failed: 0, excluded: 0 }, distribution: "debian-12", tier: "V1", studio: { passed: 18, failed: 0 }, isolation: { evidence: "E4", positiveControl: true, observation: "x" } };
    const statement = statementOf(verified("24.22.2"), studioLinux, windows);
    expect(canonicalSentence(studioLinux, disclosures)).toContain("without a desktop or a browser");
    expect(codes(check(statement, { runs: [nodeRun("24.22.2"), run] }))).toEqual([]);
    expect(codes(check(statement, { runs: [nodeRun("24.22.2"), { ...run, studio: { passed: 17, failed: 1 } }] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(statement, { runs: [nodeRun("24.22.2"), { ...run, isolation: { evidence: "E2", positiveControl: false, observation: "x" } }] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(statement, { runs: [nodeRun("24.22.2"), { ...run, distribution: "ubuntu-24.04" }] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(statementOf(verified("24.22.2"), { type: "studio-linux", fields: { ...ENV, tier: "V2" } }, windows), { runs: [nodeRun("24.22.2"), run] }))).toContain("non-canonical-claim");
  });

  it("unsupported-claim: no network connection was made, without E4 and its positive control", () => {
    const claim: Claim = { type: "isolation", fields: { claim: "no_network_connection_was_made", evidence: "E4" } };
    const statement = statementOf(verified("24.22.2"), claim, linuxNot, windows);
    expect(codes(check(statement))).toEqual(["unsupported-claim"]);
    const weak: RunRecord = { ...nodeRun("24.22.2"), isolation: { evidence: "E3", positiveControl: false, observation: "trace" } };
    expect(codes(check(statement, { runs: [weak, notVerifiedRun()] }))).toEqual(["unsupported-claim"]);
    const withoutControl: RunRecord = { ...nodeRun("24.22.2"), isolation: { evidence: "E4", positiveControl: false, observation: "x" } };
    expect(codes(check(statement, { runs: [withoutControl, notVerifiedRun()] }))).toEqual(["unsupported-claim"]);
    const strong: RunRecord = { ...nodeRun("24.22.2"), isolation: { evidence: "E4", positiveControl: true, observation: "connect refused inside" } };
    expect(codes(check(statement, { runs: [strong, notVerifiedRun()] }))).toEqual([]);
    const weaker: Claim = { type: "isolation", fields: { claim: "installed_offline_with_the_registry_unreachable", evidence: "E2" } };
    expect(codes(check(statementOf(verified("24.22.2"), weaker, linuxNot, windows), { runs: [{ ...nodeRun("24.22.2"), isolation: { evidence: "E2", positiveControl: false, observation: "registry unreachable" } }, notVerifiedRun()] }))).toEqual([]);
    const overclaim: Claim = { type: "isolation", fields: { claim: "no_network_connection_was_made", evidence: "E2" } };
    expect(codes(check(statementOf(verified("24.22.2"), overclaim, linuxNot, windows), { runs: [{ ...nodeRun("24.22.2"), isolation: { evidence: "E2", positiveControl: false, observation: "x" } }, notVerifiedRun()] }))).toEqual(["unsupported-claim"]);
  });

  it("a Linux not-verified claim needs the record of an attempted verification with its explicit reason, not the absence of a run", () => {
    expect(codes(check(GOOD, { runs: [nodeRun("24.22.2")] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(GOOD, { runs: [nodeRun("24.22.2"), notVerifiedRun(D, "")] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(GOOD, { runs: [nodeRun("24.22.2"), notVerifiedRun(D, "a different reason")] }))).toEqual(["unsupported-claim"]);
    expect(codes(check(GOOD, { runs: [nodeRun("24.22.2"), notVerifiedRun(D, "no container available")] }))).toEqual([]);
  });

  it("the statement fingerprint classifies a failure and never lets evidence of another digest be accepted", () => {
    const other = "c".repeat(64);
    for (const evidence of [{ artifactSha256: other }, { artifactSha256: other, runs: [nodeRun("24.22.2", other), notVerifiedRun(other)] }, { artifactSha256: other, statementFingerprint: sha256OfBytes(Buffer.from(GOOD)), records: [gate(1, "build", { artifactSha256: other })] }]) {
      const findings = codes(check(GOOD, evidence));
      expect(findings.length).toBeGreaterThan(0);
      expect(findings.every((code) => code === "no-evidence-for-digest" || code === "evidence-bound-to-other-digest")).toBe(true);
    }
  });

  it("statement-fingerprint-mismatch: the statement is not the one recorded before packing", () => {
    expect(codes(check(GOOD, { statementFingerprint: "b".repeat(64) }))).toEqual(["statement-fingerprint-mismatch"]);
  });

  it("no-evidence-for-digest and evidence-bound-to-other-digest are separate, and binding failures stand alone", () => {
    expect(codes(check(GOOD, { artifactSha256: "c".repeat(64) }))).toEqual(["no-evidence-for-digest"]);
    expect(codes(check(GOOD, { artifactSha256: "c".repeat(64), statementFingerprint: "d".repeat(64) }))).toEqual(["evidence-bound-to-other-digest"]);
    expect(codes(check(GOOD, { records: [], runs: [] }))).toEqual(["no-evidence-for-digest"]);
    expect(codes(check(GOOD, { runs: [nodeRun("24.22.2", "e".repeat(64))] }))).toEqual(["no-evidence-for-digest"]);
  });

  it("status-not-observed, combined-gate-record and gate-order", () => {
    const records = [gate(1, "statement-fingerprint"), gate(2, "build"), gate(3, "pack"), gate(4, "lint")];
    expect(codes(check(GOOD, { records }))).toEqual([]);
    expect(codes(check(GOOD, { records: [...records.slice(0, 3), gate(4, "lint", { observed: false, exitStatus: null, passed: false })] }))).toEqual(["status-not-observed"]);
    expect(codes(check(GOOD, { records: [gate(1, "statement-fingerprint"), gate(2, "build", { argv: ["npm", "run", "distribution:pack"] }), gate(3, "pack")] }))).toContain("combined-gate-record");
    expect(codes(check(GOOD, { records: [gate(1, "statement-fingerprint"), gate(2, "build", { argv: ["sh", "-c", "npm run build && node pack"] }), gate(3, "pack")] }))).toContain("combined-gate-record");
    expect(codes(check(GOOD, { records: [gate(1, "build"), gate(2, "pack"), gate(3, "statement-fingerprint")] }))).toEqual(["gate-order"]);
    expect(codes(check(GOOD, { records: [gate(1, "statement-fingerprint"), gate(2, "lint"), gate(3, "build"), gate(4, "pack")] }))).toEqual(["gate-order"]);
  });

  it("changing one byte of a verified tarball makes every earlier result inapplicable to the new artifact", () => {
    const changed = "f".repeat(64);
    expect(codes(check(GOOD, {}, changed))).toEqual([]);
    expect(codes(checkConsistency({ statementText: GOOD, tarballSha256: changed, evidence: { artifactSha256: D, statementFingerprint: sha256OfBytes(Buffer.from(GOOD)), records: [], runs: [nodeRun("24.22.2")] }, disclosures }))).toEqual(["no-evidence-for-digest"]);
  });
});

describe("the gate runner reads each status from its own process (FR-021, AC-021)", () => {
  const run = (gateName: string, argv: string[], directory = tempDir()) => ({ record: runGate({ gate: gateName, evidenceDirectory: directory, argv, cwd: directory }), directory });

  it("records an observed zero status as passed, with its complete output and the platform", () => {
    const { record, directory } = run("lint", [process.execPath, "-e", "console.log('out'); console.error('err')"]);
    expect(record).toMatchObject({ gate: "lint", exitStatus: 0, observed: true, passed: true, signal: null });
    expect(readFileSync(path.join(directory, record.stdoutFile), "utf8")).toBe("out\n");
    expect(readFileSync(path.join(directory, record.stderrFile), "utf8")).toBe("err\n");
    expect(record.platform?.node.version).toBe(process.version);
    expect(JSON.parse(readFileSync(path.join(directory, "records", "01-lint.json"), "utf8")).exitStatus).toBe(0);
  });

  it("records the real non-zero status, never a pass", () => {
    const { record } = run("typecheck", [process.execPath, "-e", "process.exit(3)"]);
    expect(record).toMatchObject({ exitStatus: 3, observed: true, passed: false });
  });

  it("records a command that cannot start as not observed, and not passed", () => {
    const { record } = run("build", ["/definitely/not/a/command"]);
    expect(record).toMatchObject({ exitStatus: null, observed: false, passed: false });
  });

  it("numbers the records in order, in one evidence directory", () => {
    const directory = tempDir();
    runGate({ gate: "build", evidenceDirectory: directory, argv: [process.execPath, "-e", "0"], cwd: directory });
    const second = runGate({ gate: "lint", evidenceDirectory: directory, argv: [process.execPath, "-e", "0"], cwd: directory });
    expect(second.sequence).toBe(2);
    expect(existsSync(path.join(directory, "records", "02-lint.json"))).toBe(true);
  });

  it("refuses a shell, a chain, a pipeline, the convenience script, an unknown gate and an empty command", () => {
    for (const argv of [["sh", "-c", "npm run build && node pack"], ["bash", "-c", "x"], ["npm", "run", "build", "&&", "node", "x"], ["npm", "run", "distribution:pack"], ["node", "a", "|", "b"]]) {
      expect(() => run("build", argv), argv.join(" ")).toThrow(UsageFailure);
    }
    expect(() => run("not-a-gate", ["node"])).toThrow(/unknown gate/);
    expect(() => run("build", [])).toThrow(/needs a command/);
    expect(isCombinedCommand(["npm", "run", "build"])).toBe(false);
  });
});

describe("the gate command line (cli.js gate)", () => {
  const cli = path.resolve(import.meta.dirname, "..", "dist", "cli.js");

  it("records a gate with and without an artifact digest, and exits with the gate's own status", () => {
    const directory = tempDir();
    const ok = spawnSync(process.execPath, [cli, "gate", "lint", "--evidence", directory, "--", process.execPath, "-e", "0"], { encoding: "utf8" });
    expect(ok.status, ok.stderr).toBe(0);
    const bound = spawnSync(process.execPath, [cli, "gate", "typecheck", "--evidence", directory, "--artifact-sha256", "a".repeat(64), "--", process.execPath, "-e", "process.exit(4)"], { encoding: "utf8" });
    expect(bound.status).toBe(1);
    expect(bound.stdout).toContain("exit status 4");
    expect(JSON.parse(readFileSync(path.join(directory, "records", "02-typecheck.json"), "utf8"))).toMatchObject({ gate: "typecheck", exitStatus: 4, artifactSha256: "a".repeat(64), passed: false });
    expect(JSON.parse(readFileSync(path.join(directory, "records", "01-lint.json"), "utf8"))).toMatchObject({ gate: "lint", exitStatus: 0, passed: true });
  });

  it("refuses a missing name, a missing separator and a combined command, with exit 2", () => {
    const directory = tempDir();
    expect(spawnSync(process.execPath, [cli, "gate", "--evidence", directory, "--", "true"], { encoding: "utf8" }).status).toBe(2);
    expect(spawnSync(process.execPath, [cli, "gate", "lint", "--evidence", directory], { encoding: "utf8" }).status).toBe(2);
    expect(spawnSync(process.execPath, [cli, "gate", "build", "--evidence", directory, "--", "sh", "-c", "a && b"], { encoding: "utf8" }).status).toBe(2);
  });
});
