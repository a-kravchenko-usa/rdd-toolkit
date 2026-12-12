import { registerFile, type FileNode, type FolderNode, type WorldEntry } from "../03-world-layout/folders.js";
import { isActionId, levelEntries, nodeIn, type CityId } from "./cities.js";

// LIVE CHANGES to the mock tree (a Sandbox-only experiment): the two buttons of the sky add a random folder to, or remove a random entry from, the level the user stands in. The tree of
// `cities.ts` is plain data, so a change is made in place and the page redraws; how the change is SHOWN (the neighbours shifting, a building rising or sinking) is `liveLayout.ts`.
// Nothing here touches a real project.

const ADJECTIVES = ["bright", "quiet", "rapid", "tiny", "golden", "hidden", "lunar", "amber", "swift", "mellow", "brave", "silver"] as const;
const NOUNS = ["garden", "harbor", "atlas", "forge", "lab", "market", "tower", "studio", "archive", "bridge", "orchard", "signal"] as const;

const pick = <T,>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length) % list.length]!;

/** A new folder name that no sibling has. */
export function freshName(taken: ReadonlySet<string>, random: () => number = Math.random): string {
  for (let attempt = 0; attempt < 40; attempt++) {
    const name = `${pick(ADJECTIVES, random)}-${pick(NOUNS, random)}`;
    if (!taken.has(name)) return name;
  }
  return `folder-${taken.size + 1}`;
}

/** Whether a folder at this level may be added to or removed from: any real folder of either city. */
export const folderAt = (city: CityId, path: readonly string[]): FolderNode | undefined => nodeIn(city, path);

/** The entries that can be removed: everything but the city's sign and the mocked actions. */
export const removable = (entry: WorldEntry): boolean => !entry.id.startsWith("@sign/") && !isActionId(entry.id);

const idUnder = (parent: FolderNode, name: string): string => (parent.id === "" ? name : `${parent.id}/${name}`);

/** The Markdown volume a node stands for in its parents' size (a folder's `docs`, a file's one). */
const volumeOf = (entry: WorldEntry): number => (entry.kind === "folder" ? entry.docs : 1);

/** The folders from the city's root down to the one at `path`, root first. */
function chain(city: CityId, path: readonly string[]): FolderNode[] {
  const nodes: FolderNode[] = [];
  for (let depth = 0; depth <= path.length; depth++) {
    const node = nodeIn(city, path.slice(0, depth));
    if (node !== undefined) nodes.push(node);
  }
  return nodes;
}

/** Add `delta` Markdown documents to every folder on the way down to `path`, so that the buildings above it keep their proportion. */
function grow(city: CityId, path: readonly string[], delta: number): void {
  for (const node of chain(city, path)) node.docs = Math.max(0, node.docs + delta);
}

/**
 * A new folder with a handful of Markdown files, put among the folders of the level at `index` (0 = first). It is returned, with its index in the level's entries
 * (what stands on the planet, in order), or `undefined` when there is no such level.
 */
export function addFolder(city: CityId, path: readonly string[], index: number, random: () => number = Math.random): { entry: FolderNode; slot: number } | undefined {
  const parent = nodeIn(city, path);
  if (parent === undefined) return undefined;
  const name = freshName(new Set([...parent.children.map((child) => child.name), ...parent.files.map((file) => file.name)]), random);
  const id = idUnder(parent, name);
  const count = 3 + Math.floor(random() * 12); // from a small folder to a big one, so that the new building has a height worth watching rise
  const files: FileNode[] = Array.from({ length: count }, (_, n) => registerFile(`${id}/${n === 0 ? `${name}.md` : `note-${n}.md`}`, n === 0 ? `${name}.md` : `note-${n}.md`));
  const entry: FolderNode = { kind: "folder", id, name, docs: files.length, children: [], files };
  const at = Math.min(Math.max(0, index), parent.children.length);
  parent.children = [...parent.children.slice(0, at), entry, ...parent.children.slice(at)];
  grow(city, path, entry.docs);
  return { entry, slot: levelEntries(city, path).findIndex((candidate) => candidate.id === id) };
}

/** Take an entry (a folder or a Markdown file) out of the level; it is returned with the slot it had, or `undefined` when it is not there. */
export function removeEntry(city: CityId, path: readonly string[], id: string): { entry: WorldEntry; slot: number } | undefined {
  const parent = nodeIn(city, path);
  if (parent === undefined) return undefined;
  const slot = levelEntries(city, path).findIndex((candidate) => candidate.id === id);
  const entry = slot < 0 ? undefined : levelEntries(city, path)[slot];
  if (entry === undefined || !removable(entry)) return undefined;
  if (entry.kind === "folder") parent.children = parent.children.filter((child) => child.id !== id);
  else parent.files = parent.files.filter((file) => file.id !== id);
  grow(city, path, -volumeOf(entry));
  return { entry, slot };
}
