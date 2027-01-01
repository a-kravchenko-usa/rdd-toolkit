// WHERE THE DOCUMENTS STAND (Story v3.2/002, plan 4.2; FR-023), as in the approved case: pure. One window or two beside each other, each with the titles of its documents in its title bar and one of
// them in front. Which documents there are, which one the next replaces and what each holds is the page's (`documents/windows.ts`); a document is known here by the key of its window.

export interface Side {
  readonly keys: readonly number[];
  /** The one in front. */
  readonly front: number;
}
export interface Sides {
  /** One or two; none while no document is open. */
  readonly sides: readonly Side[];
  /** The one the user used last: a further document opens there. */
  readonly at: number;
  /** The serial of the document that last came forward in the page. */
  readonly serial: number;
}
export const NO_DOCUMENTS: Sides = { sides: [], at: 0, serial: 0 };

const sideOf = (sides: readonly Side[], key: number): number => sides.findIndex((side) => side.keys.includes(key));

/** Without these documents: the title that took a closed one's place comes to the front, and a side without documents goes. */
function without(sides: readonly Side[], gone: (key: number) => boolean): readonly Side[] {
  return sides.flatMap((side) => {
    const keys = side.keys.filter((key) => !gone(key));
    const place = side.keys.slice(0, side.keys.indexOf(side.front)).filter((key) => !gone(key)).length;
    const front = gone(side.front) ? keys[Math.min(place, keys.length - 1)] : side.front;
    return front === undefined ? [] : [{ keys, front }];
  });
}

export const brought = (state: Sides, key: number): Sides => {
  const at = sideOf(state.sides, key);
  const side = state.sides[at];
  if (side === undefined || (side.front === key && state.at === at)) return state;
  return { ...state, at, sides: state.sides.map((other, i) => (i === at ? { ...other, front: key } : other)) };
};

/** What the page's documents mean here; the same value when they mean nothing. `front` is the page's: the document that last came forward, and how many times any has. */
export function followDocuments(state: Sides, keys: readonly number[], front: { readonly key: number; readonly serial: number }): Sides {
  const there = new Set(keys);
  const known = state.sides.flatMap((side) => side.keys);
  const fresh = keys.filter((key) => !known.includes(key));
  let next = state;
  if (known.some((key) => !there.has(key))) {
    const used = state.sides[state.at]?.keys ?? [];
    const sides = without(state.sides, (key) => !there.has(key));
    next = { ...state, sides, at: Math.max(0, sides.findIndex((side) => side.keys.some((key) => used.includes(key)))) };
  }
  for (const key of fresh) {
    const { sides, at } = next;
    next = sides.length === 0 ? { ...next, sides: [{ keys: [key], front: key }], at: 0 } : { ...next, sides: sides.map((side, i) => (i === at ? { keys: [...side.keys, key], front: key } : side)) };
  }
  // one that is still being asked for comes forward when it is there
  if (front.serial !== next.serial && there.has(front.key)) next = { ...brought(next, front.key), serial: front.serial };
  return next;
}

/** The document goes to the other side, which is made when there is none; the only document stays where it is. */
export function besideOf(state: Sides, key: number): Sides {
  const from = sideOf(state.sides, key);
  const side = state.sides[from];
  if (side === undefined || (state.sides.length === 1 && side.keys.length === 1)) return state;
  const other = state.sides[1 - from];
  // a title at the end comes to the front of the side that is left, as in the case
  const rest = side.keys.filter((one) => one !== key);
  const left = rest.at(-1);
  const kept: readonly Side[] = left === undefined ? [] : [{ keys: rest, front: side.front === key ? left : side.front }];
  const moved: Side = { keys: [...(other?.keys ?? []), key], front: key };
  const sides = from === 0 ? [...kept, moved] : [moved, ...kept];
  return { ...state, sides, at: sides.indexOf(moved) };
}

/** The two sides change places. */
export const turned = (state: Sides): Sides => (state.sides.length < 2 ? state : { ...state, sides: [...state.sides].reverse(), at: 1 - state.at });

const fileOf = (path: string): string => path.split("/").at(-1) ?? path;
/** The number of the Story a document belongs to, by its folder. */
const numberOf = (path: string): string | undefined => /^(\d{3})-/.exec(path.split("/").at(-2) ?? "")?.[1];

/** A document's title: its file name, and what tells it from another: its Story's number, else its folder when another open one has the same name. */
export function titleOf(path: string, others: readonly string[]): { readonly name: string; readonly hint: string | undefined } {
  const name = fileOf(path);
  const number = numberOf(path);
  const twin = others.some((other) => other !== path && fileOf(other) === name && numberOf(other) === number);
  return { name, hint: twin ? path.split("/").at(-2) : number };
}

/** All documents in one window, for a page that has room for one. */
export const merged = ({ sides, at }: Sides): readonly Side[] => {
  const front = sides[at]?.front;
  return front === undefined ? [] : [{ keys: sides.flatMap(({ keys }) => keys), front }];
};
