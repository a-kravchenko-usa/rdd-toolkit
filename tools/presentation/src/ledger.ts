// The ledger `presentation-releases/ledger.jsonl` (Story v3/004, FR-031, plan §1.5): one JSON object per line,
// append-only, with a fixed key order. Earlier lines never change.
import { existsSync, readFileSync } from "node:fs";
import type { ManifestArtifact, ReleaseKind } from "./manifest.js";
import type { StudioBuild } from "./provenance.js";

export interface ProducedLine {
  release: string;
  status: "produced";
  kind: ReleaseKind;
  baseline: boolean;
  /** `tag` is the release identity when the Toolkit's release tag existed at production, otherwise null. */
  source: { commit: string; tag: string | null };
  described: { revision: string; label: string };
  productRelease: string;
  methodologyVersion: string;
  contracts: Record<string, number>;
  artifacts: ManifestArtifact[];
  /** Story v3/005 (FR-051, plan §6.2): present exactly when the release holds the presentation artifact, after `artifacts`. */
  studioBuiltFrom?: { package: string; integrity: string };
  /** The provenance step's evidence: the page's digests and the package modules it is built from. With `studioBuiltFrom` only. */
  studioBuild?: StudioBuild;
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

/** The page's digests in their fixed order; the first-picture script's only where the line holds it, so that the lines written without it keep their bytes. */
const pageOf = (page: StudioBuild["page"]): StudioBuild["page"] => ({
  "index.html": page["index.html"],
  ...(page["assets/first-paint.js"] === undefined ? {} : { "assets/first-paint.js": page["assets/first-paint.js"] }),
  "assets/studio.js": page["assets/studio.js"],
  "assets/studio.css": page["assets/studio.css"],
});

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
    // Optional keys are written only when present, so that every line written before them re-serializes byte for byte.
    ...(line.studioBuiltFrom === undefined ? {} : { studioBuiltFrom: { package: line.studioBuiltFrom.package, integrity: line.studioBuiltFrom.integrity } }),
    ...(line.studioBuild === undefined
      ? {}
      : { studioBuild: { page: pageOf(line.studioBuild.page), inputs: line.studioBuild.inputs, inputsDigest: line.studioBuild.inputsDigest } }),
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
