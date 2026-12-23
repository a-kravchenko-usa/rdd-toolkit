// Story v3.1/005 Sandbox (mock only): what a Superstory's building is told, and the states it has to show (FR-004, FR-005, FR-032). Nothing here reads a project.

export type PartStatus = "proposed" | "not-started" | "in-progress" | "paused" | "completed" | "removed" | "unknown";

export interface Superstory {
  /** The parts in the table's order; `undefined`: the table cannot be read. */
  readonly parts: readonly PartStatus[] | undefined;
  /** The closure field; `undefined`: it cannot be read. */
  readonly closed: boolean | undefined;
  /** A nested Story's stage awaits approval (a proposed part waits by itself). */
  readonly awaiting?: boolean;
  /** The table has differed from a part's own hub for long enough. */
  readonly outOfDate?: boolean;
}

export interface Look {
  /** What is drawn one by one: every part that is not removed. */
  readonly parts: readonly PartStatus[] | undefined;
  readonly count: { readonly finished: number; readonly total: number } | undefined;
  readonly proposed: number;
  readonly inProgress: number;
  readonly paused: number;
  readonly waiting: boolean;
  readonly closed: boolean | undefined;
  readonly outOfDate: boolean;
}

/** The one counting rule (FR-005): removed and proposed parts are not in the total, and one unreadable row leaves no count at all. */
export function lookOf(story: Superstory): Look {
  const all = story.parts;
  const of = (status: PartStatus): number => all?.filter((part) => part === status).length ?? 0;
  const total = all === undefined ? 0 : all.length - of("removed") - of("proposed");
  return {
    parts: all?.filter((part) => part !== "removed"),
    count: all === undefined || of("unknown") > 0 ? undefined : { finished: of("completed"), total },
    proposed: of("proposed"),
    inProgress: of("in-progress"),
    paused: of("paused"),
    waiting: of("proposed") > 0 || story.awaiting === true,
    closed: story.closed,
    outOfDate: story.outOfDate === true,
  };
}

/** The words of the entries' list, as Studio would say them. */
export function wordsOf(look: Look): string {
  const said: string[] = [];
  if (look.count === undefined) said.push("parts: no information");
  else if (look.count.total === 0) said.push("no part is approved yet");
  else said.push(`${look.count.finished} of ${look.count.total} parts finished`);
  if (look.inProgress > 0) said.push(`${look.inProgress} in progress`);
  if (look.paused > 0) said.push(`${look.paused} paused`);
  if (look.proposed > 0) said.push(`${look.proposed} ${look.proposed === 1 ? "part waits" : "parts wait"} for your decision`);
  else if (look.waiting) said.push("a stage awaits your approval");
  said.push(look.closed === undefined ? "closure: no information" : look.closed ? "closed" : "not closed");
  if (look.outOfDate) said.push("the table is out of date");
  return said.join(", ");
}

const times = (count: number, status: PartStatus): PartStatus[] => Array.from({ length: count }, () => status);

export interface Case {
  readonly id: string;
  readonly title: string;
  readonly story: Superstory;
}

export const TWO: Case = { id: "two", title: "2 parts", story: { parts: ["completed", "in-progress"], closed: false } };
export const TWELVE: Case = {
  id: "twelve",
  title: "12 parts, several states at once",
  story: { parts: [...times(5, "completed"), "in-progress", "paused", ...times(5, "not-started"), "proposed", "removed"], closed: false },
};
export const SEVERAL: Case = { id: "several", title: "4 parts, several states at once", story: { parts: ["completed", "completed", "in-progress", "paused", "proposed", "removed"], closed: false } };
export const TWENTY: Case = { id: "twenty", title: "20 parts", story: { parts: [...times(9, "completed"), ...times(2, "in-progress"), ...times(9, "not-started")], closed: false } };

/** Every state FR-032 names, each alone where it can be. */
export const STATES: readonly Case[] = [
  { id: "nothing", title: "Nothing started", story: { parts: times(4, "not-started"), closed: false } },
  { id: "progress", title: "In progress", story: { parts: ["completed", "in-progress", "not-started", "not-started"], closed: false } },
  { id: "paused", title: "Paused", story: { parts: ["completed", "paused", "not-started", "not-started"], closed: false } },
  { id: "waiting", title: "Waiting for you: a proposed part", story: { parts: ["completed", "not-started", "not-started", "proposed"], closed: false } },
  { id: "approval", title: "Waiting for you: a stage awaits approval", story: { parts: ["completed", "in-progress", "not-started", "not-started"], closed: false, awaiting: true } },
  SEVERAL,
  { id: "all-done", title: "All finished, not closed", story: { parts: times(4, "completed"), closed: false } },
  { id: "closed", title: "Closed", story: { parts: times(4, "completed"), closed: true } },
  { id: "stale", title: "Table out of date", story: { parts: ["completed", "in-progress", "not-started", "not-started"], closed: false, outOfDate: true } },
  { id: "row", title: "One row unreadable", story: { parts: ["completed", "in-progress", "unknown", "not-started"], closed: false } },
  { id: "table", title: "The table is unreadable", story: { parts: undefined, closed: false } },
  { id: "unapproved", title: "Only proposed parts", story: { parts: ["proposed", "proposed"], closed: false } },
  TWO,
  TWELVE,
  TWENTY,
];

// ---- the banner (second round): one icon and the count ---------------------------------------------------------------------------------------------------------------------------------

export type BannerIcon = "waiting" | "in-progress" | "paused" | "not-started" | "finished";
/** What the banner carries. Neither an icon nor "no information": the records fit none of the Product Owner's five cases. */
export interface Banner { readonly icon?: BannerIcon; readonly text?: string }

/** The first that is true, in the Product Owner's order; a table with a row that cannot be read, or a closure that cannot be read, gives no information. */
export function bannerOf(story: Superstory): Banner {
  const look = lookOf(story);
  if (look.count === undefined || look.closed === undefined) return { text: "no information" };
  const { finished, total } = look.count;
  const text = total === 0 ? {} : { text: `${finished}/${total}` };
  if (look.waiting) return { icon: "waiting", ...text };
  if (look.inProgress > 0) return { icon: "in-progress", ...text };
  if (look.paused > 0) return { icon: "paused", ...text };
  if (total > 0 && look.parts!.every((part) => part === "not-started")) return { icon: "not-started", ...text };
  if (look.closed) return { icon: "finished", ...text };
  return total === 0 ? { text: "no parts" } : text;
}

export const BANNERS: readonly Case[] = [
  { id: "waiting", title: "Waits for your decision (one part is also in progress, one paused)", story: SEVERAL.story },
  { id: "in-progress", title: "In progress (one part is also paused)", story: { parts: ["completed", "completed", "in-progress", "paused"], closed: false } },
  { id: "paused", title: "Paused", story: { parts: ["completed", "completed", "paused", "not-started"], closed: false } },
  { id: "not-started", title: "Not started", story: { parts: times(4, "not-started"), closed: false } },
  { id: "finished", title: "Finished (closed)", story: { parts: times(4, "completed"), closed: true } },
  { id: "unread", title: "The records cannot be read", story: { parts: undefined, closed: undefined } },
  { id: "many", title: "In progress, a two-digit count", story: { parts: [...times(11, "completed"), "in-progress", ...times(12, "not-started")], closed: false } },
];
/** Records that fit none of the five; what the banner shows for them is a proposal. */
export const UNFITTING: readonly Case[] = [
  { id: "between", title: "Between two parts: some finished, none in progress or paused", story: { parts: ["completed", "completed", "not-started", "not-started"], closed: false } },
  { id: "not-closed", title: "All finished, but not closed", story: { parts: times(4, "completed"), closed: false } },
  { id: "no-parts", title: "No part left: none listed, or all removed", story: { parts: ["removed"], closed: false } },
  { id: "only-proposed", title: "Only proposed parts: the icon fits, but there is no count", story: { parts: ["proposed", "proposed"], closed: false } },
];

/** The counts the flag must carry, up to 999 parts. */
export const COUNTS: readonly Case[] = [
  { id: "2-4", title: "2/4", story: SEVERAL.story },
  { id: "7-12", title: "7/12", story: { parts: [...times(7, "completed"), "in-progress", ...times(4, "not-started")], closed: false } },
  { id: "0-999", title: "0/999", story: { parts: times(999, "not-started"), closed: false } },
  { id: "128-999", title: "128/999", story: { parts: [...times(128, "completed"), "in-progress", ...times(870, "not-started")], closed: false } },
  { id: "999-999", title: "999/999", story: { parts: times(999, "completed"), closed: true } },
];
