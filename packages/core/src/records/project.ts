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
 */

import { selectRecordContractSet } from "@rdd-toolkit/methodology";
import type { RecordContractSet } from "@rdd-toolkit/methodology";
import { createListings } from "../initialization/entry-examination.js";
import type { Listings } from "../initialization/entry-examination.js";
import { createProjectFileSystem } from "../initialization/project-file-system.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import { examineProjectManifest } from "../validation/manifest.js";
import {
  noMigrationHub,
  noRegistry,
  noStoryHub,
  noTasks,
  noVersionHub,
  readMigrationHub,
  readRegistry,
  readStoryHub,
  readTasks,
  readVersionHub,
} from "./documents.js";
import type {
  ContractId,
  DocumentIssue,
  MigrationHubReading,
  RegistryReading,
  StoryHubReading,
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

export type StoryRecords =
  | { readonly kind: "story"; readonly folder: string; readonly path: string; readonly hub: StoryHubReading; readonly tasks: TasksReading }
  | { readonly kind: "migration"; readonly folder: string; readonly path: string; readonly hub: MigrationHubReading };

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

export interface ProjectRecordsRequest {
  readonly root: string;
}

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const join = (directory: string, name: string): string => (directory === "" ? name : `${directory}/${name}`);
const resolveName = (template: string, member: string): string => template.split(MEMBER_TOKEN).join(member);

type Fetched = { readonly kind: "text"; readonly text: string } | { readonly kind: "absent" } | { readonly kind: "unreadable" };

/** `names` is the exact listing of the parent, or `undefined` when it could not be listed. */
async function fetchDocument(fileSystem: ProjectFileSystem, parent: string, names: readonly string[] | undefined, name: string): Promise<Fetched> {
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
  fileSystem: ProjectFileSystem,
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
async function isRealDirectory(fileSystem: ProjectFileSystem, path: string): Promise<boolean> {
  try {
    return (await fileSystem.inspect(path))?.type === "directory";
  } catch {
    return false;
  }
}

/** The directories of `places`, each segment found by its exact name in the listing of its parent and a real directory; `undefined` when any is not. */
async function resolvePlace(fileSystem: ProjectFileSystem, listings: Listings, segments: readonly string[]): Promise<string | undefined> {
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
async function realDirectories(fileSystem: ProjectFileSystem, listings: Listings, directory: string): Promise<string[]> {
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

async function readStory(fileSystem: ProjectFileSystem, listings: Listings, set: RecordContractSet, storiesPath: string, folder: string): Promise<{ story: StoryRecords; issues: readonly RecordIssue[] }> {
  const path = join(storiesPath, folder);
  const listing = await listings.get(path);
  const names = listing.ok ? listing.names : undefined;
  const hubName = resolveName(set.documents.storyHub, folder);
  if (folder === set.places.migrationStory) {
    // Story 000 is read by its own template and never by the six-stage contract.
    const hub = await readDocument(fileSystem, path, names, hubName, "C8", (text) => readMigrationHub(text, set), (kind) => noMigrationHub(set, kind));
    return { story: { kind: "migration", folder, path, hub: hub.reading }, issues: hub.issues };
  }
  const hub = await readDocument(fileSystem, path, names, hubName, "C1", (text) => readStoryHub(text, set), (kind) => noStoryHub(set, kind));
  const tasks = await readDocument(fileSystem, path, names, set.documents.tasks, "C5", (text) => readTasks(text, set), noTasks);
  return { story: { kind: "story", folder, path, hub: hub.reading, tasks: tasks.reading }, issues: [...hub.issues, ...tasks.issues] };
}

/**
 * Reads the contracted records of every version folder and Story folder. Only the contracted
 * documents are opened: never `fixes/` and never the Fundamental Knowledge. Validation reuses this
 * function with its own listing cache.
 */
export async function readRecords(fileSystem: ProjectFileSystem, listings: Listings, set: RecordContractSet): Promise<RecordsRead> {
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
        stories.push(read.story);
        issues.push(...read.issues);
      }
    }
    versions.push({ folder, path, hub: hub.reading, issueRegistry: issueRegistry.reading, releaseBlockerRegistry: releaseBlockerRegistry.reading, stories });
  }
  return { versions, issues };
}

/** The reader over a given port (the seam of the tests): the manifest decides whether a contract set applies. */
export async function readProjectRecordsWith(fileSystem: ProjectFileSystem): Promise<ProjectRecords> {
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

/** Reads the contracted records of the project at `request.root`. Read-only; never throws for a document. */
export function readProjectRecords(request: ProjectRecordsRequest): Promise<ProjectRecords> {
  return readProjectRecordsWith(createProjectFileSystem(request.root));
}
