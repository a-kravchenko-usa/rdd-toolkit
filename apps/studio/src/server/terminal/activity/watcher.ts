import type { TerminalLimits } from "../limits.js";
import type { SessionState } from "../session.js";
import type { ForegroundPort, ForegroundRow } from "./foreground.js";
import type { ReportEvent } from "./reports.js";
import { ActivityState } from "./state.js";
import type { Activity, Observation } from "./state.js";

// Story v3.1.1/003, plan 3.1, 3.3 and 3.4 (FR-008, FR-009, FR-020, FR-021, NFR-2, BR-2): when the system is asked about which terminals,
// and who is told what changed, from the system's answers and programs' reports, at most every 250 ms for one terminal. It asks once a second, one question at a time, only about shells that are not known to be free; with none there is no timer.
// The state goes to the pages that draw it and nowhere else: nothing in Studio decides anything by it.

/** What the watcher needs of a terminal's session. */
export interface WatchedSession {
  readonly id: string;
  readonly pid: number;
  readonly tty: string;
  readonly state: SessionState;
  /** Set for a session whose process is a program and not a shell: the system is not asked about it. */
  readonly started: string | undefined;
  onInput(listener: () => void): () => void;
  onState(listener: (state: SessionState) => void): () => void;
  onReport(listener: (event: ReportEvent) => void): () => void;
  onOutputRead(listener: () => void): () => void;
  readonly exit: { readonly code: number } | { readonly signal: string } | undefined;
}

export interface WatcherDeps {
  readonly port: ForegroundPort;
  readonly limits: TerminalLimits;
  readonly now: () => number;
  /** Told each change of one terminal's activity; `undefined` for none. */
  readonly changed: (id: string, activity: Activity | undefined) => void;
}

interface Watched {
  readonly session: WatchedSession;
  readonly state: ActivityState;
  readonly unsubscribe: () => void;
  /** The process ended and its last output has been read. */
  over: boolean;
  inputAt: number;
  /** When the last answer that found the shell free was asked. */
  freeAskedAt: number;
  /** What was told last, and when. */
  told: Activity | undefined;
  toldAt: number;
  /** A change held back until it may be told. */
  send?: NodeJS.Timeout | undefined;
  /** The end of a pulse, for a terminal the system is not asked about. */
  still?: NodeJS.Timeout | undefined;
}

const same = (a: Activity | undefined, b: Activity | undefined): boolean => JSON.stringify(a) === JSON.stringify(b);

export class ActivityWatcher {
  readonly #watched = new Map<string, Watched>();
  #timer: NodeJS.Timeout | undefined;
  #asking = false;
  #disposed = false;

  constructor(private readonly deps: WatcherDeps) {}

  add(session: WatchedSession): void {
    if (this.#disposed) return;
    const watched: Watched = {
      session,
      state: new ActivityState(this.deps.limits),
      unsubscribe: (() => {
        const offInput = session.onInput(() => {
          watched.inputAt = this.deps.now();
          this.#arm();
        });
        const offState = session.onState(() => {
          this.#tell(watched);
          this.#arm();
        });
        const offOver = session.onOutputRead(() => {
          watched.over = true;
          const { exit } = session;
          watched.state.ended(exit === undefined || !("code" in exit) || exit.code !== 0, this.deps.now());
          this.#tell(watched);
        });
        const offReport = session.onReport((event) => {
          // An ended process's last reports still count, until its output has been read
          if (session.state === "ending" || watched.over) return;
          watched.state.report(event, this.deps.now());
          this.#tell(watched);
          this.#arm();
        });
        return () => {
          offInput();
          offState();
          offReport();
          offOver();
        };
      })(),
      over: false,
      inputAt: Number.NEGATIVE_INFINITY,
      freeAskedAt: Number.NEGATIVE_INFINITY,
      told: undefined,
      toldAt: Number.NEGATIVE_INFINITY,
    };
    this.#watched.set(session.id, watched);
    this.#arm();
  }

  remove(id: string): void {
    const watched = this.#watched.get(id);
    if (watched === undefined) return;
    watched.unsubscribe();
    clearTimeout(watched.send);
    clearTimeout(watched.still);
    this.#watched.delete(id);
  }

  /** The user saw the "finished" with this number. */
  seen(id: string, finished: number): void {
    const watched = this.#watched.get(id);
    if (watched === undefined) return;
    watched.state.seen(finished);
    this.#tell(watched);
  }

  /** Every terminal that shows something now. */
  current(): Array<[string, Activity]> {
    return [...this.#watched.values()].flatMap((watched): Array<[string, Activity]> => (watched.told === undefined ? [] : [[watched.session.id, watched.told]]));
  }

  /** Whether a question is planned or under way (a test observes that idle terminals cost nothing). */
  get busy(): boolean {
    return this.#timer !== undefined || this.#asking;
  }

  dispose(): void {
    this.#disposed = true;
    if (this.#timer !== undefined) clearTimeout(this.#timer);
    this.#timer = undefined;
    for (const id of [...this.#watched.keys()]) this.remove(id);
  }

  #needsAsking(watched: Watched): boolean {
    if (watched.session.state !== "running" || watched.session.started !== undefined) return false;
    return !watched.state.free || watched.freeAskedAt < watched.inputAt + this.deps.limits.activitySettleMs;
  }

  #arm(): void {
    if (this.#disposed || this.#asking || this.#timer !== undefined) return;
    if (![...this.#watched.values()].some((watched) => this.#needsAsking(watched))) return;
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      void this.#ask();
    }, this.deps.limits.activityIntervalMs);
  }

  async #ask(): Promise<void> {
    this.#asking = true;
    try {
      const asked = [...this.#watched.values()].filter((watched) => this.#needsAsking(watched));
      if (asked.length === 0) return;
      const askedAt = this.deps.now();
      const rows = await this.deps.port.processes(asked.map((watched) => watched.session.tty)).catch(() => undefined);
      const queue = [...asked];
      const worker = async (): Promise<void> => {
        for (let watched = queue.shift(); watched !== undefined; watched = queue.shift()) await this.#answer(watched, rows, askedAt);
      };
      await Promise.all(Array.from({ length: Math.min(this.deps.limits.keyboardConcurrency, queue.length) }, worker));
    } finally {
      this.#asking = false;
      this.#arm();
    }
  }

  async #answer(watched: Watched, rows: readonly ForegroundRow[] | undefined, askedAt: number): Promise<void> {
    const observation = await this.#observation(watched.session, rows);
    // An answer counts only for a terminal that is still here and whose own shell still runs: a freed name is given to another terminal at once (RB-006)
    if (this.#disposed || this.#watched.get(watched.session.id) !== watched || watched.session.state !== "running") return;
    watched.state.observe(observation, this.deps.now(), askedAt);
    if (watched.state.free) watched.freeAskedAt = askedAt;
    this.#tell(watched);
  }

  async #observation(session: WatchedSession, rows: readonly ForegroundRow[] | undefined): Promise<Observation | undefined> {
    // On Linux only the processes of the session this terminal's shell leads are its own
    const own = rows?.filter((row) => row.tty === session.tty && (row.sid === undefined || row.sid === session.pid));
    const shell = own?.find((row) => row.pid === session.pid && !row.stat.startsWith("Z"));
    if (own === undefined || shell === undefined || shell.tpgid <= 0) return undefined;
    const taken = await this.deps.port.keyboardTaken(session.tty).catch(() => undefined);
    if (taken === undefined) return undefined;
    return {
      front: shell.tpgid === shell.pgid ? "shell" : "command",
      taken,
      group: shell.tpgid,
      stopped: own.filter((row) => row.stat.startsWith("T")).map((row) => row.pgid),
    };
  }

  #tell(watched: Watched): void {
    const { state } = watched.session;
    // Of a process that ended nothing new is said until its last output is read
    if (state === "ended" && !watched.over) return;
    const running = state === "running";
    const now = this.deps.now();
    const activity = state === "ending" ? undefined : watched.state.activity(now);
    clearTimeout(watched.still);
    const ends = activity?.state === "working" && activity.pulse ? watched.state.pulseEnds : undefined;
    watched.still = ends === undefined ? undefined : setTimeout(() => this.#tell(watched), Math.max(0, ends - now));
    if (same(activity, watched.told)) return;
    // Held back, not dropped: the last change is always told. A terminal that ended is told at once.
    const wait = running ? watched.toldAt + this.deps.limits.activitySendMs - now : 0;
    if (wait > 0) {
      watched.send ??= setTimeout(() => {
        watched.send = undefined;
        this.#tell(watched);
      }, wait);
      return;
    }
    watched.told = activity;
    watched.toldAt = now;
    this.deps.changed(watched.session.id, activity);
  }
}
