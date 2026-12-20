import type { ContextUsage, ReportFact } from "../commands.js";
import type { Scheduler } from "../observation/types.js";
import { ReportSocket } from "./socket.js";
import type { ReportKey } from "./socket.js";
import { ContextTracker } from "./tracker.js";

// Story v3/006 (plan §1.2): the instance's context reporting. It gives a terminal that is about to be started a way to report, keeps what is
// shown for each terminal, and tells who asks of each change. It names no agent: what a report means is the `parse` it is given. Reporting is
// informational, so nothing here can fail a start: without its socket there are no reports, and that is all.

/** Test seams of the reporting. The shipped command passes none. */
export interface ReportingHooks {
  /** The folder in which the private folder is made. */
  directory?: string;
  scheduler?: Scheduler;
  now?: () => number;
  /** Gives a test the reporting of the instance. */
  control?: (reporting: ContextReporting) => void;
}

/** What a terminal that is being started holds until it is bound. */
export interface ReportingSlot {
  /** The command the agent is asked to run with each report. */
  readonly command: string;
  /** Ties the slot to the terminal `id`. A report that comes before this is not one. */
  bind(id: string): void;
  /** Nothing was started: the slot is gone. */
  revoke(): void;
}

export type ContextListener = (session: string, usage: ContextUsage | null) => void;

const defaultScheduler: Scheduler = {
  set(callback, ms) {
    const timer = setTimeout(callback, ms);
    timer.unref();
    return timer;
  },
  clear(handle) {
    clearTimeout(handle as NodeJS.Timeout);
  },
};

export class ContextReporting {
  readonly #terminals = new Map<string, { readonly tracker: ContextTracker; readonly key: ReportKey }>();
  readonly #listeners = new Set<ContextListener>();
  readonly #scheduler: Scheduler;
  #socket: Promise<ReportSocket> | undefined;
  #opened: ReportSocket | undefined;
  #disposed = false;

  constructor(private readonly hooks: ReportingHooks = {}) {
    this.#scheduler = hooks.scheduler ?? defaultScheduler;
  }

  /** A slot for a terminal about to be started, or `undefined` when there can be none. The folder and the socket are made by the first one. */
  async slot(parse: (payload: unknown) => ReportFact | undefined): Promise<ReportingSlot | undefined> {
    try {
      const socket = await this.#ready();
      if (socket === undefined) return undefined;
      let bound: string | undefined;
      const tracker = new ContextTracker(this.#scheduler, (usage) => {
        if (bound !== undefined) for (const listener of [...this.#listeners]) listener(bound, usage);
      });
      const key = socket.issue((body, place) => {
        if (bound === undefined) return;
        const fact = factOf(body, parse);
        if (fact !== undefined) tracker.apply(fact, place);
      });
      return {
        command: key.command,
        bind: (id) => {
          bound = id;
          this.#terminals.set(id, { tracker, key });
        },
        revoke: () => {
          if (bound !== undefined) return this.#forget(bound);
          tracker.dispose();
          key.revoke();
        },
      };
    } catch {
      return undefined;
    }
  }

  /** The values shown now, by terminal. */
  values(): Array<readonly [session: string, usage: ContextUsage]> {
    return [...this.#terminals].flatMap(([id, { tracker }]) => (tracker.value === undefined ? [] : [[id, tracker.value] as const]));
  }

  /** Calls `listener` with each change of a terminal's value; `null` hides it. */
  subscribe(listener: ContextListener): () => void {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  }

  /** Forgets every terminal that is no longer there: its value, and its key (R9). */
  retain(exists: (id: string) => boolean): void {
    for (const id of [...this.#terminals.keys()]) if (!exists(id)) this.#forget(id);
  }

  /** Ends the reporting and removes its folder. Synchronous, so that a forced ending does the same. */
  dispose(): void {
    this.#disposed = true;
    this.#listeners.clear();
    for (const id of [...this.#terminals.keys()]) this.#forget(id);
    this.#opened?.close();
  }

  #forget(id: string): void {
    const terminal = this.#terminals.get(id);
    this.#terminals.delete(id);
    terminal?.tracker.dispose();
    terminal?.key.revoke();
  }

  async #ready(): Promise<ReportSocket | undefined> {
    if (this.#disposed) return undefined;
    this.#socket ??= ReportSocket.open({ directory: this.hooks.directory, now: this.hooks.now }).then((socket) => {
      // The instance ended while the socket was being made
      if (this.#disposed) socket.close();
      else this.#opened = socket;
      return socket;
    });
    try {
      await this.#socket;
    } catch {
      // Not possible now; the next start tries again
      this.#socket = undefined;
    }
    return this.#opened;
  }
}

/** A report as a fact: anything that is not JSON, or not a report to the agent's own rules, is none. Only the approved figures pass, whatever the rules return. */
function factOf(body: string, parse: (payload: unknown) => ReportFact | undefined): ReportFact | undefined {
  try {
    const fact = parse(JSON.parse(body));
    if (fact?.kind !== "measurement" || fact.usage === undefined) return fact;
    const { percent, tokens, window } = fact.usage;
    if (!Number.isInteger(percent) || percent < 0 || percent > 100) return undefined;
    return { ...fact, usage: tokens === undefined || window === undefined ? { percent } : { percent, tokens, window } };
  } catch {
    return undefined;
  }
}
