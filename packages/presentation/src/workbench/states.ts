import type { Facts, RegistryFacts, StageTerm } from "../world/facts.js";
import { STAGE_NAMES, reasonWords, wholeReason } from "../world/ongoing.js";
import { countWords, isPaused, superstoryAt } from "../world/superstory.js";
import { isNo, rowsOf } from "../foundation/index.js";

// THE STATES OF A ROW (Story v3.2/002, plan 3.8; FR-016, FR-017, FR-055): what is recorded about it, short enough for one line. Pure. Each value is as recorded; one that the records do not give is its
// own answer with its reason, and there is no default: "not known" is never a zero, never "Not started" and never nothing (BR-3 of the world's rules, which these are made of).

export type Mark = "completed" | "progress" | "awaiting" | "none" | "skipped" | "unknown";
const MARKS: Readonly<Record<StageTerm, Mark>> = { Completed: "completed", "In Progress": "progress", "Awaiting Approval": "awaiting", "Not Started": "none", Skipped: "skipped" };

export interface StageState {
  readonly name: (typeof STAGE_NAMES)[number];
  readonly mark: Mark;
  /** "completed", or "not known: recorded more than once". */
  readonly words: string;
  /** Implement at work, with its parent slices counted: "3 of 5". */
  readonly slices?: string | undefined;
}

const unknown = (why: string): string => `not known: ${why}`;
const storyAt = (facts: Facts, path: string) => (facts.kind === "read" && Object.hasOwn(facts.stories, path) ? facts.stories[path] : undefined);

/** The checked parent slices of all, or why there are none. */
export function slicesOf(facts: Facts, story: string): { readonly done: number; readonly all: number } | { readonly why: string } {
  const slices = storyAt(facts, story)?.slices;
  if (Array.isArray(slices) && slices.length > 0) return { done: slices.filter(Boolean).length, all: slices.length };
  return { why: wholeReason(facts) ?? reasonWords(slices === undefined || Array.isArray(slices) ? "missing" : slices.no) };
}

/** The six stages of a Story, in their order. */
export function stagesOf(facts: Facts, story: string): readonly StageState[] {
  const recorded = storyAt(facts, story)?.stages;
  const slices = slicesOf(facts, story);
  return STAGE_NAMES.map((name, at): StageState => {
    const value = recorded?.[at];
    if (typeof value !== "string") return { name, mark: "unknown", words: unknown(wholeReason(facts) ?? reasonWords(value === undefined ? "missing" : value.no)) };
    const mark = MARKS[value];
    return { name, mark, words: value.toLowerCase(), ...(name === "Implement" && mark === "progress" && "done" in slices ? { slices: `${String(slices.done)} of ${String(slices.all)}` } : {}) };
  });
}

export interface Standing {
  readonly text: string;
  readonly mark: Mark | "paused";
}

/** Where a Story stands: the first of its stages that is not known, else the one at work or waiting, else the next one. */
export function standingOf(facts: Facts, story: string): Standing {
  const stages = stagesOf(facts, story);
  const paused = isPaused(facts, story);
  const said = (text: string, mark: Mark): Standing => (paused ? { text: `Paused · ${text}`, mark: "paused" } : { text, mark });
  if (stages.every(({ mark }) => mark === "unknown")) return said(`Stages ${stages[0]!.words}`, "unknown");
  const lost = stages.find(({ mark }) => mark === "unknown");
  if (lost !== undefined) return said(`${lost.name} not known`, "unknown");
  const at = stages.find(({ mark }) => mark === "progress" || mark === "awaiting") ?? stages.find(({ mark }) => mark === "none");
  if (at === undefined) return said("All stages completed", "completed");
  if (at.slices !== undefined) return said(`${at.name}, ${at.slices}`, at.mark);
  return said(at.mark === "none" && at.name === "Specify" ? "Not started" : `${at.name} ${at.words}`, at.mark);
}

export interface CountState {
  /** "4", "4+" when some rows could not be read, "?" when nothing is known. */
  readonly short: string;
  readonly words: string;
  readonly known: boolean;
  /** Whether there is something to see: an open one, or one that is not known. */
  readonly some: boolean;
}
function registryOf(facts: Facts, value: RegistryFacts | undefined, one: string, many: string): CountState {
  const whole = wholeReason(facts);
  if (whole !== undefined || value === undefined || "no" in value) return { short: "?", words: `${many} ${unknown(whole ?? reasonWords(value === undefined || !("no" in value) ? "missing" : value.no))}`, known: false, some: true };
  const { open, unknownRows } = value;
  if (unknownRows === undefined) return { short: String(open), words: open === 0 ? `No ${many} open` : `${String(open)} ${open === 1 ? one : many} open`, known: true, some: open > 0 };
  return { short: open > 0 ? `${String(open)}+` : "?", words: `${open > 0 ? `At least ${String(open)} ${open === 1 ? one : many} open` : `Open ${many} not known`}: some rows ${reasonWords(unknownRows)}`, known: false, some: true };
}

export interface VersionStateWords {
  readonly text: string;
  readonly state: "development" | "released" | "unknown";
  /** Why the status is not known. */
  readonly why?: string | undefined;
  readonly issues: CountState;
  readonly blockers: CountState;
}
export function versionStateOf(facts: Facts, path: string): VersionStateWords {
  const version = facts.kind === "read" && Object.hasOwn(facts.versions, path) ? facts.versions[path] : undefined;
  const counts = { issues: registryOf(facts, version?.issues, "Issue", "Issues"), blockers: registryOf(facts, version?.blockers, "Release Blocker", "Release Blockers") };
  if (version?.status === "In Development") return { text: "In development", state: "development", ...counts };
  if (version?.status === "Released") return { text: typeof version.released === "string" ? `Released ${version.released}` : "Released", state: "released", ...counts };
  const status = version?.status;
  return { text: "Status not known", state: "unknown", why: wholeReason(facts) ?? reasonWords(typeof status === "object" ? status.no : "missing"), ...counts };
}

/** A Superstory's one line: its parts by the one counting rule, what waits for the user, and its closure. */
export function superstoryStateOf(facts: Facts, path: string): { readonly text: string; readonly known: boolean } {
  const superstory = superstoryAt(facts, path);
  const counted = superstory === undefined ? undefined : countWords(superstory);
  if (superstory === undefined || counted === undefined) return { text: "Parts not known", known: false };
  const proposed = (rowsOf(superstory) ?? []).filter(({ status }) => status === "Proposed").length;
  const { closed } = superstory;
  const text = [`${counted.charAt(0).toUpperCase()}${counted.slice(1)}`, ...(proposed > 0 ? [`${String(proposed)} proposed`] : []), ...(closed === null ? [] : [isNo(closed) ? "closure not known" : "closed"])].join(" · ");
  return { text, known: closed === null || !isNo(closed) };
}
