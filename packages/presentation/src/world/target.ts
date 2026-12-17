import type { JumpTarget } from "./quickJump.js";
import type { CityId } from "../foundation/index.js";
/** A search result, as far as choosing it matters: where it is and whether it is a folder. */
export interface Found {
  readonly path: string;
  readonly kind: string;
}

export const goneWords = (name: string): string => `${name} is no longer there.`;
export const NEITHER_CITY = "It stands in neither city.";
export const NOT_DRAWN = (name: string): string => `${name} cannot be shown: its city is not drawn now.`;

// WHERE CHOOSING A RESULT LEADS (Story v2/011, plan section 2.13; FR-025, EC-12). Pure. A folder of either city that holds something is entered, in one flip; an empty or unreadable
// folder, a document and words in a document lead to the level where the entry stands, with it in the middle and selected; a document outside both cities opens in the document window;
// a folder outside both stays where it is, in words; what has gone since is said.

export type Destination = { readonly kind: "jump"; readonly target: JumpTarget } | { readonly kind: "open"; readonly path: string } | { readonly kind: "say"; readonly words: string };

/** What the answer needs of the drawn world. */
export interface Cities {
  /** The project-relative directory each city is drawn from. */
  readonly directories: Record<CityId, string>;
  /** Whether the city can be drawn at all. */
  readonly drawn: (city: CityId) => boolean;
  /** The entries of a level by id, `undefined` where there is no such enterable level. */
  readonly entriesAt: (city: CityId, path: readonly string[]) => readonly { readonly id: string }[] | undefined;
}

export function targetOf(result: Found, cities: Cities): Destination {
  const name = result.path.split("/").at(-1) ?? result.path;
  const city = (["ongoing", "fundamental"] as const).find((id) => result.path === cities.directories[id] || result.path.startsWith(`${cities.directories[id]}/`));
  if (city === undefined) return result.kind === "folder" ? { kind: "say", words: NEITHER_CITY } : { kind: "open", path: result.path };
  if (!cities.drawn(city)) return { kind: "say", words: NOT_DRAWN(name) };
  const below = result.path === cities.directories[city] ? [] : result.path.slice(cities.directories[city].length + 1).split("/");
  // the city's own directory is its first level
  if (below.length === 0) return { kind: "jump", target: { city, path: [], name } };
  if (result.kind === "folder" && (cities.entriesAt(city, below)?.length ?? 0) > 0) return { kind: "jump", target: { city, path: below, name } };
  const parent = below.slice(0, -1);
  if (cities.entriesAt(city, parent)?.some((entry) => entry.id === result.path) !== true) return { kind: "say", words: goneWords(name) };
  return { kind: "jump", target: { city, path: parent, name, select: result.path } };
}
