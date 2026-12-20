import type { ContextUsage, ReportFact } from "../commands.js";
import type { Scheduler } from "../observation/types.js";

// Story v3/006 (FR-008 to FR-013; plan §1.4 and §7.6): which report of an agent is shown for one terminal, and when. Pure rules over facts,
// with one one-shot timer that exists only while a turn has just ended. Three things of the agent's make a match exact, whatever order the
// facts arrive in: its session events say which session the terminal is in, the turn id is the same in a report and in the turn's end, and
// the session's clock says which of two reports is older, also after the session is resumed. In doubt an update is skipped: a missing bar is
// acceptable, a wrong one is not. Everything here is in memory only, and bounded.

/** How long after a turn's end its last report is waited for (R6). It follows the end by about 0.3 s. */
export const SETTLE_MS = 1_500;
/** The sessions of one terminal that are remembered by one clock each. */
export const SESSIONS_REMEMBERED = 16;
/** The turns whose last report is kept: the one that ended and the one after it. */
const TURNS_KEPT = 2;
const BEFORE_EVERY_CLOCK = -1;

interface Report {
  readonly order: number;
  readonly usage: ContextUsage;
}

/** One number for a session other than the current one. */
interface Remembered {
  /** Whether the terminal has been in this session. */
  readonly visited: boolean;
  /** For a visited session, the highest clock seen in it. Otherwise the clock of a first report that came before its session event. */
  readonly clock: number;
}

export class ContextTracker {
  readonly #scheduler: Scheduler;
  readonly #show: (usage: ContextUsage | null) => void;
  #session: string | undefined;
  /** The place, in the order of acceptance, of the last session event applied. */
  #sessionPlace = -1;
  /** The clock of the current session's first report since it started or was resumed (R3). */
  #start: number | undefined;
  /** The highest clock seen when the current session was last left: nothing up to it can be new (R4). */
  #floor = BEFORE_EVERY_CLOCK;
  #highest = BEFORE_EVERY_CLOCK;
  readonly #stored = new Map<string, Report>();
  #waiting: { readonly turn: string; readonly timer: unknown } | undefined;
  /** The last turn that settled with nothing to show, until it has something or another turn ends (R8). */
  #unmet: string | undefined;
  #shown: Report | undefined;
  readonly #remembered = new Map<string, Remembered>();
  #disposed = false;

  /** `show` is told each value to show, and `null` when the one shown is to be hidden. */
  constructor(scheduler: Scheduler, show: (usage: ContextUsage | null) => void) {
    this.#scheduler = scheduler;
    this.#show = show;
  }

  /** The value shown now. */
  get value(): ContextUsage | undefined {
    return this.#shown?.usage;
  }

  /** One fact. `place` is its position in the order in which reports were accepted: two session events take effect in that order. */
  apply(fact: ReportFact, place: number): void {
    if (this.#disposed) return;
    if (fact.kind === "session") return this.#enter(fact.session, place);
    if (fact.session !== this.#session) return this.#foreign(fact);
    if (fact.kind === "turn-ended") return this.#ended(fact.turn);
    this.#highest = Math.max(this.#highest, fact.order);
    if (fact.order <= this.#floor) return;
    if (fact.turn === undefined) this.#started(fact.order);
    else if (fact.usage !== undefined) this.#reported(fact.turn, { order: fact.order, usage: fact.usage });
  }

  /** The terminal was closed (R9): nothing is shown, told or waited for any more. */
  dispose(): void {
    this.#disposed = true;
    this.#drop();
    this.#shown = undefined;
    this.#remembered.clear();
  }

  // R1: only a session event changes the session, and a change removes everything of the one before it at once.
  #enter(session: string, place: number): void {
    if (place < this.#sessionPlace) return;
    this.#sessionPlace = place;
    if (session === this.#session) return;
    this.#hide();
    if (this.#session !== undefined) this.#remember(this.#session, { visited: true, clock: this.#highest });
    const known = this.#remembered.get(session);
    this.#remembered.delete(session);
    this.#session = session;
    this.#floor = known?.visited === true ? known.clock : BEFORE_EVERY_CLOCK;
    // At launch the first report and the session event come within milliseconds of each other, in either order
    this.#start = known?.visited === false && known.clock !== BEFORE_EVERY_CLOCK ? known.clock : undefined;
    this.#highest = this.#start ?? this.#floor;
  }

  // R2: nothing of another session is stored or shown. One never seen here means the terminal has moved on, so the bar is hidden as well.
  #foreign(fact: Exclude<ReportFact, { kind: "session" }>): void {
    const known = this.#remembered.get(fact.session);
    const clock = fact.kind === "measurement" ? fact.order : BEFORE_EVERY_CLOCK;
    if (known?.visited === true) {
      if (clock > known.clock) this.#remember(fact.session, { visited: true, clock });
      return;
    }
    const first = fact.kind === "measurement" && fact.turn === undefined ? clock : BEFORE_EVERY_CLOCK;
    this.#remember(fact.session, { visited: false, clock: Math.max(first, known?.clock ?? BEFORE_EVERY_CLOCK) });
    if (known === undefined) this.#hide();
  }

  // R3: a report without a turn comes when the session starts or is resumed. Everything older than it is of before, also what is shown.
  #started(order: number): void {
    if (this.#start !== undefined && order <= this.#start) return;
    this.#start = order;
    for (const [turn, report] of this.#stored) if (report.order < order) this.#stored.delete(turn);
    if (this.#shown !== undefined && this.#shown.order < order) {
      this.#shown = undefined;
      this.#show(null);
    }
    if (this.#unmet !== undefined) this.#settle(this.#unmet);
  }

  // R4, R5 and R8: a report is kept under its turn, the newest wins, and it is shown at once only for a turn that settled without one.
  #reported(turn: string, report: Report): void {
    if ((this.#start !== undefined && report.order < this.#start) || (this.#shown !== undefined && report.order <= this.#shown.order)) return;
    const kept = this.#stored.get(turn);
    if (kept !== undefined && kept.order >= report.order) return;
    this.#stored.set(turn, report);
    if (this.#stored.size > TURNS_KEPT) {
      const [oldest] = [...this.#stored].reduce((a, b) => (b[1].order < a[1].order ? b : a));
      this.#stored.delete(oldest);
    }
    if (turn === this.#unmet) this.#settle(turn);
  }

  // R6: the turn waits for its last report. One that was still waiting is settled first.
  #ended(turn: string): void {
    const before = this.#waiting;
    if (before !== undefined) {
      this.#scheduler.clear(before.timer);
      this.#waiting = undefined;
      if (before.turn !== turn) this.#settle(before.turn);
    }
    this.#unmet = undefined;
    this.#waiting = {
      turn,
      timer: this.#scheduler.set(() => {
        this.#waiting = undefined;
        this.#settle(turn);
      }, SETTLE_MS),
    };
  }

  // R7: the turn's report is shown. Without one, or before the session's starting point is known, what is shown stays.
  #settle(turn: string): void {
    const report = this.#stored.get(turn);
    if (report === undefined || this.#start === undefined) {
      this.#unmet = turn;
      return;
    }
    this.#unmet = undefined;
    this.#stored.delete(turn);
    if (this.#shown !== undefined && report.order <= this.#shown.order) return;
    this.#shown = report;
    this.#show(report.usage);
  }

  /** Forgets what is stored and what is waited for. */
  #drop(): void {
    if (this.#waiting !== undefined) this.#scheduler.clear(this.#waiting.timer);
    this.#waiting = undefined;
    this.#unmet = undefined;
    this.#stored.clear();
  }

  #hide(): void {
    this.#drop();
    if (this.#shown === undefined) return;
    // What was shown stays a bound (R4): no older turn of this session may follow it
    this.#floor = Math.max(this.#floor, this.#shown.order);
    this.#shown = undefined;
    this.#show(null);
  }

  #remember(session: string, value: Remembered): void {
    this.#remembered.delete(session);
    this.#remembered.set(session, value);
    if (this.#remembered.size > SESSIONS_REMEMBERED) this.#remembered.delete(this.#remembered.keys().next().value as string);
  }
}
