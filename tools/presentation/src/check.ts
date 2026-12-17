// `check`: the consistency of a releases root (Story v3/004, plan §1.8). Read-only; also runs on a copied directory.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { BuildRefusal, sriOf } from "./build.js";
import { contractTable } from "./builders/presentation-checks.js";
import { gitText, showFile } from "./git.js";
import { readLedger, type LedgerLine, type ProducedLine, serialize } from "./ledger.js";
import { type ArtifactIdentity, type Manifest, manifestProblems } from "./manifest.js";
import { RELEASES } from "./paths.js";
import { packageProblems } from "./safety.js";
import { readTarball } from "./tar.js";

const KNOWN = new Set(["MANIFEST.md", "ledger.jsonl"]);
/**
 * Operating-system metadata that Git ignores (`.gitignore`) and that a file manager may write into the root when it
 * displays it, as `tools/methodology` also ignores. Only the root tolerates it: a release directory must hold exactly
 * its manifest and tarballs, because a consumer adopts that directory as it is.
 */
const ROOT_METADATA = new Set([".DS_Store"]);

/** The identity file inside a tarball, or null. */
export function identityOf(tarball: Buffer): ArtifactIdentity | null {
  const entry = readTarball(tarball).find((candidate) => candidate.path === "package/rdd-artifact.json");
  return entry ? (JSON.parse(entry.data.toString("utf8")) as ArtifactIdentity) : null;
}

/** The manifest a produced ledger line implies, field for field. */
export function manifestOf(line: ProducedLine, approvalDate: string | null): Manifest {
  return {
    manifestVersion: 1,
    release: line.release,
    kind: line.kind,
    publicPresentationApproval: line.kind === "public-presentation" ? { by: "Toolkit Product Owner", date: approvalDate ?? "", record: line.approvals.publicPresentation ?? "" } : null,
    productRelease: line.productRelease,
    source: { commit: line.source.commit, tag: line.source.tag, clean: true },
    methodologyVersion: line.methodologyVersion,
    contracts: line.contracts,
    artifacts: line.artifacts,
    ...(line.studioBuiltFrom === undefined ? {} : { studioBuiltFrom: { package: line.studioBuiltFrom.package, integrity: line.studioBuiltFrom.integrity } }),
  };
}

/** Problems of an ordered release's presentation artifact and its provenance record (Story v3/005, Slice 9; FR-051, FR-053). */
export function presentationLineProblems(line: ProducedLine, tarballs: ReadonlyMap<string, Buffer>): string[] {
  const problems: string[] = [];
  const name = line.release;
  const presentation = line.artifacts.find((artifact) => artifact.kind === "presentation");
  if (!presentation) {
    if (line.studioBuiltFrom !== undefined || line.studioBuild !== undefined) problems.push(`${name}: records what Studio is built from, and holds no presentation artifact`);
    return problems;
  }
  if (line.studioBuiltFrom === undefined || line.studioBuild === undefined) problems.push(`${name}: holds a presentation artifact without the provenance record studioBuiltFrom and studioBuild`);
  else if (line.studioBuiltFrom.package !== presentation.package || line.studioBuiltFrom.integrity !== presentation.integrity) problems.push(`${name}: studioBuiltFrom ${JSON.stringify(line.studioBuiltFrom)} is not the presentation artifact ${presentation.package} ${presentation.integrity}`);
  const bytes = tarballs.get(presentation.file);
  if (bytes) problems.push(...incompleteEntries(bytes).map((entry) => `${name}/${presentation.file}: ${entry} is not yet provided; an ordered release holds only a complete presentation artifact (FR-053)`));
  return problems;
}

/** The entries a presentation tarball's contract document marks "Not yet provided", or that are missing from it. */
export function incompleteEntries(tarball: Buffer): string[] {
  const contracts = readTarball(tarball).find((entry) => entry.type === "file" && entry.path === "package/CONTRACTS.md");
  if (!contracts) return ["CONTRACTS.md"];
  try {
    return contractTable(contracts.data.toString("utf8"))
      .filter((row) => !row.provided)
      .map((row) => row.entry);
  } catch (error) {
    return error instanceof BuildRefusal ? error.problems : [String(error)];
  }
}

/** Problems of one release directory against its ledger line. */
export function releaseProblems(directory: string, line: ProducedLine): string[] {
  const problems: string[] = [];
  const name = line.release;
  const present = readdirSync(directory).sort();
  const expected = ["manifest.json", ...line.artifacts.map((artifact) => artifact.file)].sort();
  if (JSON.stringify(present) !== JSON.stringify(expected)) problems.push(`${name}: holds ${JSON.stringify(present)}; expected exactly ${JSON.stringify(expected)}`);
  if (!existsSync(path.join(directory, "manifest.json"))) return problems;
  let manifest: unknown;
  try {
    manifest = JSON.parse(readFileSync(path.join(directory, "manifest.json"), "utf8"));
  } catch {
    return [...problems, `${name}/manifest.json: not JSON`];
  }
  const identities = new Map<string, ArtifactIdentity>();
  const tarballs = new Map<string, Buffer>();
  for (const artifact of line.artifacts) {
    const file = path.join(directory, artifact.file);
    if (!existsSync(file)) continue;
    const bytes = readFileSync(file);
    tarballs.set(artifact.file, bytes);
    const integrity = sriOf(bytes);
    if (integrity !== artifact.integrity) problems.push(`${name}/${artifact.file}: integrity ${integrity} differs from the ledger's ${artifact.integrity}`);
    try {
      const entries = readTarball(bytes);
      problems.push(...packageProblems(`${name}/${artifact.file}`, entries, { name: artifact.package, version: artifact.version, kind: artifact.kind }));
      const identity = identityOf(bytes);
      if (identity) identities.set(artifact.file, identity);
    } catch (error) {
      problems.push(`${name}/${artifact.file}: unreadable archive (${error instanceof Error ? error.message : String(error)})`);
    }
  }
  problems.push(...manifestProblems(manifest, identities).map((problem) => `${name}/manifest.json: ${problem}`));
  problems.push(...presentationLineProblems(line, tarballs));
  const m = manifest as Manifest;
  const approvalDate = m?.publicPresentationApproval?.date ?? null;
  if (JSON.stringify(m) !== JSON.stringify(manifestOf(line, approvalDate))) problems.push(`${name}/manifest.json: differs from its ledger line`);
  return problems;
}

export interface CheckOptions {
  /** The repository whose committed state the root is compared with; omitted for a copied directory. */
  repository?: string;
}

/** Every inconsistency of a releases root; empty when it is consistent. */
export function checkReleases(releases: string, options: CheckOptions = {}): string[] {
  const problems: string[] = [];
  if (!existsSync(releases)) return [`${releases}: no releases root`];
  const ledger = readLedger(path.join(releases, "ledger.jsonl"));
  problems.push(...ledger.problems);
  const lines = ledger.lines;
  lines.forEach((line, index) => {
    if (line.release !== `presentation-${index + 1}`) problems.push(`ledger.jsonl line ${index + 1}: ${line.release} breaks the contiguous sequence (expected presentation-${index + 1})`);
  });
  const produced = new Map<string, ProducedLine>();
  for (const line of lines) {
    if (line.status === "produced") {
      if (produced.has(line.release)) problems.push(`ledger.jsonl: ${line.release} has more than one produced line`);
      produced.set(line.release, line);
    }
  }
  const lineOf = new Map<string, LedgerLine>(lines.map((line) => [line.release, line]));
  for (const entry of readdirSync(releases).sort()) {
    if (KNOWN.has(entry) || ROOT_METADATA.has(entry)) continue;
    const full = path.join(releases, entry);
    const line = lineOf.get(entry);
    if (!statSync(full).isDirectory()) problems.push(`${entry}: a stray file in the releases root`);
    else if (!line) problems.push(`${entry}: a release directory without a ledger line`);
    else if (line.status === "abandoned") problems.push(`${entry}: an abandoned identity with a directory`);
  }
  for (const [release, line] of produced) {
    const directory = path.join(releases, release);
    if (!existsSync(directory)) problems.push(`${release}: a produced ledger line without its directory`);
    else problems.push(...releaseProblems(directory, line));
  }
  const byVersion = new Map<string, string>();
  const baselines = new Set([...produced.values()].filter((line) => line.baseline).map((line) => line.release));
  for (const line of produced.values()) {
    if (line.baseline && line.kind !== "internal") problems.push(`${line.release}: the migration baseline is permanently internal`);
    for (const artifact of line.artifacts) {
      const key = `${artifact.package}@${artifact.version}`;
      const seen = byVersion.get(key);
      if (seen !== undefined && seen !== artifact.integrity) problems.push(`${line.release}: ${key} has different bytes from an earlier release`);
      byVersion.set(key, artifact.integrity);
      if (line.kind === "public-presentation" && baselines.has(artifact.producedBy.release)) problems.push(`${line.release}: carries the baseline artifact ${artifact.file} into a public-presentation release`);
    }
  }
  if (options.repository) problems.push(...committedProblems(options.repository, releases, ledger.bytes));
  return problems;
}

/** The working root against `HEAD`: the ledger only grows, and committed release files are unchanged. */
function committedProblems(repository: string, releases: string, ledgerBytes: Buffer): string[] {
  const problems: string[] = [];
  const committedLedger = showFile(repository, "HEAD", `${RELEASES}/ledger.jsonl`);
  if (committedLedger && !ledgerBytes.subarray(0, committedLedger.length).equals(committedLedger)) problems.push("ledger.jsonl: does not begin with the committed ledger (an earlier line changed)");
  const tracked = gitText(repository, ["ls-tree", "-r", "--name-only", "HEAD", `${RELEASES}/`]).split("\n").filter(Boolean);
  for (const file of tracked) {
    const relative = file.slice(RELEASES.length + 1);
    if (relative === "ledger.jsonl" || relative === "MANIFEST.md") continue;
    const working = path.join(releases, relative);
    if (!existsSync(working) || !readFileSync(working).equals(showFile(repository, "HEAD", file)!)) problems.push(`${relative}: differs from the committed release file`);
  }
  return problems;
}

export const lineText = serialize;
