import { wholeAmong } from "./arrangement.js";

// WHICH TERMINALS STAND WHOLE (Story v3.2/002, plan 4.2; FR-006, FR-029, FR-032), as in the approved case: pure. One stands whole. A new one takes the place of the chosen one, which rests beside it at
// the size it had; pressed, a resting one comes to stand beside the whole ones, as many as there is room for. Nothing comes into view by itself.

export interface WholeTerminals {
  /** Those in view, from left to right; in a window too small for all of them, some are not drawn until it has room again. */
  readonly wanted: readonly string[];
  /** The terminals this layout has met. */
  readonly met: ReadonlySet<string>;
  /** Those of them that never were in view here. */
  readonly fresh: ReadonlySet<string>;
  /** The one the page had chosen when this was last looked at. */
  readonly selected: string | undefined;
}
export const NO_TERMINALS: WholeTerminals = { wanted: [], met: new Set(), fresh: new Set(), selected: undefined };

/** The one whose place a new terminal takes: the page's chosen one when it is in view, else the last. */
export const chosenOf = ({ wanted, selected }: WholeTerminals): string | undefined => (selected !== undefined && wanted.includes(selected) ? selected : wanted.at(-1));

/** Those that are drawn whole, from left to right. */
export const inView = (state: WholeTerminals, room: number): readonly string[] => wholeAmong(state.wanted, chosenOf(state), room);

const without = (set: ReadonlySet<string>, id: string): ReadonlySet<string> => new Set([...set].filter((other) => other !== id));
/** In the place of the chosen one. */
const inPlace = (state: WholeTerminals, id: string): WholeTerminals => {
  if (state.wanted.includes(id)) return state;
  const chosen = chosenOf(state);
  return { ...state, wanted: chosen === undefined ? [id] : state.wanted.map((other) => (other === chosen ? id : other)), fresh: without(state.fresh, id) };
};

/**
 * What the page's list of terminals and its chosen one mean here; the same value when they mean nothing. A terminal that was opened in this page is told by being chosen without ever having been in
 * view, while the one chosen before is still there; one that another page opened, or that the page chooses because the chosen one was closed, rests. `arriving`: the layout is drawn for the first time
 * or again, and shows the page's chosen terminal.
 */
export function follow(state: WholeTerminals, ids: readonly string[], selected: string | undefined, room: number, arriving = false): WholeTerminals {
  const there = new Set(ids);
  const now = selected !== undefined && there.has(selected) ? selected : undefined;
  const gone = [...state.met].some((id) => !there.has(id));
  const came = ids.filter((id) => !state.met.has(id));
  if (!gone && came.length === 0 && (now === undefined || now === state.selected) && !(arriving && now !== undefined && !state.wanted.includes(now))) return state;
  // what a small window did not draw does not come forward because another one went
  const wanted = (gone ? inView(state, room) : state.wanted).filter((id) => there.has(id));
  const next: WholeTerminals = { wanted, met: there, fresh: new Set([...state.fresh, ...came].filter((id) => there.has(id))), selected: state.selected !== undefined && there.has(state.selected) ? state.selected : undefined };
  const opened = now !== undefined && now !== state.selected && next.fresh.has(now) && (state.selected === undefined || there.has(state.selected));
  return { ...(now !== undefined && (arriving || opened) ? inPlace(next, now) : next), selected: now ?? next.selected };
}

/** The user brought it into view: beside those there are, and the oldest of them rest when there is no room. */
export const shown = (state: WholeTerminals, id: string, room: number): WholeTerminals =>
  state.wanted.includes(id) ? state : { ...state, wanted: wholeAmong([...inView(state, room), id], id, room), fresh: without(state.fresh, id), selected: id };
export const minimized = (state: WholeTerminals, id: string, room: number): WholeTerminals => ({ ...state, wanted: inView(state, room).filter((other) => other !== id) });
export const exchanged = (state: WholeTerminals, one: string, other: string): WholeTerminals => ({ ...state, wanted: state.wanted.map((id) => (id === one ? other : id === other ? one : id)) });
