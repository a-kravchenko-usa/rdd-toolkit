import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import type { RequiredDisclosure } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding } from "./finding.js";
import { sha256OfBytes } from "./inventory.js";
import type { PlatformEvidence } from "./harness/platform.js";
import { checkStatementForm, claimsPerNode, parseStatement } from "./statement.js";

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

/** The by-hand items of Story v2/012's checklist (`by-hand-checklist.md`): a by-hand record names each of them, and only them. */
export const BY_HAND_ITEMS = ["BH-01", "BH-02", "BH-03", "BH-04", "BH-05", "BH-06", "BH-07", "BH-08", "BH-09", "BH-10", "BH-11"] as const;
export type ItemOutcome = "passed" | "failed" | "not-checked";

/** The outcome of one multi-Node or Linux run, bound to the artifact it ran on. */
export interface RunRecord {
  /** `studio`: the installed Studio checks (Story v2/002); `browser`: a by-hand check of Studio's page in one browser. */
  readonly kind: "node" | "linux" | "studio" | "browser";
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
  /** For a `linux` record (Story v2.2/004): the distribution release (`debian-12`, `ubuntu-24.04`) and the evidence tier (V1 container on arm64, V2 x64 under emulation, V3 native). */
  readonly distribution?: string;
  readonly tier?: "V1" | "V2" | "V3";
  /** For a `linux` record: how many of the installed Studio's checks passed and failed. */
  readonly studio?: { readonly passed: number; readonly failed: number };
  /** For a `browser` record: the browser and its version. */
  readonly browser?: string;
  readonly browserVersion?: string;
  /** For a `browser` record: the outcome of each by-hand item. A record without them supports no browser claim. */
  readonly items?: Readonly<Record<string, string>>;
}

export interface EvidenceSet {
  /** The digest of the artifact this evidence belongs to. */
  readonly artifactSha256: string;
  /** The statement fingerprint recorded before the final pack. */
  readonly statementFingerprint?: string;
  readonly records: readonly GateRecord[];
  readonly runs: readonly RunRecord[];
}

const GATES_AFTER_PACK = ["lint", "typecheck", "npm-test", "multi-node", "linux", "studio", "safeguard", "consistency"];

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
 * The processor a Linux run recorded, by the name the statement uses. A container reports what its kernel calls it (`uname -m`: `aarch64`,
 * `x86_64`); the statement says `arm64` and `x64`. Any other name stays as recorded, so it supports only a claim that names it exactly.
 */
function processorOf(recorded: string): string {
  if (recorded === "aarch64") return "arm64";
  if (recorded === "x86_64") return "x64";
  return recorded;
}

/**
 * A run that was deliberately not made for a candidate is stated by a `not-rerun` claim whose target is `linux` or `node-<version>`
 * (Story v2/002, PD-8). The multi-Node and Linux gates may be absent from a candidate's records only together with such claims.
 */
const notRerunKind = (target: string): { kind: RunRecord["kind"]; node?: string } | undefined => {
  if (target === "linux") return { kind: "linux" };
  const node = /^node-(\d+\.\d+\.\d+)$/.exec(target)?.[1];
  return node === undefined ? undefined : { kind: "node", node };
};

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
  // A multi-Node or Linux gate that has no record may be absent only together with the statement's claim that its run was not made for this
  // candidate. The rule applies to the evidence of a finalized candidate (the full test gate was run after the pack); a partial set of
  // records, as the unit tests of the gate order use, is not judged on gates it never reached.
  if (pack !== undefined && sequenceOf("npm-test") !== undefined) {
    const said = (gate: string): boolean => parsed.claims.some((claim) => claim.type === "not-rerun" && (gate === "linux" ? claim.fields["target"] === "linux" : (claim.fields["target"] ?? "").startsWith("node-")));
    for (const gate of ["multi-node", "linux"]) {
      if (sequenceOf(gate) === undefined && !said(gate)) findings.push({ code: "required-gate-missing", path: gate, message: `the ${gate} gate has no record and the statement does not say that its run was not made for this candidate` });
    }
  }
  for (const claim of parsed.claims.flatMap(claimsPerNode)) {
    const fields = claim.fields as Record<string, string>;
    if (claim.type === "verified" && !supportsVerified(fields, boundRuns)) {
      findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `no passed run supports node=${fields["node"] ?? "?"} on ${fields["os"] ?? "?"} ${fields["os-version"] ?? "?"} (${fields["arch"] ?? "?"}) with npm ${fields["npm"] ?? "?"}` });
    }
    if (claim.type === "studio-linux") {
      // The installed Studio's checks of a Linux run, all passed, for exactly the environment the claim names.
      const matching = boundRuns.some((run) => run.kind === "linux" && run.distribution === fields["distribution"] && processorOf(run.arch) === fields["arch"] && run.node === fields["node"] && run.tier === fields["tier"] && run.result === "passed" && (run.studio?.passed ?? 0) > 0 && run.studio?.failed === 0 && run.isolation?.evidence === "E4" && run.isolation.positiveControl);
      if (!matching) findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `no passed Linux run with an effective network block supports the installed Studio on ${fields["distribution"] ?? "?"} ${fields["arch"] ?? "?"} with Node.js ${fields["node"] ?? "?"} at tier ${fields["tier"] ?? "?"}` });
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
                // The environment the claim names is the environment the run recorded (Story v2.2/004).
                run.distribution === fields["distribution"] &&
                processorOf(run.arch) === fields["arch"] &&
                run.node === fields["node"] &&
                run.tier === fields["tier"] &&
                (outcome !== "partial" || (run.counts?.passed === Number(fields["passed"]) && run.counts?.failed === Number(fields["failed"]) && run.counts?.excluded === Number(fields["excluded"]))) &&
                (outcome !== "full" || ((run.counts?.excluded ?? 0) === 0 && (run.counts?.failed ?? 0) === 0)),
            );
      if (!matching) findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `no Linux run supports the outcome ${outcome ?? "?"}` });
    }
    if (claim.type === "not-rerun") {
      const target = notRerunKind(fields["target"] ?? "");
      const reason = (fields["reason"] ?? "").replace(/_/g, " ").toLowerCase();
      const ofTarget = target === undefined ? [] : boundRuns.filter((run) => run.kind === target.kind && (target.node === undefined || run.node === target.node));
      const recorded = ofTarget.some((run) => run.result === "not-run" && (run.reason ?? "").trim() !== "" && (run.reason ?? "").toLowerCase() === reason);
      if (!recorded || ofTarget.some((run) => run.result !== "not-run")) {
        findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `no record of a run that was not made, with that reason, supports "not re-run" for ${fields["target"] ?? "?"}, or a run was made after all` });
      }
    }
    if (claim.type === "studio") {
      const matching = boundRuns.some(
        (run) => run.kind === "studio" && run.result === "passed" && run.os === fields["os"] && run.osVersion === fields["os-version"] && run.arch === fields["arch"] && run.node === fields["node"] && run.isolation?.evidence === "E4" && run.isolation.positiveControl,
      );
      if (!matching) findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `no passed Studio run with an effective network block supports node=${fields["node"] ?? "?"} on ${fields["os"] ?? "?"} ${fields["os-version"] ?? "?"} (${fields["arch"] ?? "?"})` });
    }
    if (claim.type === "studio-browsers") {
      const named = boundRuns.filter((run) => run.kind === "browser" && run.result === "passed" && run.browser === fields["browser"] && run.browserVersion === fields["version"] && run.osVersion === fields["os-version"]);
      const itemsPassed = (run: RunRecord): boolean => BY_HAND_ITEMS.every((item) => run.items?.[item] === "passed");
      const matching = named.some(itemsPassed);
      if (!matching) {
        const unpassed = named.length === 0 ? [] : BY_HAND_ITEMS.filter((item) => named.every((run) => run.items?.[item] !== "passed"));
        findings.push({
          code: "unsupported-claim",
          path: `PLATFORMS.md:${String(claim.line)}`,
          message: named.length === 0 ? `no by-hand record bound to this tarball's SHA-256 supports ${fields["browser"] ?? "?"} ${fields["version"] ?? "?"}` : `the by-hand record of ${fields["browser"] ?? "?"} ${fields["version"] ?? "?"} has a failed or missing item record (${unpassed.join(", ")})`,
        });
      }
    }
    if (claim.type === "isolation") {
      const wanted = fields["evidence"];
      const said = (fields["claim"] ?? "").replace(/_/g, " ");
      const strongest = boundRuns.some((run) => run.isolation?.evidence === "E4" && run.isolation.positiveControl);
      const supported = wanted === "E4" ? strongest : boundRuns.some((run) => run.isolation?.evidence === wanted);
      if (!supported || (/no (network )?connection\b.*\bwas made/i.test(said) && wanted !== "E4")) {
        findings.push({ code: "unsupported-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `the isolation claim is not backed by ${wanted ?? "any"} evidence${wanted === "E4" ? " with its positive control" : ""}` });
      }
    }
  }
  return sortFindings(findings);
}
