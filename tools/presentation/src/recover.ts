// `recover` (Story v3/004, plan §1.7, correction 1): resolves what an interrupted `produce` left, from the observed
// state alone, idempotently. It never creates the staging directory; it claims an existing one exclusively.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkReleases } from "./check.js";
import { releaseNumber, releaseVersion } from "./identity.js";
import { readLedger, serialize } from "./ledger.js";
import { layoutOf } from "./paths.js";

export type RecoverMode = { mode: "none" } | { mode: "complete" } | { mode: "abandon"; reason: string };

export interface RecoverOptions {
  root: string;
  mode: RecoverMode;
  /** Whether a process is alive on this host; replaced only by tests. */
  isAlive?: (pid: number) => boolean;
}

export type RecoverOutcome =
  | "nothing-to-recover"
  | "removed-staging"
  | "completed"
  | "cleaned-up-committed"
  | "abandoned";

export class RecoverRefusal extends Error {
  constructor(readonly report: string[]) {
    super(`recover refused:\n  ${report.join("\n  ")}`);
  }
}

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** Appends one line to the ledger through a rename, the same commit point `produce` uses. */
function appendLine(ledgerFile: string, scratch: string, text: string): void {
  const current = existsSync(ledgerFile) ? readFileSync(ledgerFile) : Buffer.alloc(0);
  const next = path.join(scratch, "ledger.next");
  writeFileSync(next, Buffer.concat([current, Buffer.from(`${text}\n`)]));
  renameSync(next, ledgerFile);
}

function placedMatches(directory: string, files: Record<string, string>): string[] {
  const present = readdirSync(directory).sort();
  const expected = Object.keys(files).sort();
  if (JSON.stringify(present) !== JSON.stringify(expected)) return [`the placed directory holds ${JSON.stringify(present)}, not the pending ${JSON.stringify(expected)}`];
  return expected.filter((file) => sha256(readFileSync(path.join(directory, file))) !== files[file]).map((file) => `the placed ${file} differs from the pending entry`);
}

export function recover(options: RecoverOptions): RecoverOutcome {
  const layout = layoutOf(options.root);
  const isAlive = options.isAlive ?? alive;
  const mode = options.mode;

  if (!existsSync(layout.staging)) {
    // No production in progress: a consistent root, or a release directory whose staging was deleted by hand.
    const ledger = readLedger(layout.ledger);
    const known = new Set(ledger.lines.map((line) => line.release));
    const orphans = readdirSync(layout.releases).filter((entry) => (releaseVersion(entry) !== null || releaseNumber(entry) !== null) && !known.has(entry));
    if (orphans.length > 0) {
      if (mode.mode !== "abandon") throw new RecoverRefusal([`release directories without a ledger line and without a pending entry: ${orphans.join(", ")}`, "they cannot be completed; --abandon --reason <text> records them as abandoned and removes them"]);
      for (const orphan of orphans.sort()) {
        appendLineVia(layout.ledger, JSON.stringify({ release: orphan, status: "abandoned", reason: mode.reason }));
        rmSync(path.join(layout.releases, orphan), { recursive: true, force: true });
      }
      return "abandoned";
    }
    const problems = checkReleases(layout.releases);
    if (problems.length > 0) throw new RecoverRefusal(["the releases root is inconsistent; the Product Owner decides", ...problems]);
    return "nothing-to-recover";
  }

  // Claim the staging directory exclusively, unless its owner is alive or another recover holds it.
  const claim = path.join(layout.staging, "recover.claim");
  const ownerFile = path.join(layout.staging, "owner.json");
  const owner = existsSync(ownerFile) ? (JSON.parse(readFileSync(ownerFile, "utf8")) as { pid: number; host: string; command: string; started: string }) : null;
  if (owner && owner.host === os.hostname() && owner.pid !== undefined && isAlive(owner.pid)) {
    throw new RecoverRefusal([`busy: ${owner.command} (process ${owner.pid}, started ${owner.started}) is still running`]);
  }
  try {
    writeFileSync(claim, `${JSON.stringify({ pid: process.pid, host: os.hostname(), started: new Date().toISOString() })}\n`, { flag: "wx" });
  } catch {
    throw new RecoverRefusal(["busy: another recover holds the staging directory"]);
  }
  const release = (report: string[]): never => {
    rmSync(claim, { force: true });
    throw new RecoverRefusal(report);
  };

  const pendingFile = path.join(layout.staging, "pending.json");
  if (!existsSync(pendingFile)) {
    rmSync(layout.staging, { recursive: true, force: true });
    return "removed-staging";
  }
  const pending = JSON.parse(readFileSync(pendingFile, "utf8")) as { line: string; files: Record<string, string> };
  const line = JSON.parse(pending.line) as { release: string };
  const placed = path.join(layout.releases, line.release);
  if (!existsSync(placed)) {
    rmSync(layout.staging, { recursive: true, force: true });
    return "removed-staging";
  }
  const ledger = readLedger(layout.ledger);
  const forRelease = ledger.lines.filter((candidate) => candidate.release === line.release);
  const last = ledger.lines.at(-1);
  if (forRelease.length === 0) {
    if (mode.mode === "none") return release([`${line.release} is placed but has no ledger line: choose --complete (verify and append the pending line) or --abandon --reason <text>`]);
    if (mode.mode === "complete") {
      const mismatch = placedMatches(placed, pending.files);
      if (mismatch.length > 0) return release(mismatch);
      appendLine(layout.ledger, layout.staging, pending.line);
      rmSync(layout.staging, { recursive: true, force: true });
      return "completed";
    }
    appendLine(layout.ledger, layout.staging, JSON.stringify({ release: line.release, status: "abandoned", reason: mode.reason }));
    rmSync(placed, { recursive: true, force: true });
    rmSync(layout.staging, { recursive: true, force: true });
    return "abandoned";
  }
  if (forRelease.length === 1 && last && serialize(last) === pending.line) {
    if (mode.mode === "abandon") return release([`${line.release} is committed in the ledger and cannot be abandoned`]);
    const mismatch = placedMatches(placed, pending.files);
    if (mismatch.length > 0) return release(mismatch);
    rmSync(layout.staging, { recursive: true, force: true });
    return "cleaned-up-committed";
  }
  return release([`the ledger's line for ${line.release} differs from the pending entry, or the state is otherwise inconsistent; nothing was changed and the Product Owner decides`]);
}

/** Appends a line when no staging directory exists, through a temporary file beside the ledger and a rename. */
function appendLineVia(ledgerFile: string, text: string): void {
  const directory = path.dirname(ledgerFile);
  const temporary = path.join(directory, `.ledger.next-${process.pid}`);
  const current = existsSync(ledgerFile) ? readFileSync(ledgerFile) : Buffer.alloc(0);
  writeFileSync(temporary, Buffer.concat([current, Buffer.from(`${text}\n`)]));
  renameSync(temporary, ledgerFile);
}
