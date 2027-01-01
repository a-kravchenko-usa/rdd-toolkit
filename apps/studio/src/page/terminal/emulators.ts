import type { PanePort } from "./controller";

// Story v3.2/002 (plan 3.4; FR-004, FR-005, FR-029): the page's emulators, one for each terminal, which outlive the view that shows them. A view ADOPTS a terminal's emulator into its own
// place and gives it back when it goes; the emulator then waits, unseen and at the size it had, so that no program is resized by being out of view, and keeps its screen, its scroll position and
// everything a snapshot of the server cannot restore. It is registered with the controller once, when it is made, and leaves it once: when its terminal is gone and no view shows it any more, so
// that a cloud that dissolves after its terminal was closed keeps its screen to the end.
// No browser here: what an element is, and how it is made and moved, is the host's (`xterm-view.tsx`).

/** An emulator with the one reading of its screen that a terminal out of view is shown by. */
export interface EmulatorPort extends PanePort {
  /** Calls `listener` with the last rows of the screen now and after each change. */
  watchTail(listener: (rows: string[]) => void): () => void;
}

export interface EmulatorHost<E> {
  /** A new emulator in an element of its own, which waits. `onFocusEscape` is called when the user leaves the terminal by keyboard. */
  create(onFocusEscape: () => void): { readonly element: E; readonly port: EmulatorPort };
  /** Puts the element into a view's place, which it fills; with `keep` it stays at the size it has, when it has had one. */
  show(element: E, place: E, keep: boolean): void;
  /** Puts the element back among the waiting ones, at the size it has. */
  park(element: E): void;
  remove(element: E): void;
}

/** One view's hold on an emulator. */
export interface Adopted {
  readonly port: EmulatorPort;
  release(): void;
}

interface Held<E> {
  readonly element: E;
  readonly port: EmulatorPort;
  /** The view that shows it; none while it waits. */
  view: object | undefined;
  escape: () => void;
}

export class Emulators<E> {
  readonly #held = new Map<string, Held<E>>();
  #listed: ReadonlySet<string> = new Set();

  constructor(
    private readonly host: EmulatorHost<E>,
    private readonly panes: { registerPane(id: string, port: PanePort): void; unregisterPane(id: string): void },
  ) {}

  /**
   * The view at `place` shows the terminal `id`. A view that still held it has lost it, and its later release changes nothing. With `keep` the view only holds it, for a
   * terminal that is out of view: its program is not resized.
   */
  adopt(id: string, place: E, onFocusEscape: () => void, keep = false): Adopted {
    const held = this.#held.get(id) ?? this.#make(id);
    const view = {};
    held.view = view;
    held.escape = onFocusEscape;
    this.host.show(held.element, place, keep);
    return {
      port: held.port,
      release: () => {
        if (held.view !== view) return;
        held.view = undefined;
        held.escape = () => undefined;
        if (this.#listed.has(id)) this.host.park(held.element);
        else this.#end(id);
      },
    };
  }

  /** The terminals there are now: an emulator that waits for one that is gone ends. */
  list(ids: Iterable<string>): void {
    this.#listed = new Set(ids);
    for (const [id, held] of [...this.#held]) if (held.view === undefined && !this.#listed.has(id)) this.#end(id);
  }

  #make(id: string): Held<E> {
    const made = this.host.create(() => held.escape());
    const held: Held<E> = { ...made, view: undefined, escape: () => undefined };
    this.#held.set(id, held);
    this.panes.registerPane(id, held.port);
    return held;
  }

  #end(id: string): void {
    const held = this.#held.get(id);
    if (held === undefined) return;
    this.#held.delete(id);
    // the controller disposes of the emulator with its pane
    this.panes.unregisterPane(id);
    this.host.remove(held.element);
  }
}
