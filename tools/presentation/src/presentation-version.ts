// The version rule and carry-forward of the presentation artifact (Story v3/005, Slice 8; FR-048, plan-contracts §6).
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { BuildRefusal, sriOf } from "./build.js";
import { tarballFiles } from "./builder.js";
import { readLedger, type ProducedLine } from "./ledger.js";
import type { ArtifactIdentity, ManifestArtifact } from "./manifest.js";
import { PRESENTATION_PACKAGE } from "./paths.js";
import type { VersionDecision } from "./version.js";

export interface PresentationDigests {
  /** Over `dist/**`, `CONTRACTS.md`, `THIRD-PARTY-NOTICES.md` and the dependency fields of `package.json`: a change is a minor version. */
  content: string;
  /** Over everything else except `rdd-artifact.json`, with `package.json`'s version and dependency fields removed: a change is a patch. */
  packaging: string;
}

export interface PresentationState {
  contracts: Record<string, number>;
  digests: PresentationDigests;
}

const DEPENDENCY_FIELDS = ["dependencies", "optionalDependencies", "peerDependencies"] as const;
const CONTENT_FILES = new Set(["CONTRACTS.md", "THIRD-PARTY-NOTICES.md"]);
const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** Digests of a presentation package's files, keyed by their path inside the package. Neither the version nor the identity file takes part. */
export function presentationDigestsOf(files: ReadonlyMap<string, Buffer>): PresentationDigests {
  const content = createHash("sha256");
  const packaging = createHash("sha256");
  for (const file of [...files.keys()].sort()) {
    if (file === "rdd-artifact.json") continue;
    let bytes = files.get(file)!;
    if (file === "package.json") {
      const pkg = JSON.parse(bytes.toString("utf8")) as Record<string, unknown>;
      const dependencies = Object.fromEntries(DEPENDENCY_FIELDS.filter((field) => pkg[field] !== undefined).map((field) => [field, pkg[field]]));
      content.update(`package.json#dependencies\0${sha256(Buffer.from(JSON.stringify(dependencies)))}\0`);
      for (const field of [...DEPENDENCY_FIELDS, "version"]) delete pkg[field];
      bytes = Buffer.from(JSON.stringify(pkg));
    }
    const target = file.startsWith("dist/") || CONTENT_FILES.has(file) ? content : packaging;
    target.update(`${file}\0${sha256(bytes)}\0`);
  }
  return { content: content.digest("hex"), packaging: packaging.digest("hex") };
}

/** The contracts and digests of a presentation package's files, its identity file included. */
export function presentationStateOf(files: ReadonlyMap<string, Buffer>): PresentationState {
  const identity = JSON.parse(files.get("rdd-artifact.json")!.toString("utf8")) as ArtifactIdentity;
  return { contracts: identity.contracts, digests: presentationDigestsOf(files) };
}

export type PresentationDecision = { action: "produce"; version: string } | { action: "carry" };

/**
 * What follows the latest produced presentation artifact for a fresh build: the next version, or that the previous artifact is carried
 * forward. The first artifact is 1.0.0. A contract whose major changed, or that is gone, gives the next major; otherwise a change of
 * content gives the next minor and a change of packaging alone the next patch.
 */
export function decidePresentationVersion(previous: ({ version: string } & PresentationState) | null, current: PresentationState): PresentationDecision {
  if (previous === null) return { action: "produce", version: "1.0.0" };
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(previous.version);
  if (!match) throw new BuildRefusal([`the previous presentation artifact has the version ${previous.version}, which is not MAJOR.MINOR.PATCH`]);
  const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number];
  if (Object.entries(previous.contracts).some(([name, was]) => current.contracts[name] !== was)) return { action: "produce", version: `${major + 1}.0.0` };
  if (previous.digests.content !== current.digests.content || Object.keys(current.contracts).some((name) => previous.contracts[name] === undefined)) return { action: "produce", version: `${major}.${minor + 1}.0` };
  if (previous.digests.packaging !== current.digests.packaging) return { action: "produce", version: `${major}.${minor}.${patch + 1}` };
  return { action: "carry" };
}

/** Checks a requested version for a new presentation artifact against {@link decidePresentationVersion}. */
export function checkPresentationVersion(requested: string, previous: ({ version: string } & PresentationState) | null, current: PresentationState): VersionDecision {
  if (!/^(\d+)\.(\d+)\.(\d+)$/.test(requested)) return { ok: false, problem: `the version ${requested} is not MAJOR.MINOR.PATCH` };
  const decision = decidePresentationVersion(previous, current);
  if (decision.action === "carry") return { ok: false, problem: `nothing differs from ${previous!.version}: carry that artifact forward instead of producing a new one`, carryForward: true };
  if (requested === decision.version) return { ok: true };
  return { ok: false, problem: previous === null ? `the first presentation artifact is ${decision.version}, not ${requested}` : `the version after ${previous.version} for this change is ${decision.version}, not ${requested}` };
}

export interface LatestPresentation extends PresentationState {
  /** The release the bytes were read from. */
  release: string;
  version: string;
  artifact: ManifestArtifact;
  bytes: Buffer;
}

/**
 * The latest produced presentation artifact of a releases root, with its bytes as they would be carried forward, or `null` when none
 * was produced. The bytes are returned only when they still have the integrity the ledger records.
 */
export function latestPresentation(releases: string): LatestPresentation | null {
  const ledger = readLedger(path.join(releases, "ledger.jsonl"));
  if (ledger.problems.length > 0) throw new BuildRefusal(ledger.problems);
  for (const line of [...ledger.lines].reverse()) {
    if (line.status !== "produced") continue;
    const artifact = (line as ProducedLine).artifacts.find((candidate) => candidate.kind === "presentation" && candidate.package === PRESENTATION_PACKAGE);
    if (!artifact) continue;
    const file = path.join(releases, line.release, artifact.file);
    if (!existsSync(file)) throw new BuildRefusal([`${line.release}/${artifact.file} does not exist`]);
    const bytes = readFileSync(file);
    if (sriOf(bytes) !== artifact.integrity) throw new BuildRefusal([`${line.release}/${artifact.file} differs from its ledger integrity; it cannot be carried forward`]);
    return { release: line.release, version: artifact.version, artifact, bytes, ...presentationStateOf(tarballFiles(bytes)) };
  }
  return null;
}
