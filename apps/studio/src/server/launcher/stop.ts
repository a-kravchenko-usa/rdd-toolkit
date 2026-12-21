import crypto from "node:crypto";
import type { IdleState } from "../terminal/session.js";

// Story v2.2/005, plan PD-5 (FR-021, FR-022, AC-019, AC-020): Stop Studio from the page. Two steps, verified by the server. The page asks what would end; the server answers with
// three counts and a ticket that stands for the SET of running terminal identities the user is about to see. Stop is accepted only with that ticket and only while the set (and what
// each terminal in it is doing) is still the same; otherwise the new counts are sent and nothing stops. A connection reaches this only after it has proved the capability.

export const STOP_MESSAGE_PREFIX = /^\{"type":"studio-stop/;
/** How long all the idleness checks together may take; a terminal that has not answered by then counts as busy (the same conservative rule as closing it). */
export const STOP_COUNT_LIMIT_MS = 3_000;

const TICKET = /^[0-9a-f]{32}$/;

/** What the Stop action needs of the instance's terminals. */
export interface StopTerminals {
  /** The terminals that have not ended, and whether a command started an agent in each. */
  running(): readonly { readonly id: string; readonly agent: boolean }[];
  idle(id: string): Promise<IdleState>;
  /** From now on no terminal is created: what the user confirmed is all there is to end. */
  refuseNew(): void;
}

/** What would end with Studio, as the user is shown it. */
export interface StopCounts {
  readonly terminals: number;
  /** Terminals that run an agent a command started. */
  readonly agents: number;
  /** Terminals without an agent whose shell is not idle. */
  readonly busy: number;
}

export interface StopLook extends StopCounts {
  /** The running terminals' identities, sorted. */
  readonly ids: readonly string[];
}

const identitiesOf = (list: readonly { readonly id: string }[]): string[] => list.map((item) => item.id).sort();
const sameIdentities = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((id, index) => id === b[index]);

export class StopControl {
  #stopping = false;

  constructor(
    private readonly terminals: StopTerminals,
    /** Asks the instance for its orderly shutdown. */
    private readonly request: () => void,
    private readonly limitMs: number = STOP_COUNT_LIMIT_MS,
  ) {}

  get stopping(): boolean {
    return this.#stopping;
  }

  async look(): Promise<StopLook> {
    const running = this.terminals.running();
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<IdleState>((resolve) => {
      timer = setTimeout(() => resolve("unknown"), this.limitMs);
    });
    try {
      const shells = running.filter((item) => !item.agent);
      const states = await Promise.all(shells.map((item) => Promise.race([this.terminals.idle(item.id).catch((): IdleState => "unknown"), late])));
      return { ids: identitiesOf(running), terminals: running.length, agents: running.length - shells.length, busy: states.filter((state) => state !== "idle").length };
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  /**
   * Stops if what runs is still exactly what `seen` says. The last comparison and the refusal of new terminals are in one synchronous step, so nothing can appear between them.
   * `look` is the fresh reading that was compared, for a new confirmation when the answer is no.
   */
  async confirm(seen: StopLook): Promise<{ readonly stopped: true } | { readonly stopped: false; readonly look: StopLook }> {
    const look = await this.look();
    const same = sameIdentities(look.ids, seen.ids) && look.agents === seen.agents && look.busy === seen.busy;
    if (!same || !sameIdentities(identitiesOf(this.terminals.running()), look.ids)) return { stopped: false, look };
    this.#stopping = true;
    this.terminals.refuseNew();
    return { stopped: true };
  }

  /** Begins the shutdown (after the page has been told that the request was accepted). */
  stop(): void {
    if (this.#stopping) this.request();
  }
}

export type StopRequest = { readonly type: "studio-stop-ask" } | { readonly type: "studio-stop"; readonly ticket: string };

/** A message with a known type and exactly the keys of its shape; anything else is `undefined`. */
export function parseStopRequest(text: string): StopRequest | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).length;
  if (record["type"] === "studio-stop-ask") return keys === 1 ? { type: "studio-stop-ask" } : undefined;
  if (record["type"] === "studio-stop") {
    const ticket = record["ticket"];
    return keys === 2 && typeof ticket === "string" && TICKET.test(ticket) ? { type: "studio-stop", ticket } : undefined;
  }
  return undefined;
}

/** One authenticated connection's requests, answered one at a time without holding up its terminals' input. */
export class StopConnection {
  #pending: { ticket: string; look: StopLook } | undefined;
  #chain: Promise<void> = Promise.resolve();
  #closed = false;

  constructor(
    private readonly control: StopControl,
    private readonly transport: { send(text: string): void; refuse(): void },
  ) {}

  close(): void {
    this.#closed = true;
    this.#pending = undefined;
  }

  receiveText(text: string): void {
    const request = parseStopRequest(text);
    if (request === undefined) return this.transport.refuse();
    this.#chain = this.#chain.then(() => this.#handle(request)).catch(() => this.transport.refuse());
  }

  async #handle(request: StopRequest): Promise<void> {
    if (this.#closed || this.control.stopping) return;
    if (request.type === "studio-stop-ask") return this.#summary(await this.control.look());
    // a ticket is good once; a stale or foreign one gets the current counts, as a changed set does
    const pending = this.#pending;
    this.#pending = undefined;
    if (pending === undefined || pending.ticket !== request.ticket) return this.#summary(await this.control.look());
    const outcome = await this.control.confirm(pending.look);
    if (!outcome.stopped) return this.#summary(outcome.look);
    if (!this.#closed) this.transport.send(JSON.stringify({ type: "studio-stop-accepted" }));
    this.control.stop();
  }

  #summary(look: StopLook): void {
    if (this.#closed) return;
    const ticket = crypto.randomBytes(16).toString("hex");
    this.#pending = { ticket, look };
    this.transport.send(JSON.stringify({ type: "studio-stop-summary", terminals: look.terminals, agents: look.agents, busy: look.busy, ticket }));
  }
}
