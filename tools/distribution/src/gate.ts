import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { UsageFailure } from "./errors.js";
import { isCombinedCommand } from "./evidence.js";
import type { GateRecord } from "./evidence.js";
import { platformEvidence } from "./harness/platform.js";
import { sha256OfBytes } from "./inventory.js";

/** The mandatory gates, each its own command with its own record (plan §4.9). */
export const GATES = ["build", "lint", "typecheck", "statement-fingerprint", "pack", "npm-test", "multi-node", "linux", "studio", "safeguard", "consistency"] as const;

function information(command: string, args: string[], cwd: string): string | undefined {
  const result = spawnSync(command, args, { cwd, encoding: "utf8", timeout: 20_000 });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

export interface GateInput {
  readonly gate: string;
  readonly evidenceDirectory: string;
  readonly argv: readonly string[];
  readonly cwd: string;
  readonly artifactSha256?: string;
}

/** The next sequence number in an evidence directory. */
export function nextSequence(evidenceDirectory: string): number {
  const folder = path.join(evidenceDirectory, "records");
  return existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".json")).length + 1 : 1;
}

/**
 * Runs one gate command directly (no shell, no pipeline), reads its exit status and signal from
 * that process, and writes its record and its complete output (plan §4.9). It refuses to run a
 * command that stands for several, and it never records a pass without an observed status.
 */
export function runGate(input: GateInput): GateRecord {
  if (!(GATES as readonly string[]).includes(input.gate)) throw new UsageFailure(`unknown gate "${input.gate}"`);
  if (input.argv.length === 0) throw new UsageFailure("a gate needs a command");
  if (isCombinedCommand(input.argv)) throw new UsageFailure("a gate command may not be a shell, a chain, a pipeline or the convenience script: each gate is its own command with its own status");
  const sequence = nextSequence(input.evidenceDirectory);
  const environment = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.startsWith("RDD_DISTRIBUTION_")).map(([name, value]) => [name, value]));
  const label = `${String(sequence).padStart(2, "0")}-${input.gate}`;
  for (const folder of ["records", "logs"]) mkdirSync(path.join(input.evidenceDirectory, folder), { recursive: true });
  const startedAt = new Date().toISOString();
  const result = spawnSync(input.argv[0] as string, input.argv.slice(1), { cwd: input.cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const endedAt = new Date().toISOString();
  const stdoutFile = `logs/${label}.stdout.txt`;
  const stderrFile = `logs/${label}.stderr.txt`;
  writeFileSync(path.join(input.evidenceDirectory, stdoutFile), result.stdout ?? "");
  writeFileSync(path.join(input.evidenceDirectory, stderrFile), result.stderr ?? "");
  const observed = result.error === undefined && (result.status !== null || result.signal !== null);
  // The pack gate's artifact is the one its own output reports (the printed SHA-256), read from that process.
  const printed = input.gate === "pack" ? /^sha256 ([0-9a-f]{64})$/m.exec(result.stdout ?? "")?.[1] : undefined;
  const artifact = input.artifactSha256 ?? printed;
  const head = information("git", ["rev-parse", "HEAD"], input.cwd);
  const state = information("git", ["status", "--porcelain"], input.cwd);
  const record: GateRecord = {
    sequence,
    gate: input.gate,
    argv: input.argv,
    exitStatus: result.status,
    signal: result.signal,
    observed,
    passed: observed && result.status === 0,
    startedAt,
    endedAt,
    ...(artifact === undefined ? {} : { artifactSha256: artifact }),
    ...(Object.keys(environment).length === 0 ? {} : { environment }),
    platform: platformEvidence(process.execPath, "npm"),
    stdoutFile,
    stderrFile,
    ...(head === undefined ? {} : { head }),
    ...(state === undefined ? {} : { treeState: state === "" ? "clean" : `${String(state.split("\n").length)} changed paths` }),
  };
  writeFileSync(path.join(input.evidenceDirectory, "records", `${label}.json`), `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

/** Records the SHA-256 of the statement file before the final pack (C-3). Makes no commit. */
export function recordStatementFingerprint(evidenceDirectory: string, statementFile: string): string {
  const digest = sha256OfBytes(readFileSync(statementFile));
  mkdirSync(evidenceDirectory, { recursive: true });
  writeFileSync(path.join(evidenceDirectory, "statement-fingerprint.json"), `${JSON.stringify({ file: "contract/PLATFORMS.md", sha256: digest }, null, 2)}\n`);
  return digest;
}
