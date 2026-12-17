import { clamp01 } from "../foundation/index.js";
import type { Animator } from "../foundation/index.js";

// Story v2/010 (plan §2.8, FR-030): the Story Actions Board's movement and sequencing, framework-free. It unfolds in 620 ms and folds in three quarters of that, each scaled by the share of
// the way left; Run folds it first and only then lets the command out; while it moves or a composer is out it does not unfold, and a second Run does nothing. Presentation only.

export const UNFOLD_MS = 620;
export const FOLD_MS = UNFOLD_MS * 0.75;

export interface BoardState {
  /** Unfolded, or on its way there. */
  readonly open: boolean;
  /** 0 compact, 1 unfolded. */
  readonly p: number;
}

export const FOLDED: BoardState = { open: false, p: 0 };

const SLOT = "board";

export class BoardController {
  #state: BoardState = FOLDED;
  /** What waits for the folding to end. */
  #after: (() => void) | undefined;
  #end: (() => void) | undefined;

  constructor(
    private readonly animator: Animator,
    private readonly changed: (state: BoardState) => void,
  ) {}

  get state(): BoardState {
    return this.#state;
  }

  #set(state: BoardState): void {
    this.#state = state;
    this.changed(state);
  }

  #move(open: boolean): void {
    const from = this.#state.p;
    const to = open ? 1 : 0;
    this.animator.cancel(SLOT);
    const end = (): void => {
      if (this.#end !== end) return;
      this.#end = undefined;
      this.#set({ open, p: to });
      const after = this.#after;
      this.#after = undefined;
      after?.();
    };
    this.#end = end;
    this.#set({ open, p: from });
    this.animator.tween(SLOT, (open ? UNFOLD_MS : FOLD_MS) * clamp01(Math.abs(to - from)), (raw) => {
      if (raw >= 1) end();
      else if (this.#end === end) this.#set({ open, p: from + (to - from) * raw });
    });
  }

  /** Unfolds, unless a composer is out or a chosen command is on its way to one. */
  unfold(composerOut: boolean): boolean {
    if (composerOut || this.#after !== undefined || this.#state.open) return false;
    this.#move(true);
    return true;
  }

  /** Folds back; what is waiting for the folding still happens. */
  fold(): void {
    if (!this.#state.open) return;
    this.#move(false);
  }

  /** A command chosen on the board: it folds, and only then `run` is called. A second choice does nothing. */
  choose(run: () => void, composerOut: boolean): boolean {
    if (composerOut || this.#after !== undefined || !this.#state.open) return false;
    this.#after = run;
    this.#move(false);
    return true;
  }

  /** Ends the movement under way at its end state, at once (a hidden page, a resize). */
  finish(): void {
    if (this.#end === undefined) return;
    this.animator.cancel(SLOT);
    this.#end();
  }

  /** The board is gone (another level): nothing it was waiting to do happens. */
  drop(): void {
    this.animator.cancel(SLOT);
    this.#end = undefined;
    this.#after = undefined;
  }
}
