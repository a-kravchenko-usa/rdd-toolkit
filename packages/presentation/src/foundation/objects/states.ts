// The DRAWING STATES of the architectural objects (Story v2/007, plan §2.3). This is only a vocabulary of what an object can look like, and the pure
// derivations a drawing needs from it. It recognizes no path, reads no file and knows no methodology: the consumer decides which object an entry is
// and in which state it stands, and says so with a `WorldObject` (catalog.tsx). `undefined` always means "no information", and is never a default
// state (a registry that could not be read is a dash, never zero).

/** The five mandatory stages, bottom floor first. The optional Sandbox is never a floor, only a sixth lamp on the console. */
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

/** True when every one of the five mandatory stages is completed (the optional Sandbox never counts either way). */
export const isFinished = (stages: StoryStages): boolean => stages.floors.every((status) => status === "completed");

/** How many of the five floors are completed (counting each floor by its own state, not by what lies above it). */
export const completedFloors = (stages: StoryStages): number => stages.floors.filter((status) => status === "completed").length;

export type VersionState = "in-development" | "released";

/** What the emergency beacon should say: open Release Blockers known to exist, a valid registry with none, or no knowledge at all. */
export type BlockerState = "open" | "clear" | "unknown";

export type Acceptance = "accepted" | "pending" | "none";

/** Whether a Story's final inspection is established: only a completed Reconcile stage is acceptance. Anything else claims nothing. */
export function acceptanceOf(stages: StoryStages | undefined): Acceptance {
  const last = stages?.floors[4];
  return last === "completed" ? "accepted" : last === "awaiting-approval" ? "pending" : "none";
}

/** The most rows a checklist station draws (Story v2/009, D-8). */
export const MAX_CHECKLIST_ROWS = 15;

/**
 * The rows of a checklist station from a Story's parent slices, in order (true = done): one row per slice up to `MAX_CHECKLIST_ROWS`; above it the first 14 individually and a last row
 * for slices 15 to N, done only when every slice it stands for is done. Pure; it knows nothing about where the slices came from.
 */
export function checklistRows(slices: readonly boolean[]): boolean[] {
  if (slices.length <= MAX_CHECKLIST_ROWS) return [...slices];
  return [...slices.slice(0, MAX_CHECKLIST_ROWS - 1), slices.slice(MAX_CHECKLIST_ROWS - 1).every(Boolean)];
}
