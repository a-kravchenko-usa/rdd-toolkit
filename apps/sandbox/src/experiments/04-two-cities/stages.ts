// MOCK lifecycle data of the two-cities world: which state each mandatory stage of each Story is in, and which state each version is in.
// Pure data and pure functions, no drawing. It is deliberately EXPLICIT: every stage carries its own state, written down here. Nothing is
// ever inferred from the stage that follows (a later stage being active says nothing about an earlier one), and nothing is derived from the
// documents a Story folder holds. A Story with no entry in `STORY_STAGES` simply has no stage information.
//
// The five mandatory stages are the methodology's lifecycle, bottom to top of the building: Specify, Plan, Tasks, Implement, Reconcile.
// Sandbox is OPTIONAL and sits between Plan and Tasks in the lifecycle; it is never one of the five floors, only a sixth, optional lamp on
// the Story's control console.

export const STAGES = ["specify", "plan", "tasks", "implement", "reconcile"] as const;
export type StageName = (typeof STAGES)[number];

export const STAGE_LABELS: Readonly<Record<StageName, string>> = { specify: "Specify", plan: "Plan", tasks: "Tasks", implement: "Implement", reconcile: "Reconcile" };

/** The four states a stage can be in. */
export type StageStatus = "not-started" | "in-progress" | "awaiting-approval" | "completed";
export const STAGE_STATUSES: readonly StageStatus[] = ["not-started", "in-progress", "awaiting-approval", "completed"];

/** One Story's stage states, bottom floor first. `sandbox` is absent when the optional Sandbox stage is not used. */
export interface StoryStages {
  floors: readonly [StageStatus, StageStatus, StageStatus, StageStatus, StageStatus];
  sandbox?: StageStatus;
}

const NS: StageStatus = "not-started";
const IP: StageStatus = "in-progress";
const AA: StageStatus = "awaiting-approval";
const OK: StageStatus = "completed";
const closed: StoryStages = { floors: [OK, OK, OK, OK, OK] };

/**
 * The mock Stories' stage states, by `<version>/<story>`. Chosen so every construction state, every height of progress and one
 * non-monotonic case appear somewhere in the mock city:
 *   all five completed ................ v1 (all), v2 001-003: finished skyscrapers, no crane
 *   four completed, one awaiting ...... v2 004 (Reconcile awaiting approval)
 *   three completed, one in progress .. v2 005 (Implement in progress)
 *   two completed, tasks in progress .. v2 006
 *   one completed, one awaiting ....... v2 007 (with an optional Sandbox under way)
 *   one in progress, four not started . v2 008
 *   NON-MONOTONIC ..................... v2.1 001: Tasks completed while Plan is back in progress. The building shows exactly that.
 * A Story that is missing here (v2 009) has no stage information at all.
 */
const STORY_STAGES: Readonly<Record<string, StoryStages>> = {
  "v1/001-cli-foundation": closed,
  "v1/002-methodology-distribution": closed,
  "v1/003-project-initialization": closed,
  "v1/004-agent-integrations": closed,
  "v1/005-existing-project-adoption": closed,
  "v1/006-project-validation": closed,
  "v1/007-methodology-updates": closed,
  "v1/008-cli-distribution": closed,
  "v1/009-existing-project-migration": closed,
  "v1.1/001-validation-hotfix": closed,
  "v1.1/002-update-regression": { floors: [OK, OK, OK, AA, NS] },
  "v2/001-existing-project-migration": closed,
  "v2/002-studio-foundation": { floors: [OK, OK, OK, OK, OK], sandbox: OK },
  "v2/003-project-state-and-file-system": closed,
  "v2/004-terminal-integration": { floors: [OK, OK, OK, OK, AA] },
  "v2/005-document-viewer-and-editor": { floors: [OK, OK, OK, IP, NS] },
  "v2/006-agent-sessions": { floors: [OK, OK, IP, NS, NS] },
  "v2/007-world-navigation": { floors: [OK, AA, NS, NS, NS], sandbox: IP },
  "v2/008-time-of-day-sky": { floors: [IP, NS, NS, NS, NS] },
  "v2.1/001-skin-system": { floors: [OK, IP, OK, NS, NS] },
};

/** A Story's explicit stage states, from its id (`@ongoing/<version>/stories/<story>`), or undefined when there is no stage information. */
export function storyStagesOf(id: string): StoryStages | undefined {
  const parts = id.split("/");
  if (parts[0] !== "@ongoing" || parts[2] !== "stories" || parts.length !== 4) return undefined;
  const key = `${parts[1]}/${parts[3]}`;
  return Object.hasOwn(STORY_STAGES, key) ? STORY_STAGES[key] : undefined;
}

/** True when every one of the five mandatory stages is completed (the optional Sandbox never counts either way). */
export const isFinished = (stages: StoryStages): boolean => stages.floors.every((status) => status === "completed");

/** How many of the five floors are completed (counting each floor by its own state, not by what lies above it). */
export const completedFloors = (stages: StoryStages): number => stages.floors.filter((status) => status === "completed").length;

// ---- versions -----------------------------------------------------------------------------------------------------------------------

export type VersionState = "in-development" | "released";

/** The mock versions' states. A version the table does not know is treated as in development (the rocket is the original concept). */
const VERSION_STATES: Readonly<Record<string, VersionState>> = {
  v1: "released",
  "v1.1": "released",
  v2: "in-development",
  "v2.1": "in-development",
  v3: "in-development",
};

export function versionStateOf(version: string): VersionState {
  return Object.hasOwn(VERSION_STATES, version) && VERSION_STATES[version] === "released" ? "released" : "in-development";
}

/** The version a hub document's id belongs to (`@ongoing/<version>/<version>.md`), or undefined. */
export function versionOfHub(id: string): string | undefined {
  const parts = id.split("/");
  return parts[0] === "@ongoing" && parts.length === 3 ? parts[1] : undefined;
}

// ---- registries ---------------------------------------------------------------------------------------------------------------------

// MOCK registry state per version: how many OPEN items its `ISSUES.md` and `RELEASE-BLOCKERS.md` hold. A version missing from a table means the
// registry is UNAVAILABLE or incomplete (it could not be read): that is a different thing from zero, and the world never shows it as zero.
const OPEN_ISSUES: Readonly<Record<string, number>> = { v1: 0, "v1.1": 2, v2: 5, v3: 0 };
const OPEN_BLOCKERS: Readonly<Record<string, number>> = { v1: 0, "v1.1": 0, v2: 2, v3: 0 };

const countOf = (table: Readonly<Record<string, number>>, version: string | undefined): number | undefined => {
  if (version === undefined || !Object.hasOwn(table, version)) return undefined;
  const value = table[version];
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : undefined;
};

/** The version a registry document (`@ongoing/<version>/ISSUES.md`) belongs to. */
export const versionOfRegistry = versionOfHub;

/** Known open Issues of a version, or undefined when the registry is unavailable (never a made-up zero). */
export const openIssuesOf = (version: string | undefined): number | undefined => countOf(OPEN_ISSUES, version);

export type BlockerState = "open" | "clear" | "unknown";

/** What the emergency beacon should say: open Release Blockers known to exist, a valid registry with none, or no knowledge at all. */
export function blockerStateOf(version: string | undefined): BlockerState {
  const open = countOf(OPEN_BLOCKERS, version);
  return open === undefined ? "unknown" : open > 0 ? "open" : "clear";
}

// ---- tasks ----------------------------------------------------------------------------------------------------------------------------

// MOCK parent slices of each Story's task breakdown (`03-tasks.md`): one entry per slice, true when the slice is done. A Story that is missing here
// has no slice data; its checklist shows blank rows and claims nothing.
const closedStories = ["v1/001-cli-foundation", "v1/002-methodology-distribution", "v1/003-project-initialization", "v1/004-agent-integrations", "v1/005-existing-project-adoption", "v1/006-project-validation", "v1/007-methodology-updates", "v1/008-cli-distribution", "v1/009-existing-project-migration", "v1.1/001-validation-hotfix", "v2/001-existing-project-migration", "v2/002-studio-foundation", "v2/003-project-state-and-file-system"];
const TASK_SLICES: Readonly<Record<string, readonly boolean[]>> = {
  ...Object.fromEntries(closedStories.map((key) => [key, [true, true, true, true, true]])),
  "v1.1/002-update-regression": [true, true, true, false],
  "v2/004-terminal-integration": [true, true, true, true, true, true],
  "v2/005-document-viewer-and-editor": [true, true, true, true, false],
  "v2/006-agent-sessions": [true, true, false, false, false],
};

/** The parent slices of a Story's task breakdown (true = done), from the Story's id, or undefined when there is no slice data. */
export function taskSlicesOf(storyId: string): readonly boolean[] | undefined {
  const parts = storyId.split("/");
  if (parts[0] !== "@ongoing" || parts[2] !== "stories" || parts.length !== 4) return undefined;
  const key = `${parts[1]}/${parts[3]}`;
  return Object.hasOwn(TASK_SLICES, key) ? TASK_SLICES[key] : undefined;
}

// ---- acceptance -----------------------------------------------------------------------------------------------------------------------

export type Acceptance = "accepted" | "pending" | "none";

/** Whether a Story's final inspection is established by the mock data: only a completed Reconcile stage is acceptance. Anything else claims nothing. */
export function acceptanceOf(stages: StoryStages | undefined): Acceptance {
  const last = stages?.floors[4];
  return last === "completed" ? "accepted" : last === "awaiting-approval" ? "pending" : "none";
}
