import type { Scheduler } from "../foundation/index.js";

// WHEN A DIFFERENCE IS SAID (Story v3.1/005, plan 3.4; FR-014, FR-015): an agent writes a part's hub and its row in the Superstory's table one after the other, and a permission question may stand
// between the two. So a difference is shown only once the same part has shown the same two statuses for two minutes without interruption. Framework-free: the time is the scheduler's, everything
// lives in memory, and after a page reload the time starts again.

export const HINT_DELAY_MS = 2 * 60 * 1000;

const NONE: ReadonlySet<string> = new Set();

export class DifferenceDelay {
  /** When each difference that holds now was first seen, by its key. */
  readonly #since = new Map<string, number>();
  #shown = NONE;
  #timer: number | undefined;

  constructor(
    private readonly scheduler: Pick<Scheduler, "now" | "timeout" | "clearTimeout">,
    /** Told the keys that are shown, whenever they change. */
    private readonly changed: (shown: ReadonlySet<string>) => void,
  ) {}

  get shown(): ReadonlySet<string> {
    return this.#shown;
  }

  /** The differences that hold now, each by a key that names its part and both statuses: one that is gone is forgotten, so that it would start again. */
  adopt(keys: readonly string[]): void {
    const now = this.scheduler.now();
    const held = new Set(keys);
    for (const key of [...this.#since.keys()]) if (!held.has(key)) this.#since.delete(key);
    for (const key of held) if (!this.#since.has(key)) this.#since.set(key, now);
    this.#settle();
  }

  /** The page is gone, or the world is: nothing stays scheduled. */
  dispose(): void {
    if (this.#timer !== undefined) this.scheduler.clearTimeout(this.#timer);
    this.#timer = undefined;
  }

  #settle(): void {
    this.dispose();
    const now = this.scheduler.now();
    const shown = new Set<string>();
    let next = Number.POSITIVE_INFINITY;
    for (const [key, since] of this.#since) {
      const left = since + HINT_DELAY_MS - now;
      if (left <= 0) shown.add(key);
      else next = Math.min(next, left);
    }
    if (next !== Number.POSITIVE_INFINITY) this.#timer = this.scheduler.timeout(() => {
      this.#timer = undefined;
      this.#settle();
    }, Math.ceil(next));
    if (shown.size === this.#shown.size && [...shown].every((key) => this.#shown.has(key))) return;
    this.#shown = shown;
    this.changed(shown);
  }
}
