import crypto from "node:crypto";
import type { ForegroundPort } from "./activity/foreground.js";
import type { Activity } from "./activity/state.js";
import { ActivityWatcher } from "./activity/watcher.js";
import type { Facility, UnavailableReason } from "./facility.js";
import { resolveLimits } from "./limits.js";
import type { TerminalLimits } from "./limits.js";
import { TerminalSession } from "./session.js";
import type { ExitInfo, SessionProgram, SessionState, TerminalPorts } from "./session.js";
import type { CreateFailure } from "./shell.js";

// Story v2/004, plan PD-10, PD-11 (FR-001, FR-010, FR-014, FR-015, FR-016): the instance's sessions. The registry is an owned resource of
// the instance: it creates a session only on a request (never by itself), labels it, enforces the limit, serializes creation so that
// racing requests produce exactly the limit, ends every session on every ending of the instance, and keeps no record that outlives the
// process (a later launch sweeps nothing and signals nothing, BR-5).

export interface SessionSummary {
  readonly id: string;
  readonly label: string;
  readonly state: SessionState;
  readonly exit?: ExitInfo;
  /** What a program session was started with (Story v2/010). */
  readonly started?: string;
  readonly target?: string;
  readonly targetKind?: "superstory";
  readonly effort?: string;
  readonly resumed?: boolean;
  readonly agent?: string;
  /** Story v2.1/011, Issue Q-069: the terminal takes a dropped image (a shell, or an agent that declares how it takes a path). The declaration itself is never listed. */
  readonly images?: true;
}

export type Availability = { readonly available: true } | { readonly available: false; readonly reason: UnavailableReason };

export type CreateOutcome =
  | { readonly outcome: "created"; readonly session: TerminalSession }
  | { readonly outcome: "limit" }
  | { readonly outcome: "unavailable"; readonly reason: UnavailableReason }
  | { readonly outcome: "failed"; readonly reason: CreateFailure | "invalid-size" }
  | { readonly outcome: "shutting-down" };

export type CloseOutcome =
  | { readonly outcome: "closed" }
  | { readonly outcome: "needs-confirmation" }
  | { readonly outcome: "failed" }
  | { readonly outcome: "unknown-session" };

export interface RegistryOptions {
  /** The facility result (the native component loads lazily, so it is a promise). */
  readonly facility: Promise<Facility>;
  /** Everything but the pseudo-terminal spawn, which comes from the facility. */
  readonly ports: Omit<TerminalPorts, "spawn">;
  readonly limits?: TerminalLimits;
  /** The instance's canonical project root. */
  readonly root: string;
  /** The root's identity at launch, when it could be taken. */
  readonly expectedRoot?: { dev: number; ino: number };
  /** What the system is asked for the display of terminal activity (Story v3.1.1/003); absent in a test that exercises sessions alone. */
  readonly foreground?: ForegroundPort;
}

export class TerminalRegistry {
  readonly #sessions = new Map<string, TerminalSession>();
  readonly #listeners = new Set<() => void>();
  readonly #activityListeners = new Set<(id: string, activity: Activity | undefined) => void>();
  readonly #activity: ActivityWatcher | undefined;
  readonly #limits: TerminalLimits;
  /** The one page that writes to each session at the moment (PD-9), by an opaque key per connection. */
  readonly #active = new Map<string, object>();
  /** Identifiers of sessions this instance closed, so that a late message from another page is told, not refused as foreign. */
  readonly #retired = new Set<string>();
  #snapshotsRunning = 0;
  readonly #snapshotQueue: Array<() => void> = [];
  #chain: Promise<unknown> = Promise.resolve();
  #labels = 0;
  #shuttingDown = false;
  #facility: Facility | undefined;
  readonly ready: Promise<void>;

  constructor(private readonly options: RegistryOptions) {
    this.#limits = options.limits ?? resolveLimits();
    this.#activity =
      options.foreground === undefined
        ? undefined
        : new ActivityWatcher({
            port: options.foreground,
            limits: this.#limits,
            now: options.ports.now,
            changed: (id, activity) => {
              for (const listener of [...this.#activityListeners]) listener(id, activity);
            },
          });
    this.ready = options.facility.then(
      (facility) => void (this.#facility = facility),
      () => void (this.#facility = { available: false, reason: "failed" }),
    );
  }

  get limits(): TerminalLimits {
    return this.#limits;
  }
  get shuttingDown(): boolean {
    return this.#shuttingDown;
  }
  /** Whether terminals can be provided here; undefined while the facility is still loading. */
  get availability(): Availability | undefined {
    return this.#facility === undefined ? undefined : this.#facility.available ? { available: true } : { available: false, reason: this.#facility.reason };
  }
  get size(): number {
    return this.#sessions.size;
  }

  get(id: string): TerminalSession | undefined {
    return this.#sessions.get(id);
  }

  /** The sessions, in the order they were created. */
  list(): SessionSummary[] {
    return [...this.#sessions.values()].map((session) => {
      const { imageDelivery, ...listed } = session.details ?? {};
      return {
        id: session.id,
        label: session.label,
        state: session.state,
        ...(session.exit === undefined ? {} : { exit: session.exit }),
        ...(session.started === undefined ? {} : { started: session.started, ...listed }),
        // Issue Q-069: a shell takes an image as a native terminal does, whatever runs in it; a command-started agent only if it declares it
        ...(session.started === undefined || imageDelivery !== undefined ? { images: true as const } : {}),
      };
    });
  }

  /** Gives a session the user's name for it; every page is told through the list. False for a session that does not exist. */
  setLabel(id: string, label: string): boolean {
    const session = this.#sessions.get(id);
    if (session === undefined) return false;
    session.setLabel(label);
    this.#changed();
    return true;
  }

  /** Makes `key` (a connection) the session's active page: the one whose input and size reach the program (PD-9). */
  activate(id: string, key: object): boolean {
    if (!this.#sessions.has(id)) return false;
    this.#active.set(id, key);
    return true;
  }
  isActive(id: string, key: object): boolean {
    return this.#active.get(id) === key;
  }
  /** A connection ended: it is no longer the active page of any session. */
  release(key: object): void {
    for (const [id, active] of this.#active) if (active === key) this.#active.delete(id);
  }
  /** Whether this instance once had, and closed, a session with this identifier. */
  wasClosed(id: string): boolean {
    return this.#retired.has(id);
  }

  /** Runs `work` when one of the instance's snapshot slots is free (at most two snapshots are prepared at once; the others wait in order). */
  async withSnapshotSlot<T>(work: () => Promise<T>): Promise<T> {
    if (this.#snapshotsRunning >= this.#limits.snapshotConcurrency) await new Promise<void>((resolve) => this.#snapshotQueue.push(resolve));
    else this.#snapshotsRunning += 1;
    try {
      return await work();
    } finally {
      const next = this.#snapshotQueue.shift();
      if (next === undefined) this.#snapshotsRunning -= 1;
      else next();
    }
  }
  /** Snapshots being prepared at the moment (a test observes the bound). */
  get snapshotsInPreparation(): number {
    return this.#snapshotsRunning;
  }

  /** Calls `listener` whenever the list or a session's state changes. */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  }

  /** What each terminal shows of its activity now; a terminal that shows nothing is not named. */
  activities(): Array<[string, Activity]> {
    return this.#activity?.current() ?? [];
  }

  /** Calls `listener` whenever one terminal's activity changes. */
  /** The user saw that a terminal finished (Story v3.1.1/003): its green ends, for every page. */
  seen(id: string, finished: number): void {
    this.#activity?.seen(id, finished);
  }

  subscribeActivity(listener: (id: string, activity: Activity | undefined) => void): () => void {
    this.#activityListeners.add(listener);
    return () => void this.#activityListeners.delete(listener);
  }

  #changed(): void {
    for (const listener of [...this.#listeners]) listener();
  }

  /**
   * Creates a session on request. Requests are served one at a time and the limit is checked in the same step that adds the session,
   * so racing requests produce exactly the limit (AC-011, EC-9). While the instance is ending every request is answered `shutting-down`.
   *
   * `program` (Story v2/010) makes the session run that program in place of the shell. `created` is called in the same step that adds
   * the session, before anyone is told of the change: what the caller records about it, or answers, comes before the new list.
   */
  create(cols: number, rows: number, program?: SessionProgram, created?: (session: TerminalSession) => void): Promise<CreateOutcome> {
    const run = this.#chain.then(() => this.#create(cols, rows, program, created));
    this.#chain = run.catch(() => undefined);
    return run;
  }

  async #create(cols: number, rows: number, program: SessionProgram | undefined, created: ((session: TerminalSession) => void) | undefined): Promise<CreateOutcome> {
    await this.ready;
    if (this.#shuttingDown) return { outcome: "shutting-down" };
    const facility = this.#facility;
    if (facility === undefined || !facility.available) return { outcome: "unavailable", reason: facility?.available === false ? facility.reason : "failed" };
    if (this.#sessions.size >= this.#limits.maxSessions) return { outcome: "limit" };
    this.#labels += 1;
    const started = TerminalSession.start({
      id: crypto.randomBytes(16).toString("hex"),
      label: `Terminal ${String(this.#labels)}`,
      root: this.options.root,
      ...(this.options.expectedRoot === undefined ? {} : { expectedRoot: this.options.expectedRoot }),
      cols,
      rows,
      ports: { ...this.options.ports, spawn: facility.spawn },
      limits: this.#limits,
      ...(program === undefined ? {} : { program }),
    });
    if (!started.ok) return { outcome: "failed", reason: started.reason };
    const session = started.session;
    this.#sessions.set(session.id, session);
    session.onState(() => this.#changed());
    this.#activity?.add(session);
    created?.(session);
    this.#changed();
    return { outcome: "created", session };
  }

  /**
   * Closes a session (FR-011). An ended session and a shell known with certainty to be idle close without asking; anything else, a
   * listing that failed included, needs the user's confirmation, and an unconfirmed request changes nothing. The session is removed
   * only after its end is confirmed.
   */
  async close(id: string, confirmed: boolean): Promise<CloseOutcome> {
    const session = this.#sessions.get(id);
    if (session === undefined) return { outcome: "unknown-session" };
    if (!confirmed && session.state === "running" && (await session.idle()) !== "idle") return { outcome: "needs-confirmation" };
    const result = await session.end();
    if (result === "failed") return { outcome: "failed" };
    this.#sessions.delete(id);
    this.#activity?.remove(id);
    this.#active.delete(id);
    this.#retired.add(id);
    if (this.#retired.size > 1024) this.#retired.delete(this.#retired.values().next().value as string);
    this.#changed();
    return { outcome: "closed" };
  }

  /** Story v2.2/005 (PD-5): a Stop was accepted: every later request for a terminal is answered `shutting-down`, so that nothing the user was not shown is started. */
  refuseNew(): void {
    this.#shuttingDown = true;
  }

  /** Ends every session as FR-016 describes, in parallel, each bounded; one that does not finish in time is ended synchronously. */
  async disposeAll(): Promise<void> {
    this.#shuttingDown = true;
    this.#activity?.dispose();
    this.#activityListeners.clear();
    const sessions = [...this.#sessions.values()];
    await Promise.all(
      sessions.map(async (session) => {
        let timer: NodeJS.Timeout | undefined;
        try {
          const outcome = await Promise.race([session.end(), new Promise<"late">((resolve) => (timer = setTimeout(() => resolve("late"), this.#limits.sessionEndBoundMs)))]);
          if (outcome !== "closed") session.endSync();
        } catch {
          session.endSync();
        } finally {
          if (timer !== undefined) clearTimeout(timer);
        }
      }),
    );
    this.#sessions.clear();
    this.#listeners.clear();
  }

  /** The forced ending of a second signal: synchronous, nothing is awaited (PD-8). */
  forceEndSync(): void {
    this.#shuttingDown = true;
    this.#activity?.dispose();
    for (const session of this.#sessions.values()) {
      try {
        session.endSync();
      } catch {
        // A session that cannot be ended here is left to the operating system's hang-up.
      }
    }
    this.#sessions.clear();
  }
}
