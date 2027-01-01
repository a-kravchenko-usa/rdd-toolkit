import type { Snapshot } from "../snapshot/index.js";
import { validateSnapshot, type Problem } from "../snapshot/validate.js";
import { versionsOf, worldOfArea } from "../world/city.js";
import type { AreaView } from "../world/view.js";
import { factsOf, initialFacts, type Facts } from "../world/facts.js";
import { LATEST_UNKNOWN, LATEST_UNSURE, satelliteShortcut, words, type VersionRef } from "../world/shortcuts.js";
import { activeVersions, latestRelease } from "../world/versions.js";

// THE VERSIONS AT THE TOP OF THE WORKBENCH (Story v3.2/002; FR-020, FR-012): which are in development and which is the latest release, by the questions the world's two shortcuts ask.

export type LatestRelease =
  | { readonly kind: "none" }
  /** `incomplete`: a released version has no readable date, so there may be a later one. */
  | { readonly kind: "known"; readonly versions: readonly VersionRef[]; readonly date: string; readonly incomplete: boolean }
  /** Released versions exist and none has a readable date. */
  | { readonly kind: "undetermined" };

export interface VersionsNow {
  readonly development: readonly VersionRef[];
  readonly latest: LatestRelease;
}

/** The latest release as the tree says it (FR-020), from the world's one value: on the rows of its versions, and what is not sure or not known in a sentence of its own. */
export interface LatestWords {
  readonly paths: readonly string[];
  /** "the latest release", or of a tie "latest releases: v1 and v2". */
  readonly words: string;
  readonly note: string | undefined;
}
const sentence = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
export function latestWords(facts: Facts, versions: readonly VersionRef[]): LatestWords {
  const latest = satelliteShortcut(facts, versions);
  const found = latest?.versions ?? [];
  return {
    paths: found.map(({ path }) => path), words: found.length > 1 ? `latest releases: ${words(found.map(({ name }) => name))}` : "the latest release",
    note: latest === undefined || latest.state === "latest" ? undefined : sentence(latest.state === "incomplete" ? LATEST_UNSURE : LATEST_UNKNOWN),
  };
}

const judged = new WeakMap<Snapshot, Problem | null>();
/** The first rule that a snapshot breaks: of one that breaks any, nothing is read. Judged once for each. */
export function problemOf(snapshot: Snapshot | undefined): Problem | undefined {
  if (snapshot === undefined) return undefined;
  let problem = judged.get(snapshot);
  if (problem === undefined) judged.set(snapshot, (problem = validateSnapshot(snapshot)[0] ?? null));
  return problem ?? undefined;
}

/** `showTree`: whether the page presents a tree at all; without one nothing is said of versions. */
export function versionsNow(showTree: boolean, given: Snapshot | undefined): VersionsNow {
  const snapshot = problemOf(given) === undefined ? given : undefined;
  const facts = snapshot === undefined ? initialFacts() : factsOf(snapshot.records);
  const versions = versionsOf(worldOfArea(showTree, snapshot?.knowledge as AreaView | undefined, facts, false).ongoing);
  const paths = versions.map((version) => version.path);
  const among = (some: readonly string[]): VersionRef[] => versions.filter((version) => some.includes(version.path));
  const latest = latestRelease(facts, paths);
  return {
    development: among(activeVersions(facts, paths)),
    latest: latest.kind === "versions" ? { kind: "known", versions: among(latest.paths), date: latest.date, incomplete: latest.incomplete } : latest,
  };
}
