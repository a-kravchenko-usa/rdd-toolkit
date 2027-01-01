import type { Seen } from "./views.js";

// WHICH PART A SMALL WINDOW SHOWS (Story v3.2/002, plan 4.2; FR-051), as in the approved case: one at a time, chosen in the top line. Pure. What the user asks for comes into view by itself: a document that
// is opened, a command that is written, a terminal that is opened or started, and the question whether one may be closed.

export interface Moment {
  /** How many times a document has come forward. */
  readonly front: number;
  readonly composing: boolean;
  /** The terminals are known. */
  readonly live: boolean;
  readonly ids: readonly string[];
  readonly selected: string | undefined;
  /** The terminal that a command was typed into last. */
  readonly raised: object | undefined;
  /** The terminal that asks whether it may be closed. */
  readonly asking: string | undefined;
}

export interface Shown {
  readonly seen: Seen;
  /** Where the user was when a command began to be written: it is seen again when the command is cancelled. */
  readonly from: Seen;
}

export function seenAfter({ seen, from }: Shown, last: Moment, now: Moment): Shown {
  let next: Shown = { seen, from };
  if (now.front !== last.front) next = { ...next, seen: "documents" };
  if (now.composing !== last.composing) next = now.composing ? { seen: "documents", from: next.seen } : { ...next, seen: next.from };
  const opened = now.selected !== undefined && now.selected !== last.selected && last.live && !last.ids.includes(now.selected);
  if (opened || (now.raised !== last.raised && now.raised !== undefined) || (now.asking !== last.asking && now.asking !== undefined)) next = { ...next, seen: "terminals" };
  return next;
}

/** What is seen at first: what was, unless something waits for the user elsewhere. */
export const firstSeen = (left: Seen, { composing, asking }: Pick<Moment, "composing" | "asking">): Shown => ({ seen: asking !== undefined ? "terminals" : composing ? "documents" : left, from: composing ? "knowledge" : left });
