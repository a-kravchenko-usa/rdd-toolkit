// Story v2/010 Sandbox (mock): what the Story actions board shows for one mock Story, read from its six recorded stage rows. The suggestion is
// guidance.ts's (FR-004), less any action the board does not offer; the offered actions are storyActionRules.ts's. Nothing is invented: rows
// that cannot be read are shown as unreadable.

import type { Command, Mark } from "../../05-architecture-gallery/constructionBoard.js";
import { suggest } from "./guidance.js";
import { drawn, type CommandId, type MockEntry, type MockVersion, type Recorded } from "./mock.js";
import { accessOf, type Records } from "./storyActionRules.js";

const NAMES = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
const MARKS: Record<Recorded, Mark> = { "Not Started": "none", "In Progress": "active", "Awaiting Approval": "awaiting", Completed: "done", Skipped: "skipped" };
const commandOf = (id: CommandId): Command | undefined => NAMES.find((n) => `rdd-${n.toLowerCase()}` === id);

export function boardRecords(rows: readonly Recorded[] | undefined, version: MockVersion | undefined, missing: readonly Command[]): Records {
  const released = version?.status === "Released" ? version.id : undefined;
  if (rows === undefined || rows.length !== 6) {
    return { marks: ["none", "none", "none", "none", "none", "none"], unknown: true, suggested: [], note: "The Story's stages cannot be read", ...(released === undefined ? {} : { released }) };
  }
  const marks = rows.map((r) => MARKS[r]) as unknown as Records["marks"];
  const [, , sandbox, tasks, implement] = marks;
  const open = (m: Mark): boolean => m === "active" || m === "awaiting";
  // a return from Implement shows as Sandbox (or its Tasks) under way while Implement has begun
  const iteration = implement !== "none" && implement !== "done" && (open(sandbox) || open(tasks));
  const base: Records = { marks, iteration, suggested: [], note: "", missing, ...(released === undefined ? {} : { released }) };

  const guidance = suggest(rows, version);
  // during a return the open round is what is next; guidance.ts has nothing to say there, the rows being out of order
  const wanted: Command[] = iteration ? (marks[2] === "active" ? ["Sandbox"] : marks[3] === "active" ? ["Tasks"] : []) : guidance.commands.flatMap((id) => commandOf(id) ?? []);
  const suggested = wanted.filter((c) => accessOf(c, base).kind !== "closed");
  const waiting = marks.findIndex((m) => m === "awaiting");
  const [first] = suggested;
  const note =
    released !== undefined ? `${released} is recorded Released`
    : first !== undefined ? (first === "Sandbox" && wanted.includes("Tasks") ? "Suggested: Sandbox (run it, or tell it to skip)" : `Suggested: ${marks[NAMES.indexOf(first)] === "active" ? "continue " : ""}${first}`)
    : waiting !== -1 ? `${NAMES[waiting]} is awaiting your approval`
    : marks.every((m) => m === "done" || m === "skipped") ? "Story completed"
    : guidance.words;
  return { ...base, suggested, note };
}

/** Other recorded rows to look at the board and the console in: the level's Story is shown as if it recorded these. Mock only. */
export const REVIEW_RECORDS: readonly { id: string; title: string; rows: readonly Recorded[] }[] = [
  { id: "tried", title: "Sandbox completed", rows: ["Completed", "Completed", "Completed", "Not Started", "Not Started", "Not Started"] },
  { id: "round", title: "Second Sandbox round", rows: ["Completed", "Completed", "In Progress", "Completed", "In Progress", "Not Started"] },
  { id: "retask", title: "Second round: Tasks again", rows: ["Completed", "Completed", "Completed", "In Progress", "In Progress", "Not Started"] },
  { id: "complete", title: "Completed Story", rows: ["Completed", "Completed", "Completed", "Completed", "Completed", "Completed"] },
];

export function withRecords(entries: readonly MockEntry[], review: string): MockEntry[] {
  const rows = REVIEW_RECORDS.find((r) => r.id === review)?.rows;
  return entries.map((e) => (rows === undefined || e.story === undefined ? e : { ...e, story: { ...e.story, stages: rows }, object: { kind: "control-console", stages: drawn(rows) } }));
}
