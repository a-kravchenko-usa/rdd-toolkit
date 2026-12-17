import { sideLayout, type PlanetLayout } from "../layout/corner.js";
import { type Anchor, type LayoutParams, type Placed, type Rotation, type Viewport, type WorldEntry } from "../layout/geometry.js";

// LIVE CHANGES (pure part). The world's layout puts entry `k` of a level at slot `k` on the planet's arc. When what stands at the level in view changes (a folder or a file appears, goes, or
// moves), the change is not a jump: every entry gets a POSE, a slot that may lie between two whole numbers and how much of its height stands (`grow`, 0 = nothing, 1 = whole). The poses are
// a pure function of the time since the change, so the drawing needs no state of its own and the layout is only asked to place one entry at a given slot.
//
//   APPEARING   the entries beside the place move apart (the gap opens) and in the gap the new building rises from nothing to whole, a little past it for a moment: built in a breath.
//   DISAPPEARING the building sinks into the ground and the entries beside it close the gap.
//   MOVING      an entry that keeps its identity but changes its place slides to the new one.
//
// The scroll position is the consumer's. When a change is adopted the consumer may move it by some slots (to keep the entry the user looks at where it was, or to open the gap evenly
// on both sides); `shift` is that number, and the poses start where the old picture was: a kept entry goes from `old index + shift` to `new index`, so that the first frame of the
// movement is the last frame of the picture before it, and the last is the picture at rest.
//
// This module knows nothing of what an entry is: only its identity (`id`), its place in the list and, for the size of a building, the `docs` the layout already reads.

/** The slots of an entry in the list before and after a change, and what it is. */
export interface Placing { entry: WorldEntry; index: number }

/** What changed at a level: the entries that appeared, the ones that went, and how the whole list was before and after. */
export interface LevelChange {
  from: readonly WorldEntry[];
  to: readonly WorldEntry[];
  /** In the new list, with their new index. */
  added: readonly Placing[];
  /** In the old list, with their old index. */
  removed: readonly Placing[];
}

/** More changes than this at once (a whole folder replaced, a first full reading) are not shown one by one: the list is simply the new one. */
export const MAX_LIVE_CHANGES = 4;

export const RISE_AT_MS = 200;
export const RISE_MS = 400;
export const SINK_MS = 300;
export const OPEN_MS = 340;
export const CLOSE_AT_MS = 220;
export const CLOSE_MS = 360;
const SETTLE_MS = 80;

const sameIds = (a: readonly WorldEntry[], b: readonly WorldEntry[]): boolean => a.length === b.length && a.every((entry, i) => entry.id === b[i]!.id);

/** What changed between two lists of the same level, or `undefined` when the same entries stand in the same order. */
export function diffEntries(from: readonly WorldEntry[], to: readonly WorldEntry[]): LevelChange | undefined {
  if (sameIds(from, to)) return undefined;
  const before = new Map(from.map((entry, index) => [entry.id, index]));
  const after = new Set(to.map((entry) => entry.id));
  const added = to.flatMap((entry, index): Placing[] => (before.has(entry.id) ? [] : [{ entry, index }]));
  const removed = from.flatMap((entry, index): Placing[] => (after.has(entry.id) ? [] : [{ entry, index }]));
  return { from, to, added, removed };
}

/** Whether a change is small enough to be shown one building at a time. A level that had nothing is not a change to show: it is the first picture. */
export const isShowable = (change: LevelChange): boolean => change.from.length > 0 && change.added.length + change.removed.length <= MAX_LIVE_CHANGES;

/** The half a slot the scroll position moves by for every entry gained or lost, so that a gap opens (or closes) evenly on both sides of the place. The consumer applies it, or its own rule. */
export const balancedShift = (change: LevelChange): number => 0.5 * (change.added.length - change.removed.length);

/** The gap closes after the building has sunk, when something goes and nothing comes; with anything coming (or a mere move) the entries move at once. */
const closes = (change: LevelChange): boolean => change.removed.length > 0 && change.added.length === 0;

/** How long a change takes, from its first frame to the picture at rest (ms). */
export function durationOf(change: LevelChange): number {
  const rises = change.added.length > 0 ? RISE_AT_MS + RISE_MS + SETTLE_MS : 0;
  const goes = closes(change) ? CLOSE_AT_MS + CLOSE_MS + SETTLE_MS : 0;
  return Math.max(rises, goes, OPEN_MS + SETTLE_MS);
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeIn = (t: number): number => t * t * t;
/** A rise that goes a little past whole and settles: the quick, playful "built in a breath". */
const outBack = (t: number): number => {
  const c1 = 1.9;
  return 1 + (c1 + 1) * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

/** Where one entry stands and how much of it is built. */
export interface Pose {
  entry: WorldEntry;
  /** Its place along the arc, in slots (may be fractional). */
  slot: number;
  /** 0..1.2: the share of its height that stands. */
  grow: number;
}

/** The poses of a change `ms` after it began, in the order of their slots: the new list's entries, and those that are going as long as they are still there. */
export function posesAt(change: LevelChange, shift: number, ms: number): Pose[] {
  const t = Math.max(0, ms);
  const from = new Map(change.from.map((entry, index) => [entry.id, index]));
  const adding = new Set(change.added.map(({ entry }) => entry.id));
  const move = easeInOut(clamp01(closes(change) ? (t - CLOSE_AT_MS) / CLOSE_MS : t / OPEN_MS));
  const poses = change.to.map((entry, index): Pose => {
    if (adding.has(entry.id)) return { entry, slot: index, grow: outBack(clamp01((t - RISE_AT_MS) / RISE_MS)) };
    const start = (from.get(entry.id) ?? index) + shift;
    return { entry, slot: start + (index - start) * move, grow: 1 };
  });
  for (const { entry, index } of change.removed) poses.push({ entry, slot: index + shift, grow: 1 - easeIn(clamp01(t / SINK_MS)) });
  return poses.sort((a, b) => a.slot - b.slot);
}

/** The entries that stand only until their sinking is over: what the consumer must still be able to draw while a change plays. */
export const goingOf = (change: LevelChange): ReadonlySet<string> => new Set(change.removed.map(({ entry }) => entry.id));

/**
 * Place every pose on the planet at the scroll position `offsetPx`. A pose with nothing built yet is not drawn. A building that is not whole is placed whole and carries how much of it
 * stands (`grow`): the scene draws it grown from its base by that much, whatever object it is; its label fades in with it.
 */
export function placePoses(poses: readonly Pose[], params: LayoutParams, view: Viewport, offsetPx: number, rot: Rotation, layout: PlanetLayout = sideLayout): Placed[] {
  const largest = Math.max(0, ...poses.flatMap(({ entry }) => (entry.kind === "folder" ? [entry.docs] : [])));
  // `place` sizes a folder against the largest of the entries it is given: a second, never-drawn folder as large as the largest keeps the sizes of the whole level
  const ruler: WorldEntry = { kind: "folder", id: "\u0000ruler", name: "", docs: largest, children: [], files: [] };
  const out: Placed[] = [];
  poses.forEach(({ entry, slot, grow }, index) => {
    if (grow <= 0.002) return;
    const placed = layout.place([entry, ruler], params, view, offsetPx - slot * params.spacing, rot).find((item) => item.id === entry.id);
    if (placed === undefined) return;
    out.push({ ...placed, index, opacity: placed.opacity * clamp01(grow), ...(grow === 1 ? {} : { grow }) });
  });
  return out;
}

/** The stable half of the identity of a spot for trees: it belongs to the entry before it, not to a number, so it does not change when the list does. */
export const gapId = (level: string, entry: WorldEntry | undefined): string => `${level}|${entry === undefined ? "start" : entry.id}`;

/** The spots for trees between the poses, each at the middle of its two neighbours and named for the entry before it; none beside a building that is not mostly built. */
export function gapsOf(poses: readonly Pose[], params: LayoutParams, view: Viewport, offsetPx: number, rot: Rotation, level: string, layout: PlanetLayout = sideLayout): Anchor[] {
  const out: Anchor[] = [];
  for (let i = -1; i < poses.length; i++) {
    const before = i < 0 ? undefined : poses[i];
    const after = poses[i + 1];
    if (before !== undefined && before.grow < 0.5) continue;
    const at = before === undefined ? (after === undefined ? 0 : after.slot - 0.5) : after === undefined ? before.slot + 0.5 : (before.slot + after.slot) / 2;
    const anchor = layout.placeGaps(1, params, view, offsetPx - (at - 0.5) * params.spacing, rot, level).find((candidate) => candidate.index === 0);
    if (anchor !== undefined) out.push({ ...anchor, index: i, id: gapId(level, before?.entry) });
  }
  return out;
}

/**
 * The layout names the spot after entry `i` of a level `${level}#${i}`; here it is named for the entry itself, so that a list that changes keeps its trees. A spot of the open country (a
 * tag that is no level) keeps its name. `entriesOf` says what stands at a level, by the layout's own key.
 */
export function stableGaps(gaps: readonly Anchor[], entriesOf: (level: string) => readonly WorldEntry[] | undefined): Anchor[] {
  return gaps.map((gap) => {
    const cut = gap.id.lastIndexOf("#");
    if (cut < 0) return gap;
    const tag = gap.id.slice(0, cut);
    const level = tag.includes(":") ? tag : `${tag}:`;
    const entries = entriesOf(level);
    if (entries === undefined) return gap;
    return { ...gap, id: gapId(level, gap.index < 0 ? undefined : entries[gap.index]) };
  });
}
