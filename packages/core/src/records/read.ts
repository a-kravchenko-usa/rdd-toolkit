/**
 * The file-level record reader (plan §1.4, FR-018 to FR-020).
 *
 * It opens only the contracted documents, inside the project root, through the existing project
 * port exactly as validation reads the manifest: names from a listing (the exact name must be in it),
 * `inspect` without following links, then a bounded read. A link, a non-file, a failed read, a file
 * over the bound and bytes that are not UTF-8 all read `unreadable`; nothing is partly interpreted.
 * An absent document reads `missing` and raises no issue. It never writes, and it never throws for
 * a document: every problem is a result. The record layer is optional and informational: a project
 * whose version has no contract set reads `unsupported` and nothing is opened.
 *
 * v3/005 (plan-contracts §7.2): the reading over a port, split out of `project.ts` so that it is browser-safe. It depends on
 * the narrowed {@link ProjectReadPort} type only; `project.ts` binds it to the filesystem, `snapshot/memory-port.ts` to bytes
 * in memory. One implementation for both: nothing here changed in the move.
 */

import { selectRecordContractSet } from "@rdd-toolkit/methodology";
import type { RecordContractSet } from "@rdd-toolkit/methodology";
import { createListings } from "../initialization/entry-examination.js";
import type { Listings } from "../initialization/entry-examination.js";
import type { ProjectReadPort } from "../initialization/project-file-system.js";
import { examineProjectManifest } from "../validation/manifest.js";
import {
  hubKindOf,
  hubProblemOf,
  noMigrationHub,
  noRegistry,
  noStoryHub,
  noTasks,
  noVersionHub,
  readMigrationHub,
  readRegistry,
  readStoryHub,
  readSuperstoryHub,
  readTasks,
  readVersionHub,
} from "./documents.js";
import type {
  ContractId,
  DocumentIssue,
  MigrationHubReading,
  RegistryReading,
  StoryHubReading,
  SuperstoryHubReading,
  TasksReading,
  VersionHubReading,
} from "./documents.js";
import type { NonValueKind } from "./values.js";

/** The size bound of one contracted document: a file over it reads `unreadable` and is never read past the bound plus one byte. */
export const RECORD_READ_BOUND = 1024 * 1024;

/** The name template's token: the name of the enclosing folder. */
const MEMBER_TOKEN = "{member}";

/** A point of nonconformance with the project-relative path of its document. */
export interface RecordIssue extends DocumentIssue {
  readonly path: string;
}

/** Why the hub of a folder that holds numbered folders of its own is neither a Story's nor a Superstory's (Story v3.1/005, FR-017). A fact beside the reading: it raises no issue. */
export type HubProblem = "missing" | "unreadable" | "ambiguous" | "neither";

/**
 * The records of one folder of a version's `stories/`. A Superstory (Story v3.1/004, read only under a set with C10) is followed in the
 * same list by its nested Stories, each an ordinary `story` with its full path and the path of its Superstory, so that every consumer that
 * reads Stories by path counts them and none mistakes the Superstory for a Story.
 */
export type StoryRecords =
  | { readonly kind: "story"; readonly folder: string; readonly path: string; readonly hub: StoryHubReading; readonly tasks: TasksReading; readonly superstory?: string; readonly hubProblem?: HubProblem }
  | { readonly kind: "migration"; readonly folder: string; readonly path: string; readonly hub: MigrationHubReading }
  | { readonly kind: "superstory"; readonly folder: string; readonly path: string; readonly hub: SuperstoryHubReading };

export interface VersionRecords {
  readonly folder: string;
  readonly path: string;
  readonly hub: VersionHubReading;
  readonly issueRegistry: RegistryReading;
  readonly releaseBlockerRegistry: RegistryReading;
  readonly stories: readonly StoryRecords[];
}

export interface RecordsRead {
  readonly versions: readonly VersionRecords[];
  /** Every nonconformance of a document that exists, in traversal order. */
  readonly issues: readonly RecordIssue[];
}

/** `unsupported`: the project's version has no contract set (or there is no usable manifest) and no contracted document was opened. */
export type ProjectRecords = { readonly status: "unsupported" } | ({ readonly status: "read"; readonly methodologyVersion: string } & RecordsRead);

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const join = (directory: string, name: string): string => (directory === "" ? name : `${directory}/${name}`);
const resolveName = (template: string, member: string): string => template.split(MEMBER_TOKEN).join(member);

type Fetched = { readonly kind: "text"; readonly text: string } | { readonly kind: "absent" } | { readonly kind: "unreadable" };

/** `names` is the exact listing of the parent, or `undefined` when it could not be listed. */
async function fetchDocument(fileSystem: ProjectReadPort, parent: string, names: readonly string[] | undefined, name: string): Promise<Fetched> {
  if (names === undefined) return { kind: "unreadable" };
  // An entry is the document only under its exact name: a spelling that differs in case is not it.
  if (!names.includes(name)) return { kind: "absent" };
  const path = join(parent, name);
  try {
    const info = await fileSystem.inspect(path);
    if (info === undefined) return { kind: "absent" };
    if (info.type !== "file") return { kind: "unreadable" };
    const bytes = await fileSystem.readPrefix(path, RECORD_READ_BOUND + 1);
    if (bytes.length > RECORD_READ_BOUND) return { kind: "unreadable" };
    return { kind: "text", text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return { kind: "unreadable" };
  }
}

interface Reading<T> {
  readonly reading: T;
  readonly issues: readonly RecordIssue[];
}

/** Reads one document with `read`, or builds the no-text reading. An unreadable document is one issue; an absent one is none. */
async function readDocument<T extends { readonly issues: readonly DocumentIssue[] }>(
  fileSystem: ProjectReadPort,
  parent: string,
  names: readonly string[] | undefined,
  name: string,
  contract: ContractId,
  read: (text: string) => T,
  without: (kind: NonValueKind) => T,
): Promise<Reading<T>> {
  const path = join(parent, name);
  const fetched = await fetchDocument(fileSystem, parent, names, name);
  if (fetched.kind === "absent") return { reading: without("missing"), issues: [] };
  if (fetched.kind === "unreadable") return { reading: without("unreadable"), issues: [{ path, contract, result: "unreadable" }] };
  const reading = read(fetched.text);
  return { reading, issues: reading.issues.map((issue) => ({ ...issue, path })) };
}

/** `lstat`, never following a link: a real directory, and nothing else. */
async function isRealDirectory(fileSystem: ProjectReadPort, path: string): Promise<boolean> {
  try {
    return (await fileSystem.inspect(path))?.type === "directory";
  } catch {
    return false;
  }
}

/** The directories of `places`, each segment found by its exact name in the listing of its parent and a real directory; `undefined` when any is not. */
async function resolvePlace(fileSystem: ProjectReadPort, listings: Listings, segments: readonly string[]): Promise<string | undefined> {
  let path = "";
  for (const segment of segments) {
    const listing = await listings.get(path);
    if (!listing.ok || !listing.names.includes(segment)) return undefined;
    path = join(path, segment);
    if (!(await isRealDirectory(fileSystem, path))) return undefined;
  }
  return path;
}

/** The non-hidden entries of a directory that are real directories, in code-unit order. Links and files are never followed or listed. */
async function realDirectories(fileSystem: ProjectReadPort, listings: Listings, directory: string): Promise<string[]> {
  const listing = await listings.get(directory);
  if (!listing.ok) return [];
  const found: string[] = [];
  for (const name of [...listing.names].sort(compare)) {
    if (name.startsWith(".")) continue;
    try {
      if ((await fileSystem.inspect(join(directory, name)))?.type === "directory") found.push(name);
    } catch {
      // An entry that cannot be examined is not a folder of this layer.
    }
  }
  return found;
}

/** A folder nested in a Superstory that is read as a Story: `<NNN>-<name>`, three or more digits, never `000-…` (FR-039). */
function isNestedStoryFolder(name: string): boolean {
  const match = /^([0-9]{3,})-./.exec(name);
  return match !== null && !/^0+$/.test(match[1] as string);
}

/** One Story folder of `stories/` (or, `superstory` given, of a Superstory), read by the template its hub calls for. */
async function readStory(
  fileSystem: ProjectReadPort,
  listings: Listings,
  set: RecordContractSet,
  storiesPath: string,
  folder: string,
  superstory?: string,
): Promise<{ stories: StoryRecords[]; issues: readonly RecordIssue[] }> {
  const path = join(storiesPath, folder);
  const listing = await listings.get(path);
  const names = listing.ok ? listing.names : undefined;
  const hubName = resolveName(set.documents.storyHub, folder);
  if (superstory === undefined && folder === set.places.migrationStory) {
    // Story 000 is read by its own template and never by the six-stage contract.
    const hub = await readDocument(fileSystem, path, names, hubName, "C8", (text) => readMigrationHub(text, set), (kind) => noMigrationHub(set, kind));
    return { stories: [{ kind: "migration", folder, path, hub: hub.reading }], issues: hub.issues };
  }
  let hubProblem: HubProblem | undefined;
  if (superstory === undefined && set.superstory !== undefined) {
    // Only a top-level folder can be a Superstory, and only under a set that defines one; its hub decides.
    const fetched = await fetchDocument(fileSystem, path, names, hubName);
    if (fetched.kind === "text" && hubKindOf(fetched.text, set) === "superstory") {
      const reading = readSuperstoryHub(fetched.text, set);
      const stories: StoryRecords[] = [{ kind: "superstory", folder, path, hub: reading }];
      const issues: RecordIssue[] = reading.issues.map((issue) => ({ ...issue, path: join(path, hubName) }));
      for (const nested of await realDirectories(fileSystem, listings, path)) {
        if (!isNestedStoryFolder(nested)) continue;
        const read = await readStory(fileSystem, listings, set, path, nested, path);
        stories.push(...read.stories);
        issues.push(...read.issues);
      }
      return { stories, issues };
    }
    const problem = fetched.kind === "text" ? hubProblemOf(fetched.text, set) : fetched.kind === "absent" ? "missing" : "unreadable";
    // Only a numbered folder that holds numbered folders can be a Superstory whose hub was lost; every other folder is what it was.
    if (problem !== undefined && isNestedStoryFolder(folder) && (await realDirectories(fileSystem, listings, path)).some(isNestedStoryFolder)) hubProblem = problem;
  }
  const hub = await readDocument(fileSystem, path, names, hubName, "C1", (text) => readStoryHub(text, set), (kind) => noStoryHub(set, kind));
  // A nested folder without its hub is reported here: the structural rules do not look inside a Superstory, and FR-040 allows warnings only.
  const hubIssues: readonly RecordIssue[] =
    superstory !== undefined && names !== undefined && !names.includes(hubName) ? [{ path: join(path, hubName), contract: "C1", result: "missing" }]
      : hub.issues;
  const tasks = await readDocument(fileSystem, path, names, set.documents.tasks, "C5", (text) => readTasks(text, set), noTasks);
  const story: StoryRecords = { kind: "story", folder, path, hub: hub.reading, tasks: tasks.reading, ...(superstory === undefined ? {} : { superstory }), ...(hubProblem === undefined ? {} : { hubProblem }) };
  return { stories: [story], issues: [...hubIssues, ...tasks.issues] };
}

/**
 * Reads the contracted records of every version folder and Story folder. Only the contracted
 * documents are opened: never `fixes/` and never the Fundamental Knowledge. Validation reuses this
 * function with its own listing cache.
 */
export async function readRecords(fileSystem: ProjectReadPort, listings: Listings, set: RecordContractSet): Promise<RecordsRead> {
  const versions: VersionRecords[] = [];
  const issues: RecordIssue[] = [];
  const place = await resolvePlace(fileSystem, listings, set.places.versions);
  if (place === undefined) return { versions, issues };

  for (const folder of await realDirectories(fileSystem, listings, place)) {
    const path = join(place, folder);
    const listing = await listings.get(path);
    const names = listing.ok ? listing.names : undefined;
    const hub = await readDocument(fileSystem, path, names, resolveName(set.documents.versionHub, folder), "C2", (text) => readVersionHub(text, set), noVersionHub);
    const registry = (name: string, contract: ContractId, kind: "issues" | "releaseBlockers") =>
      readDocument(fileSystem, path, names, name, contract, (text) => readRegistry(text, set, kind), noRegistry);
    const issueRegistry = await registry(set.documents.issues, "C3", "issues");
    const releaseBlockerRegistry = await registry(set.documents.releaseBlockers, "C4", "releaseBlockers");
    issues.push(...hub.issues, ...issueRegistry.issues, ...releaseBlockerRegistry.issues);

    const stories: StoryRecords[] = [];
    const storiesPath = join(path, set.places.stories);
    if (names?.includes(set.places.stories) === true && (await isRealDirectory(fileSystem, storiesPath))) {
      for (const story of await realDirectories(fileSystem, listings, storiesPath)) {
        const read = await readStory(fileSystem, listings, set, storiesPath, story);
        stories.push(...read.stories);
        issues.push(...read.issues);
      }
    }
    versions.push({ folder, path, hub: hub.reading, issueRegistry: issueRegistry.reading, releaseBlockerRegistry: releaseBlockerRegistry.reading, stories });
  }
  return { versions, issues };
}

/** The reader over a given port (the seam of the tests): the manifest decides whether a contract set applies. */
export async function readProjectRecordsWith(fileSystem: ProjectReadPort): Promise<ProjectRecords> {
  const listings = createListings(fileSystem);
  let methodologyVersion: string | undefined;
  try {
    const root = await listings.get("");
    if (root.ok) {
      const examined = await examineProjectManifest(fileSystem, listings, root.names);
      if (examined.kind === "valid") methodologyVersion = examined.manifest.methodologyVersion;
    }
  } catch {
    methodologyVersion = undefined;
  }
  // The set is chosen by the version exactly; no nearest, highest or earlier set is ever used.
  const set = methodologyVersion === undefined ? undefined : selectRecordContractSet(methodologyVersion);
  if (methodologyVersion === undefined || set === undefined) return { status: "unsupported" };
  return { status: "read", methodologyVersion, ...(await readRecords(fileSystem, listings, set)) };
}
