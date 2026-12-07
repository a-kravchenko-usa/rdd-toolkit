import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import type { RequiredDisclosure } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding } from "./finding.js";
import { sha256OfBytes } from "./inventory.js";
import type { PlatformEvidence } from "./harness/platform.js";
import { checkStatementForm, parseStatement } from "./statement.js";

/** One mandatory gate command with its independently observed exit status (FR-021, plan §4.9). */
export interface GateRecord {
  readonly sequence: number;
  readonly gate: string;
  readonly argv: readonly string[];
  /** The status read from the process that ran the command; null when none was observed. */
  readonly exitStatus: number | null;
  readonly signal: string | null;
  readonly observed: boolean;
  readonly passed: boolean;
  readonly startedAt: string;
  readonly endedAt: string;
  readonly artifactSha256?: string;
  readonly platform?: PlatformEvidence;
  readonly stdoutFile: string;
  readonly stderrFile: string;
  readonly head?: string;
  readonly treeState?: string;
  /** The RDD_DISTRIBUTION_* variables the command ran with (names and values). */
  readonly environment?: Readonly<Record<string, string | undefined>>;
}

/** The outcome of one multi-Node or Linux run, bound to the artifact it ran on. */
export interface RunRecord {
  readonly kind: "node" | "linux";
  readonly artifactSha256: string;
  readonly os: string;
  readonly osVersion: string;
  readonly arch: string;
  readonly node: string;
  readonly npm: string;
  readonly result: "passed" | "failed" | "not-run";
  readonly outcome?: "full" | "partial" | "not-verified";
  readonly counts?: { readonly passed: number; readonly failed: number; readonly excluded: number };
  readonly isolation?: { readonly evidence: "E1" | "E2" | "E3" | "E4"; readonly positiveControl: boolean; readonly observation: string };
  readonly reason?: string;
}

export interface EvidenceSet {
  /** The digest of the artifact this evidence belongs to. */
  readonly artifactSha256: string;
  /** The statement fingerprint recorded before the final pack. */
  readonly statementFingerprint?: string;
  readonly records: readonly GateRecord[];
  readonly runs: readonly RunRecord[];
}

const GATES_AFTER_PACK = ["lint", "typecheck", "npm-test", "multi-node", "linux", "safeguard", "consistency"];

/** True for a command that stands for several: a shell with `-c`, a chain or pipeline, or the convenience script. */
export function isCombinedCommand(argv: readonly string[]): boolean {
  if (argv.some((part) => /(^|\s)(&&|\|\||;|\|)(\s|$)/.test(part) || part.includes("distribution:pack"))) return true;
  const first = path.basename(argv[0] ?? "");
  return ["sh", "bash", "zsh", "dash"].includes(first) && argv.includes("-c");
}

/** Reads a raw evidence directory (`artifact.json`, `statement-fingerprint.json`, `records/`, `runs/`). */
export function loadEvidence(directory: string): EvidenceSet {
  const json = <T>(file: string): T => JSON.parse(readFileSync(path.join(directory, file), "utf8")) as T;
  const list = <T>(folder: string): T[] =>
    existsSync(path.join(directory, folder)) ? readdirSync(path.join(directory, folder)).filter((name) => name.endsWith(".json")).sort().map((name) => json<T>(`${folder}/${name}`)) : [];
  const artifact = json<{ sha256: string }>("artifact.json");
  const fingerprint = existsSync(path.join(directory, "statement-fingerprint.json")) ? json<{ sha256: string }>("statement-fingerprint.json").sha256 : undefined;
  return { artifactSha256: artifact.sha256, ...(fingerprint === undefined ? {} : { statementFingerprint: fingerprint }), records: list<GateRecord>("records"), runs: list<RunRecord>("runs") };
}

function supportsVerified(claim: Record<string, string>, runs: readonly RunRecord[]): boolean {
  return runs.some(
    (run) =>
      run.kind === "node" &&
      run.result === "passed" &&
      run.os === claim["os"] &&
      run.osVersion === claim["os-version"] &&
      run.arch === claim["arch"] &&
      run.node === claim["node"] &&
      run.npm === claim["npm"],
  );
}

/**
 * The consistency gate (FR-020, plan §4.10): the statement inside the verified tarball against the
 * evidence bound to the same SHA-256. Each kind of failure has its own reason code, and a binding
 * failure is reported alone: nothing else is judged against evidence that does not belong to the artifact.
 */
export function checkConsistency(input: { statementText: string; tarballSha256: string; evidence: EvidenceSet; disclosures: readonly RequiredDisclosure[] }): Finding[] {
  const { evidence, tarballSha256 } = input;
  const statementDigest = sha256OfBytes(Buffer.from(input.statementText));
  const bound = (digest: string | undefined): boolean => digest === tarballSha256;
  const boundRuns = evidence.runs.filter((run) => bound(run.artifactSha256));

  if (!bound(evidence.artifactSha256)) {
    const code = evidence.statementFingerprint === statementDigest ? "no-evidence-for-digest" : "evidence-bound-to-other-digest";
    return [{ code, message: `the evidence belongs to ${evidence.artifactSha256}, not to the tarball ${tarballSha256}` }];
  }
  if (evidence.records.length + evidence.runs.length === 0 || (boundRuns.length === 0 && evidence.runs.length > 0)) {
    return [{ code: "no-evidence-for-digest", message: "no record or run is bound to this tarball's SHA-256" }];
  }

  const findings: Finding[] = [];
  if (evidence.statementFingerprint !== statementDigest) {
    findings.push({ code: "statement-fingerprint-mismatch", path: "PLATFORMS.md", message: "the statement in the tarball does not have the SHA-256 recorded before packing" });
  }
  for (const record of evidence.records) {
    if (!record.observed || record.exitStatus === null) findings.push({ code: "status-not-observed", path: record.gate, message: "the record has no independently observed exit status" });
    if (isCombinedCommand(record.argv) || (["build", "pack"].includes(record.gate) && record.argv.some((part) => part.includes("distribution:pack")))) {
      findings.push({ code: "combined-gate-record", path: record.gate, message: "the record's command stands for several commands, so its status is not evidence for this gate" });
    }
  }
  const sequenceOf = (gate: string): number | undefined => evidence.records.find((record) => record.gate === gate)?.sequence;
  const pack = sequenceOf("pack");
  for (const before of ["statement-fingerprint", "build"]) {
    const at = sequenceOf(before);
    if (pack !== undefined && (at === undefined || at > pack)) findings.push({ code: "gate-order", path: before, message: `the ${before} gate is not recorded before the pack gate` });
  }
  for (const gate of GATES_AFTER_PACK) {
    const at = sequenceOf(gate);
    if (pack !== undefined && at !== undefined && at < pack) findings.push({ code: "gate-order", path: gate, message: `the ${gate} gate is recorded before the pack gate, so it cannot have run on the packed artifact` });
  }

  const parsed = parseStatement(input.statementText);
  findings.push(...checkStatementForm(parsed, input.disclosures));
  for (const claim of parsed.claims) {
    const fields = claim.fields as Record<string, string>;
    if (claim.type === "verified" && !supportsVerified(fields, boundRuns)) {
      findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `no passed run supports node=${fields["node"] ?? "?"} on ${fields["os"] ?? "?"} ${fields["os-version"] ?? "?"} (${fields["arch"] ?? "?"}) with npm ${fields["npm"] ?? "?"}` });
    }
    if (claim.type === "linux") {
      const linux = boundRuns.filter((run) => run.kind === "linux");
      const outcome = fields["outcome"];
      const matching =
        outcome === "not-verified"
          ? // A not-verified claim needs the record of an attempted verification and its explicit reason, not just the absence of a run.
            linux.some((run) => run.outcome === "not-verified" && (run.reason ?? "").trim() !== "" && run.reason?.toLowerCase() === (fields["reason"] ?? "").replace(/_/g, " ").toLowerCase()) && linux.every((run) => run.outcome === "not-verified" || run.result === "not-run")
          : linux.some(
              (run) =>
                run.outcome === outcome &&
                (outcome !== "partial" || (run.counts?.passed === Number(fields["passed"]) && run.counts?.failed === Number(fields["failed"]) && run.counts?.excluded === Number(fields["excluded"]))) &&
                (outcome !== "full" || (run.node === fields["node"] && (run.counts?.excluded ?? 0) === 0 && (run.counts?.failed ?? 0) === 0)),
            );
      if (!matching) findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `no Linux run supports the outcome ${outcome ?? "?"}` });
    }
    if (claim.type === "isolation") {
      const wanted = fields["evidence"];
      const said = (fields["claim"] ?? "").replace(/_/g, " ");
      const strongest = boundRuns.some((run) => run.isolation?.evidence === "E4" && run.isolation.positiveControl);
      const supported = wanted === "E4" ? strongest : boundRuns.some((run) => run.isolation?.evidence === wanted);
      if (!supported || (/no network connection was made/i.test(said) && wanted !== "E4")) {
        findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `the isolation claim is not backed by ${wanted ?? "any"} evidence${wanted === "E4" ? " with its positive control" : ""}` });
      }
    }
  }
  return sortFindings(findings);
}
