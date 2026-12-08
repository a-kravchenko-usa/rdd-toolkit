import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The authenticated historical projects (Story 009, plan section 4.8): byte-exact captures of what the
// unchanged Toolkit build installed with methodology 2.0.0, stored in inert form (each file as
// `<path>.resource`, a leading dot of a segment as an underscore). The harness reads them as data. This
// module imports only Node built-ins, so the folder can be copied alone into a container together with
// the stored projects, which are streamed in next to it.

const here = path.dirname(fileURLToPath(import.meta.url));

/** The resource-set identity that the version ledger records for methodology 2.0.0 (Story 002 and Story 009 anchors). */
export const IDENTITY_2_0_0 = "95b0d7290ce41cc82877d054d3af2f9347ef968d2ab58751ea67c25b3f1e2d46";

/** Where the stored projects are: next to the copied harness (a container's stage), or in the repository's `tests/fixtures`. */
export function historicalRoot(): string {
  const candidates = [path.join(here, "..", "historical"), path.join(here, "..", "..", "..", "..", "tests", "fixtures", "historical")];
  for (const candidate of candidates) if (existsSync(path.join(candidate, "methodology-2.0.0-claude-code-project", "fixture.json"))) return candidate;
  throw new Error("the stored historical projects were not found");
}

export interface HistoricalProject {
  readonly directories: readonly string[];
  readonly files: ReadonlyArray<{ readonly path: string; readonly bytes: Buffer }>;
}

function storedName(projectPath: string): string[] {
  const segments = projectPath.split("/").map((segment) => (segment.startsWith(".") ? `_${segment.slice(1)}` : segment));
  segments[segments.length - 1] = `${segments[segments.length - 1] ?? ""}.resource`;
  return segments;
}

export function loadHistorical(name: string, root: string = historicalRoot()): HistoricalProject {
  const directory = path.join(root, name);
  const listing = JSON.parse(readFileSync(path.join(directory, "fixture.json"), "utf8")) as { directories: string[]; files: string[] };
  return { directories: listing.directories, files: listing.files.map((projectPath) => ({ path: projectPath, bytes: readFileSync(path.join(directory, ...storedName(projectPath))) })) };
}

const sha = (bytes: Uint8Array | string): string => createHash("sha256").update(bytes).digest("hex");

interface Recorded {
  path: string;
  kind: string;
  size: number;
  sha256: string;
}

/** Why the project is not the genuine capture of a Toolkit 0.0.0 build with methodology 2.0.0; an empty list means it is. */
export function authenticateHistorical(project: HistoricalProject, integrations: readonly string[]): string[] {
  const problems: string[] = [];
  const byPath = new Map(project.files.map((file) => [file.path, file.bytes]));
  const text = byPath.get(".rdd/manifest.json");
  if (text === undefined) return ["no manifest"];
  const manifest = JSON.parse(text.toString("utf8")) as { methodologyVersion: string; toolkitVersion: string; integrations: Array<{ id: string; resources: Recorded[] }>; resources: Recorded[] };
  if (manifest.methodologyVersion !== "2.0.0" || manifest.toolkitVersion !== "0.0.0") problems.push("not a 0.0.0 Toolkit capture of methodology 2.0.0");
  if (JSON.stringify(manifest.integrations.map((integration) => integration.id)) !== JSON.stringify(integrations)) problems.push("the integrations differ");
  const recorded = [...manifest.resources, ...manifest.integrations.flatMap((integration) => integration.resources)];
  for (const resource of recorded) {
    const bytes = byPath.get(resource.path);
    if (bytes === undefined || bytes.length !== resource.size || sha(bytes) !== resource.sha256) problems.push(`${resource.path} does not match its record`);
  }
  if (project.files.some((file) => file.path !== ".rdd/manifest.json" && !recorded.some((resource) => resource.path === file.path))) problems.push("an unrecorded file");
  if (integrations.length > 0) {
    const methodology = [...manifest.resources, ...manifest.integrations.flatMap((integration) => integration.resources.filter((resource) => resource.kind === "skill"))].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    const identity = sha(methodology.reduce((accumulated, entry) => `${accumulated}${entry.path}\0${entry.kind}\0${entry.sha256}\n`, "rdd-methodology-identity-v1\n"));
    if (identity !== IDENTITY_2_0_0) problems.push("the resource-set identity is not that of methodology 2.0.0");
    if (byPath.get("CLAUDE.md")?.toString("latin1") !== "@AGENTS.md\n") problems.push("the pointer is not the previous 11-byte pointer");
  }
  return problems;
}

/** Authenticates the stored project and writes it into `target`; throws when it is not the genuine capture. */
export function materializeHistorical(name: string, integrations: readonly string[], target: string): void {
  const project = loadHistorical(name);
  const problems = authenticateHistorical(project, integrations);
  if (problems.length > 0) throw new Error(`the historical project ${name} is not authentic: ${problems.join("; ")}`);
  for (const directory of project.directories) mkdirSync(path.join(target, ...directory.split("/")), { recursive: true });
  for (const file of project.files) {
    const destination = path.join(target, ...file.path.split("/"));
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, file.bytes);
  }
}
