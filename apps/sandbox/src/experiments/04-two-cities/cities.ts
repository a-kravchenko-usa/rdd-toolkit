import { registerFile, rootFolder, type FileNode, type FolderNode, type WorldEntry } from "../03-world-layout/folders.js";
import { sampleKeys } from "../03-world-layout/documents/samples.js";
import { versionStateOf } from "./stages.js";

// The two cities of the one planet, as data. Both are the project's own directories, unchanged:
//   knowledge/ongoing      the versions, each one a directory   (Ongoing)
//   knowledge/fundamental  the durable baseline                  (Fundamental)
// Each is the ROOT LEVEL of its own city: it begins with an entrance sign carrying the city's name, then the directory's immediate
// contents (folders are buildings, Markdown files are billboards, exactly as in the existing world). Nothing here knows how any of it
// looks.
//
// The special document of a version is not invented: RDD's Version Control Hub is the same-named `<version>.md` inside each version
// directory (knowledge/ongoing/<version>/<version>.md; the RDD Core methodology's "Version Control Hub"), next to `ISSUES.md`,
// `RELEASE-BLOCKERS.md`, `stories/` and an optional, temporary `fixes/`. THAT file stands as a rocket. The version directory itself stays
// a headquarters. The Ongoing tree below is fictional but follows that layout (and a Story's `<NNN-name>.md` hub with its numbered documents). The
// Stories' stage states and the versions' states are explicit mock data in `stages.ts`; nothing about progress is derived from this tree.

import { levelKey, type CityId } from "../../world.js";
export type { CityId };

export interface City {
  id: CityId;
  /** The word on the entrance sign. */
  name: string;
  /** The real directory, shown small on the sign. */
  directory: string;
  root: FolderNode;
}

// ---- Ongoing (mock) -----------------------------------------------------------------------------------------------------------

type Part = Dir | string; // a string is a Markdown file
interface Dir { name: string; parts: Part[] }
const d = (name: string, ...parts: Part[]): Dir => ({ name, parts });

const STORY_DOCS = ["01-spec.md", "02-plan.md", "03-tasks.md", "03-implementation-log.md", "04-reconcile.md"] as const;
/** The optional Sandbox stage's notes: present only in a Story that actually used the Sandbox. */
const SANDBOX_NOTES = "02b-sandbox-notes.md";
/** A Story folder: its same-named Control Hub, its first `docs` phase documents, then whatever else it holds. */
const story = (name: string, docs: number, ...more: Part[]): Dir => d(name, `${name}.md`, ...STORY_DOCS.slice(0, docs), ...more);
const stories = (...list: Dir[]): Dir => d("stories", ...list);
/** A version directory in the real layout: the hub, the two registries, `stories/`, and (optionally, temporarily) `fixes/`. */
const version = (name: string, storyDir: Dir, ...extra: Part[]): Dir => d(name, `${name}.md`, "ISSUES.md", "RELEASE-BLOCKERS.md", storyDir, ...extra);

const ongoingSpec: Dir[] = [
  version("v1", stories(
    // Story 000: the migration of an existing project into RDD. A cargo terminal, not an ordinary construction Story.
    d("000-migration", "000-migration.md", "charter.md", d("evidence", "inventory.md")),
    story("001-cli-foundation", 5, d("evidence")),
    story("002-methodology-distribution", 5),
    story("003-project-initialization", 5, d("evidence", "run-01.md")),
    story("004-agent-integrations", 5),
    story("005-existing-project-adoption", 5),
    story("006-project-validation", 5),
    story("007-methodology-updates", 5, "research-notes.md"),
    story("008-cli-distribution", 5),
    story("009-existing-project-migration", 5, d("evidence", "units.md", "dispositions.md")),
  )),
  version("v1.1", stories(story("001-validation-hotfix", 5), story("002-update-regression", 4)), d("fixes", d("P-004-terminal-resize", "01-problem.md", "02-fix.md"))),
  version("v2", stories(
    story("001-existing-project-migration", 5, d("evidence")),
    story("002-studio-foundation", 5, SANDBOX_NOTES, d("evidence", "screenshot-notes.md", "capture-01.png", "run.log"), "pa-1-proposal.md", "pa-2-proposal.md", "research-notes.md"),
    story("003-project-state-and-file-system", 5),
    story("004-terminal-integration", 5, d("evidence"), "pa-1-proposal.md", "research-notes.md"),
    story("005-document-viewer-and-editor", 5, d("evidence", "viewer-modes.md", "units.json")),
    story("006-agent-sessions", 3, "architectural-direction.md"),
    story("007-world-navigation", 2, SANDBOX_NOTES, d("sandbox", d("two-cities", "notes.md", "decision.md"), d("mission-control", "notes.md"))),
    story("008-time-of-day-sky", 1),
    story("009-agent-handbook", 0), // no entry in the mock stage table: a Story with no stage information
  ), d("fixes", d("P-007-breadcrumb-overflow", "01-problem.md"), d("P-009-empty-folder-door", "01-problem.md", "02-fix.md")),
    // not part of the methodology: an unrecognised folder and an unrecognised file, which stay a plain building and a plain marker
    d("scratch", "todo.txt", "idea.md"), "CHANGELOG.txt"),
  version("v2.1", stories(story("001-skin-system", 2))),
  version("v3", stories()),
];

/** The ids of every version hub (`<version>.md` in its version directory): the documents that stand as rockets. */
const hubIds = new Set<string>();

function build(spec: Dir, parentId: string, depth: number): FolderNode {
  const id = `${parentId}/${spec.name}`;
  const children = spec.parts.filter((part): part is Dir => typeof part !== "string").map((kid) => build(kid, id, depth + 1));
  const files = spec.parts.filter((part): part is string => typeof part === "string").map((name): FileNode => {
    const file = registerFile(`${id}/${name}`, name);
    if (depth === 1 && name === `${spec.name}.md`) hubIds.add(file.id);
    return file;
  });
  return { kind: "folder", id, name: spec.name, docs: 0, children, files };
}

/** A building's size follows how much is inside it, as Fundamental's does: the number of Markdown files below it. */
function withDocs(folder: FolderNode): FolderNode {
  const children = folder.children.map(withDocs);
  const docs = folder.files.length + children.reduce((sum, child) => sum + child.docs, 0);
  return { ...folder, docs, children };
}

const ONGOING_ID = "@ongoing";
const ongoingRoot: FolderNode = withDocs({ kind: "folder", id: ONGOING_ID, name: "ongoing", docs: 0, files: [], children: ongoingSpec.map((spec) => build(spec, ONGOING_ID, 1)) });

// Fundamental is the existing mock tree plus the reserved `show-runners/` directory (the methodology's independent reviewers). The shared
// World-layout tree is not touched: the directory is added here, for this concept only. It stands after `security`.
const showRunners: FolderNode = {
  kind: "folder",
  id: "show-runners",
  name: "show-runners",
  docs: 5,
  children: [],
  files: ["README.md", "product-owner.md", "architect.md", "quality-reviewer.md", "user-advocate.md"].map((name) => registerFile(`show-runners/${name}`, name)),
};
const fundamentalRoot: FolderNode = {
  ...rootFolder,
  children: rootFolder.children.flatMap((child) => (child.name === "security" ? [child, showRunners] : [child])),
};

/** Ids of the version folders a case has added: the successor of the last version in development. */
const added: string[] = [];

export function addVersionFolder(name: string): void {
  ongoingRoot.children = [...ongoingRoot.children, withDocs(build(version(name, stories()), ONGOING_ID, 1))];
  added.push(`${ONGOING_ID}/${name}`);
}

export function removeAddedVersions(): void {
  ongoingRoot.children = ongoingRoot.children.filter((child) => !added.includes(child.id));
  added.length = 0;
}

export const cities: Readonly<Record<CityId, City>> = {
  ongoing: { id: "ongoing", name: "Ongoing", directory: "knowledge/ongoing", root: ongoingRoot },
  fundamental: { id: "fundamental", name: "Fundamental", directory: "knowledge/fundamental", root: fundamentalRoot },
};
/** The order along the planet: Ongoing first (Studio opens there), Fundamental a long way on. */
export const cityOrder: readonly CityId[] = ["ongoing", "fundamental"];

// ---- levels -------------------------------------------------------------------------------------------------------------------

/** The entrance sign: a pseudo file entry standing first in its city's root level. It is not a document. */
const signId = (city: CityId): string => `@sign/${city}`;
const signs = new Map<string, FileNode>(cityOrder.map((id) => [signId(id), { kind: "file", id: signId(id), name: cities[id].name, sample: sampleKeys[0]! }]));

export type Role = "sign" | "rocket" | "folder" | "file" | "action";

/**
 * The two MOCKED ACTIONS of the world: "New Story" at the end of an in-development version's `stories/` level and "New Version" at the end of
 * Ongoing's root level. They stand like Markdown entries but are neither files nor folders: they have no document, and clicking one only shows a
 * notice (nothing is ever executed).
 */
const actions = new Map<string, FileNode>();
const actionEntry = (id: string, name: string): FileNode => {
  let hit = actions.get(id);
  if (hit === undefined) {
    hit = { kind: "file", id, name, sample: sampleKeys[0]! };
    actions.set(id, hit);
  }
  return hit;
};
export const NEW_VERSION_ID = "@action/new-version";
export const isActionId = (id: string): boolean => id.startsWith("@action/");
/** What the action does if it were real: shown only in the notice. */
export const actionNotice = (id: string): string =>
  id === NEW_VERSION_ID
    ? "Mock action: a new version would be registered here (/rdd-register-version). Nothing was executed."
    : "Mock action: a new Story would be registered here (/rdd-register-story). Nothing was executed.";

export function roleOf(entry: { id: string; kind: "folder" | "file" }): Role {
  if (entry.id.startsWith("@sign/")) return "sign";
  if (isActionId(entry.id)) return "action";
  if (entry.kind === "folder") return "folder";
  return hubIds.has(entry.id) ? "rocket" : "file";
}

/** The city whose sign this is. */
export const signCity = (id: string): CityId => (id.endsWith("/fundamental") ? "fundamental" : "ongoing");

/** The folder at `path` (names below the city's directory) in a city, or undefined. */
export function nodeIn(city: CityId, path: readonly string[]): FolderNode | undefined {
  let node: FolderNode | undefined = cities[city].root;
  for (const name of path) node = node?.children.find((child) => child.name === name);
  return node;
}

/** The path (names below the city's directory) of a folder entry's id. */
export function pathWithin(city: CityId, id: string): string[] {
  if (city === "ongoing") return id === ONGOING_ID ? [] : id.slice(ONGOING_ID.length + 1).split("/");
  return id === "" ? [] : id.split("/");
}

/**
 * What stands on the planet at a level, in order. The city's root level begins with its entrance sign. Inside a version directory the
 * version's hub (the rocket) stands first, then the rest as usual (subfolders, then Markdown files).
 */
export function levelEntries(city: CityId, path: readonly string[]): readonly WorldEntry[] {
  const node = nodeIn(city, path);
  if (node === undefined) return [];
  const rest = [...node.children, ...node.files];
  if (path.length === 0) return [signs.get(signId(city))!, ...rest, ...(city === "ongoing" ? [actionEntry(NEW_VERSION_ID, "New Version")] : [])];
  // a new Story can be started in a version that is still in development
  if (city === "ongoing" && path.length === 2 && path[1] === "stories" && versionStateOf(path[0]!) === "in-development") return [...rest, actionEntry(`@action/new-story/${path[0]}`, "New Story")];
  const hub = node.files.find((file) => hubIds.has(file.id));
  return hub === undefined ? rest : [hub, ...node.children, ...node.files.filter((file) => file !== hub)];
}

// The key of a level is the visual foundation's (one copy): `${city}:${path}`.
export { levelKey };
