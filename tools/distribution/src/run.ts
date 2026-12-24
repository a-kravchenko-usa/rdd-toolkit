import { readFileSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { defaultContractDirectory, loadContract } from "./contract.js";
import { ToolFailure, UsageFailure } from "./errors.js";
import { BundleRefusal, sanitizeRawDirectory, writeBundle } from "./bundle.js";
import { checkConsistency, loadEvidence } from "./evidence.js";
import { recordStatementFingerprint, runGate } from "./gate.js";
import { buildKindOf } from "./identity.js";
import { KIND_LABELS } from "./package-json.js";
import { sha256OfBytes, packageRelative } from "./inventory.js";
import { readArchive } from "./tar.js";
import { runPack } from "./pack.js";
import { recordSafeguard, safeguardProbe } from "./safeguard.js";
import { recordBrowserCheck, recordNotRun } from "./records.js";
import { verifyStudioTarball } from "./studio-run.js";
import { buildReference, saveReference, verifyLinuxRuns, verifyNodeRuns } from "./verify-runs.js";
import { repositorySource } from "./source.js";
import { allEnvironments, parseEnvironment } from "./linux-environments.js";
import { verifyTarball } from "./verify.js";
import type { VerifyReport } from "./verify.js";

export interface Io {
  stdout(text: string): void;
  stderr(text: string): void;
}

const NAME = "distribution-tools";

export const USAGE = `${NAME}: development commands for the Toolkit's distribution tarball

Usage:
  node tools/distribution/dist/cli.js <command> [options]

Commands:
  pack [--publication] --out <dir>  Build the candidate, verify it in a staging area of its own, and publish it.
  verify <tarball> --sha256 <hex>   Verify a tarball against the contract. Read-only; nothing is extracted.
  gate <name> --evidence <dir> [--artifact-sha256 <hex>] -- <command...>
                                    Run one gate command directly (no shell) and record its observed exit status.
  fingerprint-statement --evidence <dir>
                                    Record the SHA-256 of contract/PLATFORMS.md before the final pack.
  consistency --tarball <file> --sha256 <hex> --evidence <dir>
                                    Check the statement inside the tarball against the evidence bound to its SHA-256.
  safeguard-probe --tarball <file> --sha256 <hex> [--evidence <dir>]
                                    Check the publication safeguard of a test build: the static check, the inspection of npm's
                                    refusal and, only inside an effective OS-level network block, the refusal probe. Never runs a
                                    publish command.
  reference --out <file>            Run every case with the repository build and save the reference bundle.
  verify-node --tarball <file> --sha256 <hex> --evidence <dir> --node <version>=<path> ...
                                    Run the whole installed-package matrix under each Node (a sandbox-exec block when its control holds).
  verify-linux --tarball <file> --sha256 <hex> --evidence <dir> --reference <file> --environment <distribution>:<arch>:<node> ...   (e.g. debian-12:arm64:22.12.0; --all-environments runs the twelve of the plan)
                                    Run it in isolated containers with no network, as a non-root user.
  verify-studio --tarball <file> --sha256 <hex> --evidence <dir>
                                    Install the tarball offline and run Studio from it, inside a network block that permits loopback only.
  record-not-run --sha256 <hex> --evidence <dir> --kind <node|linux> [--node <version>] --reason <text>
                                    Record that a run was not made for this candidate (a Node run names its version), with its reason.
  record-browser --sha256 <hex> --evidence <dir> --browser <name> --version <v> --os-version <v> --arch <a> --result <passed|failed> --items <file>
                                    Record one by-hand check of Studio's page in one browser (never an automated one). --items is a JSON file of the
                                    outcome of every by-hand item (BH-01 to BH-11): "passed", "failed" or "not-checked". An overall "passed" is refused
                                    unless every item passed.
  save-bundle --raw <dir> --out <dir>
                                    Write the sanitized, tracked evidence bundle (evidence/<sha256>/).

Options for pack:
  --publication                     Make a publication build. Without it, pack makes a test build: its package.json has
                                    "private": true, so npm refuses to publish it, and CHANGELOG.md is not looked at. It installs
                                    from its file as before. A publication build first checks CHANGELOG.md for the Toolkit version
                                    and stops, building nothing, when its section is not finished; it has no such mark, and after
                                    a verified publication it prints the version's section of the changelog as the last output.
                                    The final checks run on the publication build itself, and that same file is published.
  --out <dir>                       Required. An existing, writable directory. It is never created, and nothing in it is
                                    ever overwritten, truncated, renamed or deleted: if rdd-toolkit-<version>.tgz exists
                                    there, the run refuses and changes nothing.
  --staging-root <dir>              Where the run's staging area is created (default: the temporary directory). It must be
                                    on the same filesystem as --out, or the run refuses (publication is one hard link).
  The staged file is verified before it is published; the publication is one atomic, non-replacing step; afterwards the run
  re-reads the published path and says honestly whether it is still the verified file. It prints the path, name, version,
  size, file count, SHA-256 and kind of the artifact. Exit 0: published and verified. Exit 1: a refusal, a failure, or a
  published file that changed afterwards. Exit 2: usage error. Exit 130, 143 or 129: SIGINT, SIGTERM or SIGHUP before
  publication (nothing published, the run's staging area removed). A signal after publication does not change the outcome.
  Limits you should know: after SIGKILL, a power loss or a crash the run cannot clean up, so its staging area may remain;
  it is named rdd-toolkit-pack-<date>-<pid>-<random>, is never reused or removed by a later run, and is safe to delete by
  hand. A kill between the link and the report can leave a published file without a report: it has no reported digest
  and must not be used as a candidate. The run detects a change to the published file only at its final check; after that
  nothing is guaranteed, so every later use must verify the SHA-256 (verify --sha256 does).

Options for verify:
  --sha256 <hex>                    Required. The SHA-256 the tarball must have (a different digest fails first).
  --repository <dir>                Use this directory as the repository (default: this repository).
  --statement-fingerprint <hex>     Also require package/PLATFORMS.md to have this SHA-256.

verify runs, in order: digest, strict archive reader, archive safety, inventory, exclusions and
policies, bounded pattern scan, package identity and metadata, bundled methodology, module-graph
closure. A step that
fails ends the verification; the later steps are reported as not run. It names the kind of the file: test build or
publication build.
The pattern scan detects only the patterns listed in the contract; it does not prove the absence of
any other secret or personal datum.

Exit codes: 0 verified, 1 rejected, 2 usage or operational error.
`;

const PACK_OPTIONS = { out: { type: "string" }, publication: { type: "boolean" }, "staging-root": { type: "string" }, help: { type: "boolean", short: "h" } } as const;

const OPTIONS = {
  sha256: { type: "string" },
  repository: { type: "string" },
  "statement-fingerprint": { type: "string" },
  help: { type: "boolean", short: "h" },
} as const;

/** The repository this tool lives in: `tools/distribution/dist` is three levels below it. */
function locateRepository(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
}

function isHex64(value: string): boolean {
  return /^[0-9a-f]{64}$/.test(value);
}

export function formatReport(report: VerifyReport, label: string): string {
  const lines = [`verify: ${label}`, `  sha256 ${report.sha256}, ${String(report.size)} bytes, ${String(report.entryCount)} entries`];
  for (const step of report.steps) {
    lines.push(`  ${step.status === "passed" ? "passed" : "FAILED"}  ${step.title}`);
    for (const note of step.notes) lines.push(`          note: ${note}`);
    for (const finding of step.findings) {
      lines.push(`          - ${finding.code}${finding.path === undefined ? "" : ` ${finding.path}`}: ${finding.message}`);
    }
  }
  for (const id of report.notRun) lines.push(`  not run  ${id}`);
  if (report.kind !== undefined) lines.push(`  kind ${KIND_LABELS[report.kind]}`);
  lines.push(report.ok ? "verified: every check passed" : "REJECTED: the tarball does not satisfy the contract");
  return `${lines.join("\n")}\n`;
}

async function verifyCommand(argv: string[], io: Io): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true });
  } catch (error) {
    throw new UsageFailure((error as Error).message);
  }
  if (parsed.values.help) {
    io.stdout(USAGE);
    return 0;
  }
  if (parsed.positionals.length !== 1) throw new UsageFailure("verify needs exactly one tarball path");
  const expected = parsed.values.sha256;
  if (expected === undefined) throw new UsageFailure("verify requires --sha256 <hex>");
  if (!isHex64(expected)) throw new UsageFailure("--sha256 must be 64 lowercase hexadecimal characters");
  const fingerprint = parsed.values["statement-fingerprint"];
  if (fingerprint !== undefined && !isHex64(fingerprint)) throw new UsageFailure("--statement-fingerprint must be 64 lowercase hexadecimal characters");
  const tarballPath = parsed.positionals[0] as string;
  let tarball: Buffer;
  try {
    tarball = readFileSync(tarballPath);
  } catch {
    throw new ToolFailure(`the tarball cannot be read: ${path.basename(tarballPath)}`);
  }
  const root = path.resolve(parsed.values.repository ?? locateRepository());
  const report = verifyTarball({
    tarball,
    expectedSha256: expected,
    contract: loadContract(),
    source: repositorySource(root),
    scanContext: scanContextFor(root),
    ...(fingerprint === undefined ? {} : { statementFingerprint: fingerprint }),
  });
  io.stdout(formatReport(report, path.basename(tarballPath)));
  return report.ok ? 0 : 1;
}

function scanContextFor(root: string) {
  return { repositoryRoot: root, repositoryRealPath: realpathSync(root), homeDirectory: os.homedir(), userName: os.userInfo().username };
}

async function packCommand(argv: string[], io: Io): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options: PACK_OPTIONS, allowPositionals: true, strict: true });
  } catch (error) {
    throw new UsageFailure((error as Error).message);
  }
  if (parsed.values.help) {
    io.stdout(USAGE);
    return 0;
  }
  if (parsed.positionals.length > 0) throw new UsageFailure("pack takes no positional argument");
  const out = parsed.values.out;
  if (out === undefined) throw new UsageFailure("pack requires --out <dir>");
  const root = locateRepository();
  return runPack({
    repository: root,
    contract: loadContract(),
    contractDirectory: defaultContractDirectory(),
    out: path.resolve(out),
    ...(parsed.values.publication === true ? { kind: "publication" as const } : {}),
    ...(parsed.values["staging-root"] === undefined ? {} : { stagingRoot: path.resolve(parsed.values["staging-root"]) }),
    scanContext: scanContextFor(root),
    stdout: (text) => io.stdout(text),
    stderr: (text) => io.stderr(text),
  });
}

function evidenceOption(argv: string[]): { value: string; rest: string[] } {
  const index = argv.indexOf("--evidence");
  const value = argv[index + 1];
  if (index === -1 || value === undefined) throw new UsageFailure("--evidence <dir> is required");
  return { value: path.resolve(value), rest: [...argv.slice(0, index), ...argv.slice(index + 2)] };
}

function gateCommand(argv: string[], io: Io): number {
  const dashes = argv.indexOf("--");
  if (dashes === -1) throw new UsageFailure("gate needs `--` before the command to run");
  const before = argv.slice(0, dashes);
  const command = argv.slice(dashes + 1);
  const { value: evidence, rest } = evidenceOption(before);
  const sha = rest.indexOf("--artifact-sha256");
  const digest = sha === -1 ? undefined : rest[sha + 1];
  const name = rest.filter((_part, i) => sha === -1 || (i !== sha && i !== sha + 1))[0];
  if (name === undefined) throw new UsageFailure("gate needs a gate name");
  const record = runGate({ gate: name, evidenceDirectory: evidence, argv: command, cwd: locateRepository(), ...(digest === undefined ? {} : { artifactSha256: digest }) });
  io.stdout(`gate ${record.gate}: ${record.observed ? `exit status ${String(record.exitStatus)}${record.signal === null ? "" : ` (signal ${record.signal})`}` : "no exit status observed"}; ${record.passed ? "passed" : "not passed"}\n`);
  return record.passed ? 0 : 1;
}

function fingerprintCommand(argv: string[], io: Io): number {
  const { value: evidence } = evidenceOption(argv);
  const digest = recordStatementFingerprint(evidence, path.join(defaultContractDirectory(), "PLATFORMS.md"));
  io.stdout(`statement fingerprint ${digest}\n`);
  return 0;
}

function buildKindOfArchive(entries: ReturnType<typeof readArchive>): ReturnType<typeof buildKindOf> {
  const manifest = entries.find((entry) => packageRelative(entry.path) === "package.json");
  if (manifest === undefined) return undefined;
  try {
    return buildKindOf(JSON.parse(manifest.content.toString("utf8")) as unknown);
  } catch {
    return undefined;
  }
}

function consistencyCommand(argv: string[], io: Io): number {
  const parsed = parseArgs({ args: argv, options: { tarball: { type: "string" }, sha256: { type: "string" }, evidence: { type: "string" } }, strict: true });
  const { tarball, sha256, evidence } = parsed.values;
  if (tarball === undefined || sha256 === undefined || evidence === undefined || !isHex64(sha256)) throw new UsageFailure("consistency needs --tarball, --sha256 (64 hex) and --evidence");
  const bytes = readFileSync(tarball);
  const actual = sha256OfBytes(bytes);
  if (actual !== sha256) {
    io.stdout(`consistency: digest-mismatch: expected ${sha256}, actual ${actual}\n`);
    return 1;
  }
  const entries = readArchive(bytes);
  // The final checks belong to the file that is published, so a test build is refused before any evidence is looked at.
  if (buildKindOfArchive(entries) === "test") {
    io.stdout("consistency: test-build: the tarball is a test build, which npm refuses to publish; run the final checks on a publication build (pack --publication)\n");
    return 1;
  }
  const statement = entries.find((entry) => packageRelative(entry.path) === "PLATFORMS.md");
  if (statement === undefined) {
    io.stdout("consistency: statement-missing: the tarball has no PLATFORMS.md\n");
    return 1;
  }
  const findings = checkConsistency({ statementText: statement.content.toString("utf8"), tarballSha256: sha256, evidence: loadEvidence(path.resolve(evidence)), disclosures: loadContract().disclosures });
  for (const finding of findings) io.stdout(`consistency: ${finding.code}${finding.path === undefined ? "" : ` ${finding.path}`}: ${finding.message}\n`);
  io.stdout(findings.length === 0 ? "consistency: the statement is supported by the evidence bound to this artifact\n" : "consistency: FAILED\n");
  return findings.length === 0 ? 0 : 1;
}

function bundleCommand(argv: string[], io: Io): number {
  const parsed = parseArgs({ args: argv, options: { raw: { type: "string" }, out: { type: "string" } }, strict: true });
  if (parsed.values.raw === undefined || parsed.values.out === undefined) throw new UsageFailure("save-bundle needs --raw and --out");
  const root = locateRepository();
  const substitutions = { repositoryRoot: root, repositoryRealPath: realpathSync(root), homeDirectory: os.homedir(), userName: os.userInfo().username };
  const raw = path.resolve(parsed.values.raw);
  const artifact = JSON.parse(readFileSync(path.join(raw, "artifact.json"), "utf8")) as { sha256: string; name: string; size: number };
  const sanitized = sanitizeRawDirectory(raw, substitutions);
  try {
    writeBundle({ destination: path.resolve(parsed.values.out), artifact, files: sanitized.files, counts: sanitized.counts, rawDigests: sanitized.rawDigests, patterns: loadContract().scan, substitutions });
  } catch (error) {
    if (error instanceof BundleRefusal) {
      io.stdout(`save-bundle: ${error.code}: ${error.message}; nothing was written\n`);
      return 1;
    }
    throw error;
  }
  io.stdout(`save-bundle: ${String(sanitized.files.length)} files written; substitutions ${JSON.stringify(sanitized.counts)}\n`);
  return 0;
}

async function safeguardCommand(argv: string[], io: Io): Promise<number> {
  const parsed = parseArgs({ args: argv, options: { tarball: { type: "string" }, sha256: { type: "string" }, evidence: { type: "string" } }, strict: true });
  const { tarball, sha256, evidence } = parsed.values;
  if (tarball === undefined || sha256 === undefined || !isHex64(sha256)) throw new UsageFailure("safeguard-probe needs --tarball and --sha256 (64 hex)");
  const bytes = readFileSync(tarball);
  if (sha256OfBytes(bytes) !== sha256) {
    io.stdout("safeguard-probe: digest-mismatch\n");
    return 1;
  }
  const result = await safeguardProbe(bytes, path.resolve(tarball));
  io.stdout(`static check (a): ${result.static.ok ? "passed" : "FAILED"}: ${result.static.detail}\n`);
  io.stdout(`inspection (c): ${result.inspection.ok ? "passed" : "FAILED"}: ${result.inspection.detail} (npm ${result.npm.version}, libnpmpublish ${result.npm.libnpmpublishVersion ?? "?"})\n`);
  io.stdout(`isolation: ${result.isolation.mechanism} ${result.isolation.effective ? "effective (E4 with its positive control)" : "NOT effective"}\n`);
  for (const step of result.isolation.steps) io.stdout(`  ${step.passed ? "ok" : "FAILED"}  ${step.name}: ${step.detail}\n`);
  io.stdout(`probe: ${result.probe === undefined ? "not executed" : result.probe.passed ? "passed" : "FAILED"}${result.probe === undefined ? "" : `: ${result.probe.reason}`}\n`);
  for (const line of result.statements) io.stdout(`${line}\n`);
  io.stdout(`safeguard: ${result.passed ? "passed" : "FAILED"} (${result.evidence} evidence)\n`);
  if (evidence !== undefined) recordSafeguard(path.resolve(evidence), sha256, result);
  return result.passed ? 0 : 1;
}

function repeated(argv: string[], name: string): string[] {
  const found: string[] = [];
  argv.forEach((part, index) => {
    if (part === name && argv[index + 1] !== undefined) found.push(argv[index + 1] as string);
  });
  return found;
}
function single(argv: string[], name: string): string {
  const value = repeated(argv, name)[0];
  if (value === undefined) throw new UsageFailure(`${name} is required`);
  return value;
}
function pairs(values: string[]): Record<string, string> {
  return Object.fromEntries(values.map((value) => {
    const cut = value.indexOf("=");
    if (cut < 1) throw new UsageFailure(`expected <version>=<value>, got "${value}"`);
    return [value.slice(0, cut), value.slice(cut + 1)] as const;
  }));
}

async function referenceCommand(argv: string[], io: Io): Promise<number> {
  const out = path.resolve(single(argv, "--out"));
  const bundle = buildReference(path.join(locateRepository(), "apps", "cli", "bin", "rdd.js"), path.join(path.dirname(out), `reference-work-${String(process.pid)}`));
  saveReference(out, bundle);
  io.stdout(`reference: ${String(Object.keys(bundle).length)} cases saved\n`);
  return 0;
}

function summarize(records: { kind: string; node: string; result: string; outcome?: string; counts?: unknown }[], io: Io): number {
  for (const record of records) io.stdout(`${record.kind} ${record.node}: ${record.result}${record.outcome === undefined ? "" : `; ${record.outcome}`}${record.counts === undefined ? "" : ` ${JSON.stringify(record.counts)}`}\n`);
  return records.every((record) => record.result === "passed") ? 0 : 1;
}

async function verifyNodeCommand(argv: string[], io: Io): Promise<number> {
  const tarball = path.resolve(single(argv, "--tarball"));
  const sha = single(argv, "--sha256");
  const nodes = pairs(repeated(argv, "--node"));
  const records = await verifyNodeRuns({ tarballPath: tarball, sha256: sha, nodes, repositoryScript: path.join(locateRepository(), "apps", "cli", "bin", "rdd.js"), evidenceDirectory: path.resolve(single(argv, "--evidence")), artifactSha256: sha });
  return summarize(records, io);
}

async function verifyLinuxCommand(argv: string[], io: Io): Promise<number> {
  const tarball = path.resolve(single(argv, "--tarball"));
  const sha = single(argv, "--sha256");
  const reference = JSON.parse(readFileSync(path.resolve(single(argv, "--reference")), "utf8")) as Parameters<typeof verifyLinuxRuns>[0]["reference"];
  const environments = argv.includes("--all-environments") ? allEnvironments() : repeated(argv, "--environment").map((text) => parseEnvironment(text));
  if (environments.length === 0) throw new UsageFailure("verify-linux needs --environment <distribution>:<arch>:<node> (one or more) or --all-environments");
  const records = verifyLinuxRuns({ tarballPath: tarball, sha256: sha, environments, reference, evidenceDirectory: path.resolve(single(argv, "--evidence")), artifactSha256: sha });
  return summarize(records, io);
}

async function verifyStudioCommand(argv: string[], io: Io): Promise<number> {
  const sha = single(argv, "--sha256");
  const record = await verifyStudioTarball({ tarballPath: path.resolve(single(argv, "--tarball")), sha256: sha, evidenceDirectory: path.resolve(single(argv, "--evidence")) });
  const checks = (record["checks"] ?? []) as Array<{ id: string; passed: boolean; detail: string }>;
  for (const check of checks) io.stdout(`${check.passed ? "passed" : "FAILED"} ${check.id}: ${check.detail}\n`);
  io.stdout(`studio ${record.node}: ${record.result}\n`);
  return record.result === "passed" ? 0 : 1;
}

function recordNotRunCommand(argv: string[], io: Io): number {
  const kind = single(argv, "--kind");
  if (kind !== "node" && kind !== "linux") throw new UsageFailure('--kind must be "node" or "linux"');
  const node = argv.includes("--node") ? single(argv, "--node") : undefined;
  if (kind === "node" && node === undefined) throw new UsageFailure("--node <version> is required with --kind node");
  const record = recordNotRun({ evidenceDirectory: path.resolve(single(argv, "--evidence")), artifactSha256: single(argv, "--sha256"), kind, reason: single(argv, "--reason"), ...(node === undefined ? {} : { node }) });
  io.stdout(`${record.kind}${node === undefined ? "" : ` ${node}`}: not run (${record.reason ?? ""})\n`);
  return 0;
}

function recordBrowserCommand(argv: string[], io: Io): number {
  const result = single(argv, "--result");
  if (result !== "passed" && result !== "failed") throw new UsageFailure('--result must be "passed" or "failed"');
  const itemsFile = path.resolve(single(argv, "--items"));
  let items: unknown;
  try {
    items = JSON.parse(readFileSync(itemsFile, "utf8")) as unknown;
  } catch {
    throw new UsageFailure("--items must name a readable JSON file of by-hand item outcomes");
  }
  try {
    const record = recordBrowserCheck({ evidenceDirectory: path.resolve(single(argv, "--evidence")), artifactSha256: single(argv, "--sha256"), browser: single(argv, "--browser"), browserVersion: single(argv, "--version"), osVersion: single(argv, "--os-version"), arch: single(argv, "--arch"), result, items });
    io.stdout(`browser ${record.browser ?? ""} ${record.browserVersion ?? ""}: ${record.result}\n`);
    return 0;
  } catch (error) {
    throw new ToolFailure(error instanceof Error ? error.message : "the by-hand record was refused");
  }
}

/** Runs the command line. Returns the exit code; never throws for a usage or operational problem. */
export async function run(argv: string[], io: Io): Promise<number> {
  const [command, ...rest] = argv;
  try {
    if (command === undefined || command === "--help" || command === "-h" || command === "help") {
      io.stdout(USAGE);
      return command === undefined ? 2 : 0;
    }
    if (command === "verify") return await verifyCommand(rest, io);
    if (command === "pack") return await packCommand(rest, io);
    if (command === "gate") return gateCommand(rest, io);
    if (command === "reference") return await referenceCommand(rest, io);
    if (command === "verify-node") return await verifyNodeCommand(rest, io);
    if (command === "verify-linux") return await verifyLinuxCommand(rest, io);
    if (command === "verify-studio") return await verifyStudioCommand(rest, io);
    if (command === "record-not-run") return recordNotRunCommand(rest, io);
    if (command === "record-browser") return recordBrowserCommand(rest, io);
    if (command === "safeguard-probe") return await safeguardCommand(rest, io);
    if (command === "fingerprint-statement") return fingerprintCommand(rest, io);
    if (command === "consistency") return consistencyCommand(rest, io);
    if (command === "save-bundle") return bundleCommand(rest, io);
    throw new UsageFailure(`unknown command "${command}"`);
  } catch (error) {
    if (error instanceof UsageFailure) {
      io.stderr(`${NAME}: error: ${error.message}\nRun with --help for usage.\n`);
      return 2;
    }
    if (error instanceof ToolFailure) {
      io.stderr(`${NAME}: error: ${error.message}\n`);
      return 2;
    }
    throw error;
  }
}
