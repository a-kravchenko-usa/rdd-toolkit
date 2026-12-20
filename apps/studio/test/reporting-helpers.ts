import type { ContextUsage, ReportFact } from "../src/server/commands.js";
import type { Scheduler } from "../src/server/observation/types.js";
import { ContextTracker } from "../src/server/reporting/tracker.js";

// Story v3/006: the fake clock and the words of the reporting tests.

/** A clock that moves only when told to. `pending` is the number of timers set. */
export class FakeClock implements Scheduler {
  now = 0;
  #next = 0;
  readonly #timers = new Map<number, { at: number; callback: () => void }>();

  set(callback: () => void, ms: number): unknown {
    this.#next += 1;
    this.#timers.set(this.#next, { at: this.now + ms, callback });
    return this.#next;
  }
  clear(handle: unknown): void {
    this.#timers.delete(handle as number);
  }
  get pending(): number {
    return this.#timers.size;
  }
  advance(ms: number): void {
    const end = this.now + ms;
    for (;;) {
      let due: [number, { at: number; callback: () => void }] | undefined;
      for (const entry of this.#timers) if (entry[1].at <= end && (due === undefined || entry[1].at < due[1].at)) due = entry;
      if (due === undefined) break;
      this.#timers.delete(due[0]);
      this.now = due[1].at;
      due[1].callback();
    }
    this.now = end;
  }
}

export const session = (id: string): ReportFact => ({ kind: "session", session: id });
export const ended = (id: string, turn: string): ReportFact => ({ kind: "turn-ended", session: id, turn });
/** The first report of a session: no turn. */
export const first = (id: string, order: number, percent?: number): ReportFact => ({ kind: "measurement", session: id, order, ...(percent === undefined ? {} : { usage: { percent } }) });
export const report = (id: string, turn: string, order: number, percent: number): ReportFact => ({ kind: "measurement", session: id, turn, order, usage: { percent } });
export const empty = (id: string, turn: string, order: number): ReportFact => ({ kind: "measurement", session: id, turn, order });

/** A tracker on a fake clock, with everything it told. */
export function track(): { clock: FakeClock; tracker: ContextTracker; told: Array<number | null>; give(...facts: ReportFact[]): void } {
  const clock = new FakeClock();
  const told: Array<number | null> = [];
  const tracker = new ContextTracker(clock, (usage: ContextUsage | null) => void told.push(usage?.percent ?? null));
  let place = 0;
  return { clock, tracker, told, give: (...facts) => facts.forEach((fact) => tracker.apply(fact, place++)) };
}
