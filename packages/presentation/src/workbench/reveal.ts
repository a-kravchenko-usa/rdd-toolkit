import type { CityId } from "../foundation/index.js";
import { FUNDAMENTAL_CITY, ONGOING_CITY, goneWords, type CityConfig, type CityState, type WorldState } from "../world/city.js";
import type { Place } from "../world/control.js";
import { NEITHER_CITY, NOT_DRAWN, targetOf, type Found } from "../world/target.js";
import { displayName } from "../world/view.js";
import type { Row } from "./outline.js";
import { OUTSIDE, notShown } from "./words.js";

// WHERE SOMETHING IS IN THE TREE (Story v3.2/002, plan 3.8; FR-006, FR-019): the row of a place of the world and the place of a row, the way to an entry, and what is left of a place that vanished. Pure.

const configs: Readonly<Record<CityId, CityConfig>> = { ongoing: ONGOING_CITY, fundamental: FUNDAMENTAL_CITY };
const areaOf = (path: string): CityId | undefined => (["ongoing", "fundamental"] as const).find((id) => path === configs[id].path || path.startsWith(`${configs[id].path}/`));
const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
const parentOf = (path: string): string => path.slice(0, path.lastIndexOf("/"));

export interface Way {
  /** The folders that must be unfolded for its row to stand there. */
  readonly unfold: readonly string[];
  /** The path of its entry. */
  readonly path: string;
}

/** The way to an entry of either area; `undefined` for a path outside both. */
export function wayTo(path: string): Way | undefined {
  const area = areaOf(path);
  if (area === undefined) return undefined;
  const unfold: string[] = [];
  for (let at = path; at !== configs[area].path; ) unfold.unshift((at = parentOf(at)));
  return { unfold, path };
}

/** The row of an entry among these: its own, or the stage whose document it is. */
export const rowOf = (rows: readonly Row[], path: string): Row | undefined => rows.find((row) => row.key === path) ?? rows.find((row) => row.path === path && (row.opens === path || row.kind === "area"));

/** The way to a place of the world: its folder, unfolded, or the entry that is chosen in it. */
export function wayToPlace({ city, path, focused }: Place): Way {
  const folder = [configs[city].path, ...path].join("/");
  const inside = focused !== undefined && parentOf(focused) === folder ? wayTo(focused) : undefined;
  if (inside !== undefined) return inside;
  return { unfold: [...(wayTo(folder)?.unfold ?? []), folder], path: folder };
}

/** The place of the world where a row is: inside the folder it stands in, or, of an unfolded folder, in that folder. */
export function placeOf({ kind, path, unfolded, story }: Row): Place | undefined {
  const entry = kind === "stage" || kind === "missing" ? (story ?? path) : path;
  const city = areaOf(entry);
  if (city === undefined) return undefined;
  const root = configs[city].path;
  const within = (folder: string): readonly string[] => (folder === root ? [] : folder.slice(root.length + 1).split("/"));
  // a stage's document stands in its Story's folder, as the Story's unfolded row does
  if (kind === "stage" || kind === "missing") return { city, path: within(entry), ...(path === entry ? {} : { focused: path }) };
  if (entry === root || unfolded === true) return { city, path: within(entry) };
  return { city, path: within(parentOf(entry)), focused: entry };
}

export const samePlace = (a: Place | undefined, b: Place | undefined): boolean => a?.city === b?.city && a?.path.join("/") === b?.path.join("/") && (a === undefined) === (b === undefined);

/** What is left of an entry that is no longer in the project: the nearest folder above it that is, and why, in the world's words. `undefined` while the entry is there, or while nothing can be said of its area. */
export function vanished(world: WorldState, path: string): { readonly to: string; readonly notice: string } | undefined {
  const area = areaOf(path);
  const state: CityState | undefined = area === undefined ? undefined : world[area];
  if (area === undefined || state?.kind !== "city") return undefined;
  const root = configs[area].path;
  const names = path === root ? [] : path.slice(root.length + 1).split("/");
  for (let depth = 1; depth <= names.length; depth++) {
    const info = state.city.info.get([root, ...names.slice(0, depth)].join("/"));
    const last = depth === names.length;
    if (info !== undefined && (last || (info.kind === "folder" && !info.unknown))) continue;
    return { to: [root, ...names.slice(0, info === undefined ? depth - 1 : depth)].join("/"), notice: goneWords(displayName(names[depth - 1]!), info) };
  }
  return undefined;
}

export type Lead =
  /** It is shown in the tree, and a document is opened too. */
  | { readonly kind: "show"; readonly path: string; readonly document: boolean }
  | { readonly kind: "open"; readonly path: string }
  | { readonly kind: "say"; readonly words: string };

/** Where a search result leads: by the world's own rule, in words that name nothing of it. */
export function leadOf(world: WorldState, result: Found): Lead {
  const levels = (city: CityId, path: readonly string[]): readonly { readonly id: string }[] | undefined => {
    const state = world[city];
    return state.kind === "city" ? state.city.levels.get(path.join("/")) : undefined;
  };
  const to = targetOf(result, { directories: { ongoing: ONGOING_CITY.path, fundamental: FUNDAMENTAL_CITY.path }, drawn: (city) => world[city].kind === "city", entriesAt: levels });
  if (to.kind === "open") return to;
  if (to.kind === "jump") return { kind: "show", path: result.path, document: result.kind !== "folder" };
  const name = nameOf(result.path);
  return { kind: "say", words: to.words === NEITHER_CITY ? OUTSIDE : to.words === NOT_DRAWN(name) ? notShown(name) : to.words };
}
