import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LOOPBACK_SANDBOX_PROFILE } from "./isolation.js";
import { claim, launch } from "./document-run.js";
import type { Launched, Session } from "./document-run.js";
import type { StudioCheck, StudioChecksInput } from "./studio-run.js";

// The verification of Studio's records from an installed package (Story v2/012, slice 5; FR-007, AC-005; SC-001 steps 2 and 3, SC-005 step 3; `Q-007`).
//
// The synthetic project built here is the shared project of slices 6 to 9. It is initialized by the INSTALLED `rdd init --agent claude-code` (so it declares the bundled
// methodology, never a manifest edited by hand), and then holds two versions, three Stories at different stages, a task list with checked and unchecked parent slices and both
// registries. The values Studio must deliver are written here, by this module, from the same model that wrote the files: no product code reads them. The record contract is read
// as DEVELOPMENT_METHODOLOGY.md writes it ("Machine-Readable Record Contracts"); nothing here decides what a record means beyond the forms it writes.

type Reason = "missing" | "unreadable" | "invalid" | "ambiguous";
type Term = string | { no: Reason };
type DateFact = string | null | { no: Reason };
type RegistryFact = { open: number } | { no: Reason };

export interface VersionFact {
  path: string;
  status: Term;
  released: DateFact;
  issues: RegistryFact;
  blockers: RegistryFact;
}

export interface StoryFact {
  path: string;
  stages: Term[];
  slices: boolean[] | { no: Reason };
}

/** What Studio must deliver for the project: the `records` message the check expects. */
export interface ExpectedRecords {
  development: boolean;
  versions: VersionFact[];
  stories: StoryFact[];
}

export const STAGE_NAMES = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"] as const;

export interface RecordsChecksInput extends StudioChecksInput {
  /** `project` is an EMPTY directory: the installed `rdd init` initializes it and the synthetic records are written into it. */
  /** A seam of the CHECK, never of the product: alters the values the check expects before it compares them (a deliberately wrong value must fail the check). */
  readonly alterExpected?: (expected: ExpectedRecords) => void;
}

const environmentOf = (input: StudioChecksInput, extra: readonly string[] = []): NodeJS.ProcessEnv => ({
  HOME: input.home,
  PATH: [...extra, path.dirname(input.node ?? process.execPath), "/usr/bin", "/bin"].join(path.delimiter),
});

interface RegistryRow {
  id: string;
  summary: string;
  status: string;
}

const registryText = (rows: readonly RegistryRow[]): string => ["# Registry", "", "| ID | Summary | Status | Evidence |", "|---|---|---|---|", ...rows.map((row) => `| ${row.id} | ${row.summary} | ${row.status} | none |`), ""].join("\n");

const openCount = (rows: readonly RegistryRow[]): number => rows.filter((row) => row.status === "Open").length;

interface StorySpec {
  folder: string;
  name: string;
  stages: readonly string[];
  /** The parent slices of `03-tasks.md`, `undefined` when the Story has no task list. */
  slices: readonly boolean[] | undefined;
}

interface VersionSpec {
  name: string;
  status: "In Development" | "Released";
  base: string | undefined;
  created: string;
  released: string | undefined;
  issues: RegistryRow[];
  blockers: RegistryRow[];
  stories: StorySpec[];
}

const hubText = (version: VersionSpec): string =>
  [
    `# Version ${version.name}`,
    "",
    `- **Status:** ${version.status}`,
    `- **Base Version:** ${version.base === undefined ? "—" : `[${version.base}](../${version.base}/${version.base}.md)`}`,
    `- **Created:** ${version.created}`,
    `- **Released:** ${version.released ?? "—"}`,
    "",
    "## Stories",
    "",
    "| Story | Status |",
    "|---|---|",
    ...version.stories.map((story) => `| ${story.folder} | ${story.stages[5] === "Completed" ? "Completed" : "Not Completed"} |`),
    "",
  ].join("\n");

const storyHubText = (story: StorySpec, version: string): string =>
  [`# ${story.folder}`, "", `- **Name:** ${story.name}`, `- **Version:** ${version}`, "", "## Stages", "", "| Stage | Status | Artifact |", "|---|---|---|", ...STAGE_NAMES.map((stage, index) => `| ${stage} | ${story.stages[index] ?? "Not Started"} | |`), ""].join("\n");

const tasksText = (story: StorySpec): string =>
  [`# ${story.folder} — Tasks`, "", "## Slice List", ...(story.slices ?? []).flatMap((checked, index) => [`- [${checked ? "x" : " "}] **${String(index + 1)}. Slice ${String(index + 1)}**`, `  - [${checked ? "x" : " "}] **${String(index + 1)}.1 Part**`]), ""].join("\n");

/** The two versions and three Stories of the synthetic project (names are synthetic; nothing here is a real Story). */
function specification(): VersionSpec[] {
  return [
    {
      name: "v1",
      status: "Released",
      base: undefined,
      created: "2026-01-05",
      released: "2026-03-20",
      issues: [
        { id: "Q-001", summary: "A synthetic open issue", status: "Open" },
        { id: "Q-002", summary: "A synthetic resolved issue", status: "Resolved" },
      ],
      blockers: [{ id: "RB-001", summary: "A synthetic withdrawn blocker", status: "Withdrawn" }],
      stories: [{ folder: "001-founding", name: "Founding", stages: ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"], slices: [true, true] }],
    },
    {
      name: "v2",
      status: "In Development",
      base: "v1",
      created: "2026-04-02",
      released: undefined,
      issues: [
        { id: "Q-003", summary: "A synthetic open issue", status: "Open" },
        { id: "Q-004", summary: "A synthetic accepted behavior", status: "Known Behavior" },
        { id: "Q-005", summary: "A second synthetic open issue", status: "Open" },
      ],
      blockers: [{ id: "RB-002", summary: "A synthetic open blocker", status: "Open" }],
      stories: [
        { folder: "001-building", name: "Building", stages: ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"], slices: [true, false, false] },
        { folder: "002-planning", name: "Planning", stages: ["Completed", "Awaiting Approval", "Not Started", "Not Started", "Not Started", "Not Started"], slices: undefined },
      ],
    },
  ];
}

const ONGOING = "knowledge/ongoing";

function expectedOf(versions: readonly VersionSpec[]): ExpectedRecords {
  return {
    development: false,
    versions: versions.map((version) => ({ path: `${ONGOING}/${version.name}`, status: version.status, released: version.released ?? null, issues: { open: openCount(version.issues) }, blockers: { open: openCount(version.blockers) } })),
    stories: versions.flatMap((version) =>
      version.stories.map((story) => ({ path: `${ONGOING}/${version.name}/stories/${story.folder}`, stages: [...story.stages], slices: story.slices === undefined ? { no: "missing" as const } : [...story.slices] })),
    ),
  };
}

function write(project: string, relative: string, text: string): void {
  const target = path.join(project, ...relative.split("/"));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, text);
}

export interface SyntheticProject {
  readonly project: string;
  readonly versions: VersionSpec[];
  /** The records Studio must deliver for the project as built. */
  expected(): ExpectedRecords;
}

/**
 * Initializes `project` (an empty directory) with the installed `rdd init --agent claude-code`, then writes the synthetic versions, Stories, task lists and registries. Throws when
 * the installed command cannot initialize it. The project declares the methodology the package bundles; its manifest is never edited.
 */
export function buildSyntheticProject(input: StudioChecksInput): SyntheticProject {
  mkdirSync(input.project, { recursive: true });
  const initialized = spawnSync(input.node ?? process.execPath, [input.script, "--cwd", input.project, "init", "--agent", "claude-code"], { cwd: input.unrelatedDirectory, env: environmentOf(input), encoding: "utf8" });
  if (initialized.status !== 0) throw new Error(`the installed rdd could not initialize the synthetic project: ${initialized.stderr.trim()}`);
  // Every version of this project is written below: the one `rdd init` registers in an empty directory is removed first.
  rmSync(path.join(input.project, ...ONGOING.split("/"), "v1"), { recursive: true, force: true });
  const versions = specification();
  for (const version of versions) {
    const base = `${ONGOING}/${version.name}`;
    write(input.project, `${base}/${version.name}.md`, hubText(version));
    write(input.project, `${base}/ISSUES.md`, registryText(version.issues));
    write(input.project, `${base}/RELEASE-BLOCKERS.md`, registryText(version.blockers));
    for (const story of version.stories) {
      write(input.project, `${base}/stories/${story.folder}/${story.folder}.md`, storyHubText(story, version.name));
      if (story.slices !== undefined) write(input.project, `${base}/stories/${story.folder}/03-tasks.md`, tasksText(story));
    }
  }
  return { project: input.project, versions, expected: () => expectedOf(versions) };
}

/** The synthetic project's files that the checks change, by role. */
export const PATHS = {
  v1Hub: `${ONGOING}/v1/v1.md`,
  v2Hub: `${ONGOING}/v2/v2.md`,
  v2Issues: `${ONGOING}/v2/ISSUES.md`,
  buildingHub: `${ONGOING}/v2/stories/001-building/001-building.md`,
  buildingTasks: `${ONGOING}/v2/stories/001-building/03-tasks.md`,
  planningHub: `${ONGOING}/v2/stories/002-planning/002-planning.md`,
} as const;

/** The version the commands, release and archive passes work on. */
export const DEVELOPMENT_VERSION = "knowledge/ongoing/v2";
export const READY_STORY = "knowledge/ongoing/v2/stories/001-building";

type Json = Record<string, unknown>;

const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, inner: unknown) => (inner !== null && typeof inner === "object" && !Array.isArray(inner) ? Object.fromEntries(Object.entries(inner as Json).sort(([a], [b]) => (a < b ? -1 : 1))) : inner));

/** The delivered records, normalized for comparison (versions and Stories by path, keys sorted), or `undefined` before one arrives. */
export function deliveredRecords(texts: readonly Json[]): string | undefined {
  const message = [...texts].reverse().find((candidate) => candidate["type"] === "records");
  if (message === undefined) return undefined;
  if (message["status"] !== "read") return canonical({ status: message["status"] });
  const byPath = (items: unknown): unknown[] => [...(items as Json[])].sort((a, b) => ((a["path"] as string) < (b["path"] as string) ? -1 : 1));
  return canonical({ status: "read", development: message["development"], versions: byPath(message["versions"]), stories: byPath(message["stories"]) });
}

export const normalizedExpected = (expected: ExpectedRecords): string =>
  canonical({
    status: "read",
    development: expected.development,
    versions: [...expected.versions].sort((a, b) => (a.path < b.path ? -1 : 1)),
    stories: [...expected.stories].sort((a, b) => (a.path < b.path ? -1 : 1)),
  });

/** Replaces the one occurrence of `from` in a project file (the check's own edit of a record; never a product's). */
export function editRecord(project: string, relative: string, from: string, to: string): void {
  const target = path.join(project, ...relative.split("/"));
  const text = readFileSync(target, "utf8");
  if (text.split(from).length - 1 !== 1) throw new Error(`${relative} does not hold exactly one ${JSON.stringify(from)}`);
  writeFileSync(target, text.replace(from, to));
}

/**
 * Runs the records checks of the installed Studio, inside the loopback-only block: the delivered records equal the values this module wrote; an external edit of a Story stage
 * and of a registry row is delivered without a restart and equals the new values; and a record with an unknown term, a hub nobody may read and a registry of 1 MiB + 1 byte are each
 * delivered as unknown (a reason class), never as a value or zero, with every other value unchanged. Each check says what it saw.
 */
export async function checkInstalledRecords(input: RecordsChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  const blocked = input.block?.effective === true;
  check("records-network-block", blocked, blocked ? "these checks ran inside the block: every non-loopback connection blocked, loopback permitted (positive control passed)" : `no effective block: ${input.block?.reason ?? "none was given"}`);
  const profile = blocked ? LOOPBACK_SANDBOX_PROFILE : undefined;
  let started: Launched | undefined;
  let session: Session | undefined;
  const hub = path.join(input.project, ...PATHS.v1Hub.split("/"));
  try {
    const synthetic = buildSyntheticProject(input);
    const v2 = synthetic.versions[1] as VersionSpec;
    const manifest = JSON.parse(readFileSync(path.join(input.project, ".rdd", "manifest.json"), "utf8")) as { methodologyVersion?: string };
    started = await launch(input, environmentOf(input), profile);
    session = await claim(started);
    const wire = session.wire;
    const latest = (): string | undefined => deliveredRecords(wire.texts);
    const reaches = async (expected: ExpectedRecords, ms = 20_000): Promise<boolean> => {
      const wanted = normalizedExpected(expected);
      return wire.until(() => latest() === wanted, ms);
    };

    // 1. The records Studio delivers equal the values written here.
    const expected = synthetic.expected();
    input.alterExpected?.(expected);
    const arrived = await reaches(expected);
    check("records-delivered-equal-expected", arrived, arrived ? `the delivered records (two versions, three Stories, parent slices, both registries' open counts) equal the values this check wrote; the project declares methodology ${manifest.methodologyVersion ?? "?"}, written by the installed rdd init` : `the delivered records differ from the expected: delivered ${latest() ?? "none"}; expected ${normalizedExpected(expected)}`);
    if (!arrived) return checks;

    // 2. An external edit of a Story stage and of a registry row, with the instance running, is delivered without a restart.
    const building = v2.stories[0] as StorySpec;
    editRecord(input.project, PATHS.buildingHub, "| 5. Implement | In Progress | |", "| 5. Implement | Awaiting Approval | |");
    building.stages = building.stages.map((term, index) => (index === 4 ? "Awaiting Approval" : term));
    editRecord(input.project, PATHS.buildingTasks, "- [ ] **2. Slice 2**", "- [x] **2. Slice 2**");
    building.slices = [true, true, false];
    writeFileSync(path.join(input.project, ...PATHS.v2Issues.split("/")), `${readFileSync(path.join(input.project, ...PATHS.v2Issues.split("/")), "utf8").trimEnd()}\n| Q-006 | A synthetic issue added while Studio runs | Open | none |\n`);
    v2.issues.push({ id: "Q-006", summary: "added", status: "Open" });
    const changed = await reaches(synthetic.expected());
    check("records-external-change-delivered", changed, changed ? "a Story stage, a checked parent slice and a new Open Issue row, written by another program while Studio ran, were delivered without a restart and equal the new values (Awaiting Approval, 2 of 3 slices checked, 3 open Issues)" : `the delivered records never equalled the new values: ${latest() ?? "none"}`);

    // The checks that follow change one record each; the values expected stay those of the model, with the one unknown the record's own damage causes.
    const unknown = { planStage: false, v1Hub: false, v2Issues: false };
    const expectedNow = (): ExpectedRecords => {
      const value = synthetic.expected();
      if (unknown.planStage) (value.stories.find((story) => story.path.endsWith("002-planning")) as StoryFact).stages[1] = { no: "invalid" };
      const first = value.versions.find((version) => version.path.endsWith("/v1")) as VersionFact;
      if (unknown.v1Hub) {
        first.status = { no: "unreadable" };
        first.released = { no: "unreadable" };
      }
      if (unknown.v2Issues) (value.versions.find((version) => version.path.endsWith("/v2")) as VersionFact).issues = { no: "unreadable" };
      return value;
    };

    // 3. An unknown stage term is delivered as unknown, and nothing else changes.
    editRecord(input.project, PATHS.planningHub, "| 2. Plan | Awaiting Approval | |", "| 2. Plan | Maybe | |");
    unknown.planStage = true;
    const termUnknown = await reaches(expectedNow());
    check("records-unknown-term-delivered-as-unknown", termUnknown, termUnknown ? "a stage written with an unknown term was delivered as invalid, not as a stage value; every other value was unchanged" : `the delivered records did not equal the expected ones with that stage unknown: ${latest() ?? "none"}`);

    // 4. A hub nobody may read: its version's status and release date are unknown; the other version and all Stories are unchanged.
    chmodSync(hub, 0o000);
    unknown.v1Hub = true;
    const hubUnknown = await reaches(expectedNow());
    chmodSync(hub, 0o644);
    unknown.v1Hub = false;
    check("records-unreadable-hub-delivered-as-unknown", hubUnknown, hubUnknown ? "a version hub that nobody may read (mode 000) was delivered as unreadable for its status and release date, never as a value; every other value was unchanged" : `the delivered records did not equal the expected ones with that hub unreadable: ${latest() ?? "none"}`);
    const restored = await reaches(expectedNow());
    check("records-readable-hub-delivered-again", restored, restored ? "once the hub could be read again its values were delivered again, with no restart" : `the delivered records did not return to the values after the hub was readable again: ${latest() ?? "none"}`);

    // 5. A registry of 1 MiB + 1 byte: its count is unknown (never zero); the other registry and every other value are unchanged.
    const registry = path.join(input.project, ...PATHS.v2Issues.split("/"));
    const head = "# Registry\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n| Q-003 | oversized | Open | none |\n\n";
    writeFileSync(registry, head + "x".repeat(1024 * 1024 + 1 - Buffer.byteLength(head)));
    if (readFileSync(registry).length !== 1024 * 1024 + 1) throw new Error("the oversized registry has the wrong size");
    unknown.v2Issues = true;
    const registryUnknown = await reaches(expectedNow());
    check("records-oversized-registry-delivered-as-unknown", registryUnknown, registryUnknown ? "a registry of 1 MiB + 1 byte was delivered as unreadable (not as a count, not as zero); the other registry and every other value were unchanged" : `the delivered records did not equal the expected ones with that registry unknown: ${latest() ?? "none"}`);

    // The instance ends normally, and the project differs only by the edits of this check.
    started.child.kill("SIGTERM");
    const outcome = await started.done;
    check("records-stop-is-clean", outcome.code === 0 && !existsSync(path.join(input.project, ".rdd", "studio.lock")), `exit ${String(outcome.code)}, the lock is gone`);
  } catch (error) {
    check("records-run", false, `the records checks could not complete: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    try {
      chmodSync(hub, 0o644);
    } catch {
      // The project may not exist when the build failed.
    }
    session?.wire.destroy();
    if (started !== undefined && started.child.exitCode === null && started.child.signalCode === null) {
      started.child.kill("SIGTERM");
      await Promise.race([started.done, new Promise((resolve) => setTimeout(resolve, 5000))]);
      if (started.child.exitCode === null && started.child.signalCode === null) started.child.kill("SIGKILL");
    }
  }
  return checks;
}
