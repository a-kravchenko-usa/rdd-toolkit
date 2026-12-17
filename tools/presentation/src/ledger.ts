// The ledger `presentation-releases/ledger.jsonl` (Story v3/004, FR-031, plan §1.5): one JSON object per line,
// append-only, with a fixed key order. Earlier lines never change.
import { existsSync, readFileSync } from "node:fs";
import type { ManifestArtifact, ReleaseKind } from "./manifest.js";

export interface ProducedLine {
  release: string;
  status: "produced";
  kind: ReleaseKind;
  baseline: boolean;
  source: { commit: string; tag: string };
  described: { revision: string; label: string };
  productRelease: string;
  methodologyVersion: string;
  contracts: Record<string, number>;
  artifacts: ManifestArtifact[];
  build: { typescript: string; node: string; npm: string };
  approvals: { internal: string; publicPresentation: string | null };
  currencyAssessment: string | null;
  prePublicationVerification: string | null;
  freezeStart: string | null;
  drift: string[];
}

export interface AbandonedLine {
  release: string;
  status: "abandoned";
  reason: string;
}

export type LedgerLine = ProducedLine | AbandonedLine;

/** The line in its fixed key order, as written to the ledger (without the newline). */
export function serialize(line: LedgerLine): string {
  if (line.status === "abandoned") return JSON.stringify({ release: line.release, status: line.status, reason: line.reason });
  const ordered: ProducedLine = {
    release: line.release,
    status: line.status,
    kind: line.kind,
    baseline: line.baseline,
    source: { commit: line.source.commit, tag: line.source.tag },
    described: { revision: line.described.revision, label: line.described.label },
    productRelease: line.productRelease,
    methodologyVersion: line.methodologyVersion,
    contracts: line.contracts,
    artifacts: line.artifacts.map((a) => ({ kind: a.kind, package: a.package, version: a.version, file: a.file, integrity: a.integrity, producedBy: { release: a.producedBy.release, commit: a.producedBy.commit } })),
    build: { typescript: line.build.typescript, node: line.build.node, npm: line.build.npm },
    approvals: { internal: line.approvals.internal, publicPresentation: line.approvals.publicPresentation },
    currencyAssessment: line.currencyAssessment,
    prePublicationVerification: line.prePublicationVerification,
    freezeStart: line.freezeStart,
    drift: line.drift,
  };
  return JSON.stringify(ordered);
}

export interface LedgerRead {
  bytes: Buffer;
  lines: LedgerLine[];
  problems: string[];
}

/** Reads and checks the ledger's form: every line parses, has a known status, and is written in the fixed order. */
export function readLedger(file: string): LedgerRead {
  const bytes = existsSync(file) ? readFileSync(file) : Buffer.alloc(0);
  const problems: string[] = [];
  const lines: LedgerLine[] = [];
  const text = bytes.toString("utf8");
  if (text !== "" && !text.endsWith("\n")) problems.push("ledger.jsonl: the last line has no newline (an interrupted write)");
  text
    .split("\n")
    .filter((line) => line !== "")
    .forEach((raw, index) => {
      let line: LedgerLine;
      try {
        line = JSON.parse(raw) as LedgerLine;
      } catch {
        problems.push(`ledger.jsonl line ${index + 1}: not JSON`);
        return;
      }
      if (line.status !== "produced" && line.status !== "abandoned") problems.push(`ledger.jsonl line ${index + 1}: unknown status ${JSON.stringify((line as { status?: unknown }).status)}`);
      else if (serialize(line) !== raw) problems.push(`ledger.jsonl line ${index + 1}: not in the fixed form (fields, order or extra fields)`);
      lines.push(line);
    });
  return { bytes, lines, problems };
}
