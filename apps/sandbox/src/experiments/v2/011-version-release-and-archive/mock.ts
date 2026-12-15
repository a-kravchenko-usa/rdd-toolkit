// Story v2/011 Sandbox (mock): the project of this case and the rules the scene follows. PURE: no React, no drawing, no file, no network, no Git.
// The rules mirror plan sections 2.2, 2.5 and 2.6 so that the Product Owner judges the behaviour that will be built. Everything here is invented.

export const TODAY = "2026-12-13";
export type Status = "In Development" | "Released" | "unreadable";

export interface MockVersion {
  name: string;
  status: Status;
  /** The recorded release date, or `null` when there is none (or it cannot be read). */
  released: string | null;
  unclosed: number;
  blockers: number | "unknown";
  issues: number;
  /** Some registry rows cannot be read: the count of Issues is "at least". */
  issuesPartial: boolean;
}

export interface MockState {
  versions: MockVersion[];
  /** `false`: the project's methodology has no record contract (EC-1). */
  contract: boolean;
  /** Versions whose folder has gone (renamed or removed). */
  removed: string[];
  /** Versions whose contents cannot be read (their folder cannot be entered). */
  locked: string[];
}

const version = (name: string, status: Status, released: string | null, more: Partial<MockVersion> = {}): MockVersion =>
  ({ name, status, released, unclosed: 0, blockers: 0, issues: 0, issuesPartial: false, ...more });

export const initialState = (): MockState => ({
  versions: [
    version("v0", "unreadable", null),
    version("v1", "Released", "2026-11-02"),
    version("v2", "In Development", null, { unclosed: 2, blockers: 1, issues: 4 }),
  ],
  contract: true,
  removed: [],
  locked: [],
});

const byName = (a: MockVersion, b: MockVersion): number => a.name.localeCompare(b.name, "en", { numeric: true });

/** The versions that are there, in the order they are shown, with their status as the page would know it. */
export const present = (state: MockState): MockVersion[] =>
  state.versions
    .filter((v) => !state.removed.includes(v.name))
    .map((v): MockVersion => (state.contract ? v : { ...v, status: "unreadable", released: null }))
    .sort(byName);

/** All the release rules need to know of a version. */
export type ReleaseRecord = Pick<MockVersion, "name" | "status" | "released">;
/** What the letter says the records hold. */
export interface ReleaseFacts { name: string; unclosed: number; blockers: number | "unknown"; issues: number | "unknown"; issuesPartial: boolean }

export const activeVersions = (versions: readonly ReleaseRecord[]): string[] => versions.filter((v) => v.status === "In Development").map((v) => v.name);

export type Latest =
  | { kind: "none" }
  | { kind: "versions"; names: string[]; date: string; incomplete: boolean }
  | { kind: "undetermined" };

/** The latest release by its recorded date alone: names and numbers never decide (BR-3). */
export function latestRelease(versions: readonly ReleaseRecord[]): Latest {
  const released = versions.filter((v) => v.status === "Released");
  if (released.length === 0) return { kind: "none" };
  const dates = released.flatMap((v) => (v.released === null ? [] : [v.released])).sort();
  const date = dates.at(-1);
  if (date === undefined) return { kind: "undetermined" };
  return { kind: "versions", names: released.filter((v) => v.released === date).map((v) => v.name), date, incomplete: released.some((v) => v.released === null) };
}

/** The versions that were last known In Development and are now Released. Only value readings change what is remembered (FR-008, AC-010). */
export function confirmations(lastKnown: Map<string, Status>, versions: readonly MockVersion[]): string[] {
  const batch: string[] = [];
  for (const v of versions) {
    if (v.status === "unreadable") continue;
    if (lastKnown.get(v.name) === "In Development" && v.status === "Released") batch.push(v.name);
    lastKnown.set(v.name, v.status);
  }
  return batch;
}

export type Ending = "join" | "fade";
/** The emerging satellite becomes the persistent one only when that one then leads to a version of the batch (plan 2.5). */
export const sequenceEnd = (after: Latest, batch: readonly string[]): Ending => (after.kind === "versions" && after.names.some((n) => batch.includes(n)) ? "join" : "fade");

export const listWords = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)!}`);

export function releaseCaption(batch: readonly string[], versions: readonly ReleaseRecord[]): string {
  const latest = latestRelease(versions);
  const head = `${listWords(batch)} ${batch.length === 1 ? "is" : "are"} recorded Released.`;
  if (latest.kind === "undetermined") return `${head} The latest release cannot be determined.`;
  if (latest.kind === "none") return head;
  const names = listWords(latest.names);
  if (sequenceEnd(latest, batch) === "join") return `${head} ${latest.names.length === 1 ? "The latest release is" : "The latest releases are"} ${names}.`;
  const undated = batch.some((n) => versions.find((v) => v.name === n)?.released === null);
  return undated
    ? `${head} Its release date cannot be read: the satellite leads to ${names}, the latest readable release date.`
    : `${head} ${latest.names.length === 1 ? "The latest release is" : "The latest releases are"} still ${names}.`;
}

export function releaseFactsLine(v: ReleaseFacts): string {
  const stories = `${String(v.unclosed)} ${v.unclosed === 1 ? "Story" : "Stories"} not completed`;
  const blockers = v.blockers === "unknown" ? "open Release Blockers unknown" : `${String(v.blockers)} Release ${v.blockers === 1 ? "Blocker" : "Blockers"} open`;
  const issues = v.issues === "unknown" ? "open Issues unknown" : v.issuesPartial ? `at least ${String(v.issues)} Issues open, some rows unreadable` : `${String(v.issues)} ${v.issues === 1 ? "Issue" : "Issues"} open`;
  return `Recorded for ${v.name}: ${stories}, ${blockers}, ${issues}.`;
}

/** The next version name after the highest one there. */
export const successorName = (versions: readonly { name: string }[]): string =>
  `v${String(1 + Math.max(0, ...versions.map((v) => Number(/^v(\d+)/.exec(v.name)?.[1] ?? 0))))}`;

// ---- the two cities ------------------------------------------------------------------------------------------------------------------

export type City = "ongoing" | "fundamental";
export interface Node { name: string; children?: Node[] }

const file = (name: string): Node => ({ name });
const dir = (name: string, ...children: Node[]): Node => ({ name, children });
const story = (name: string, ...extra: string[]): Node => dir(name, file(`${name}.md`), file("01-spec.md"), file("02-plan.md"), ...extra.map(file));

function versionTree(name: string): Node {
  const stories = name === "v1"
    ? [story("001-offline-sync", "03-tasks.md", "04-reconcile.md"), story("002-team-invites", "03-tasks.md", "04-reconcile.md")]
    : name === "v2"
      ? [story("001-export-reports", "03-tasks.md", "04-reconcile.md"), story("002-team-invites", "03-tasks.md"), story("003-dark-mode")]
      : name === "v0"
        ? [story("001-first-sketch")]
        : [];
  return dir(name, file(`${name}.md`), file("ISSUES.md"), file("RELEASE-BLOCKERS.md"), dir("stories", ...stories));
}

const FUNDAMENTAL: Node = dir("fundamental",
  dir("product", file("studio.md"), file("visual-world.md"), file("distribution.md")),
  dir("technical", file("studio.md"), dir("visual-world", file("layout.md"), file("motion.md")), file("project-observation.md")),
  dir("testing", file("test-infrastructure.md")),
  dir("show-runners", file("README.md")),
  file("README.md"),
);

/** Files under `knowledge/` that stand in neither city: only search can reach them. */
export const OUTSIDE: readonly string[] = ["knowledge/GLOSSARY.md", "knowledge/legacy/studio-notes.md"];

export function rootOf(city: City, state: MockState): Node {
  return city === "fundamental" ? FUNDAMENTAL : dir("ongoing", ...present(state).map((v) => versionTree(v.name)));
}

export function nodeAt(city: City, path: readonly string[], state: MockState): Node | undefined {
  let node: Node | undefined = rootOf(city, state);
  for (const name of path) node = node?.children?.find((c) => c.name === name);
  return node;
}

export const idOf = (city: City, path: readonly string[]): string => [city, ...path].join("/");

/** The stages of a mock Story's floors, in the lifecycle's order: Specify, Plan, Tasks, Implement, Reconcile. */
export function floorsOf(versionName: string, storyName: string): readonly ("completed" | "in-progress" | "awaiting-approval" | "not-started")[] {
  if (versionName === "v1" || storyName.startsWith("001")) return ["completed", "completed", "completed", "completed", "completed"];
  if (storyName.startsWith("002")) return ["completed", "completed", "completed", "in-progress", "not-started"];
  return ["completed", "awaiting-approval", "not-started", "not-started", "not-started"];
}

// ---- Working Tree Review (mock only: there is no Git, anywhere) ------------------------------------------------------------------------

export type TreeState = "clean" | "few" | "many" | "hundreds" | "unknown";
export type ChangeKind = "changed" | "added" | "deleted";
export interface Change { path: string; kind: ChangeKind; size: "text" | "binary" | "large" }

const PARTS = ["app/invite", "app/export", "app/theme", "server/records", "server/commands", "page/world", "page/terminal", "docs"];
const NAMES = ["form", "list", "dialog", "store", "service", "controller", "view", "helpers"];

export function changesOf(tree: TreeState): readonly Change[] {
  const count = tree === "few" ? 7 : tree === "many" ? 34 : tree === "hundreds" ? 312 : 0;
  return Array.from({ length: count }, (_, i): Change => {
    const kind: ChangeKind = i % 7 === 3 ? "added" : i % 11 === 5 ? "deleted" : "changed";
    if (i === 4) return { path: "assets/onboarding-tour.png", kind: "added", size: "binary" };
    if (i === 6) return { path: "test/fixtures/ledger-export.json", kind: "changed", size: "large" };
    return { path: `${PARTS[i % PARTS.length]!}/${NAMES[(i * 3) % NAMES.length]!}${i >= 24 ? `-${String(i)}` : ""}.ts`, kind, size: "text" };
  });
}

/** How many fruit the tree draws: one per change, never more than `cap`; the rest are said in words and put in a basket. */
export const fruitOf = (count: number, cap = 18): { fruit: number; more: number } => ({ fruit: Math.min(count, cap), more: Math.max(0, count - cap) });

export function diffOf(change: Change): readonly string[] {
  const head = `@@ ${change.path} @@`;
  if (change.kind === "added") return [head, "+export function invite(email: string) {", "+  return queue.push({ email, at: now() });", "+}"];
  if (change.kind === "deleted") return [head, "-export function legacyInvite(email: string) {", "-  mailer.send(email);", "-}"];
  return [head, " export function invite(email: string) {", "-  mailer.send(email);", "+  return queue.push({ email, at: now() });", " }"];
}

// ---- Knowledge Search (mock) ------------------------------------------------------------------------------------------------------------

export interface Hit {
  path: string;
  kind: "folder" | "document";
  /** Where it stands, when it stands in a city. */
  place?: { city: City; level: string[]; name: string };
  /** A document's text, when the case holds it; else the few lines written here are searched. */
  text?: string;
  /** For a match in the contents: the line that matched. */
  snippet?: string;
  gone?: true;
}

const CONTENTS: Readonly<Record<string, string>> = {
  "01-spec.md": "The invitation is sent by email and expires after seven days.",
  "02-plan.md": "The server refuses an expired invitation; the queue retries twice.",
  "04-reconcile.md": "Verified against the approved scenarios. No invitation is lost offline.",
  "studio.md": "Studio is a local visual interface. It enforces no methodology step.",
  "visual-world.md": "Folders are buildings and Markdown files are billboards on one planet.",
  "distribution.md": "The package holds the CLI, Studio and the methodology resources.",
  "test-infrastructure.md": "Synthetic projects, fixture agents and guards.",
  "ISSUES.md": "Open: the export window forgets its size.",
  "RELEASE-BLOCKERS.md": "Open: an invitation can be accepted twice.",
  "GLOSSARY.md": "Invitation: a pending membership.",
};

function walk(city: City, node: Node, level: string[], out: Hit[]): void {
  const base = `knowledge/${city}`;
  for (const child of node.children ?? []) {
    const at = [...level, child.name];
    out.push({ path: `${base}/${at.join("/")}`, kind: child.children === undefined ? "document" : "folder", place: { city, level, name: child.name } });
    walk(city, child, at, out);
  }
}

export function searchIndex(state: MockState): readonly Hit[] {
  const out: Hit[] = [];
  walk("ongoing", rootOf("ongoing", state), [], out);
  walk("fundamental", FUNDAMENTAL, [], out);
  for (const path of OUTSIDE) out.push({ path, kind: "document" });
  out.push({ path: "knowledge/ongoing/v2/stories/002-team-invites/old-invite-notes.md", kind: "document", gone: true, place: { city: "ongoing", level: ["v2", "stories", "002-team-invites"], name: "old-invite-notes.md" } });
  return out;
}

/** Names of files and folders, and as a variant the text of Markdown documents. Only `knowledge/` is searched. */
export function search(index: readonly Hit[], query: string, contents: boolean): readonly Hit[] {
  const q = query.trim().toLowerCase();
  if (q === "") return [];
  return index.flatMap((hit): Hit[] => {
    const name = hit.path.split("/").at(-1)!;
    if (name.toLowerCase().includes(q)) return [hit];
    const text = contents && name.endsWith(".md") ? (hit.text ?? CONTENTS[name]) : undefined;
    const line = text?.split("\n").find((l) => l.toLowerCase().includes(q));
    return line === undefined ? [] : [{ ...hit, snippet: line.trim() }];
  });
}

export const documentText = (name: string): string => `# ${name.replace(/\.md$/, "")}\n\n${CONTENTS[name] ?? "A mock document of the mock project. Nothing here was read from a disk."}\n`;
