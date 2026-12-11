import type { AreaView, Entry, ObservationView } from "./observation";
import { PRESENCE_WORDS } from "./tree";
import type { WorldFile, WorldFolder, WorldObject } from "./world/index.js";

// THE CITY'S MAPPING (Story v2/008, plan §2.2): what the observed project's `knowledge/fundamental/` is to the visual world. Pure and total: it holds no state, reads nothing but
// the observed view the page already has, and draws nothing. It is THE ONE PLACE in the page that names `knowledge/fundamental` and the one reserved folder (BR-3); the visual
// foundation recognizes nothing and receives these answers as the entries it draws, the object it is told to draw and the selection it may light.
//
// Rules held here, each with its requirement:
//  - folders are buildings and Markdown documents are billboards; every other entry is an inert neutral marker, so nothing on disk is hidden (FR-002, FR-003, D-2);
//  - an object exists only for an entry observed now (FR-004): nothing is remembered, defaulted or invented, and the sign is the one object that is no entry;
//  - the order of a level is the baseline's: the sign (root only), the folders, then everything else, each in the observation's order (PD-3, BR-6);
//  - an object's id is its project-relative path, the very path the document window opens (PD-4), so a name is never an identity of its own;
//  - a folder's volume is the number of Markdown documents beneath it at any depth, counting only what was observed (D-3, BR-4);
//  - a folder is EMPTY only when it was read and holds nothing at all, and ENTERABLE only when its contents are known and it holds something to draw; one whose contents are
//    not known (unreadable, not read, or holding names that cannot be shown) is neither, and never lights (FR-023, FR-024, BR-5).

/** The one directory this city is drawn from, and the one reserved folder directly inside it: the only places the page names (BR-3). */
export const FUNDAMENTAL = ["knowledge", "fundamental"] as const;
const FUNDAMENTAL_PATH = FUNDAMENTAL.join("/");
export const TOWER = "show-runners";
/** The entrance sign: the one object that is no entry. Its id cannot collide with a path. */
export const SIGN_ID = "@sign/fundamental";
/** The first chip of the breadcrumbs. */
export const CITY_NAME = "Fundamental";

/** A name as the page draws it: each control and direction-formatting character becomes U+FFFD, so a name cannot reorder, hide or overlap other text (FR-006, BR-7). Ids and paths are never altered. */
export function displayName(name: string): string {
  let out = "";
  for (const char of name) {
    const code = char.codePointAt(0) ?? 0;
    const unsafe =
      code <= 0x1f || (code >= 0x7f && code <= 0x9f) || code === 0x061c || code === 0x200e || code === 0x200f || (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
    out += unsafe ? "�" : char;
  }
  return out;
}

type Marker = "file" | "link" | "other";

interface Info {
  kind: "sign" | "folder" | "markdown" | "marker";
  /** The real name (an id's last segment); never shown raw. */
  name: string;
  /** Folders: the names below the city's directory; the level this folder opens. */
  path: readonly string[];
  tower: boolean;
  enterable: boolean;
  unknown: boolean;
  /** Why the contents are unknown, in the observed view's own words (empty when they are known). */
  words: readonly string[];
  marker?: Marker;
  /** Folders: something beneath this folder (or the folder itself) is not known, so its volume counts only what was read. */
  partial?: boolean;
}

export interface City {
  /** Every level that can be entered, keyed by its path below the city's directory ("" is the root). The root begins with the sign. */
  readonly levels: ReadonlyMap<string, readonly (WorldFolder | WorldFile)[]>;
  readonly info: ReadonlyMap<string, Info>;
  /** Names the observation counted at the root that cannot be shown. */
  readonly rootHidden: number;
  /** The root holds nothing at all. */
  readonly empty: boolean;
}

/** A folder whose contents are not known: it could not be listed, was not read (a bound), or holds names that cannot be shown. */
export const isUnknown = (node: Entry): boolean => node.unreadable === true || node.children === undefined || (node.hidden ?? 0) > 0;

/** The words for what is not known, in the vocabulary of the observed view (tree.tsx). */
export function unknownWords(node: Entry): string[] {
  const words: string[] = [];
  if (node.unreadable === true) words.push("contents not readable");
  else if (node.children === undefined) words.push("not read: limit reached");
  if (node.hidden !== undefined) words.push(node.hidden === 1 ? "1 entry cannot be shown" : `${node.hidden} entries cannot be shown`);
  return words;
}

const isMarkdown = (entry: Entry): boolean => entry.type === "file" && entry.name.endsWith(".md");
const markerOf = (entry: Entry): Marker => (entry.type === "file" ? "file" : entry.type === "symbolic" ? "link" : "other");

/** The whole subtree in one pass: fills `levels` and `info`, answers the folder entry, its volume and whether anything beneath it is unknown. */
function visit(node: Entry, names: readonly string[], id: string, levels: Map<string, readonly (WorldFolder | WorldFile)[]>, info: Map<string, Info>): { entry: WorldFolder; docs: number; partial: boolean } {
  const folders: WorldFolder[] = [];
  const files: WorldFile[] = [];
  let docs = 0;
  let partial = isUnknown(node);
  for (const child of node.children ?? []) {
    const childNames = [...names, child.name];
    const childId = `${id}/${child.name}`;
    if (child.type === "directory") {
      const result = visit(child, childNames, childId, levels, info);
      docs += result.docs;
      partial ||= result.partial;
      folders.push(result.entry);
    } else if (isMarkdown(child)) {
      docs += 1;
      info.set(childId, { kind: "markdown", name: child.name, path: childNames, tower: false, enterable: false, unknown: false, words: [] });
      files.push({ kind: "file", id: childId, name: displayName(child.name) });
    } else {
      info.set(childId, { kind: "marker", name: child.name, path: childNames, tower: false, enterable: false, unknown: false, words: [], marker: markerOf(child) });
      files.push({ kind: "file", id: childId, name: displayName(child.name) });
    }
  }
  const unknown = isUnknown(node);
  const enterable = !unknown && folders.length + files.length > 0;
  const entry: WorldFolder = { kind: "folder", id, name: displayName(node.name), docs, children: folders, files, ...(unknown ? { unknown: true } : {}) };
  info.set(id, { kind: "folder", name: node.name, path: names, tower: names.length === 1 && names[0] === TOWER && id === `${FUNDAMENTAL_PATH}/${TOWER}`, enterable, unknown, words: unknown ? unknownWords(node) : [], partial });
  if (enterable) levels.set(names.join("/"), [...folders, ...files]);
  return { entry, docs, partial };
}

/** The city built from the observed `fundamental` directory (its children must be known). */
export function buildCity(node: Entry): City {
  const levels = new Map<string, readonly (WorldFolder | WorldFile)[]>();
  const info = new Map<string, Info>();
  const sign: WorldFile = { kind: "file", id: SIGN_ID, name: CITY_NAME };
  info.set(SIGN_ID, { kind: "sign", name: CITY_NAME, path: [], tower: false, enterable: false, unknown: false, words: [] });
  const rootId = FUNDAMENTAL_PATH;
  const { entry } = visit(node, [], rootId, levels, info);
  info.delete(rootId); // the root is the city itself, not an object in it
  const rest = [...(entry.children as readonly WorldFolder[]), ...(entry.files as readonly WorldFile[])];
  levels.set("", [sign, ...rest]);
  return { levels, info, rootHidden: node.hidden ?? 0, empty: rest.length === 0 };
}

export type CityState =
  | { kind: "city"; city: City; incomplete: boolean }
  | { kind: "none" };

/**
 * Whether the observed view can be drawn as the city. It can when the page shows a tree at all (not before any state, not while scanning, not while unavailable), the
 * `knowledge` area is present, and `fundamental` is an observed directory whose contents are known. Otherwise nothing of the project is drawn (FR-004, FR-021, FR-022).
 */
export function cityOf(view: ObservationView): CityState {
  try {
    return cityOfArea(view.showTree, view.areas.find((a) => a.name === FUNDAMENTAL[0])?.view);
  } catch {
    return { kind: "none" };
  }
}

/** The same decision from what it reads: whether the page shows a tree at all, and the `knowledge` area. The page memoizes on these two, so a change of status or activity does not rebuild the city. */
export function cityOfArea(showTree: boolean, area: AreaView | undefined): CityState {
  try {
    if (!showTree) return { kind: "none" };
    if (area === undefined || area.presence !== "present" || area.node === undefined) return { kind: "none" };
    const fundamental = area.node.children?.find((child) => child.name === FUNDAMENTAL[1] && child.type === "directory");
    if (fundamental === undefined || fundamental.unreadable === true || fundamental.children === undefined) return { kind: "none" };
    return { kind: "city", city: buildCity(fundamental), incomplete: area.incomplete !== undefined };
  } catch {
    return { kind: "none" };
  }
}

/** What stands at a level (the path is the names below the city's directory), or `undefined` when there is no such enterable folder. */
export const levelOf = (state: CityState, path: readonly string[]): readonly (WorldFolder | WorldFile)[] | undefined =>
  state.kind === "city" ? state.city.levels.get(path.join("/")) : undefined;

const infoOf = (state: CityState, id: string): Info | undefined => (state.kind === "city" ? state.city.info.get(id) : undefined);

/** Which object an entry is: the sign, the reserved folder's tower, a marker; everything else is the generic building or billboard (`undefined`). */
export function objectOf(state: CityState, id: string): WorldObject | undefined {
  const info = infoOf(state, id);
  if (info === undefined) return undefined;
  if (info.kind === "sign") return { kind: "city-sign", sign: { city: "fundamental", name: "FUNDAMENTAL", directory: FUNDAMENTAL_PATH } };
  if (info.kind === "folder" && info.tower) return { kind: "observation-tower" };
  if (info.kind === "marker") return { kind: "file-marker" };
  return undefined;
}

/** How an entry behaves in the scene. */
export function roleOf(state: CityState, id: string): "sign" | "folder" | "file" {
  const info = infoOf(state, id);
  if (info?.kind === "sign") return "sign";
  return info?.kind === "folder" ? "folder" : "file";
}

export type Activation = { kind: "enter"; path: string[] } | { kind: "open"; path: string } | { kind: "none" };

/** What activating an entry does (FR-003, FR-011, FR-015, FR-023, FR-024). The path opened is the real one, never a display name. */
export function activate(state: CityState, id: string): Activation {
  const info = infoOf(state, id);
  if (info === undefined) return { kind: "none" };
  if (info.kind === "folder" && info.enterable) return { kind: "enter", path: [...info.path] };
  if (info.kind === "markdown") return { kind: "open", path: id };
  return { kind: "none" };
}

/** Whether the scene may light an entry when it is selected: a folder that is empty or whose contents are unknown never lights, whatever object stands for it (FR-009, PD-9). */
export function lightable(state: CityState, id: string): boolean {
  const info = infoOf(state, id);
  if (info === undefined || info.kind === "sign") return false;
  return info.kind === "folder" ? info.enterable : true;
}

/** The chips of the breadcrumbs, first to last: the city, then the exact (display) names of the path. */
export const crumbsOf = (path: readonly string[]): string[] => [CITY_NAME, ...path.map(displayName)];

/**
 * The sentences about what the level in view holds (plan §5.3, the content-state rows): nothing is stated that is not so, nothing by colour alone. `selectedId` is the
 * selected entry (it may be one that does not light). The words reuse the observed view's vocabulary.
 */
export function captionOf(state: CityState, path: readonly string[], selectedId: string | null): string[] {
  if (state.kind !== "city") return [];
  const lines: string[] = [];
  const add = (line: string): void => {
    if (!lines.includes(line)) lines.push(line);
  };
  const atRoot = path.length === 0;
  if (atRoot && state.city.empty) add(`${FUNDAMENTAL_PATH} has no entries.`);
  if (atRoot && state.city.rootHidden > 0) add(state.city.rootHidden === 1 ? "1 entry cannot be shown." : `${state.city.rootHidden} entries cannot be shown.`);
  if (atRoot) {
    const tower = state.city.info.get(`${FUNDAMENTAL_PATH}/${TOWER}`);
    if (tower?.kind === "folder" && tower.unknown) add(`${TOWER}: ${tower.words.join(", ")}.`);
  }
  if (selectedId !== null) {
    const selected = state.city.info.get(selectedId);
    if (selected?.kind === "folder" && selected.unknown) add(`${displayName(selected.name)}: ${selected.words.join(", ")}.`);
  }
  if (state.incomplete) add("Not everything was read (the observation's limit was reached): folders marked not read cannot be entered, and heights count only what was read.");
  return lines;
}

// ---- the words about the project's state (plan §5.3) ------------------------------------------------------------------------------------

const NO_CITY = "No Fundamental city: ";

/** Why there is no city, in the observed view's own vocabulary (never "empty"): the area, then `fundamental`. */
function noCityWords(view: ObservationView): string {
  const area = view.areas.find((a) => a.name === FUNDAMENTAL[0])?.view;
  if (area === undefined) return `${NO_CITY}${FUNDAMENTAL[0]} is absent.`;
  if (area.presence !== "present" || area.node === undefined) return `${NO_CITY}${FUNDAMENTAL[0]} is ${PRESENCE_WORDS[area.presence] || "not observable"}.`;
  const fundamental = area.node.children?.find((child) => child.name === FUNDAMENTAL[1]);
  if (fundamental === undefined) return `${NO_CITY}${FUNDAMENTAL_PATH} is absent.`;
  if (fundamental.type === "symbolic") return `${NO_CITY}${FUNDAMENTAL_PATH} is ${PRESENCE_WORDS.symbolic}.`;
  if (fundamental.type !== "directory") return `${NO_CITY}${FUNDAMENTAL_PATH} is ${PRESENCE_WORDS["not-directory"]}.`;
  return `${NO_CITY}${FUNDAMENTAL_PATH}: ${unknownWords(fundamental).join(", ") || "its contents are not known"}.`;
}

/**
 * What the world says about the project and the connection, in words (FR-021, FR-022): before any state or while scanning, and when the observation is unavailable, the page's own status
 * sentence and no project object; with the state possibly out of date, that it is, while the last state stays; and, when no city can be drawn, why. `state` is the city decided from `view`.
 */
export function statusLines(view: ObservationView, state: CityState): string[] {
  try {
    if (!view.showTree) return [view.status];
    const lines: string[] = [];
    if (view.possiblyOutOfDate !== undefined) lines.push(`Possibly out of date. ${view.possiblyOutOfDate}`);
    if (state.kind === "none") lines.push(noCityWords(view));
    return lines;
  } catch {
    return [];
  }
}

// ---- following the disk without losing the user (plan PD-5, C-1) -------------------------------------------------------------------------

/** Where the user is: the level (names below the city's directory), what is selected, and the index of the entry in the middle of the view. */
export interface Place {
  path: readonly string[];
  selectedId: string | null;
  centerIndex: number;
}

export type Followed =
  /** The city is no longer drawn: back to the root level at once, every position forgotten. */
  | { kind: "gone" }
  /** The user stays in their level: move the scroll position by `shift` slots so the anchor stays where it was, and keep the selection (by path) when it is still there. */
  | { kind: "stay"; shift: number; selectedId: string | null }
  /** The user's place is gone (deleted, renamed, replaced, emptied or unreadable): go by the approved turn to the nearest ancestor that still exists, and say why. */
  | { kind: "move"; to: string[]; notice: string };

/** A new state is adopted only at rest, and only when it is another state than the one drawn (a state delivered while moving is held, and only the latest is adopted). */
export const shouldAdopt = (atRest: boolean, drawn: CityState, latest: CityState): boolean => atRest && drawn !== latest;

/**
 * The continuity rule. The user stays in their level whatever changed elsewhere. The ANCHOR is the selected entry when it is in the level, otherwise the one in the middle; it keeps its
 * slot on the screen: entries added or removed between it and a change shift by exactly the slots the change took, a change beyond it moves nothing; an anchor that is gone is replaced
 * by the nearest entry that survives. Total: it never throws and answers "stay" when it cannot tell.
 */
export function follow(drawn: CityState, next: CityState, place: Place): Followed {
  try {
    if (next.kind !== "city") return drawn.kind === "city" ? { kind: "gone" } : { kind: "stay", shift: 0, selectedId: null };
    if (drawn.kind !== "city") return { kind: "stay", shift: 0, selectedId: null };
    const path = place.path;
    const fresh = levelOf(next, path);
    if (fresh === undefined) {
      let missing = 1;
      while (missing < path.length && levelOf(next, path.slice(0, missing)) !== undefined) missing++;
      const segment = path[missing - 1] ?? "";
      const info = next.city.info.get([FUNDAMENTAL_PATH, ...path.slice(0, missing)].join("/"));
      const name = displayName(segment);
      const notice =
        info === undefined ? `${name} is no longer there.`
        : info.kind !== "folder" ? `${name} is no longer a folder.`
        : info.unknown ? `${name}: ${info.words.join(", ")}.`
        : `${name} has no entries.`;
      return { kind: "move", to: path.slice(0, missing - 1), notice };
    }
    const old = levelOf(drawn, path) ?? [];
    const index = new Map(fresh.map((entry, i) => [entry.id, i]));
    const selectedId = place.selectedId !== null && index.has(place.selectedId) ? place.selectedId : null;
    const anchor = place.selectedId !== null && old.some((entry) => entry.id === place.selectedId) ? old.findIndex((entry) => entry.id === place.selectedId) : Math.min(old.length - 1, Math.max(0, place.centerIndex));
    for (let step = 0; step < old.length; step++) {
      for (const at of step === 0 ? [anchor] : [anchor - step, anchor + step]) {
        const entry = old[at];
        const now = entry === undefined ? undefined : index.get(entry.id);
        if (now !== undefined) return { kind: "stay", shift: now - at, selectedId };
      }
    }
    return { kind: "stay", shift: 0, selectedId };
  } catch {
    return { kind: "stay", shift: 0, selectedId: null };
  }
}

// ---- the entries as a list, for the keyboard and for assistive technology (plan PD-7, FR-014) -----------------------------------------------------------

export interface ListItem {
  id: string;
  /** The entry's index in the level (the root level begins with the sign, which is not in the list), which is where the carousel puts it. */
  index: number;
  /** The accessible name and the visible text of the focused entry: its full display name, then its kind and state in words. */
  label: string;
}

/** The kind and the state of an entry in words (PD-7): "folder", "folder, empty", "folder, contents not readable", "folder, some contents unknown", "document", "document, open", "file", "link", "other". */
function kindWords(info: Info, open: boolean): string {
  if (info.kind === "folder") {
    if (info.unknown) return `folder, ${info.words.join(", ")}`;
    if (!info.enterable) return "folder, empty";
    return info.partial === true ? "folder, some contents unknown" : "folder";
  }
  if (info.kind === "markdown") return open ? "document, open" : "document";
  return info.marker ?? "file";
}

/** What the level in view holds, one item per object the user can reach (not the sign), in the level's order. `openPath` is the open document's path. */
export function listOf(state: CityState, path: readonly string[], openPath: string | undefined): ListItem[] {
  try {
    const entries = levelOf(state, path);
    if (state.kind !== "city" || entries === undefined) return [];
    const items: ListItem[] = [];
    entries.forEach((entry, index) => {
      const info = state.city.info.get(entry.id);
      if (info === undefined || info.kind === "sign") return;
      items.push({ id: entry.id, index, label: `${displayName(info.name)}, ${kindWords(info, entry.id === openPath)}` });
    });
    return items;
  } catch {
    return [];
  }
}

/** The list's focus after a key, or `undefined` when the key is not one of its own: one step down or up (an arrow or a page, as the carousel's keys are), the first or the last. It never wraps. */
export function nextIndex(key: string, current: number, count: number): number | undefined {
  if (count <= 0) return undefined;
  const last = count - 1;
  if (key === "ArrowDown" || key === "PageDown") return Math.min(last, current + 1);
  if (key === "ArrowUp" || key === "PageUp") return Math.max(0, current - 1);
  if (key === "Home") return 0;
  if (key === "End") return last;
  return undefined;
}
