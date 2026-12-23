import type { CommandId } from "@rdd-toolkit/agents/invocation";
import type { Facts, Recorded, StageTerm } from "../world/index.js";

// THE BOARD'S GUIDANCE (Story v2/010, FR-004, FR-029; plan §2.7): which of the six Story shortcuts the Story Actions Board offers, and which command it suggests. Pure functions of the six
// recorded stage rows, the version's recorded status and the installed commands.
//
// It is GRAPHICAL GUIDANCE ABOUT THE BOARD'S OWN SHORTCUTS and nothing else (UD-1): it enforces nothing, the server holds none of it, no dispatch is refused on it, and every command stays
// usable in a terminal, where the installed Skill decides. A shortcut is withheld only when the rows, read validly and in a recognizable order, show unambiguously that its Skill's stated
// precondition is unmet; where they cannot decide, it stays offered, with words. Each rule names the gate it mirrors, so that a change of the methodology is traced to the line to revise.

export const STAGES = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_COMMANDS: Readonly<Record<Stage, CommandId>> = {
  Specify: "rdd-specify",
  Plan: "rdd-plan",
  Sandbox: "rdd-sandbox",
  Tasks: "rdd-tasks",
  Implement: "rdd-implement",
  Reconcile: "rdd-reconcile",
};

export type Access = { readonly kind: "offered" } | { readonly kind: "direction"; readonly why: string } | { readonly kind: "withheld"; readonly why: string };

export interface GuidedInput {
  /** The six rows in contract order; `undefined` for a row that cannot be read, whatever the reason. */
  readonly rows: readonly (StageTerm | undefined)[];
  /** The version's name, for the words. */
  readonly version: string;
  /** The version's recorded status, or `undefined` when it cannot be read. */
  readonly status: string | undefined;
  /** Why a command cannot be run here at all (FR-002), or `undefined`. */
  readonly unavailable: (command: CommandId) => string | undefined;
}

export interface GuidedRow {
  readonly stage: Stage;
  readonly command: CommandId;
  readonly state: StageTerm | undefined;
  readonly access: Access;
  /** Why this row's command is suggested, from the records; absent when it is not. */
  readonly suggested?: string;
}

export interface Guidance {
  readonly rows: readonly GuidedRow[];
  /** The board's foot note: what is suggested, or why nothing is. */
  readonly note: string;
  /** The stages suggested, in order. */
  readonly suggested: readonly Stage[];
  /** The Story is a part whose row in its Superstory's table reads `Paused` (Story v3.1/005, FR-033). It is said, and changes no row and no suggestion. */
  readonly paused?: true;
}

const offered: Access = { kind: "offered" };
const direction = (why: string): Access => ({ kind: "direction", why });
const withheld = (why: string): Access => ({ kind: "withheld", why });

export const UNREADABLE = "the Story's stages cannot be read";
export const UNRECOGNIZABLE = "the Story's stages are not in a recognizable order: no guidance";

const finished = (term: StageTerm): boolean => term === "Completed" || term === "Skipped";
const beyond = (term: StageTerm): boolean => term !== "Not Started";

type Rows = readonly [StageTerm, StageTerm, StageTerm, StageTerm, StageTerm, StageTerm];

/** Whether the rows are a combination no path of the methodology produces (plan §2.7.1). */
export function unrecognizable([specify, plan, sandbox, tasks, implement, reconcile]: Rows): boolean {
  // (a) a later stage begun while Specify is not Completed: every later stage begins only after the specification's approval, and corrections never reopen Specify.
  if (specify !== "Completed" && [plan, sandbox, tasks, implement, reconcile].some(beyond)) return true;
  // (b) a stage after Plan begun while Plan is Not Started: Plan never returns to Not Started (only Sandbox does, for revalidation).
  if (plan === "Not Started" && [sandbox, tasks, implement, reconcile].some(beyond)) return true;
  // (c) Implement or Reconcile begun while Tasks is Not Started: implementation begins only from approved tasks, and Tasks never returns to Not Started.
  if (tasks === "Not Started" && [implement, reconcile].some(beyond)) return true;
  // (d) Reconcile begun while an iteration is open: it starts only with Plan, Tasks and Implement Completed and Sandbox Completed or Skipped.
  return beyond(reconcile) && !(plan === "Completed" && tasks === "Completed" && implement === "Completed" && finished(sandbox));
}

/** The gates of the six stage Skills, for rows in a recognizable order of a Story that is not closed (plan §2.7.2). */
function matrix(stage: Stage, [specify, plan, sandbox, tasks, implement]: Rows): Access {
  const begun = beyond(implement);
  const underWay = (term: StageTerm): boolean => term === "In Progress" || term === "Awaiting Approval";
  switch (stage) {
    // rdd-specify: "Accept only Stories whose Specify stage is `Not Started` or `In Progress`"; rdd-plan and rdd-sandbox: a refinement "must never invoke `/rdd-specify`".
    case "Specify":
      if (specify === "Completed") return withheld("approved: corrections go through Plan");
      return specify === "Awaiting Approval" ? withheld("awaits your approval, in its conversation") : offered;
    // rdd-plan: "Require explicit PO approval of the specification"; "If implementation has already started, stop and obtain PO direction".
    case "Plan":
      if (specify !== "Completed") return withheld("needs an approved specification");
      return begun ? direction("implementation has begun") : offered;
    // rdd-sandbox: "Require explicit PO approval of the current specification and plan. If implementation has already started, proceed only under an implementation iteration
    // that the PO has explicitly authorized".
    case "Sandbox":
      if (plan !== "Completed") return withheld("needs an approved plan");
      return begun && !underWay(sandbox) ? direction("implementation has begun: a return needs your authorization") : offered;
    // rdd-tasks: "Require explicit PO approval of the current specification and plan, and Sandbox `Completed` or explicitly `Skipped`"; after implementation began, only under an
    // implementation iteration whose Sandbox is `Completed`.
    case "Tasks":
      if (plan !== "Completed") return withheld("needs an approved plan");
      if (!finished(sandbox)) return withheld("needs Sandbox completed or skipped");
      return begun && !underWay(tasks) ? direction("only within an authorized return whose Sandbox is completed") : offered;
    // rdd-implement: "Require current approved Specification, Plan and Tasks, and Sandbox `Completed` or explicitly `Skipped`".
    case "Implement":
      if (plan !== "Completed") return withheld("needs an approved plan");
      if (!finished(sandbox)) return withheld("Sandbox is not finished");
      return tasks === "Completed" ? offered : withheld("needs approved tasks");
    // rdd-reconcile: "Require … Sandbox `Completed` or explicitly `Skipped`, and Implement `Completed`, with no implementation iteration open".
    case "Reconcile":
      if (implement !== "Completed") return withheld("needs Implement completed");
      return finished(sandbox) && tasks === "Completed" && plan === "Completed" ? offered : withheld("a return is still open");
  }
}

/** The whole-Story rules, in order, then the per-command table (plan §2.7.2). */
function accessOf(stage: Stage, input: GuidedInput, rows: Rows | undefined, ordered: boolean): Access {
  // 1. FR-002: the command's Skill is not installed, or no command can be run here.
  const unavailable = input.unavailable(STAGE_COMMANDS[stage]);
  if (unavailable !== undefined) return withheld(unavailable);
  // 2. every stage Skill: "If the version is `Released`, stop and ask the Product Owner".
  if (input.status === "Released") return withheld(`${input.version} is recorded Released`);
  // 3. rows that cannot be read, or that no path of the methodology produces, withhold nothing.
  if (rows === undefined || !ordered) return offered;
  // 4. a closed Story: only its Reconcile row closes it, and no stage defines re-entry afterwards (UD-5).
  if (rows[5] === "Completed") return withheld("Story completed");
  return matrix(stage, rows);
}

interface Suggestion {
  readonly stages: ReadonlyMap<Stage, string>;
  readonly note: string;
}

const nothing = (note: string): Suggestion => ({ stages: new Map(), note });
const commandName = (stage: Stage): string => (stage === "Sandbox" ? "Sandbox (run it, or tell it to skip)" : stage);

/** The first that applies decides (FR-004; plan §2.7.3). A suggestion never names a model, an effort or a destination, and never withholds anything. */
function suggestion(input: GuidedInput, rows: Rows | undefined, ordered: boolean, access: (stage: Stage) => Access): Suggestion {
  if (input.status === "Released") return nothing(`${input.version} is recorded Released`);
  if (input.status !== "In Development") return nothing(`No suggestion: ${input.version} is not recorded In Development`);
  if (rows === undefined) return nothing(`No guidance: ${UNREADABLE}`);
  if (!ordered) return nothing(`No guidance: ${UNRECOGNIZABLE.replace(": no guidance", "")}`);
  const offers = (stage: Stage): boolean => access(stage).kind === "offered";
  const running = STAGES.filter((_, index) => rows[index] === "In Progress");
  if (running.length > 0) {
    const suggested = running.filter(offers);
    if (suggested.length === 0) return nothing(`No suggestion: ${running.join(" and ")} is in progress and its command is not offered`);
    return { stages: new Map(suggested.map((stage) => [stage, `${stage} is recorded In Progress`])), note: `Suggested: continue ${suggested.join(" and ")}` };
  }
  const waiting = STAGES.filter((_, index) => rows[index] === "Awaiting Approval");
  if (waiting.length > 0) return nothing(`${waiting.join(" and ")} is awaiting your approval, given in the agent's conversation`);
  if (rows.every(finished)) return nothing("Story completed");
  const first = rows.findIndex((term) => term === "Not Started");
  const stage = STAGES[first] as Stage;
  if (!offers(stage)) {
    const held = access(stage);
    return nothing(`No suggestion: ${stage}${held.kind === "offered" ? "" : ` ${held.why}`}`);
  }
  const before = first === 0 ? "" : `${STAGES[first - 1] as Stage} is recorded ${rows[first - 1] as StageTerm} and `;
  return { stages: new Map([[stage, `${before}${stage} ${first === 0 ? "is recorded " : ""}Not Started`]]), note: `Suggested: ${commandName(stage)}` };
}

/** The board's rows and foot note for one Story. */
export function guide(input: GuidedInput): Guidance {
  const rows = input.rows.length === STAGES.length && input.rows.every((term) => term !== undefined) ? (input.rows as unknown as Rows) : undefined;
  const ordered = rows !== undefined && !unrecognizable(rows);
  const access = (stage: Stage): Access => accessOf(stage, input, rows, ordered);
  const suggested = suggestion(input, rows, ordered, access);
  return {
    rows: STAGES.map((stage, index): GuidedRow => {
      const reason = suggested.stages.get(stage);
      return { stage, command: STAGE_COMMANDS[stage], state: input.rows[index], access: access(stage), ...(reason === undefined ? {} : { suggested: reason }) };
    }),
    // why no guidance applies is always said, even where the version's status already says why nothing is suggested
    note: input.status !== "Released" && (rows === undefined || !ordered) ? (rows === undefined ? `No guidance: ${UNREADABLE}` : UNRECOGNIZABLE) : suggested.note,
    suggested: STAGES.filter((stage) => suggested.stages.has(stage)),
  };
}

const read = (value: Recorded<StageTerm> | undefined): StageTerm | undefined => (typeof value === "string" ? value : undefined);

/** What the board knows of the Story at `storyPath` from the records as last delivered. */
export function guidedInput(facts: Facts, storyPath: string, unavailable: GuidedInput["unavailable"]): GuidedInput {
  const segments = storyPath.split("/");
  const version = segments[2] ?? "the version";
  const story = facts.kind === "read" ? facts.stories[storyPath] : undefined;
  const status = facts.kind === "read" ? facts.versions[segments.slice(0, 3).join("/")]?.status : undefined;
  return {
    rows: STAGES.map((_, index) => read(story?.stages[index])),
    version,
    status: typeof status === "string" ? status : undefined,
    unavailable,
  };
}
