import { parentOf } from "./entry-examination.js";
import type { Listings } from "./entry-examination.js";
import type { PlannedEntry } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";

// The first version of a new empty project (Story v2/013): the text of its records and the
// read-only decision whether this run adds them to its plan. Nothing here writes: the entries
// join the ordinary plan, classification, apply step and commit point. There is no version
// registration beyond this constant form (no inheritance, selection or status transition).

/** The one methodology version whose initial-registration form is written here. Any other bundled version gets no version. */
export const INITIAL_VERSION_METHODOLOGY = "3.1.1";

/** The registered name. It is always this. */
export const INITIAL_VERSION_NAME = "v1";

const KNOWLEDGE = "knowledge";
const FUNDAMENTAL = `${KNOWLEDGE}/fundamental`;
const ONGOING = `${KNOWLEDGE}/ongoing`;
const VERSION = `${ONGOING}/${INITIAL_VERSION_NAME}`;
const STORIES_NAME = "stories";
const STORIES = `${VERSION}/${STORIES_NAME}`;
const ISSUES_NAME = "ISSUES.md";
const BLOCKERS_NAME = "RELEASE-BLOCKERS.md";
const HUB_NAME = `${INITIAL_VERSION_NAME}.md`;
const HUB = `${VERSION}/${HUB_NAME}`;
/**
 * Git does not track an empty directory, so a project committed right after `rdd init` would lose `stories/` and fail `rdd validate` once cloned (Issue Q-030). The folder
 * is created with this one empty hidden file, which holds it in place. It is a hidden name: it is not a Story, and the examination of the folder ignores it.
 */
const KEEP_NAME = ".gitkeep";
const KEEP = `${STORIES}/${KEEP_NAME}`;
/** The same file in `knowledge/fundamental/`, the other folder that init leaves empty. */
const FUNDAMENTAL_KEEP = `${FUNDAMENTAL}/${KEEP_NAME}`;
const KEEP_BYTES = new Uint8Array(0);

/** The project-relative path of the version's folder. */
export const INITIAL_VERSION_PATH = VERSION;

/** The two directories of the version. A run that planned to create one never accepts it from someone else. */
export const INITIAL_VERSION_DIRECTORIES: readonly string[] = [VERSION, STORIES];

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

const registry = (title: string): Uint8Array => encode(`# ${title} — ${INITIAL_VERSION_NAME}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n`);

/** The two registries, in creation order (path order). Both precede the hub. */
const REGISTRIES: ReadonlyArray<{ readonly name: string; readonly bytes: Uint8Array }> = [
  { name: ISSUES_NAME, bytes: registry("Issues") },
  { name: BLOCKERS_NAME, bytes: registry("Release Blockers") },
];

const HUB_BEFORE_DAY = encode(`# Version ${INITIAL_VERSION_NAME}\n\n- **Status:** In Development\n- **Base Version:** —\n- **Created:** `);
const HUB_AFTER_DAY = encode("\n- **Released:** —\n\n## Stories\n\n| Story | Status |\n|---|---|\n");
const DAY_LENGTH = 10;

/** True for a real calendar day written as `YYYY-MM-DD`. No clock is read. */
export function isCalendarDay(text: string): boolean {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(text);
  if (match === null) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const length = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
  return day <= length;
}

/** The bytes of the Version Control Hub for a version created on `day`. */
export function hubBytes(day: string): Uint8Array {
  const middle = encode(day);
  const bytes = new Uint8Array(HUB_BEFORE_DAY.length + middle.length + HUB_AFTER_DAY.length);
  bytes.set(HUB_BEFORE_DAY, 0);
  bytes.set(middle, HUB_BEFORE_DAY.length);
  bytes.set(HUB_AFTER_DAY, HUB_BEFORE_DAY.length + middle.length);
  return bytes;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** True when `bytes` are exactly a hub this module writes, for any valid day. */
function isHub(bytes: Uint8Array): boolean {
  if (bytes.length !== HUB_BEFORE_DAY.length + DAY_LENGTH + HUB_AFTER_DAY.length) return false;
  const day = String.fromCharCode(...bytes.subarray(HUB_BEFORE_DAY.length, HUB_BEFORE_DAY.length + DAY_LENGTH));
  return isCalendarDay(day) && sameBytes(bytes, hubBytes(day));
}

const visible = (names: readonly string[]): string[] => names.filter((name) => !name.startsWith("."));

/** Hidden names that are no content of the user's: the placeholder and what the Finder leaves. */
const isTechnical = (name: string): boolean => name === KEEP_NAME || name === ".DS_Store";

/** Whether an existing, listable folder holds anything of the user's, hidden entries included: it is then not empty for Git either, and no placeholder is added to it (Issue Q-076). */
async function holdsContent(listings: Listings, path: string): Promise<boolean> {
  if ((await listed(listings, path)) !== true) return false;
  const listing = await listings.get(path);
  return listing.ok && listing.names.some((name) => !isTechnical(name));
}

/**
 * What is at the version's path. `incomplete` and `complete` are exactly the states an interrupted
 * initialization can leave once `stories/` exists (directories first, then the files in path order,
 * so the hub is last); `foreign` is everything else, including whatever cannot be examined.
 */
export type InitialVersionState =
  | { readonly kind: "absent" }
  | { readonly kind: "empty" }
  | { readonly kind: "incomplete"; readonly registries: number; readonly keep: boolean }
  | { readonly kind: "complete"; readonly hub: Uint8Array; readonly keep: boolean }
  | { readonly kind: "foreign" };

const FOREIGN: InitialVersionState = { kind: "foreign" };

/** The visible names of a real directory, or `undefined` when it is not one or cannot be examined or listed. */
async function visibleNamesOf(fileSystem: ProjectFileSystem, listings: Listings, path: string): Promise<string[] | undefined> {
  try {
    if ((await fileSystem.inspect(path))?.type !== "directory") return undefined;
  } catch {
    return undefined;
  }
  const listing = await listings.get(path);
  return listing.ok ? visible(listing.names) : undefined;
}

/** The bytes of a regular file up to one byte past `length`, or `undefined` when it is not one or cannot be read. */
async function fileBytes(fileSystem: ProjectFileSystem, path: string, length: number): Promise<Uint8Array | undefined> {
  try {
    if ((await fileSystem.inspect(path))?.type !== "file") return undefined;
    return await fileSystem.readPrefix(path, length + 1);
  } catch {
    return undefined;
  }
}

/** True when the exact name is listed in its parent, which must itself be a listable real directory (or the root). */
async function listed(listings: Listings, path: string): Promise<boolean | undefined> {
  const listing = await listings.get(parentOf(path));
  return listing.ok ? listing.names.includes(path.slice(path.lastIndexOf("/") + 1)) : undefined;
}

/** Whether `path`, a name listed in its parent, is the empty regular file that is a placeholder: `undefined` when that cannot be told. Anything else with that name is the user's. */
async function isEmptyPlaceholder(fileSystem: ProjectFileSystem, path: string): Promise<boolean | undefined> {
  try {
    const info = await fileSystem.inspect(path);
    return info !== undefined && info.type === "file" && info.size === 0;
  } catch {
    return undefined;
  }
}

/**
 * The placeholder of `knowledge/fundamental/` (Issue Q-030), planned where this run creates the folder, and nothing more is read than the run reads already (the root and `knowledge/`).
 * A folder that exists is not looked into, so nothing of the user's is read, with one exception: after an interrupted run of ours, which leaves `.rdd/` without a manifest (the manifest is
 * the last file), an existing folder that is empty (its names are read, and `.gitkeep` is taken only when it is empty) gets the file the interrupted run did not reach, so that a rerun
 * converges. For a new empty project the version's decision adds it to an existing empty folder. Read-only; `undefined` where anything cannot be examined or nothing is to be added.
 */
export async function decideFundamentalKeep(fileSystem: ProjectFileSystem, listings: Listings): Promise<PlannedEntry | undefined> {
  const entry: PlannedEntry = { path: FUNDAMENTAL_KEEP, type: "file", bytes: KEEP_BYTES };
  const knowledge = await listed(listings, KNOWLEDGE);
  if (knowledge === undefined) return undefined;
  if (!knowledge) return entry;
  if ((await visibleNamesOf(fileSystem, listings, KNOWLEDGE)) === undefined) return undefined;
  const fundamental = await listed(listings, FUNDAMENTAL);
  if (fundamental === undefined) return undefined;
  if (!fundamental) return entry;
  // The folder is there: it is ours only if an interrupted run of ours made it.
  if ((await listed(listings, ".rdd")) !== true) return undefined;
  const names = await visibleNamesOf(fileSystem, listings, FUNDAMENTAL);
  if (names === undefined || names.length > 0 || (await holdsContent(listings, FUNDAMENTAL))) return undefined;
  const kept = await listed(listings, FUNDAMENTAL_KEEP);
  if (kept === undefined) return undefined;
  if (kept && (await isEmptyPlaceholder(fileSystem, FUNDAMENTAL_KEEP)) !== true) return undefined;
  return entry;
}

/** Classifies the version's path. Read-only, non-recursive, and it follows no link. */
export async function examineInitialVersion(fileSystem: ProjectFileSystem, listings: Listings): Promise<InitialVersionState> {
  for (const path of [KNOWLEDGE, ONGOING, VERSION]) {
    const present = await listed(listings, path);
    if (present === undefined) return FOREIGN;
    if (!present) return { kind: "absent" };
    if ((await visibleNamesOf(fileSystem, listings, path)) === undefined) return FOREIGN;
  }

  const members = await visibleNamesOf(fileSystem, listings, VERSION);
  if (members === undefined) return FOREIGN;
  if (members.length === 0) return { kind: "empty" };

  // The members must be a prefix of the creation order: `stories/`, then each registry, then the hub.
  const order = [STORIES_NAME, ...REGISTRIES.map((r) => r.name), HUB_NAME];
  if (members.length > order.length || !order.slice(0, members.length).every((name) => members.includes(name))) return FOREIGN;
  const stories = await visibleNamesOf(fileSystem, listings, STORIES);
  if (stories === undefined || stories.length > 0) return FOREIGN;
  // The hidden file that holds `stories/` is ours only when it is empty; whatever else is there is not touched (and makes the version not ours).
  const keep = await listed(listings, KEEP);
  if (keep === undefined) return FOREIGN;
  if (keep) {
    const bytes = await fileBytes(fileSystem, KEEP, KEEP_BYTES.length);
    if (bytes === undefined || !sameBytes(bytes, KEEP_BYTES)) return FOREIGN;
  }

  const registries = Math.min(members.length - 1, REGISTRIES.length);
  for (const expected of REGISTRIES.slice(0, registries)) {
    const bytes = await fileBytes(fileSystem, `${VERSION}/${expected.name}`, expected.bytes.length);
    if (bytes === undefined || !sameBytes(bytes, expected.bytes)) return FOREIGN;
  }
  if (members.length < order.length) return { kind: "incomplete", registries, keep };

  const hub = await fileBytes(fileSystem, HUB, HUB_BEFORE_DAY.length + DAY_LENGTH + HUB_AFTER_DAY.length);
  return hub !== undefined && isHub(hub) ? { kind: "complete", hub, keep } : FOREIGN;
}

/**
 * Whether the project is new and empty: no visible entry besides what this run plans to install or
 * create, and nothing visible in the knowledge areas except the initial version's own folder.
 * Anything that cannot be examined or listed makes the answer false.
 */
export async function isNewEmptyProject(fileSystem: ProjectFileSystem, listings: Listings, planned: readonly PlannedEntry[]): Promise<boolean> {
  const root = await listings.get("");
  if (!root.ok) return false;
  const installed = new Set(planned.map((entry) => entry.path.split("/")[0]));
  if (!visible(root.names).every((name) => installed.has(name))) return false;
  if (!root.names.includes(KNOWLEDGE)) return true;

  const areas: ReadonlyArray<readonly [string, readonly string[]]> = [
    [KNOWLEDGE, ["fundamental", "ongoing"]],
    [FUNDAMENTAL, []],
    [ONGOING, [INITIAL_VERSION_NAME]],
  ];
  for (const [path, allowed] of areas) {
    const present = await listed(listings, path);
    if (present === undefined) return false;
    if (!present) continue;
    const names = await visibleNamesOf(fileSystem, listings, path);
    if (names === undefined || !names.every((name) => allowed.includes(name))) return false;
  }
  // The placeholder of `knowledge/fundamental/` is hidden and so not content, but only while it is empty: a `.gitkeep` that holds anything is the user's.
  if ((await listed(listings, FUNDAMENTAL)) === true && (await listed(listings, FUNDAMENTAL_KEEP)) === true && (await isEmptyPlaceholder(fileSystem, FUNDAMENTAL_KEEP)) !== true) return false;
  return true;
}

export type InitialVersionDecision =
  /** Nothing is added: the run is an ordinary initialization. */
  | { readonly kind: "none" }
  /** The version's entries join the plan. `absent` names those that did not exist when they were examined. */
  | { readonly kind: "register"; readonly entries: readonly PlannedEntry[]; readonly absent: ReadonlySet<string> }
  /** A half-written version in a project that is not new and empty: the run is refused. */
  | { readonly kind: "incomplete" };

/**
 * Decides what an initialization does about the first version. `planned` is what the run would
 * plan without it, and `day` the `Created` value of a hub it would create. The root listing is
 * taken before the version is examined: a concurrent run creates its directories before its
 * files, so a run that can see the other's files also sees the other's `stories/`.
 */
export async function decideInitialVersion(fileSystem: ProjectFileSystem, listings: Listings, planned: readonly PlannedEntry[], day: string): Promise<InitialVersionDecision> {
  const empty = await isNewEmptyProject(fileSystem, listings, planned);
  const state = await examineInitialVersion(fileSystem, listings);
  if (state.kind === "foreign") return { kind: "none" };
  if (!empty) return state.kind === "incomplete" ? { kind: "incomplete" } : { kind: "none" };

  const entries: PlannedEntry[] = [
    ...INITIAL_VERSION_DIRECTORIES.map((path): PlannedEntry => ({ path, type: "directory" })),
    ...REGISTRIES.map((r): PlannedEntry => ({ path: `${VERSION}/${r.name}`, type: "file", bytes: r.bytes })),
    { path: FUNDAMENTAL_KEEP, type: "file", bytes: KEEP_BYTES },
    { path: KEEP, type: "file", bytes: KEEP_BYTES },
    // An existing hub is planned with its own bytes, so it is unchanged whatever day it says.
    { path: HUB, type: "file", bytes: state.kind === "complete" ? state.hub : hubBytes(day) },
  ];
  // no placeholder beside anything of the user's, a hidden file included; one that is already there stays planned and is left unchanged
  const dropped = new Set<string>();
  for (const [folder, keep] of [[FUNDAMENTAL, FUNDAMENTAL_KEEP], [STORIES, KEEP]] as const) {
    if (folder === STORIES && state.kind !== "incomplete" && state.kind !== "complete") continue;
    if ((await listed(listings, KNOWLEDGE)) === true && (await holdsContent(listings, folder)) && (await listed(listings, keep)) !== true) dropped.add(keep);
  }
  // What exists already, by path: the creation order is the directories, then the files in path order (the hub last), and the hidden file is not a visible member, so it is asked for.
  const exists = new Set<string>();
  if (state.kind !== "absent") exists.add(VERSION);
  if (state.kind === "incomplete" || state.kind === "complete") {
    exists.add(STORIES);
    const registries = state.kind === "complete" ? REGISTRIES.length : state.registries;
    for (const r of REGISTRIES.slice(0, registries)) exists.add(`${VERSION}/${r.name}`);
    if (state.keep) exists.add(KEEP);
    if (state.kind === "complete") exists.add(HUB);
  }
  // The placeholder of knowledge/fundamental/ is a file of this run's own, whatever state the version is in; it exists already only where an earlier run of ours published it.
  if ((await listed(listings, KNOWLEDGE)) === true && (await listed(listings, FUNDAMENTAL)) === true && (await listed(listings, FUNDAMENTAL_KEEP)) === true) exists.add(FUNDAMENTAL_KEEP);
  const kept = entries.filter((entry) => !dropped.has(entry.path));
  return { kind: "register", entries: kept, absent: new Set(kept.filter((entry) => !exists.has(entry.path)).map((entry) => entry.path)) };
}
