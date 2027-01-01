import { PRESENCE_WORDS, displayName } from "./view.js";
import type { AreaView, Entry, ObservationView } from "./view.js";
import { initialFacts } from "./facts.js";
import type { Facts } from "./facts.js";
import { ACTION_PREFIX, BOARD_PREFIX, GROUND_PREFIX, ONGOING, OPENING_PLACE, README_PLACE, ONGOING_NAME, ONGOING_PATH, ONGOING_SIGN_ID, RELEASE_PREFIX, entryActions, ongoingActions, ongoingCaptions, groundPlacesOf, ongoingRecognizer, releaseOf, storyBoardOf , type BoardSpec } from "./ongoing.js";
import type { ActionRequest, ActionSpec, Recognized, Recognizer, ReleaseSpec } from "./ongoing.js";
import type { CityId, WorldFile, WorldFolder, WorldObject } from "../foundation/index.js";

// THE CITY'S MAPPING (Story v2/008, plan §2.2; one implementation for both cities since Story v2/009, plan §2.6): what the observed project's `knowledge/fundamental/` and `knowledge/ongoing/` are to the visual world. Pure and total: it holds no state, reads nothing but
// the observed view the page already has, and draws nothing. With `ongoing.ts` it is the page's place that names `knowledge/fundamental`, the one reserved folder (BR-3) and
// `knowledge/ongoing`; the visual foundation recognizes nothing and receives these answers as the entries it draws, the object it is told to draw and the selection it may light.
// Both cities are built, navigated, followed and worded by the same functions; only the directory, the sign, the first breadcrumb chip and the recognizer differ (NFR-1).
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

/** What differs between the two cities: the directory they are drawn from, their sign and first chip, and the recognizer of their special entries (Fundamental's is the one tower rule below). */
export interface CityConfig {
  readonly id: CityId;
  readonly directory: readonly string[];
  readonly path: string;
  readonly signId: string;
  readonly name: string;
  readonly recognizer?: Recognizer;
  /** The actions that stand in a level (Story v2/010): no entry of any folder, and counted nowhere. */
  readonly actions?: (names: readonly string[], rec: Recognized | undefined) => readonly ActionSpec[];
  /** The action an entry offers beside what activating it does (Story v2/010): a real repair workshop's. */
  readonly beside?: ReturnType<typeof entryActions>;
  /** The board of a level (Story v2/010). */
  readonly board?: typeof storyBoardOf;
  /** Bare places that stand before the sign in the root level: the consumer stands its own objects on them (Story v2/011). */
  readonly places?: readonly string[];
  /** The Release action a level offers on one of its documents (Story v2/011). */
  readonly release?: ReturnType<typeof releaseOf>;
  /** The sentences that depend on what the city knows of its entries (Ongoing's records), given that knowledge by id; the city holds the answer as its own. */
  readonly captions?: (known: ReadonlyMap<string, { readonly name: string; readonly rec?: Recognized | undefined }>) => (path: readonly string[], selectedId: string | null) => string[];
}

export const FUNDAMENTAL_CITY: CityConfig = { id: "fundamental", directory: FUNDAMENTAL, path: FUNDAMENTAL_PATH, signId: SIGN_ID, name: CITY_NAME };
/** Ongoing as the page draws it from the recorded facts it holds; with none (the default) every state-carrying object is in its neutral state. */
export const ongoingCity = (facts: Facts = initialFacts(), readme = false): CityConfig => ({ id: "ongoing", directory: ONGOING, path: ONGOING_PATH, signId: ONGOING_SIGN_ID, name: ONGOING_NAME, recognizer: ongoingRecognizer(facts), actions: ongoingActions(facts), beside: entryActions(facts), places: groundPlacesOf(readme), board: storyBoardOf, release: releaseOf(facts), captions: (known) => ongoingCaptions(facts, known) });
export const ONGOING_CITY: CityConfig = ongoingCity();
/** A city whose action points are not offered: no action object stands in a level and no Release action is found (Story v3/005, FR-014). Everything else is the same city. */
function withoutActions(config: CityConfig): CityConfig {
  return Object.fromEntries(Object.entries(config).filter(([key]) => key !== "actions" && key !== "beside" && key !== "release")) as unknown as CityConfig;
}
export { displayName };
export const cityConfigOf = (id: CityId): CityConfig => (id === "ongoing" ? ONGOING_CITY : FUNDAMENTAL_CITY);

type Marker = "file" | "link" | "other";

interface Info {
  kind: "sign" | "folder" | "markdown" | "marker" | "action" | "board" | "place";
  /** The real name (an id's last segment); never shown raw. */
  name: string;
  /** Folders: the names below the city's directory; the level this folder opens. */
  path: readonly string[];
  tower: boolean;
  enterable: boolean;
  unknown: boolean;
  /** Folders: nothing observed is in it (it may still be enterable, where an action stands in it). */
  bare?: boolean;
  /** Why the contents are unknown, in the observed view's own words (empty when they are known). */
  words: readonly string[];
  marker?: Marker;
  /** What the city's recognizer says this entry is (Ongoing), when it is a special object. */
  rec?: Recognized;
  /** An action: what stands there and what activating it asks for. */
  action?: ActionSpec;
  /** A board: the Story it is the board of. It stands in no level: its button is on one of the Story's documents. */
  story?: string;
  /** A Release action: what activating it asks for. It stands in no level: it belongs to the document it is offered on. */
  release?: ReleaseSpec;
  /** Folders: something beneath this folder (or the folder itself) is not known, so its volume counts only what was read. */
  partial?: boolean;
}

export interface City {
  readonly config: CityConfig;
  /** The sentences about the level in view that the city's own rules add (Ongoing's records). */
  readonly captions?: (path: readonly string[], selectedId: string | null) => string[];
  /** Every level that can be entered, keyed by its path below the city's directory ("" is the root). The root begins with the sign. */
  readonly levels: ReadonlyMap<string, readonly (WorldFolder | WorldFile)[]>;
  readonly info: ReadonlyMap<string, Info>;
  /** The Release action of each level that offers one, by the level's key. */
  readonly releases: ReadonlyMap<string, ReleaseSpec>;
  /** The Story Actions Board of each level that has one, by the level's key. */
  readonly boards: ReadonlyMap<string, OfferedBoard>;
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

/**
 * A technical placeholder: the empty `.gitkeep` that `rdd init` leaves so that Git keeps a folder that would otherwise be empty (Issue Q-030). It is not content, so the world draws
 * nothing for it and a folder that holds only it reads as empty. A `.gitkeep` that holds anything, or whose size is not known, is an ordinary file and is drawn.
 */
export const isPlaceholder = (entry: Entry): boolean => entry.type === "file" && entry.name === ".gitkeep" && entry.size === 0;

const isMarkdown = (entry: Entry): boolean => entry.type === "file" && entry.name.endsWith(".md");
const markerOf = (entry: Entry): Marker => (entry.type === "file" ? "file" : entry.type === "symbolic" ? "link" : "other");

/** What the city's recognizer says an entry is; total, so a failure makes it generic. */
function recognize(config: CityConfig, names: readonly string[], entry: Entry, chain: readonly Entry[]): Recognized | undefined {
  try {
    return config.recognizer?.(names, entry, chain);
  } catch {
    return undefined;
  }
}

/** The whole subtree in one pass: fills `levels` and `info`, answers the folder entry, its volume and whether anything beneath it is unknown. */
function visit(
  config: CityConfig,
  node: Entry,
  names: readonly string[],
  id: string,
  chain: readonly Entry[],
  levels: Map<string, readonly (WorldFolder | WorldFile)[]>,
  info: Map<string, Info>,
): { entry: WorldFolder; docs: number; partial: boolean } {
  const folders: WorldFolder[] = [];
  const files: WorldFile[] = [];
  let docs = 0;
  let partial = isUnknown(node);
  // The entries above a child that the recognizer may look at: none for the city's own children; the chain down to this node otherwise.
  const childChain = names.length === 0 ? [] : [...chain, node];
  for (const child of node.children ?? []) {
    if (isPlaceholder(child)) continue;
    const childNames = [...names, child.name];
    const childId = `${id}/${child.name}`;
    if (child.type === "directory") {
      const result = visit(config, child, childNames, childId, childChain, levels, info);
      docs += result.docs;
      partial ||= result.partial;
      folders.push(result.entry);
    } else if (isMarkdown(child)) {
      docs += 1;
      const rec = recognize(config, childNames, child, childChain);
      info.set(childId, { kind: "markdown", name: child.name, path: childNames, tower: false, enterable: false, unknown: false, words: [], ...(rec === undefined ? {} : { rec }) });
      files.push({ kind: "file", id: childId, name: displayName(child.name) });
    } else {
      const rec = recognize(config, childNames, child, childChain);
      info.set(childId, { kind: "marker", name: child.name, path: childNames, tower: false, enterable: false, unknown: false, words: [], marker: markerOf(child), ...(rec === undefined ? {} : { rec }) });
      files.push({ kind: "file", id: childId, name: displayName(child.name) });
    }
  }
  const unknown = isUnknown(node);
  const rec = names.length === 0 ? undefined : recognize(config, names, node, chain);
  const bare = folders.length + files.length === 0;
  // An empty folder cannot be entered, except where an action stands in it: the `stories/` folder that is to hold a version's first Story. It stays empty in its look and its words.
  const enterable = !unknown && (!bare || (names.length > 0 && (config.actions?.(names, rec).length ?? 0) > 0));
  const entry: WorldFolder = { kind: "folder", id, name: displayName(node.name), docs, children: folders, files, ...(unknown ? { unknown: true } : {}) };
  info.set(id, { kind: "folder", name: node.name, path: names, tower: config.id === "fundamental" && names.length === 1 && names[0] === TOWER && id === `${FUNDAMENTAL_PATH}/${TOWER}`, enterable, unknown, words: unknown ? unknownWords(node) : [], partial, ...(bare ? { bare } : {}), ...(rec === undefined ? {} : { rec }) });
  if (enterable) {
    // Inside a version folder the hub stands first, then the folders, then the other files (FR-009, SD-8), and so does a Superstory's (Story v3.1/005); every other level keeps the baseline's order.
    const first = rec?.kind === "version" ? "hub" : rec?.kind === "superstory" ? "superstory-hub" : undefined;
    const hub = first === undefined ? undefined : files.find((file) => info.get(file.id)?.rec?.kind === first);
    levels.set(names.join("/"), hub === undefined ? [...folders, ...files] : [hub, ...folders, ...files.filter((file) => file !== hub)]);
  }
  return { entry, docs, partial };
}

/** The city built from the observed directory of the city (its children must be known). */
export function buildCity(node: Entry, config: CityConfig = FUNDAMENTAL_CITY): City {
  const levels = new Map<string, readonly (WorldFolder | WorldFile)[]>();
  const info = new Map<string, Info>();
  const sign: WorldFile = { kind: "file", id: config.signId, name: config.name };
  info.set(config.signId, { kind: "sign", name: config.name, path: [], tower: false, enterable: false, unknown: false, words: [] });
  const rootId = config.path;
  const { entry } = visit(config, node, [], rootId, [], levels, info);
  info.delete(rootId); // the root is the city itself, not an object in it
  const rest = [...(entry.children as readonly WorldFolder[]), ...(entry.files as readonly WorldFile[])];
  const places = (config.places ?? []).map((id): WorldFile => ({ kind: "file", id, name: "" }));
  for (const place of places) info.set(place.id, { kind: "place", name: "", path: [], tower: false, enterable: false, unknown: false, words: [] });
  levels.set("", [...places, sign, ...rest]);
  addActions(config, levels, info);
  const boards = addBoards(config, levels, info);
  const releases = addReleases(config, levels, info);
  const captions = config.captions?.(info);
  return { config, levels, info, releases, boards, rootHidden: node.hidden ?? 0, empty: rest.length === 0, ...(captions === undefined ? {} : { captions }) };
}

/**
 * Puts each level's actions at its end, after everything observed: they count towards no folder's volume and are never entered. Each is laid out as a small building of its own; the
 * entry it holds only says it is not an empty folder.
 */
function addActions(config: CityConfig, levels: Map<string, readonly (WorldFolder | WorldFile)[]>, info: Map<string, Info>): void {
  for (const [key, entries] of [...levels]) {
    const names = key === "" ? [] : key.split("/");
    const specs = config.actions?.(names, key === "" ? undefined : info.get(`${config.path}/${key}`)?.rec) ?? [];
    if (specs.length === 0) continue;
    const added = specs.map((action) => slot(action.id, action.name));
    for (const action of specs) info.set(action.id, { kind: "action", name: action.name, path: [], tower: false, enterable: false, unknown: false, words: [], action });
    levels.set(key, [...entries, ...added]);
  }
}

/** Gives each level its Release action, where the document it belongs to is in the level. */
function addReleases(config: CityConfig, levels: Map<string, readonly (WorldFolder | WorldFile)[]>, info: Map<string, Info>): Map<string, ReleaseSpec> {
  const releases = new Map<string, ReleaseSpec>();
  for (const [key, entries] of levels) {
    if (key === "") continue;
    const spec = config.release?.(key.split("/"));
    if (spec === undefined || !entries.some((entry) => entry.id === spec.hub)) continue;
    releases.set(key, spec);
    info.set(spec.id, { kind: "action", name: spec.name, path: [], tower: false, enterable: false, unknown: false, words: [], release: spec });
  }
  return releases;
}

/** The Release action of the level at `path`, or `undefined`. */
export const releaseAt = (state: CityState, path: readonly string[]): ReleaseSpec | undefined => (state.kind === "city" ? state.city.releases.get(path.join("/")) : undefined);

/** What stands in an action's place: a slot the size of a small building, which the scene draws the action's object in. */
const slot = (id: string, name: string): WorldFolder => ({ kind: "folder", id, name, docs: 0, children: [], files: [{ kind: "file", id: `${id}#`, name: "" }] });

/** A level's board and the document its button stands on. */
export type OfferedBoard = BoardSpec & { readonly on: string };

/**
 * Gives each Story's level its board (FR-032): no entry of the folder and no place of its own. Its button stands on the Story's hub document; with no hub, on the first of its
 * documents, the specification before any other. A level without a document offers none.
 */
function addBoards(config: CityConfig, levels: Map<string, readonly (WorldFolder | WorldFile)[]>, info: Map<string, Info>): Map<string, OfferedBoard> {
  const boards = new Map<string, OfferedBoard>();
  for (const [key, entries] of levels) {
    if (key === "") continue;
    const board = config.board?.(key.split("/"), info.get(`${config.path}/${key}`)?.rec);
    if (board === undefined) continue;
    const documents = entries.filter((entry) => info.get(entry.id)?.kind === "markdown");
    const kind = (wanted: string) => documents.find((entry) => info.get(entry.id)?.rec?.kind === wanted);
    // a Superstory's stands on its hub alone, which is what makes the folder one
    const on = board.superstory === true ? kind("superstory-hub") : (kind("story-hub") ?? kind("spec") ?? documents[0]);
    if (on === undefined) continue;
    boards.set(key, { ...board, on: on.id });
    info.set(board.id, { kind: "board", name: boardName(board), path: [], tower: false, enterable: false, unknown: false, words: [], story: board.story });
  }
  return boards;
}

const boardName = (board: BoardSpec): string => (board.superstory === true ? "Superstory actions" : "Story actions");

/** The board of the level at `path`, or `undefined`. */
export const boardAt = (state: CityState, path: readonly string[]): OfferedBoard | undefined => (state.kind === "city" ? state.city.boards.get(path.join("/")) : undefined);

export type CityState =
  | { kind: "city"; city: City; incomplete: boolean }
  | { kind: "none" };

/**
 * Whether the observed view can be drawn as the city. It can when the page shows a tree at all (not before any state, not while scanning, not while unavailable), the
 * `knowledge` area is present, and `fundamental` is an observed directory whose contents are known. Otherwise nothing of the project is drawn (FR-004, FR-021, FR-022).
 */
export function cityOf(view: ObservationView, config: CityConfig = FUNDAMENTAL_CITY): CityState {
  try {
    return cityOfArea(view.showTree, view.areas.find((a) => a.name === config.directory[0])?.view, config);
  } catch {
    return { kind: "none" };
  }
}

/** The same decision from what it reads: whether the page shows a tree at all, and the `knowledge` area. The page memoizes on these two, so a change of status or activity does not rebuild the city. */
export function cityOfArea(showTree: boolean, area: AreaView | undefined, config: CityConfig = FUNDAMENTAL_CITY): CityState {
  try {
    if (!showTree) return { kind: "none" };
    if (area === undefined || area.presence !== "present" || area.node === undefined) return { kind: "none" };
    const directory = area.node.children?.find((child) => child.name === config.directory[1] && child.type === "directory");
    if (directory === undefined || directory.unreadable === true || directory.children === undefined) return { kind: "none" };
    return { kind: "city", city: buildCity(directory, config), incomplete: area.incomplete !== undefined };
  } catch {
    return { kind: "none" };
  }
}

/** Both cities as the page can draw them now (Story v2/009): each is decided from the same `knowledge` area, independently. */
/** The observed version folders of a drawn Ongoing, in the order they stand. */
export function versionsOf(state: CityState): { name: string; path: string }[] {
  if (state.kind !== "city") return [];
  return (state.city.levels.get("") ?? []).flatMap((entry) => {
    const info = state.city.info.get(entry.id);
    return info?.rec?.kind === "version" ? [{ name: info.name, path: entry.id }] : [];
  });
}

/** The top of the screen (px) that belongs to the consumer's chips. */
export const CHIPS_ROOM = 116;

/**
 * The place that stands in the middle when Ongoing's root opens. With a version it is the empty place, README or not: the view is on the work, and the README's scroll stands further up
 * (Product Owner, 2026-12-24, Issue Q-089). Without one it is `OPENING_PLACE`, or, where that would put the README's scroll under the chips or past the screen's top, the nearest place
 * before it that shows the scroll clear of them (Issue Q-040). `scrollTop` says how high the scroll stands with a place in the middle.
 */
export function openingPlaceOf(state: CityState, scrollTop: (place: number) => number): number {
  if (!hasReadme(state)) return OPENING_PLACE;
  if (versionsOf(state).length > 0) return OPENING_PLACE + 1;
  let place = OPENING_PLACE;
  while (place > 0 && scrollTop(place) < CHIPS_ROOM) place--;
  return place;
}
const hasReadme = (state: CityState): boolean => levelOf(state, [])?.some((entry) => entry.id === README_PLACE) === true;

/**
 * `follow`, but where the user still stands where Ongoing opened and the README is only found after that, the world goes on to where it opens with one, so that the view does not depend on
 * which came first (Issue Q-040). In a project with a version `follow` does that by itself: the empty place stays in the middle.
 */
export function followOpening(drawn: CityState, next: CityState, place: Place, scrollTop: (place: number) => number): Followed {
  const untouched = place.path.length === 0 && place.selectedId === null && place.centerIndex === OPENING_PLACE;
  if (!untouched || drawn.kind !== "city" || hasReadme(drawn) || !hasReadme(next) || versionsOf(next).length > 0) return follow(drawn, next, place);
  return { kind: "stay", shift: openingPlaceOf(next, scrollTop) - place.centerIndex, selectedId: null };
}

export interface WorldState {
  readonly ongoing: CityState;
  readonly fundamental: CityState;
  /** The recorded facts this state was drawn from: what a shortcut or a confirmation is judged by. */
  readonly facts: Facts;
}

/** The two cities from what they read: whether the page shows a tree at all, and the `knowledge` area. The page memoizes on these two. */
export function worldOfArea(showTree: boolean, area: AreaView | undefined, facts: Facts = initialFacts(), actions = true, readme = false): WorldState {
  return { ongoing: cityOfArea(showTree, area, actions ? ongoingCity(facts, readme) : withoutActions(ongoingCity(facts, readme))), fundamental: cityOfArea(showTree, area, FUNDAMENTAL_CITY), facts };
}

/** The city an object id belongs to: Ongoing's sign and paths, else Fundamental's (the ids of the two cities cannot collide). */
export const cityOfId = (id: string): CityId => (id === ONGOING_SIGN_ID || id.startsWith(`${ONGOING_PATH}/`) || id.startsWith(ACTION_PREFIX) || id.startsWith(BOARD_PREFIX) || id.startsWith(RELEASE_PREFIX) || id.startsWith(GROUND_PREFIX) ? "ongoing" : "fundamental");

/** What stands at a level (the path is the names below the city's directory), or `undefined` when there is no such enterable folder. */
export const levelOf = (state: CityState, path: readonly string[]): readonly (WorldFolder | WorldFile)[] | undefined =>
  state.kind === "city" ? state.city.levels.get(path.join("/")) : undefined;

/**
 * The level of a folder that exists and holds nothing: not a level a user can enter (an empty folder is a closed door; `enterable`), but one the consumer can go to by its path, since the
 * folder is there (`go`, `place`, `defaultPlace`). It has no entries. `undefined` when the path is not an existing, known, empty folder.
 */
export function emptyLevelOf(state: CityState, path: readonly string[]): readonly (WorldFolder | WorldFile)[] | undefined {
  if (state.kind !== "city" || path.length === 0) return undefined;
  const info = state.city.info.get([state.city.config.path, ...path].join("/"));
  return info !== undefined && info.kind === "folder" && info.bare === true && !info.unknown ? [] : undefined;
}

const infoOf = (state: CityState, id: string): Info | undefined => (state.kind === "city" ? state.city.info.get(id) : undefined);

/** Which object an entry is: the sign, the reserved folder's tower, a marker; everything else is the generic building or billboard (`undefined`). */
export function objectOf(state: CityState, id: string): WorldObject | undefined {
  const info = infoOf(state, id);
  if (info === undefined) return undefined;
  if (info.kind === "sign") {
    const { config } = state.kind === "city" ? state.city : { config: FUNDAMENTAL_CITY };
    return { kind: "city-sign", sign: { city: config.id, name: config.name.toUpperCase(), directory: config.path } };
  }
  if (info.action !== undefined) return info.action.object;
  if (info.rec !== undefined) return info.rec.object;
  if (info.kind === "folder" && info.tower) return { kind: "observation-tower" };
  if (info.kind === "marker") return { kind: "file-marker" };
  return undefined;
}

/** How an entry behaves in the scene. */
export function roleOf(state: CityState, id: string): "sign" | "folder" | "file" | "action" | "place" {
  const info = infoOf(state, id);
  if (info?.kind === "place") return "place";
  if (info?.kind === "sign") return "sign";
  if (info?.kind === "action" || info?.kind === "board") return "action";
  return info?.kind === "folder" ? "folder" : "file";
}

export type Activation = { kind: "enter"; path: string[] } | { kind: "open"; path: string } | { kind: "action"; request: ActionRequest } | { kind: "board"; story: string } | { kind: "none" };

/** The Story of this board, or `undefined` when the id is no board's. */
export const boardStory = (state: CityState, id: string): string | undefined => infoOf(state, id)?.story;

/** The action an entry offers beside what activating it does (a real repair workshop's defect command), or `undefined`. */
export function actionBeside(state: CityState, id: string): ActionRequest | undefined {
  const info = infoOf(state, id);
  return state.kind !== "city" || info === undefined ? undefined : state.city.config.beside?.(info.path, info.rec);
}

/** What activating an entry does (FR-003, FR-011, FR-015, FR-023, FR-024). The path opened is the real one, never a display name. */
export function activate(state: CityState, id: string): Activation {
  const info = infoOf(state, id);
  if (info === undefined) return { kind: "none" };
  if (info.action !== undefined) return { kind: "action", request: info.action.request };
  if (info.release !== undefined) return { kind: "action", request: info.release.request };
  if (info.story !== undefined) return { kind: "board", story: info.story };
  if (info.kind === "folder" && info.enterable) return { kind: "enter", path: [...info.path] };
  if (info.kind === "markdown") return { kind: "open", path: id };
  return { kind: "none" };
}

/** Whether the scene may light an entry when it is selected: a folder that is empty or whose contents are unknown never lights, whatever object stands for it (FR-009, PD-9). */
export function lightable(state: CityState, id: string): boolean {
  const info = infoOf(state, id);
  // a board is no entry
  if (info === undefined || info.kind === "sign" || info.kind === "board" || info.kind === "place") return false;
  return info.kind === "folder" ? info.enterable && info.bare !== true : true;
}

/** The chips of the breadcrumbs, first to last: the city, then the exact (display) names of the path. */
export const crumbsOf = (path: readonly string[], cityName: string = CITY_NAME): string[] => [cityName, ...path.map(displayName)];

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
  const home = state.city.config.path;
  if (atRoot && state.city.empty) add(`${home} has no entries.`);
  if (atRoot && state.city.rootHidden > 0) add(state.city.rootHidden === 1 ? "1 entry cannot be shown." : `${state.city.rootHidden} entries cannot be shown.`);
  if (atRoot && state.city.config.id === "fundamental") {
    const tower = state.city.info.get(`${FUNDAMENTAL_PATH}/${TOWER}`);
    if (tower?.kind === "folder" && tower.unknown) add(`${TOWER}: ${tower.words.join(", ")}.`);
  }
  if (selectedId !== null) {
    const selected = state.city.info.get(selectedId);
    if (selected?.kind === "folder" && selected.unknown) add(`${displayName(selected.name)}: ${selected.words.join(", ")}.`);
  }
  for (const line of state.city.captions?.(path, selectedId) ?? []) add(line);
  if (state.incomplete) add("Not everything was read (the observation's limit was reached): folders marked not read cannot be entered, and heights count only what was read.");
  return lines;
}

// ---- the words about the project's state (plan §5.3) ------------------------------------------------------------------------------------

/** Why a city's directory cannot be drawn from, in the observed view's own vocabulary (never "empty"): the area, then the directory; without a sentence round it. */
export function absenceWords(area: AreaView | undefined, config: CityConfig): string {
  if (area === undefined) return `${config.directory[0]} is absent`;
  if (area.presence !== "present" || area.node === undefined) return `${config.directory[0]} is ${PRESENCE_WORDS[area.presence] || "not observable"}`;
  const directory = area.node.children?.find((child) => child.name === config.directory[1]);
  if (directory === undefined) return `${config.path} is absent`;
  if (directory.type === "symbolic") return `${config.path} is ${PRESENCE_WORDS.symbolic}`;
  if (directory.type !== "directory") return `${config.path} is ${PRESENCE_WORDS["not-directory"]}`;
  return `${config.path}: ${unknownWords(directory).join(", ") || "its contents are not known"}`;
}

/** Why there is no city. */
const noCityWords = (view: ObservationView, config: CityConfig): string => `No ${config.name} city: ${absenceWords(view.areas.find((a) => a.name === config.directory[0])?.view, config)}.`;

/**
 * What the world says about the project and the connection, in words (FR-021, FR-022): before any state or while scanning, and when the observation is unavailable, the page's own status
 * sentence and no project object; with the state possibly out of date, that it is, while the last state stays; and, when no city can be drawn, why. `state` is the city decided from `view`.
 */
export function statusLines(view: ObservationView, state: CityState, config: CityConfig = FUNDAMENTAL_CITY): string[] {
  try {
    if (!view.showTree) return [view.status];
    const lines: string[] = [];
    if (view.possiblyOutOfDate !== undefined) lines.push(`Possibly out of date. ${view.possiblyOutOfDate}`);
    if (state.kind === "none") lines.push(noCityWords(view, config));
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
export const shouldAdopt = <T,>(atRest: boolean, drawn: T, latest: T): boolean => atRest && drawn !== latest;

/** Why a place that was there is not: what became of the first part of its path that cannot be entered. */
export const goneWords = (name: string, info: { readonly kind: string; readonly unknown: boolean; readonly words: readonly string[] } | undefined): string =>
  info === undefined ? `${name} is no longer there.` : info.kind !== "folder" ? `${name} is no longer a folder.` : info.unknown ? `${name}: ${info.words.join(", ")}.` : `${name} has no entries.`;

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
    // an empty folder that a consumer's place stands in, and that was empty before the change too, is where that place still is; one that has just emptied is left, with words
    if (fresh === undefined && levelOf(drawn, path) === undefined && emptyLevelOf(next, path) !== undefined) return { kind: "stay", shift: 0, selectedId: null };
    if (fresh === undefined) {
      let missing = 1;
      while (missing < path.length && levelOf(next, path.slice(0, missing)) !== undefined) missing++;
      const segment = path[missing - 1] ?? "";
      const info = next.city.info.get([next.city.config.path, ...path.slice(0, missing)].join("/"));
      const name = displayName(segment);
      const notice = goneWords(name, info);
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
  /** For an action: the command it starts. */
  command?: ActionRequest["command"];
  /** For a board's entry: the Story it is the board of. */
  board?: string;
  /** The board is a Superstory's. */
  superstory?: true;
  /** For an action that belongs to a document: the document to select while it has the focus. */
  on?: string;
}

/** The kind and the state of an entry in words (PD-7): "folder", "folder, empty", "folder, contents not readable", "folder, some contents unknown", "document", "document, open", "file", "link", "other". */
function kindWords(info: Info, open: boolean): string {
  const state = info.rec !== undefined && info.rec.state !== "" ? `, ${info.rec.state}` : "";
  if (info.kind === "folder") {
    const what = info.rec?.words ?? "folder";
    if (info.unknown) return `${what}, ${info.words.join(", ")}${state}`;
    if (!info.enterable || info.bare === true) return `${what}, empty${state}`;
    return `${what}${info.partial === true ? ", some contents unknown" : ""}${state}`;
  }
  if (info.kind === "markdown") return `${info.rec?.words ?? "document"}${open ? ", open" : ""}${state}`;
  return info.marker ?? "file";
}

/** An action is named as one, with the command it starts (FR-009, FR-023). */
export const actionLabel = (request: ActionRequest, name: string): string => `${name}: action, starts /${request.command}`;

/** What the level in view holds, one item per object the user can reach (not the sign), in the level's order. `openPath` is the open document's path. */
export function listOf(state: CityState, path: readonly string[], openPath: string | undefined, boards: boolean | ((board: BoardSpec) => boolean) = true): ListItem[] {
  try {
    const entries = levelOf(state, path);
    if (state.kind !== "city" || entries === undefined) return [];
    const items: ListItem[] = [];
    entries.forEach((entry, index) => {
      const info = state.city.info.get(entry.id);
      if (info === undefined || info.kind === "sign" || info.kind === "place") return;
      const label = info.action !== undefined ? actionLabel(info.action.request, info.name) : `${displayName(info.name)}, ${kindWords(info, entry.id === openPath)}`;
      items.push({ id: entry.id, index, label, ...(info.action === undefined ? {} : { command: info.action.request.command }) });
    });
    // the board's entry follows the document its button stands on
    // without terminals there is no board to open, so no row for it either (EC-23)
    const found = state.city.boards.get(path.join("/"));
    const board = found !== undefined && (typeof boards === "boolean" ? boards : boards(found)) ? found : undefined;
    const carrier = board === undefined ? -1 : items.findIndex((item) => item.id === board.on);
    if (board !== undefined && carrier >= 0) items.splice(carrier + 1, 0, { id: board.id, index: items[carrier]!.index, label: boardName(board), board: board.story, on: board.on, ...(board.superstory === true ? { superstory: true } : {}) });
    // the Release action's entry follows the hub it belongs to
    const release = state.city.releases.get(path.join("/"));
    const on = release === undefined ? -1 : items.findIndex((item) => item.id === release.hub);
    if (release !== undefined && on >= 0) {
      const label = `${actionLabel(release.request, displayName(release.name))}, records a release already performed`;
      items.splice(on + 1, 0, { id: release.id, index: items[on]!.index, label, command: release.request.command, on: release.hub });
    }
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
