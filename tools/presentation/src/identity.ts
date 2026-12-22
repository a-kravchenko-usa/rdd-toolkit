// Release identities and the described product release (Story v3/004, FR-025, FR-026, plan §1.5).
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { selectRecordContractSet } from "@rdd-toolkit/methodology";
import { commitOf, showFile } from "./git.js";
import { repositoryRoot } from "./root.js";

/** An ordered release is named by the Toolkit version it is produced from, as the Toolkit's release tag would be: `v3.0.0`. */
export const RELEASE_IDENTITY = /^v((?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*))$/;
/** The numbered identities used before releases took the Toolkit version. Historical: read and checked, never produced again. */
const NUMBERED_IDENTITY = /^presentation-([1-9][0-9]*)$/;
/** The Toolkit version's single declaration. */
export const TOOLKIT_MANIFEST = "apps/cli/package.json";

/** The Toolkit version an ordered release identity names, or null for anything else (a leading zero, a pre-release suffix, a numbered identity). */
export const releaseVersion = (identity: string): string | null => RELEASE_IDENTITY.exec(identity)?.[1] ?? null;

/** The number of a historical identity `presentation-<n>`, or null for anything else (a leading zero, a suffix, `presentation-0`). */
export function releaseNumber(identity: string): number | null {
  const match = NUMBERED_IDENTITY.exec(identity);
  return match ? Number(match[1]) : null;
}

/** The Toolkit version declared at a revision, or null when it cannot be read there. */
export function toolkitVersionAt(root: string, revision: string): string | null {
  try {
    const version = (JSON.parse(showFile(root, revision, TOOLKIT_MANIFEST)?.toString("utf8") ?? "") as { version?: unknown }).version;
    return typeof version === "string" ? version : null;
  } catch {
    return null;
  }
}

/** Landing's comparator for release identities. */
export const landingCompare = (a: string, b: string): number => a.localeCompare(b, "en", { numeric: true });

/**
 * Problems of the ledger's identities in order: the historical `presentation-<n>` come first, contiguous from 1; every later identity is a
 * Toolkit version greater than the one before it.
 */
export function sequenceProblems(identities: readonly string[]): string[] {
  const problems: string[] = [];
  identities.forEach((identity, index) => {
    const at = `ledger.jsonl line ${index + 1}: ${identity}`;
    const previous = identities[index - 1];
    if (releaseNumber(identity) !== null) {
      if (identity !== `presentation-${index + 1}`) problems.push(`${at} breaks the contiguous sequence of numbered identities (expected presentation-${index + 1})`);
      else if (previous !== undefined && releaseNumber(previous) === null) problems.push(`${at} is a numbered identity after ${previous}`);
    } else if (releaseVersion(identity) === null) problems.push(`${at} is not a release identity`);
    else if (previous !== undefined && landingCompare(previous, identity) >= 0) problems.push(`${at} is not later than ${previous}`);
  });
  return problems;
}

/** A local integration artifact's identity, in its own namespace. */
export const localIdentity = (now: Date): string => `local-${now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}`;

type VersionHubReader = (text: string, set: unknown) => { status: { kind: string; value?: string } };

/**
 * Core's version-hub reader. Core exports its project reader, not this document reader, and this Story changes nothing
 * under packages/; development tooling therefore loads the repository's built module directly.
 */
async function versionHubReader(): Promise<VersionHubReader> {
  const module = (await import(pathToFileURL(path.join(repositoryRoot, "packages/core/dist/records/documents.js")).href)) as { readVersionHub: VersionHubReader };
  return module.readVersionHub;
}

export type Described = { ok: true; revision: string; label: string; productRelease: string } | { ok: false; problem: string };

/**
 * Checks `--describes` and `--label` against the recorded facts at that revision (FR-026): the label is `vN` when the
 * version hub `knowledge/ongoing/vN/vN.md` reads `Released` there, and `vN-development` when it reads `In Development`.
 * `vN` is the Knowledge version's name, with or without further numbers (`v3`, `v2.1`, `v3.0`).
 */
export async function describe(root: string, revision: string, label: string): Promise<Described> {
  const commit = commitOf(root, revision);
  if (!commit) return { ok: false, problem: `--describes ${revision} names no commit` };
  const match = /^(v[1-9][0-9]*(?:\.(?:0|[1-9][0-9]*))*)(-development)?$/.exec(label);
  if (!match) return { ok: false, problem: `--label ${label} is not vN or vN-development` };
  const version = match[1]!;
  const hubPath = `knowledge/ongoing/${version}/${version}.md`;
  const hub = showFile(root, commit, hubPath);
  if (!hub) return { ok: false, problem: `the version hub ${hubPath} does not exist at ${commit}` };
  const manifest = showFile(root, commit, "packages/methodology/manifest.json");
  let methodologyVersion: string;
  try {
    methodologyVersion = (JSON.parse(manifest?.toString("utf8") ?? "") as { methodologyVersion: string }).methodologyVersion;
  } catch {
    return { ok: false, problem: `the methodology version at ${commit} is unreadable, so the version hub cannot be read` };
  }
  let status: { kind: string; value?: string };
  try {
    status = (await versionHubReader())(hub.toString("utf8"), selectRecordContractSet(methodologyVersion)).status;
  } catch (error) {
    return { ok: false, problem: `the version hub ${hubPath} at ${commit} is unreadable: ${error instanceof Error ? error.message : String(error)}` };
  }
  if (status.kind !== "value") return { ok: false, problem: `the status of ${hubPath} at ${commit} is unreadable (${status.kind})` };
  const expected = status.value === "Released" ? version : status.value === "In Development" ? `${version}-development` : null;
  if (expected === null) return { ok: false, problem: `${hubPath} at ${commit} reads "${status.value}", neither Released nor In Development` };
  if (label !== expected) return { ok: false, problem: `--label ${label} does not hold at ${commit}: ${hubPath} reads "${status.value}", so the label is ${expected}` };
  return { ok: true, revision: commit, label, productRelease: `${label}@${commit}` };
}

export const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
