import { cloudLimits, cloudPlace, cloudsTop, clampRect, placeExpanded, placeMinimized, wholeForSmall, GAP, type Bounds, type Box, type Reading, type Rect, type View } from "@rdd-toolkit/presentation/windows";
import { wrappedBox } from "@rdd-toolkit/presentation/foundation";

// Story v3/009 (plan section 1.6): what the page knows of its terminal clouds for smart placement. One small ledger, held in a ref: no state, no render for a drag, no listener. It remembers per
// terminal the rectangle the page knows and whether it is minimized, and assembles the rectangles in the way at the moment of an operation. A cloud that took today's placement and was never moved
// has no rectangle here: it is read as today's place for its list position, exactly as the frame draws it, so the fallback stays today's placement byte for byte (plan P-5).

/** `whole`: the rectangle that a minimized cloud goes back to. */
interface Entry { rect: Rect | undefined; wrapped: boolean; whole?: Rect | undefined }

export class PlacementLedger {
  readonly #entries = new Map<string, Entry>();
  readonly #placed = new Set<string>();

  /** The frame reports a place the cloud was dragged, resized, brought to or wrapped at. */
  moved(id: string, rect: Rect): void {
    this.#entry(id).rect = rect;
  }

  wrapped(id: string, wrapped: boolean): void {
    this.#entry(id).wrapped = wrapped;
  }

  /** Where each terminal stands that the page knows a place of, for a world that is shown again (Story v3.2/002). */
  places(): Record<string, Rect> {
    return Object.fromEntries([...this.#entries].flatMap(([id, { rect }]) => (rect === undefined ? [] : [[id, rect]])));
  }

  /** The minimized ones, each with the rectangle it goes back to. */
  minimized(): ReadonlyMap<string, Rect | undefined> {
    return new Map([...this.#entries].flatMap(([id, { wrapped, whole }]) => (wrapped ? [[id, whole] as const] : [])));
  }

  /** A terminal that is gone is forgotten. */
  forget(keep: ReadonlySet<string>): void {
    for (const id of [...this.#entries.keys()]) if (!keep.has(id)) this.#entries.delete(id);
    for (const id of [...this.#placed]) if (!keep.has(id)) this.#placed.delete(id);
  }

  #entry(id: string): Entry {
    let entry = this.#entries.get(id);
    if (entry === undefined) {
      entry = { rect: undefined, wrapped: false };
      this.#entries.set(id, entry);
    }
    return entry;
  }

  /** The whole rectangle the cloud stands at: the one the page knows, or today's place for its position in the list. */
  rectOf(ids: readonly string[], id: string, view: View, placeholder: Box): Rect {
    return this.#entries.get(id)?.rect ?? clampRect(cloudPlace(placeholder, Math.max(0, ids.indexOf(id)), cloudsTop(placeholder), view), view, cloudLimits);
  }

  /** What is in the way, without the terminal `except`: the read bounds, the fixed objects, and every other terminal that is drawn (placed): a minimized one by its small box. */
  reading(ids: readonly string[], except: string | undefined, view: View, placeholder: Box, bounds: Bounds, fixed: readonly Rect[]): Reading {
    const rects: Rect[] = [...bounds.rects, ...fixed];
    const expanded: Rect[] = [];
    for (const id of ids) {
      if (id === except || !this.#placed.has(id)) continue;
      const rect = this.rectOf(ids, id, view, placeholder);
      if (this.#entries.get(id)?.wrapped === true) rects.push(wrappedBox(rect));
      else {
        rects.push(rect);
        expanded.push(rect);
      }
    }
    return { reliable: bounds.reliable, rects, expanded };
  }

  /** The place for a terminal that appears whole, recorded when there is one; `undefined` leaves it to today's placement. */
  placeNew(ids: readonly string[], id: string, view: View, placeholder: Box, bounds: Bounds, fixed: readonly Rect[]): Rect | undefined {
    const rect = placeExpanded(view, placeholder, this.reading(ids, id, view, placeholder, bounds, fixed));
    if (rect !== undefined) this.#entry(id).rect = rect;
    return rect;
  }

  /**
   * The appearance rule: every terminal not yet placed (and not `held`, whose paper airplane is still flying) is placed once, in list order, each seeing those placed before it. Returns the
   * rectangles chosen; a terminal with none is left to today's placement. Nothing is read unless some terminal is fresh.
   */
  placeFresh(ids: readonly string[], held: string | undefined, view: View, placeholder: Box, read: () => { readonly bounds: Bounds; readonly fixed: readonly Rect[] }): Record<string, Rect> {
    this.forget(new Set(ids));
    const fresh = ids.filter((id) => !this.#placed.has(id) && id !== held);
    const chosen: Record<string, Rect> = {};
    if (fresh.length === 0) return chosen;
    const { bounds, fixed } = read();
    for (const id of fresh) {
      this.#placed.add(id);
      const rect = this.placeNew(ids, id, view, placeholder, bounds, fixed);
      if (rect !== undefined) chosen[id] = rect;
    }
    return chosen;
  }

  /** The whole rectangle that puts the minimized cloud's small cloud in the upper-left column, or `undefined` to leave it where it is. */
  placeWrapped(ids: readonly string[], id: string, rect: Rect, view: View, placeholder: Box, bounds: Bounds, fixed: readonly Rect[]): Rect | undefined {
    const top = (bounds.chipsBottom ?? 44) + GAP;
    const box = placeMinimized(view, this.reading(ids, id, view, placeholder, bounds, fixed), top);
    this.#entry(id).whole = box === undefined ? undefined : rect;
    return box === undefined ? undefined : wholeForSmall(rect, box);
  }
}
