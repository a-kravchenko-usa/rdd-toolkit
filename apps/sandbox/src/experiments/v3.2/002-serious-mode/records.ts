import type { Facts, StageTerm, StoryFacts, SuperstoryFacts, VersionFacts } from "@rdd-toolkit/presentation/world";
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { FUNDAMENTAL, ONGOING, nameOf } from "./bench.js";

// What the case reads from the snapshot, in words. A value that the records do not give is its own answer with its reason; there is no default. (In production this is the package's own
// rules, plan 3.7: here it is written small, for the case only.)

export const STAGES = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
export type Mark = "completed" | "progress" | "awaiting" | "none" | "skipped" | "unknown";
const MARKS: Readonly<Record<StageTerm, Mark>> = { Completed: "completed", "In Progress": "progress", "Awaiting Approval": "awaiting", "Not Started": "none", Skipped: "skipped" };
const MARK_WORDS: Readonly<Record<Mark, string>> = { completed: "Completed", progress: "In progress", awaiting: "Awaiting approval", none: "Not started", skipped: "Skipped", unknown: "Not known" };
const WHY = { missing: "not recorded", unreadable: "cannot be read", invalid: "not in the contracted form", ambiguous: "recorded more than once" } as const;

export interface Stage { readonly name: (typeof STAGES)[number]; readonly mark: Mark; readonly words: string }

export type Node = NonNullable<Snapshot["knowledge"]["node"]>;
export const childrenOf = (node: Node | undefined): readonly Node[] => node?.children ?? [];

export function nodeAt(snapshot: Snapshot | undefined, path: string): Node | undefined {
  let node: Node | undefined = snapshot?.knowledge.node;
  for (const name of path.split("/").slice(1)) node = childrenOf(node).find((child) => child.name === name);
  return node;
}

export const versionFacts = (facts: Facts, path: string): VersionFacts | undefined => (facts.kind === "read" ? facts.versions[path] : undefined);
const storyFacts = (facts: Facts, path: string): StoryFacts | undefined => (facts.kind === "read" ? facts.stories[path] : undefined);
const superFacts = (facts: Facts, path: string): SuperstoryFacts | undefined => (facts.kind === "read" ? facts.superstories?.[path] : undefined);

export function stagesOf(facts: Facts, path: string): readonly Stage[] {
  const story = storyFacts(facts, path);
  return STAGES.map((name, at): Stage => {
    const value = story?.stages[at];
    if (typeof value === "string") return { name, mark: MARKS[value], words: MARK_WORDS[MARKS[value]].toLowerCase() };
    return { name, mark: "unknown", words: `not known: ${value === undefined ? WHY.missing : WHY[value.no]}` };
  });
}

/** Where a Story stands, in a few words: the first stage that is neither completed nor skipped. It compares nothing and judges nothing. */
export function standing(stages: readonly Stage[]): { readonly text: string; readonly mark: Mark } {
  const unknown = stages.find((stage) => stage.mark === "unknown");
  if (unknown !== undefined) return { text: `${unknown.name} not known`, mark: "unknown" };
  const at = stages.find((stage) => stage.mark === "progress" || stage.mark === "awaiting") ?? stages.find((stage) => stage.mark === "none");
  return at === undefined ? { text: "All stages completed", mark: "completed" } : { text: at.mark === "none" && at.name === "Specify" ? "Not started" : `${at.name} ${at.words}`, mark: at.mark };
}

export function slicesOf(facts: Facts, path: string): { readonly done: number; readonly all: number } | undefined {
  const slices = storyFacts(facts, path)?.slices;
  return Array.isArray(slices) && slices.length > 0 ? { done: slices.filter(Boolean).length, all: slices.length } : undefined;
}

export interface Count { readonly short: string; readonly words: string; readonly known: boolean; readonly some: boolean }
export function countOf(value: VersionFacts["issues"] | undefined, one: string, many: string): Count {
  if (value !== undefined && "open" in value) {
    if (value.unknownRows === undefined) return { short: String(value.open), words: value.open === 0 ? `No ${many} open` : `${String(value.open)} ${value.open === 1 ? one : many} open`, known: true, some: value.open > 0 };
    return { short: value.open > 0 ? `${String(value.open)}+` : "?", words: `${value.open > 0 ? `At least ${String(value.open)} ${value.open === 1 ? one : many}` : `Not known how many ${many}`} open: a row is ${WHY[value.unknownRows]}`, known: false, some: true };
  }
  return { short: "?", words: `${many} not known: ${value === undefined ? WHY.missing : WHY[value.no]}`, known: false, some: true };
}

export function statusOf(facts: Facts, path: string): { readonly text: string; readonly state: "development" | "released" | "unknown" } {
  const version = versionFacts(facts, path);
  if (version?.status === "In Development") return { text: "In development", state: "development" };
  if (version?.status === "Released") return { text: typeof version.released === "string" ? `Released ${version.released}` : "Released", state: "released" };
  return { text: "Status not known", state: "unknown" };
}

export interface Part { readonly folder: string; readonly status: string; readonly exists: boolean }
export function partsOf(facts: Facts, snapshot: Snapshot | undefined, path: string): readonly Part[] {
  const parts = superFacts(facts, path)?.parts;
  if (!Array.isArray(parts)) return [];
  const there = new Set(childrenOf(nodeAt(snapshot, path)).map((child) => child.name));
  return parts.map(({ part, status }) => {
    const folder = "no" in part ? "a part that cannot be read" : `${part.number}-${part.name}`;
    return { folder, status: typeof status === "string" ? status : `not known: ${WHY[status.no]}`, exists: there.has(folder) };
  });
}
/** Finished parts of all parts, except proposed and removed ones: Studio's one counting rule. */
export function partCount(parts: readonly Part[]): string {
  const counted = parts.filter((part) => part.status !== "Proposed" && part.status !== "Removed");
  return `${String(counted.filter((part) => part.status === "Completed").length)}/${String(counted.length)}`;
}
export const pausedPart = (facts: Facts, snapshot: Snapshot | undefined, path: string): boolean => partsOf(facts, snapshot, path.slice(0, path.lastIndexOf("/"))).some((part) => part.folder === nameOf(path) && part.status === "Paused");

export type Kind = "root" | "version" | "hub" | "issues" | "blockers" | "stories" | "story" | "superstory" | "document" | "fixes" | "fix" | "folder" | "inert";
/** What an entry is, by its place and name only. */
export function kindOf(facts: Facts, path: string, node: Node): Kind {
  if (path === ONGOING || path === FUNDAMENTAL) return "root";
  const directory = node.type === "directory";
  if (!directory && !node.name.endsWith(".md")) return "inert";
  if (!path.startsWith(`${ONGOING}/`)) return directory ? "folder" : "document";
  const names = path.split("/").slice(2);
  if (names.length === 1 && directory) return "version";
  if (names.length === 2) {
    if (node.name === "ISSUES.md") return "issues";
    if (node.name === "RELEASE-BLOCKERS.md") return "blockers";
    if (node.name === `${names[0] ?? ""}.md`) return "hub";
    if (directory && node.name === "stories") return "stories";
    if (directory && node.name === "fixes") return "fixes";
  }
  if (directory && names[1] === "fixes" && names.length === 3) return "fix";
  if (directory && names[1] === "stories" && /^\d{3}-/.test(node.name)) return superFacts(facts, path) !== undefined ? "superstory" : "story";
  return directory ? "folder" : "document";
}

/** Folders before files, a hub before the other documents; otherwise the observation's own order. */
export function ordered(path: string, nodes: readonly Node[]): readonly Node[] {
  const own = `${nameOf(path)}.md`;
  const rank = (node: Node): number => (node.name === own ? 0 : path.startsWith(`${ONGOING}/`) && path.split("/").length === 3 ? (node.type === "directory" ? 3 : 1) : node.type === "directory" ? 1 : 2);
  return [...nodes].sort((a, b) => rank(a) - rank(b));
}
export const documentsIn = (node: Node): number => (node.type === "directory" ? childrenOf(node).reduce((sum, child) => sum + documentsIn(child), 0) : node.name.endsWith(".md") ? 1 : 0);

/** The versions, in development first and the newest first in each. */
export function versionsOf(facts: Facts, snapshot: Snapshot | undefined): readonly string[] {
  const all = childrenOf(nodeAt(snapshot, ONGOING)).filter((node) => node.type === "directory").map((node) => `${ONGOING}/${node.name}`);
  const order = (path: string): number => (statusOf(facts, path).state === "released" ? 1 : 0);
  return all.sort((a, b) => order(a) - order(b) || (order(a) === 1 ? b.localeCompare(a, "en", { numeric: true }) : a.localeCompare(b, "en", { numeric: true })));
}
