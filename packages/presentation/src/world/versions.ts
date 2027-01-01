import { STORIES_FOLDER } from "../../../core/src/shared/targets.js";
import type { Facts, RegistryFacts, VersionFacts } from "./facts.js";
import { countWords } from "./superstory.js";

// A VERSION'S LIFECYCLE (Story v2/011, plan §2.2): what the recorded facts say about the versions, as pure and total questions. It reads only `Facts` and the version folders its
// caller observed (`ongoing.ts` alone knows where a version stands, so no path is named here), stores nothing and never throws. Every state is what the project RECORDED: a status
// that is no value is unknown, never released and never in development (BR-6); "latest" is decided by the recorded release date alone, never by a version's name or number (BR-3).

export type Lifecycle = "in-development" | "released";

function versionOf(facts: Facts, versionPath: string): VersionFacts | undefined {
  return facts.kind === "read" && Object.hasOwn(facts.versions, versionPath) ? facts.versions[versionPath] : undefined;
}

/** The recorded lifecycle of a version, or `undefined` when its status is not a value, whatever the reason. */
export function lifecycleOf(facts: Facts, versionPath: string): Lifecycle | undefined {
  const status = versionOf(facts, versionPath)?.status;
  return status === "Released" ? "released" : status === "In Development" ? "in-development" : undefined;
}

/** The observed versions recorded `In Development`, in observation order, none preferred (FR-012). */
export function activeVersions(facts: Facts, observed: readonly string[]): string[] {
  return observed.filter((path) => lifecycleOf(facts, path) === "in-development");
}

export type Latest =
  | { readonly kind: "none" }
  /** Every version that shares the latest readable date; `incomplete` when a released version has no readable date. */
  | { readonly kind: "versions"; readonly paths: readonly string[]; readonly date: string; readonly incomplete: boolean }
  /** Released versions exist and none has a readable date. */
  | { readonly kind: "undetermined" };

/** The latest release among the observed versions (FR-013). */
export function latestRelease(facts: Facts, observed: readonly string[]): Latest {
  const released = observed.filter((path) => lifecycleOf(facts, path) === "released");
  if (released.length === 0) return { kind: "none" };
  const dated = released.flatMap((path) => {
    const date = versionOf(facts, path)?.released;
    return typeof date === "string" ? [{ path, date }] : [];
  });
  if (dated.length === 0) return { kind: "undetermined" };
  // `YYYY-MM-DD` orders as text
  const date = dated.reduce((latest, item) => (item.date > latest ? item.date : latest), dated[0]!.date);
  return { kind: "versions", paths: dated.filter((item) => item.date === date).map((item) => item.path), date, incomplete: dated.length < released.length };
}

/** A count the records give exactly, only in part, or not at all: never a default zero (FR-007). */
export type Count = { readonly kind: "known" | "at-least"; readonly count: number } | { readonly kind: "unknown" };

/** A Superstory that is not closed, or whose closure cannot be read (Story v3.1/005, FR-030). */
export interface UnclosedSuperstory {
  /** Its number ("004"). */
  readonly number: string;
  /** Its parts in words, by the one counting rule. */
  readonly parts: string;
  readonly closure: "not-closed" | "unknown";
}

export interface ReleaseFacts {
  /** Stories not recorded `Completed` at Reconcile; without those of the Superstories named in `superstories`, so that no part is told twice. */
  readonly unclosed: Count;
  /** Only where there is one: every Superstory of the version that is not recorded closed. */
  readonly superstories?: readonly UnclosedSuperstory[];
  readonly blockers: Count;
  readonly issues: Count;
}

const UNKNOWN: Count = { kind: "unknown" };
/** The Reconcile row of a Story's six stage rows. */
const RECONCILE_ROW = 5;

function countOf(registry: RegistryFacts | undefined): Count {
  if (registry === undefined || !("open" in registry)) return UNKNOWN;
  return { kind: registry.unknownRows === undefined ? "known" : "at-least", count: registry.open };
}

/** The Superstories of the version that are not recorded closed, by path. A closure comes from its field alone, never from the parts. */
function unclosedSuperstories(facts: Facts, versionPath: string): readonly (readonly [path: string, UnclosedSuperstory])[] {
  if (facts.kind !== "read" || versionOf(facts, versionPath) === undefined) return [];
  const prefix = `${versionPath}/${STORIES_FOLDER}/`;
  return Object.entries(facts.superstories ?? {}).flatMap(([path, superstory]) =>
    !path.startsWith(prefix) || typeof superstory.closed === "string" ? []
    : [[path, { number: path.slice(path.lastIndexOf("/") + 1).split("-")[0] ?? "", parts: countWords(superstory) ?? "parts: no information", closure: superstory.closed === null ? "not-closed" : "unknown" }] as const]);
}

function unclosedOf(facts: Facts, versionPath: string, without: readonly string[]): Count {
  if (facts.kind !== "read" || versionOf(facts, versionPath) === undefined) return UNKNOWN;
  const prefix = `${versionPath}/${STORIES_FOLDER}/`;
  let count = 0;
  let undetermined = 0;
  for (const [path, story] of Object.entries(facts.stories)) {
    if (!path.startsWith(prefix) || without.some((superstory) => path.startsWith(`${superstory}/`))) continue;
    const reconcile = story.stages[RECONCILE_ROW];
    if (reconcile === undefined || typeof reconcile !== "string") undetermined += 1;
    else if (reconcile !== "Completed") count += 1;
  }
  return { kind: undetermined === 0 ? "known" : "at-least", count };
}

/** What the records say about a version whose release is about to be recorded (FR-007). It informs and never enforces. */
export function releaseFacts(facts: Facts, versionPath: string): ReleaseFacts {
  const version = versionOf(facts, versionPath);
  const superstories = unclosedSuperstories(facts, versionPath);
  return { unclosed: unclosedOf(facts, versionPath, superstories.map(([path]) => path)), ...(superstories.length === 0 ? {} : { superstories: superstories.map(([, one]) => one) }), blockers: countOf(version?.blockers), issues: countOf(version?.issues) };
}

// ---- the confirmed release (plan §2.5) ----------------------------------------------------------------------------------------------------------------------------------------------------

/**
 * Which versions a newly adopted state CONFIRMS as released (FR-008, FR-011): a version whose last readable status was `In Development` and now reads `Released`. Only adopted records
 * confirm a release. The first reading of a version only seeds; a status that cannot be read, and a folder that is gone, change nothing. One per page: it is memory only.
 */
export class ConfirmationTracker {
  readonly #lastKnown = new Map<string, Lifecycle>();

  adopt(facts: Facts, observed: readonly string[]): string[] {
    const confirmed: string[] = [];
    for (const path of observed) {
      const now = lifecycleOf(facts, path);
      if (now === undefined) continue;
      if (now === "released" && this.#lastKnown.get(path) === "in-development") confirmed.push(path);
      this.#lastKnown.set(path, now);
    }
    return confirmed;
  }
}

/** How a sequence ends: its satellite becomes the persistent one only when that one then leads to a version of the batch, so that it never misrepresents the latest release. */
export function sequenceEnd(after: Latest, batch: readonly string[]): "join" | "fade" {
  return after.kind === "versions" && after.paths.some((path) => batch.includes(path)) ? "join" : "fade";
}

const listed = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`);

/** What is said once for a confirmed batch. `nameOf` gives a version's name; `undated` says whether a confirmed version's release date cannot be read; `leads`, what a version with a readable date is then. */
export function releaseCaption(batch: readonly string[], after: Latest, nameOf: (path: string) => string, undated: boolean, leads = (latest: string): string => `the satellite leads to ${latest}, the latest readable release date`): string {
  const confirmed = `${listed(batch.map(nameOf))} ${batch.length === 1 ? "is" : "are"} recorded Released.`;
  if (after.kind !== "versions") return `${confirmed} The latest release cannot be determined.`;
  const latest = listed(after.paths.map(nameOf));
  if (sequenceEnd(after, batch) === "join") return `${confirmed} The latest release is ${latest}.`;
  if (undated && after.incomplete) return `${confirmed} ${batch.length === 1 ? "Its release date cannot be read" : "A release date cannot be read"}: ${leads(latest)}.`;
  return `${confirmed} The latest release is still ${latest}.`;
}

/** The stages of the sequence, as the pad shows them; `undefined` when none plays. */
export type Stage = "quiet" | "flight" | "rise";

export interface ShortcutState {
  /** What the pad shows: the released version's rocket, nothing, or what the records give now. */
  readonly pad: "before" | "none" | "after";
  readonly rocketAvailable: boolean;
  /** What the persistent satellite's drawing shows: what it showed before the release, or what the records give now. */
  readonly satellite: "previous" | "after";
  readonly satelliteAvailable: boolean;
}

/**
 * Each shortcut's button follows its drawing (FR-015, PD-17): while the sequence changes what a drawing shows, that button cannot be pressed. `join`: the sequence's satellite becomes the
 * persistent one; a fading ending leaves the persistent satellite redrawn at once, so it stays available.
 */
export function shortcutState(stage: Stage | undefined, join: boolean): ShortcutState {
  const settled: ShortcutState = { pad: "after", rocketAvailable: true, satellite: "after", satelliteAvailable: true };
  if (stage === undefined || stage === "rise") return settled;
  return {
    pad: stage === "quiet" ? "before" : "none",
    rocketAvailable: false,
    satellite: join ? "previous" : "after",
    satelliteAvailable: !join,
  };
}
