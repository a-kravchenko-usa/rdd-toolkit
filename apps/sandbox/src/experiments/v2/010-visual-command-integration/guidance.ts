// Story v2/010 Sandbox case: FR-004's suggestion, derived from mock records. A prototype of the rule the plan's `guidance.ts` will hold;
// it never disables, hides or reorders anything (BR-12).

import type { CommandId, MockVersion, Recorded } from "./mock.js";

const NAMES = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
const COMMANDS: readonly CommandId[] = ["rdd-specify", "rdd-plan", "rdd-sandbox", "rdd-tasks", "rdd-implement", "rdd-reconcile"];
const done = (r: Recorded): boolean => r === "Completed" || r === "Skipped";

export interface Suggestion {
  commands: readonly CommandId[];
  /** The reason in words, drawn from the records. */
  words: string;
}

export function suggest(rows: readonly Recorded[] | undefined, version: MockVersion | undefined): Suggestion {
  if (version?.status !== "In Development") return { commands: [], words: `No suggestion: ${version?.id ?? "the version"} is not recorded In Development` };
  if (rows === undefined || rows.length !== 6) return { commands: [], words: "No suggestion: the Story's stages cannot be read" };
  const first = rows.findIndex((r) => !done(r));
  if (first === -1) return { commands: [], words: "No suggestion: every stage is recorded Completed or Skipped" };
  // inconsistent: a later stage recorded as more advanced than an earlier unfinished one
  if (rows.slice(first + 1).some((r) => r !== "Not Started")) return { commands: [], words: "No suggestion: the recorded stages are not in order" };
  const row = rows[first]!;
  const name = NAMES[first]!;
  const before = first === 0 ? "" : `${NAMES[first - 1]} is recorded ${rows[first - 1]} and `;
  if (row === "Awaiting Approval") return { commands: [], words: `${name} awaits the Product Owner's approval, given in the agent conversation` };
  if (row === "In Progress") return { commands: [COMMANDS[first]!], words: `${name} is recorded In Progress` };
  if (first === 2) return { commands: ["rdd-sandbox", "rdd-tasks"], words: `${before}Sandbox Not Started; Sandbox is optional, so Tasks too` };
  return { commands: [COMMANDS[first]!], words: `${before}${name} Not Started` };
}
