// Story v2/010 Sandbox (mock): which of the six actions the guided board would offer, for mock Story records. Each rule below is taken from the gate the
// methodology or the stage's Skill already states (named beside it). Where they state none, the action is NOT blocked: it says so instead.
// This proposes a change to Story v2/010 (today every command stays available); it restricts only this board, never the terminal.

import type { BoardState, Command } from "../../05-architecture-gallery/constructionBoard.js";

export type Access = { kind: "open" } | { kind: "you" | "unsettled" | "closed"; why: string };
export interface Records extends BoardState {
  /** A return from Implement to Sandbox that the Product Owner authorized and that is not yet through its Tasks. */
  iteration?: boolean;
  /** The version's name when it is recorded Released. */
  released?: string;
  /** The stage rows cannot be read: nothing is shown as if it were recorded. */
  unknown?: true;
  /** Commands whose Skill is not installed in the project. */
  missing?: readonly Command[];
}

const open: Access = { kind: "open" };
const closed = (why: string): Access => ({ kind: "closed", why });
const you = (why: string): Access => ({ kind: "you", why });
const unsettled = (why: string): Access => ({ kind: "unsettled", why });

export function accessOf(command: Command, { marks, iteration = false, released, unknown, missing }: Records): Access {
  if (missing?.includes(command) === true) return closed("Not installed in this project");
  // every stage Skill: the Story's version must be recorded In Development
  if (released !== undefined) return closed(`${released} is recorded Released`);
  if (unknown) return you("the Story's stages cannot be read");
  const [specify, plan, sandbox, tasks, implement, reconcile] = marks;
  const finished = (m: string): boolean => m === "done" || m === "skipped";
  const reconciled = reconcile === "done";
  const begun = implement !== "none";
  switch (command) {
    case "Specify":
      // rdd-plan, rdd-sandbox: later refinement "must never invoke /rdd-specify again"; before approval, revisions are made in it
      return specify === "done" ? closed("Approved; corrections go through Plan") : open;
    case "Plan":
      // rdd-plan entry: an approved specification; once implementation began, it needs the Product Owner's direction
      if (specify !== "done") return closed("Needs an approved specification");
      if (reconciled) return unsettled("no rule for a closed Story");
      return begun ? you("implementation has begun") : open;
    case "Sandbox":
      // rdd-sandbox entry: approved specification and plan; after implementation began, only an authorized iteration
      if (plan !== "done") return closed("Needs an approved plan");
      if (reconciled) return unsettled("no rule for a closed Story");
      if (begun && !iteration) return you("authorize a return from Implement");
      return sandbox === "skipped" ? unsettled("running it after a recorded skip") : open;
    case "Tasks":
      // rdd-tasks entry: approved plan, Sandbox Completed or Skipped; once implementation began, only inside an iteration
      if (plan !== "done") return closed("Needs an approved plan");
      if (!finished(sandbox)) return closed(sandbox === "none" ? "Needs Sandbox done or skipped first" : "Sandbox is not finished");
      return begun && !iteration ? closed("Implementation began: return through Sandbox") : open;
    case "Implement":
      // rdd-implement entry: approved tasks; paused during an iteration; it executes the unchecked slices
      if (tasks !== "done") return closed("Needs approved tasks");
      if (iteration) return closed("Paused until this round's tasks are approved");
      return implement === "done" ? closed("No unchecked slice is left") : open;
    case "Reconcile":
      // rdd-reconcile entry: Implement Completed and no iteration open
      if (reconciled) return unsettled("a second reconciliation");
      return implement !== "done" || iteration ? closed("Needs Implement completed") : open;
  }
}
