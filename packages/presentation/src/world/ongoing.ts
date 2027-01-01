import type { CommandId } from "@rdd-toolkit/agents/invocation";
import { ONGOING_SEGMENTS, STORIES_FOLDER, STORY_FOLDER_NAME, type TargetKind } from "../../../core/src/shared/targets.js";
import { SANDBOX_ROW, initialFacts } from "./facts.js";
import type { Facts, HubProblem, Reason, Recorded, StageTerm, StoryFacts, VersionFacts } from "./facts.js";
import { flagOf, hubStateOf, hubWords, isPaused, stateWords, superstoryAt } from "./superstory.js";
import { displayName, type Entry } from "./view.js";
import { MAX_CHECKLIST_ROWS } from "../foundation/index.js";
import type { BlockerState, StageStatus, StoryStages, VersionState, WorldObject } from "../foundation/index.js";

// ONGOING'S RECOGNITION (Story v2/009, plan section 2.6): which of the observed entries under `knowledge/ongoing` the approved visual baseline draws as a special object. Pure and
// total: it reads nothing but the observed entries it is handed, never a document, and never throws (an entry it cannot judge is generic). It is THE ONE PLACE in the page
// that names `knowledge/ongoing`, `stories`, `fixes`, `000-migration`, `ISSUES.md`, `RELEASE-BLOCKERS.md` and the Story document names (BR-5, FR-007); the visual foundation
// recognizes nothing and draws what it is told. Nothing of the Sandbox is imported or copied: the table below is the baseline's, transferred to real data.
//
// Recognition is by POSITION and EXACT NAME and kind only (case-sensitive; a link, a wrong kind, another case or another depth is generic), and needs no record: with no
// record the object is drawn in its neutral state (the foundation's own "no information"), and an unrecognized or unreadable state never turns a recognized object generic: a
// version hub whose status is not a value is the permit marked "not recorded" (Story v2/011, FR-002).
//
// One thing a name cannot say is whether a numbered folder is a Story or a SUPERSTORY (Story v3.1/005, FR-001, NFR-5): the records say it. A folder HOLDS STORIES when it is a version's `stories/` or
// when the records contain it as a Superstory; an entry is a Story when its parent holds Stories, its name has the Story form and it is no Superstory itself; an entry is a Story's document when its
// parent is a Story. These rules know only the parent, so no depth is named here: how deep Superstories go is the record reader's one decision.

/** The one directory this city is drawn from. */
export const ONGOING = ONGOING_SEGMENTS;
export const ONGOING_PATH = ONGOING.join("/");
/** The entrance sign: the one object that is no entry. Its id cannot collide with a path. */
export const ONGOING_SIGN_ID = "@sign/ongoing";
/** The first chip of the breadcrumbs. */
export const ONGOING_NAME = "Ongoing";

const STORIES = STORIES_FOLDER;
const FIXES = "fixes";
const MIGRATION = "000-migration";
const ISSUES = "ISSUES.md";
const BLOCKERS = "RELEASE-BLOCKERS.md";
const STORY_DOCUMENTS: Readonly<Record<string, RecognizedKind>> = {
  "01-spec.md": "spec",
  "02-plan.md": "plan",
  "02b-sandbox-notes.md": "sandbox",
  "03-tasks.md": "tasks",
  "03-implementation-log.md": "log",
  "04-reconcile.md": "reconcile",
};

export type RecognizedKind =
  | "version"
  | "hub"
  | "issues"
  | "blockers"
  | "stories"
  | "migration"
  | "story"
  | "story-hub"
  | "superstory"
  | "superstory-hub"
  | "unknown-hub"
  | "spec"
  | "plan"
  | "sandbox"
  | "tasks"
  | "log"
  | "reconcile"
  | "fixes"
  | "bay";

/** What the page knows of a recognized entry: the kind, the object to draw (`undefined`: the generic building or billboard), and the words for the entries' list. */
export interface Recognized {
  kind: RecognizedKind;
  object: WorldObject | undefined;
  /** What it is, in words ("version folder", "Story", "specification"). */
  words: string;
  /** What is recorded about it, in words, when it carries a state (empty when it carries none). */
  state: string;
  /** Said in the caption while it is selected: why it has no information, when it carries a state that could not be read; for a Superstory, all that its building does not show. */
  note?: string;
}

/**
 * Judges one observed entry. `names` are the names below `knowledge/ongoing` down to and including the entry, and `ancestors[i]` is the observed entry at `names[0..i]` (the entry
 * itself is not in it). Answers `undefined` for a generic entry.
 */
export type Recognizer = (names: readonly string[], entry: Entry, ancestors: readonly Entry[]) => Recognized | undefined;

const WORDS: Readonly<Record<RecognizedKind, string>> = {
  version: "version folder",
  hub: "version hub",
  issues: "Issues",
  blockers: "Release Blockers",
  stories: "Stories folder",
  migration: "migration Story",
  story: "Story",
  "story-hub": "Story hub",
  superstory: "Superstory",
  "superstory-hub": "Superstory hub",
  // neither a Story nor a Superstory: what is known of it is that it is a folder
  "unknown-hub": "folder",
  spec: "specification",
  plan: "plan",
  sandbox: "Sandbox notes",
  tasks: "task list",
  log: "implementation log",
  reconcile: "reconciliation",
  fixes: "fix workspaces",
  bay: "fix workspace",
};

/** A version folder: a real folder directly inside `knowledge/ongoing` that holds its same-named hub document as an observed file (SD-3). */
export function isVersionFolder(entry: Entry): boolean {
  return entry.type === "directory" && (entry.children ?? []).some((child) => child.type === "file" && child.name === `${entry.name}.md`);
}

const isDirectory = (entry: Entry, name: string): boolean => entry.type === "directory" && entry.name === name;
const isFile = (entry: Entry, name: string): boolean => entry.type === "file" && entry.name === name;

const isNumbered = (entry: Entry): boolean => entry.type === "directory" && STORY_FOLDER_NAME.test(entry.name);

/**
 * What a numbered folder is whose parent holds Stories. Without a usable hub it is neither a Story nor a Superstory (FR-017); while the records as a whole are not there, that is not known of any such
 * folder that holds numbered folders of its own (FR-019).
 */
function numberedKind(path: string, entry: Entry, facts: Facts): "story" | "superstory" | "unknown-hub" {
  if (superstoryAt(facts, path) !== undefined) return "superstory";
  const unknown = facts.kind === "read" ? storyFacts(facts, path)?.hub !== undefined : facts.kind !== "unsupported" && (entry.children ?? []).some(isNumbered);
  return unknown ? "unknown-hub" : "story";
}

/** What an entry is in a parent of a known kind. */
function kindInside(parent: RecognizedKind, holder: Entry, path: string, entry: Entry, facts: Facts): RecognizedKind | undefined {
  if (parent === "stories" && isDirectory(entry, MIGRATION)) return "migration";
  if (parent === "stories" || parent === "superstory") {
    if (isNumbered(entry)) return numberedKind(path, entry, facts);
    return parent === "superstory" && isFile(entry, `${holder.name}.md`) ? "superstory-hub" : undefined;
  }
  if (parent === "fixes") return entry.type === "directory" ? "bay" : undefined;
  if (parent !== "story") return undefined;
  if (isFile(entry, `${holder.name}.md`)) return "story-hub";
  return entry.type === "file" && Object.hasOwn(STORY_DOCUMENTS, entry.name) ? STORY_DOCUMENTS[entry.name] : undefined;
}

/** The kind an entry is by position, name and kind, and by the records where they alone can say it, or `undefined` (generic). */
export function kindOf(names: readonly string[], entry: Entry, ancestors: readonly Entry[], facts: Facts = initialFacts()): RecognizedKind | undefined {
  try {
    const depth = names.length;
    if (depth === 1) return isVersionFolder(entry) ? "version" : undefined;
    const version = ancestors[0];
    if (version === undefined || !isVersionFolder(version)) return undefined;
    if (depth === 2) {
      if (isFile(entry, `${version.name}.md`)) return "hub";
      if (isFile(entry, ISSUES)) return "issues";
      if (isFile(entry, BLOCKERS)) return "blockers";
      if (isDirectory(entry, STORIES)) return "stories";
      if (isDirectory(entry, FIXES)) return "fixes";
      return undefined;
    }
    // below that, each entry is what its parent makes it
    let kind: RecognizedKind | undefined = ancestors[1] === undefined ? undefined : kindOf(names.slice(0, 2), ancestors[1], ancestors, facts);
    for (let at = 2; at < depth && kind !== undefined; at++) {
      const current = at === depth - 1 ? entry : ancestors[at];
      kind = current === undefined ? undefined : kindInside(kind, ancestors[at - 1] as Entry, [ONGOING_PATH, ...names.slice(0, at + 1)].join("/"), current, facts);
    }
    return kind;
  } catch {
    return undefined;
  }
}

// ---- the recorded state of each object (Story v2/009, plan section 5.1 and 5.2) -----------------------------------------------------------------------------------------------------------

/** Why there is no information, in words (plan 5.2). */
const REASON_WORDS: Readonly<Record<Reason, string>> = {
  missing: "not recorded",
  unreadable: "cannot be read",
  invalid: "not in the contracted form",
  ambiguous: "recorded more than once",
};
const UNSUPPORTED_WORDS = "this project's methodology version has no record contract";
const FAILED_WORDS = "the records could not be read";
const PENDING_WORDS = "not read yet";

/** Why there is no value, in words. */
export const reasonWords = (reason: Reason): string => REASON_WORDS[reason];
/** Why the facts as a whole give nothing, or `undefined` when they were read. */
export const wholeReason = (facts: Facts): string | undefined => (facts.kind === "unsupported" ? UNSUPPORTED_WORDS : facts.kind === "failed" ? FAILED_WORDS : facts.kind === "pending" ? PENDING_WORDS : undefined);

const isNo = <T,>(value: Recorded<T>): value is { no: Reason } => typeof value === "object" && value !== null;
const reasonOf = (value: { no: Reason }): string => REASON_WORDS[value.no];

/** The most rows the checklist station draws; above it the 15th row stands for the rest (the foundation's own rule, said here in words). */
const MAX_ROWS = MAX_CHECKLIST_ROWS;
const FLOORS = [0, 1, 3, 4, 5] as const;
export const STAGE_NAMES = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
const STATUS: Readonly<Record<Exclude<StageTerm, "Skipped">, StageStatus>> = { "Not Started": "not-started", "In Progress": "in-progress", "Awaiting Approval": "awaiting-approval", Completed: "completed" };

function versionFacts(facts: Facts, path: string): VersionFacts | undefined {
  return facts.kind === "read" ? facts.versions[path] : undefined;
}
function storyFacts(facts: Facts, path: string): StoryFacts | undefined {
  return facts.kind === "read" ? facts.stories[path] : undefined;
}

/** The five mandatory floors as the foundation takes them, or `undefined` ("no information") when any of the five rows is not a value (SD-5). */
function floorsOf(story: StoryFacts | undefined): StoryStages["floors"] | undefined {
  if (story === undefined) return undefined;
  const floors: StageStatus[] = [];
  for (const index of FLOORS) {
    const row = story.stages[index];
    if (row === undefined || isNo(row) || row === "Skipped") return undefined;
    floors.push(STATUS[row]);
  }
  return floors as unknown as StoryStages["floors"];
}

/** All six rows as the console takes them: the five floors and the optional Sandbox (`Skipped` is the unused socket); `undefined` when any of the six is not a value (PD-5). */
function stagesOf(story: StoryFacts | undefined): StoryStages | undefined {
  const floors = floorsOf(story);
  const sandbox = story?.stages[SANDBOX_ROW];
  if (floors === undefined || sandbox === undefined || isNo(sandbox)) return undefined;
  return sandbox === "Skipped" ? { floors } : { floors, sandbox: STATUS[sandbox] };
}

/** The stages in words, in lifecycle order, each as recorded or as no information with its reason; never "verified" or "approved". */
function stageWords(story: StoryFacts): string {
  const parts = [0, 1, 2, 3, 4, 5].map((index) => {
    const row = story.stages[index] as Recorded<StageTerm>;
    return isNo(row) ? `${STAGE_NAMES[index]}: no information, ${reasonOf(row)}` : `${STAGE_NAMES[index]} ${row.toLowerCase()}`;
  });
  return `${parts.join(", ")} (recorded)`;
}

/** Why a version's status is not a value, in words. */
function statusReason(facts: Facts, versionPath: string): string {
  const status = versionFacts(facts, versionPath)?.status;
  return wholeReason(facts) ?? (status === undefined ? REASON_WORDS.missing : isNo(status) ? reasonOf(status) : REASON_WORDS.invalid);
}

/** A version folder: the headquarters whatever its status, which its words say (Story v2/011, FR-001). */
function folderOf(facts: Facts, versionPath: string): { object: WorldObject; state: string; note?: string } {
  const version = versionFacts(facts, versionPath);
  const object: WorldObject = { kind: "headquarters" };
  if (version?.status === "In Development") return { object, state: "in development (recorded)" };
  if (version?.status === "Released") return { object, state: typeof version.released === "string" ? `released on ${version.released} (recorded)` : "released (recorded)" };
  const why = statusReason(facts, versionPath);
  return { object, state: `status not known: ${why}`, note: `status cannot be shown, ${why}` };
}

/** The hub document of a version: the permit, stamped with the recorded status, or "not recorded" when the status is not a value (Story v2/011, FR-001, FR-002). */
function hubOf(facts: Facts, versionPath: string): { object: WorldObject; state: string; note?: string } {
  const status = versionFacts(facts, versionPath)?.status;
  if (status === "In Development" || status === "Released") {
    const state: VersionState = status === "Released" ? "released" : "in-development";
    return { object: { kind: "version-craft", state }, state: status === "Released" ? "released (recorded)" : "in development (recorded)" };
  }
  const why = statusReason(facts, versionPath);
  return { object: { kind: "version-craft", state: undefined }, state: `status: no information, ${why}`, note: `status cannot be shown, ${why}` };
}

function noticeOf(facts: Facts, versionPath: string): { object: WorldObject; state: string; note?: string } {
  const issues = versionFacts(facts, versionPath)?.issues;
  if (issues !== undefined && "open" in issues && issues.unknownRows === undefined) return { object: { kind: "notice-board", open: issues.open }, state: `${issues.open} open (recorded)` };
  const why = wholeReason(facts) ?? (issues === undefined ? REASON_WORDS.missing : "open" in issues ? `some rows ${REASON_WORDS[issues.unknownRows ?? "invalid"]}` : REASON_WORDS[issues.no]);
  return { object: { kind: "notice-board", open: undefined }, state: `count not available: ${why}`, note: `the count of open Issues is not available, ${why}` };
}

function beaconOf(facts: Facts, versionPath: string): { object: WorldObject; state: string; note?: string } {
  const blockers = versionFacts(facts, versionPath)?.blockers;
  if (blockers !== undefined && "open" in blockers) {
    // the number is drawn only when it is exact (Story v2/011, FR-027): beside unreadable rows the words say "at least"
    if (blockers.open >= 1 && blockers.unknownRows === undefined) return { object: { kind: "warning-beacon", state: "open" satisfies BlockerState, open: blockers.open }, state: `open: ${blockers.open} (recorded)` };
    if (blockers.open >= 1) return { object: { kind: "warning-beacon", state: "open" satisfies BlockerState }, state: `open: at least ${blockers.open} (recorded)` };
    if (blockers.unknownRows === undefined) return { object: { kind: "warning-beacon", state: "clear" }, state: "none open (recorded)" };
  }
  const why = wholeReason(facts) ?? (blockers === undefined ? REASON_WORDS.missing : "open" in blockers ? `some rows ${REASON_WORDS[blockers.unknownRows ?? "invalid"]}` : REASON_WORDS[blockers.no]);
  return { object: { kind: "warning-beacon", state: "unknown" }, state: `unknown: ${why}`, note: `whether a Release Blocker is open is unknown, ${why}` };
}

/** A Story's name without its number, in words, from its folder's name. */
const storyName = (folder: string): string => folder.replace(/^\d{3}-/, "").replace(/-/g, " ");

/** A Story's objects that carry the stages: the construction site, the console and the certificate. */
function stagedOf(facts: Facts, storyPath: string, kind: "story" | "story-hub" | "reconcile"): { object: WorldObject; state: string; note?: string } {
  const story = storyFacts(facts, storyPath);
  const stages = kind === "story-hub" ? stagesOf(story) : (() => { const floors = floorsOf(story); return floors === undefined ? undefined : ({ floors } satisfies StoryStages); })();
  const object: WorldObject = kind === "story" ? { kind: "construction-site", stages } : kind === "story-hub" ? { kind: "control-console", stages, story: storyName(storyPath.slice(storyPath.lastIndexOf("/") + 1)) } : { kind: "acceptance-certificate", stages };
  if (story === undefined) {
    const why = wholeReason(facts) ?? REASON_WORDS.missing;
    return { object, state: `no information: ${why}`, note: `no information about its stages, ${why}` };
  }
  if (stages !== undefined) return { object, state: stageWords(story) };
  const failing = story.stages.find((row): row is { no: Reason } => isNo(row));
  return { object, state: stageWords(story), note: `no information about its stages, ${failing === undefined ? REASON_WORDS.invalid : reasonOf(failing)}` };
}

/** A Superstory (Story v3.1/005): the building shows one state on its flag, and the words say all of them, in the list and in the caption (FR-004, FR-031). */
function superstoryOf(facts: Facts, path: string): { object: WorldObject; state: string; note: string } {
  const state = stateWords(facts, path, (reason) => REASON_WORDS[reason]);
  return { object: { kind: "superstory", flag: flagOf(facts, path) }, state, note: state };
}

/** Its hub document (FR-009 to FR-012, FR-014): the parts in the table's order, and in words every one of them. */
function superstoryHubOf(facts: Facts, path: string): { object: WorldObject; state: string; note: string } {
  const { summary, parts } = hubWords(facts, path, (reason) => REASON_WORDS[reason], displayName);
  return { object: { kind: "superstory-hub", hub: hubStateOf(facts, path, displayName) }, state: parts === "" ? summary : `${summary}; parts: ${parts}`, note: summary };
}

/** Why a hub cannot be used, and the one thing the user can do (FR-018). It promises only what works, so it names no command. */
const HUB_WORDS: Readonly<Record<HubProblem, (hub: string) => readonly [why: string, advice: string]>> = {
  missing: (hub) => ["the hub is missing", `Put ${hub} back from Git or a backup`],
  unreadable: (hub) => ["the hub cannot be read", `Check that ${hub} opens, or put it back from Git or a backup`],
  ambiguous: () => NEITHER_WORDS,
  neither: () => NEITHER_WORDS,
};
const NEITHER_WORDS = ["the hub shows neither a Story nor a Superstory", "Open the hub and correct its sections: a Superstory has Parts and no Stages"] as const;

/** The neutral building: its reason, and the advice where there is one. While the records as a whole are not there, there is only the reason (FR-019). */
function unknownHubOf(facts: Facts, path: string): { object: WorldObject; state: string; note: string } {
  const problem = storyFacts(facts, path)?.hub;
  const [why, advice] = problem === undefined ? [wholeReason(facts) ?? REASON_WORDS.missing] : HUB_WORDS[problem](displayName(`${path.slice(path.lastIndexOf("/") + 1)}.md`));
  const said = advice === undefined ? why : `${why}. ${advice}`;
  return { object: { kind: "unknown-hub" }, state: `no information: ${said}`, note: `no information, ${said}` };
}

/** A Story whose row in the parts table reads `Paused` (Story v3.1/005, FR-033): the sign on its building and in its words. Its stages stay as its own hub records them. */
function pausedStory({ object, state, note }: ReturnType<typeof stagedOf>): ReturnType<typeof stagedOf> {
  return { object: { ...object, paused: true } as WorldObject, state: `paused, ${state}`, note: note === undefined ? "paused (recorded)" : `paused (recorded); ${note}` };
}

/** The checklist station: each parent slice's recorded state in order (the foundation draws up to 15 rows and aggregates beyond), or no rows at all when there is no information (D-8, FR-013). */
function tasksOf(facts: Facts, storyPath: string): { object: WorldObject; state: string; note?: string } {
  const story = storyFacts(facts, storyPath);
  const slices = story?.slices;
  if (Array.isArray(slices) && slices.length > 0) {
    const checked = slices.filter(Boolean).length;
    const aggregated = slices.length > MAX_ROWS ? `, row ${MAX_ROWS} stands for slices ${MAX_ROWS} to ${slices.length}` : "";
    return { object: { kind: "tasks-station", slices }, state: `${checked} of ${slices.length} parent ${slices.length === 1 ? "slice" : "slices"} checked (recorded)${aggregated}` };
  }
  const why = wholeReason(facts) ?? (slices === undefined || Array.isArray(slices) ? REASON_WORDS.missing : reasonOf(slices));
  return { object: { kind: "tasks-station", slices: undefined }, state: `no information: ${why}`, note: `the task list cannot be shown, ${why}` };
}

/** The object, the words and the note for a recognized entry, from the facts. */
function describe(kind: RecognizedKind, names: readonly string[], facts: Facts): { object: WorldObject | undefined; state: string; note?: string } {
  const versionPath = `${ONGOING_PATH}/${names[0]}`;
  const path = [ONGOING_PATH, ...names].join("/");
  // the Story a document belongs to is the folder it stands in
  const storyPath = path.slice(0, path.lastIndexOf("/"));
  switch (kind) {
    case "version": return folderOf(facts, versionPath);
    case "hub": return hubOf(facts, versionPath);
    case "issues": return noticeOf(facts, versionPath);
    case "blockers": return beaconOf(facts, versionPath);
    case "stories": return { object: { kind: "factory" }, state: "" };
    case "migration": return { object: { kind: "cargo-terminal" }, state: "" };
    case "story": return isPaused(facts, path) ? pausedStory(stagedOf(facts, path, "story")) : stagedOf(facts, path, "story");
    case "superstory": return superstoryOf(facts, path);
    case "superstory-hub": return superstoryHubOf(facts, storyPath);
    case "unknown-hub": return unknownHubOf(facts, path);
    case "story-hub": return stagedOf(facts, storyPath, "story-hub");
    case "reconcile": return stagedOf(facts, storyPath, "reconcile");
    case "tasks": return tasksOf(facts, storyPath);
    case "spec": return { object: { kind: "target-monument" }, state: "" };
    case "plan": return { object: { kind: "drafting-station" }, state: "" };
    case "sandbox": return { object: { kind: "glass-laboratory" }, state: "" };
    case "log": return { object: { kind: "implementation-journal" }, state: "" };
    case "fixes": return { object: { kind: "repair-workshop" }, state: "" };
    case "bay": return { object: { kind: "repair-bay" }, state: "" };
  }
}

// ---- the actions (Story v2/010, FR-005, FR-007, FR-008) ----------------------------------------------------------------------------------------------------------------------------------------
// An action is no file and no folder: it stands where these rules place it, in a level drawn from the observed state, and opens the composer. It never changes its look for anything.

/** What activating an action or an action control asks the composer for. */
export interface ActionRequest {
  readonly command: CommandId;
  readonly target: { readonly kind: TargetKind; readonly path: string | null };
}

export interface ActionSpec {
  readonly id: string;
  /** Its name, drawn on it and said in the entries' list. */
  readonly name: string;
  readonly object: WorldObject;
  readonly request: ActionRequest;
}

/** The prefixes of an action's, of a board slot's and of a Release action's identity, which no path can have. */
export const ACTION_PREFIX = "@action/";
export const BOARD_PREFIX = "@board/";
export const RELEASE_PREFIX = "@release/";
/**
 * The three places that stand before Ongoing's entrance sign in its root level (Story v2/011, FR-012, FR-022): the fruit tree's, the rocket's and an empty one, which makes the rocket stand
 * twice as far from the sign as the first version on its other side. They are places only: no entry, no row, nothing drawn by the scene.
 */
export const GROUND_PREFIX = "@ground/";
export const TREE_PLACE = `${GROUND_PREFIX}tree`;
export const ROCKET_PLACE = `${GROUND_PREFIX}rocket`;
export const GROUND_PLACES: readonly string[] = [TREE_PLACE, ROCKET_PLACE, `${GROUND_PREFIX}space`];
/** The Project README scroll'''s place (Story v3/008): before the tree'''s, and in the level only while the consumer supplies the README part (otherwise nothing is reserved). */
export const README_PLACE = `${GROUND_PREFIX}readme`;
/** The bare places of Ongoing'''s root, with the README'''s in front when there is one. */
export const groundPlacesOf = (readme: boolean): readonly string[] => (readme ? [README_PLACE, ...GROUND_PLACES] : GROUND_PLACES);
/** The box of the README's scroll and of its button, in px: its middle `along` the place from the foot, and its size before it is turned with the place. */
export const README_BOX = { along: 66, width: 128, height: 68 } as const;
/** The index of the empty place without a README, which stands in the middle when Ongoing's root is opened with nothing remembered; `openingPlaceOf` (`city.ts`) says where it opens with one. */
export const OPENING_PLACE = 2;
const NO_TARGET = { kind: "none", path: null } as const;

/** A version's recorded status, or `undefined` for every kind of "no information". */
function recordedStatus(facts: Facts, version: string): string | undefined {
  const status = versionFacts(facts, `${ONGOING_PATH}/${version}`)?.status;
  return typeof status === "string" ? status : undefined;
}

/** What "Report a defect" asks for in a version, or `undefined` where it is not offered: in every version that is not RECORDED `In Development` (Story v3.1.1/004, FR-002 to FR-004). */
const defectRequest = (facts: Facts, version: string): ActionRequest | undefined =>
  recordedStatus(facts, version) === "In Development" ? { command: "rdd-fix", target: { kind: "version", path: `${ONGOING_PATH}/${version}` } } : undefined;

/**
 * The actions of a level (`names` are the names below `knowledge/ongoing`): the launchpad at Ongoing's root; and, of a version RECORDED `In Development` and of no other, the unbuilt repair
 * workshop at the end of its own level (Story v3.1.1/004) and the ghost building at the end of its `stories/` folder and of each Superstory (a placement rule, not a judgment about any command).
 */
export function ongoingActions(facts: Facts): (names: readonly string[], rec: Recognized | undefined) => readonly ActionSpec[] {
  return (names, rec) => {
    if (names.length === 0) return [{ id: `${ACTION_PREFIX}new-version`, name: "New Version", object: { kind: "launchpad" }, request: { command: "rdd-register-version", target: NO_TARGET } }];
    const version = names[0] as string;
    if (rec?.kind === "version") {
      const request = defectRequest(facts, version);
      return request === undefined ? [] : [{ id: `${ACTION_PREFIX}fix/${version}`, name: "Report a defect", object: { kind: "unbuilt-workshop" }, request }];
    }
    if ((rec?.kind !== "stories" && rec?.kind !== "superstory") || recordedStatus(facts, version) !== "In Development") return [];
    // inside a Superstory a new Story is a part of it (Story v3.1/005, FR-023)
    if (rec.kind === "superstory") return [{ id: `${ACTION_PREFIX}new-story/${names.join("/")}`, name: "New Story", object: { kind: "ghost-building" }, request: { command: "rdd-specify", target: { kind: "superstory", path: `${ONGOING_PATH}/${names.join("/")}` } } }];
    return [{ id: `${ACTION_PREFIX}new-story/${version}`, name: "New Story", object: { kind: "ghost-building" }, request: { command: "rdd-specify", target: { kind: STORIES_FOLDER, path: `${ONGOING_PATH}/${version}/${STORIES_FOLDER}` } } }];
  };
}

/** The Story Actions Board of a recognized Story's level (FR-006, FR-032): it stands nowhere; a button on one of the Story's documents opens it. */
export interface BoardSpec {
  readonly id: string;
  /** The Story's folder, project-relative; the Superstory's, for a board of its two commands. */
  readonly story: string;
  /** The board is a Superstory's (Story v3.1/005, FR-021), which offers no stage command. */
  readonly superstory?: true;
}

/** The board of a level: every recognized Story's level has exactly one, and so has every Superstory's. Story 000's level has none. */
export function storyBoardOf(names: readonly string[], rec: Recognized | undefined): BoardSpec | undefined {
  if (rec?.kind !== "story" && rec?.kind !== "superstory") return undefined;
  return { id: `${BOARD_PREFIX}${names.join("/")}`, story: `${ONGOING_PATH}/${names.join("/")}`, ...(rec.kind === "superstory" ? { superstory: true } : {}) };
}

/**
 * The Release action of a version's level (Story v2/011, FR-004, FR-005): no entry and no place of its own, it belongs to the hub document of a version RECORDED `In Development`, and of
 * no other. What the records hold never disables it.
 */
export interface ReleaseSpec {
  readonly id: string;
  /** The hub document it stands on. */
  readonly hub: string;
  /** Its name in the entries' list. */
  readonly name: string;
  readonly request: ActionRequest;
}

export function releaseOf(facts: Facts): (names: readonly string[]) => ReleaseSpec | undefined {
  return (names) => {
    const version = names[0];
    if (names.length !== 1 || version === undefined || recordedStatus(facts, version) !== "In Development") return undefined;
    const path = `${ONGOING_PATH}/${version}`;
    return { id: `${RELEASE_PREFIX}${version}`, hub: `${path}/${version}.md`, name: `Release ${version}`, request: { command: "rdd-release-version", target: { kind: "version", path } } };
  };
}

/** Why nothing starts in a version, or `undefined` for one recorded `In Development`: one status decides it for a new Story, a defect, a release and a rename. */
export function closedWords(facts: Facts, version: string): string | undefined {
  const status = recordedStatus(facts, version);
  return status === "In Development" ? undefined : status === undefined ? `${version}'s status cannot be read` : `${version} is recorded ${status}`;
}

/** The words for a version's level where neither Release nor Report a defect stands, or `undefined` where both do. */
function releaseWords(facts: Facts, version: string): string | undefined {
  const why = closedWords(facts, version);
  return why === undefined ? undefined : `No release or defect action: ${why}.`;
}

/** The action a recognized entry (`names` below `knowledge/ongoing`) offers beside what it is: a real repair workshop's defect command, for the version it belongs to. */
export function entryActions(facts: Facts): (names: readonly string[], rec: Recognized | undefined) => ActionRequest | undefined {
  return (names, rec) => (rec?.kind === "fixes" ? defectRequest(facts, names[0] as string) : undefined);
}

/** The words for a `stories/` or a Superstory's level where no New Story action stands (FR-005), or `undefined` where one does. */
function placementWords(facts: Facts, version: string): string | undefined {
  const why = closedWords(facts, version);
  return why === undefined ? undefined : `No New Story action: ${why}.`;
}

/** The recognizer of Ongoing's entries, with the recorded facts it draws their states from. Total: a failure for an entry gives the generic entry. */
export function ongoingRecognizer(facts: Facts = initialFacts()): Recognizer {
  return (names, entry, ancestors) => {
    try {
      const kind = kindOf(names, entry, ancestors, facts);
      if (kind === undefined) return undefined;
      const { object, state, note } = describe(kind, names, facts);
      return { kind, object, words: WORDS[kind], state, ...(note === undefined ? {} : { note }) };
    } catch {
      return undefined;
    }
  };
}

// ---- the words of Ongoing (FR-027) -----------------------------------------------------------------------------------------------------------------------------------------------------------

/** What is said of the records as a whole: that nothing can be shown from them, and why, or that they are read under an unfrozen contract. */
export function recordLines(facts: Facts): readonly string[] {
  if (facts.kind === "unsupported") return [`Status and progress cannot be shown: ${UNSUPPORTED_WORDS}.`];
  if (facts.kind === "failed") return ["The records could not be read: status and progress are not shown."];
  return facts.kind === "read" && facts.development ? ["Status and progress are read under an unfrozen development record contract."] : [];
}

interface Known {
  readonly name: string;
  readonly rec?: Recognized | undefined;
}

/**
 * The sentences about Ongoing that depend on the records, each exactly when its condition holds: which versions are in development; that no state can be shown (no record
 * contract, or the records could not be read); that the records are read under an unfrozen development contract; and, for the selected entry that carries a state with no
 * information, why. `known` is what the city knows of its entries, by id.
 */
export function ongoingCaptions(facts: Facts, known: ReadonlyMap<string, Known>): (path: readonly string[], selectedId: string | null) => string[] {
  return (path, selectedId) => {
    const lines: string[] = [...recordLines(facts)];
    if (facts.kind === "read") {
      if (path.length === 0) {
        const versions = [...known.entries()].filter(([, info]) => info.rec?.kind === "version");
        if (versions.length > 0) {
          const running = versions.filter(([id]) => facts.versions[id]?.status === "In Development").map(([, info]) => info.name);
          lines.push(running.length === 0 ? "No version is recorded in development." : running.length === 1 ? `In development: ${running[0]}.` : `Several versions are in development: ${running.join(", ")}.`);
        }
      }
    }
    const version = path[0];
    if (path.length === 1 && version !== undefined && known.get(`${ONGOING_PATH}/${version}`)?.rec?.kind === "version") {
      const why = releaseWords(facts, version);
      if (why !== undefined) lines.push(why);
    }
    const kind = known.get(`${ONGOING_PATH}/${path.join("/")}`)?.rec?.kind;
    if (version !== undefined && (kind === "stories" || kind === "superstory")) {
      const why = placementWords(facts, version);
      if (why !== undefined) lines.push(why);
    }
    const note = selectedId === null ? undefined : known.get(selectedId)?.rec?.note;
    if (selectedId !== null && note !== undefined) lines.push(`${known.get(selectedId)?.name}: ${note}.`);
    return lines;
  };
}
