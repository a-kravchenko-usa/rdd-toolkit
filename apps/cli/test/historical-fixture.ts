import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Loading and authenticating the historical test projects (Story 009, slice 1, plan section 4.8).
 *
 * A historical project is a byte-exact capture of what an earlier Toolkit build installed. It is
 * stored under tests/fixtures/historical/<name>/ in inert form (each file as <path>.resource, a
 * leading dot of a segment as an underscore) so that no agent working in this repository discovers
 * it, with fixture.json listing the directories and files. Every use authenticates the project
 * first; nothing here assumes it is genuine.
 *
 * This module locates the fixtures and reads only them.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const up = (directory: string, times: number): string => (times === 0 ? directory : up(path.dirname(directory), times - 1));

/** The directory that holds the historical projects. */
export const HISTORICAL_ROOT = path.join(up(here, 3), "tests", "fixtures", "historical");

/** The distributed methodology's version ledger (the independent source of the `2.0.0` identity). */
const LEDGER_PATH = path.join(up(here, 3), "packages", "methodology", "version-ledger.json");

export const WITH_INTEGRATION = "methodology-2.0.0-claude-code-project";
export const WITHOUT_INTEGRATION = "methodology-2.0.0-project";
/** The methodology 2.1.0 project captured with the unchanged Toolkit before the 2.2.0 freeze (Story v2/006, slice 5, plan section 4.3 step 1). */
export const WITH_INTEGRATION_2_1_0 = "methodology-2.1.0-claude-code-project";

/** The resource-set identity of methodology 2.0.0, recorded in the ledger and pinned here (plan E-6, section 4.8). */
export const IDENTITY_2_0_0 = "95b0d7290ce41cc82877d054d3af2f9347ef968d2ab58751ea67c25b3f1e2d46";

/** The resource-set identity of methodology 2.1.0, recorded in the ledger and pinned here (Story v2/006, slice 5). */
export const IDENTITY_2_1_0 = "6b9aa108941feb3f51e38a75a76db63262362f8d53e2875e6a5e9077a99d3598";

const PINNED_IDENTITIES: Readonly<Record<string, string>> = { "2.0.0": IDENTITY_2_0_0, "2.1.0": IDENTITY_2_1_0 };

export interface HistoricalFile {
  /** The path the file has in the project (`/`-separated). */
  readonly path: string;
  readonly bytes: Buffer;
}

export interface HistoricalProject {
  readonly name: string;
  readonly directories: readonly string[];
  readonly files: readonly HistoricalFile[];
}

interface ManifestResource {
  path: string;
  kind: string;
  size: number;
  sha256: string;
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** The inert stored name of a project path: a leading dot of each segment becomes `_`, and `.resource` is appended. */
export function storedName(projectPath: string): string {
  const segments = projectPath.split("/").map((segment) => (segment.startsWith(".") ? `_${segment.slice(1)}` : segment));
  segments[segments.length - 1] = `${segments[segments.length - 1] ?? ""}.resource`;
  return segments.join("/");
}

function storedFilesUnder(directory: string, prefix = ""): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory)) {
    const relative = prefix === "" ? entry : `${prefix}/${entry}`;
    if (statSync(path.join(directory, entry)).isDirectory()) found.push(...storedFilesUnder(path.join(directory, entry), relative));
    else found.push(relative);
  }
  return found.sort();
}

/** Reads a stored historical project. Throws when the stored files and fixture.json disagree. */
export function loadHistoricalProject(name: string): HistoricalProject {
  const directory = path.join(HISTORICAL_ROOT, name);
  const listing = JSON.parse(readFileSync(path.join(directory, "fixture.json"), "utf8")) as { directories: string[]; files: string[] };
  const files = listing.files.map((projectPath) => ({ path: projectPath, bytes: readFileSync(path.join(directory, ...storedName(projectPath).split("/"))) }));
  const expectedStored = [...listing.files.map(storedName), "fixture.json"].sort();
  const actualStored = storedFilesUnder(directory);
  if (JSON.stringify(expectedStored) !== JSON.stringify(actualStored)) {
    throw new Error(`${name}: the stored files differ from fixture.json`);
  }
  return { name, directories: listing.directories, files };
}

/** Writes the project into an existing or new directory, with default permissions. */
export function materializeHistoricalProject(project: HistoricalProject, target: string): void {
  mkdirSync(target, { recursive: true });
  for (const directory of project.directories) mkdirSync(path.join(target, ...directory.split("/")), { recursive: true });
  for (const file of project.files) {
    const destination = path.join(target, ...file.path.split("/"));
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, file.bytes);
  }
}

/** The documented resource-set identity: sorted `path NUL kind NUL sha256 LF` lines after a fixed header. */
export function identityOf(entries: ReadonlyArray<{ path: string; kind: string; sha256: string }>): string {
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const text = sorted.reduce((accumulated, e) => `${accumulated}${e.path}\0${e.kind}\0${e.sha256}\n`, "rdd-methodology-identity-v1\n");
  return sha256(Buffer.from(text, "utf8"));
}

export function ledgerIdentity(version: string): string | undefined {
  const ledger = JSON.parse(readFileSync(LEDGER_PATH, "utf8")) as { versions: { version: string; identity: string }[] };
  return ledger.versions.find((entry) => entry.version === version)?.identity;
}

export interface Expectation {
  /** The methodology version the manifest must record; `2.0.0` when absent (the earlier captures). */
  readonly methodologyVersion?: "2.0.0" | "2.1.0";
  /** The integration ids the manifest must record, in order. */
  readonly integrations: readonly string[];
  /** The exact content the project's pointer file must have (when it has an integration). */
  readonly pointer?: string;
}

/**
 * Why the project is not the genuine capture it claims to be; an empty list means it is.
 * Checks the manifest's identity, every recorded file's size and SHA-256, the absence of any
 * unrecorded file, the resource-set identity against the ledger (when an integration is present),
 * and the pointer bytes.
 */
export function authenticate(project: HistoricalProject, expectation: Expectation): string[] {
  const problems: string[] = [];
  const byPath = new Map(project.files.map((file) => [file.path, file.bytes]));
  const manifestBytes = byPath.get(".rdd/manifest.json");
  if (manifestBytes === undefined) return ["no .rdd/manifest.json"];
  let manifest: { formatVersion: number; methodologyVersion: string; toolkitVersion: string; integrations: { id: string; resources: ManifestResource[] }[]; resources: ManifestResource[] };
  try {
    manifest = JSON.parse(manifestBytes.toString("utf8"));
  } catch {
    return ["the manifest is not JSON"];
  }
  if (manifest.formatVersion !== 1) problems.push(`format version ${String(manifest.formatVersion)}`);
  const version = expectation.methodologyVersion ?? "2.0.0";
  const pinned = PINNED_IDENTITIES[version] ?? "";
  if (manifest.methodologyVersion !== version) problems.push(`methodology version ${String(manifest.methodologyVersion)}`);
  if (manifest.toolkitVersion !== "0.0.0") problems.push(`toolkit version ${String(manifest.toolkitVersion)}`);
  const ids = manifest.integrations.map((integration) => integration.id);
  if (JSON.stringify(ids) !== JSON.stringify(expectation.integrations)) problems.push(`integrations ${JSON.stringify(ids)}`);

  const recorded: ManifestResource[] = [...manifest.resources, ...manifest.integrations.flatMap((integration) => integration.resources)];
  for (const resource of recorded) {
    const bytes = byPath.get(resource.path);
    if (bytes === undefined) problems.push(`${resource.path} is recorded but absent`);
    else if (bytes.length !== resource.size) problems.push(`${resource.path} has size ${bytes.length}, recorded ${resource.size}`);
    else if (sha256(bytes) !== resource.sha256) problems.push(`${resource.path} differs from its recorded SHA-256`);
  }
  const recordedPaths = new Set(recorded.map((resource) => resource.path));
  for (const file of project.files) {
    if (file.path !== ".rdd/manifest.json" && !recordedPaths.has(file.path)) problems.push(`${file.path} is not recorded`);
  }

  if (expectation.integrations.length > 0) {
    const methodology = [...manifest.resources, ...manifest.integrations.flatMap((integration) => integration.resources.filter((resource) => resource.kind === "skill"))];
    const identity = identityOf(methodology);
    if (identity !== pinned) problems.push(`resource-set identity ${identity}`);
    if (ledgerIdentity(version) !== pinned) problems.push(`the ledger no longer records the pinned ${version} identity`);
    const pointer = byPath.get("CLAUDE.md");
    if (pointer === undefined || pointer.toString("latin1") !== expectation.pointer) problems.push("the pointer file is not the expected previous pointer");
  } else if (manifest.resources.length !== 4) {
    problems.push(`${manifest.resources.length} core resources`);
  }
  return problems;
}

/** True when the directory holds an inert historical project (used by guards). */
export function isStored(name: string): boolean {
  return existsSync(path.join(HISTORICAL_ROOT, name, "fixture.json"));
}
