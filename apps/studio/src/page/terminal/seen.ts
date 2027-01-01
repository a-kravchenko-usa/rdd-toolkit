// Story v3.1.1/003, plan 5 (FR-013, FR-014, FR-015; D-1, D-5): when a finished terminal was seen, so that its green ends. Pure: it is told
// where the focus is, what was pressed, what is minimized and whether the browser window is in front, and it is given a clock. It says only
// "seen", with the number of that "finished", so that a late word never ends a newer green.

/** How long work that finished in the terminal that has the focus stays green, counted only while the window is visible and active. */
export const SEEN_AFTER_MS = 4_000;

export interface SeenPorts {
  now(): number;
  set(task: () => void, ms: number): unknown;
  clear(handle: unknown): void;
  seen(session: string, id: number): void;
}

interface Green {
  readonly id: number;
  /** The time already counted while the terminal had the focus in an active window. */
  counted: number;
  since?: number | undefined;
  timer?: unknown;
  told: boolean;
}

export class SeenTracker {
  readonly #green = new Map<string, Green>();
  readonly #wrapped = new Set<string>();
  #focused: string | undefined;
  #active = true;

  constructor(private readonly ports: SeenPorts) {}

  /** The terminals that are finished now, each with its number. */
  finished(now: ReadonlyMap<string, number>): void {
    for (const [session, green] of [...this.#green]) {
      if (now.get(session) === green.id) continue;
      this.#stop(green);
      this.#green.delete(session);
    }
    for (const [session, id] of now) if (!this.#green.has(session)) this.#green.set(session, { id, counted: 0, told: false });
    this.#count();
  }

  /**
   * Where the focus is now: a terminal, or none. The user moving it into a terminal by keyboard is a visit. Focus that the page places there
   * itself, after a reload say, or that a window gives back when it becomes active again, is not: the terminal then only has the focus.
   */
  focus(session: string | undefined, byKeyboard = false): void {
    if (session === this.#focused) return;
    this.#focused = session;
    if (session !== undefined && byKeyboard) this.visit(session);
    this.#count();
  }

  /** The user pressed the terminal. What is minimized is seen only by unwrapping it. */
  visit(session: string): void {
    const green = this.#green.get(session);
    if (green === undefined || this.#wrapped.has(session)) return;
    this.#tell(session, green);
  }

  /** `byUser` left out: the user wrapped or unwrapped it. One that comes into view by itself was not seen by that. */
  wrapped(session: string, wrapped: boolean, byUser = true): void {
    if (wrapped) this.#wrapped.add(session);
    else if (this.#wrapped.delete(session) && byUser) this.visit(session);
    this.#count();
  }

  /** Whether the browser window is visible and active. */
  active(active: boolean): void {
    this.#active = active;
    this.#count();
  }

  dispose(): void {
    for (const green of this.#green.values()) this.#stop(green);
    this.#green.clear();
  }

  #tell(session: string, green: Green): void {
    if (green.told) return;
    this.#stop(green);
    green.told = true;
    this.ports.seen(session, green.id);
  }

  #stop(green: Green): void {
    if (green.since === undefined) return;
    this.ports.clear(green.timer);
    green.counted += this.ports.now() - green.since;
    green.since = undefined;
    green.timer = undefined;
  }

  /** Counts the few seconds of the terminal that has the focus, and pauses them when it or the window is left. */
  #count(): void {
    for (const [session, green] of this.#green) {
      const counting = !green.told && this.#active && this.#focused === session && !this.#wrapped.has(session);
      if (!counting) this.#stop(green);
      else if (green.since === undefined) {
        green.since = this.ports.now();
        green.timer = this.ports.set(() => this.#tell(session, green), Math.max(0, SEEN_AFTER_MS - green.counted));
      }
    }
  }
}
