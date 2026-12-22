import { useEffect, useMemo, useRef, useState } from "react";
import { SEQUENCE_MS } from "../objects/releaseSequence.js";
import type { Animator } from "./animator.js";

// PLAYING THE RELEASE SEQUENCE (Story v2/011, FR-011): sequences never overlap. A batch that arrives while one plays waits; waiting batches merge and are prepared again when they play, so
// that nothing shows what is no longer so. It runs one tween of the animator; under reduced motion that is the end state at once. It names nothing: a batch is a list of ids.
// A consumer may LEAD IN to a sequence (bring its place into view): the sequence then stands at its first frame until the consumer lets it go.

export interface Playing<Run> {
  readonly batch: readonly string[];
  /** What the consumer made of the batch when it started to play. */
  readonly run: Run;
  /** 0 to 1. */
  readonly p: number;
  /** One for each sequence played. */
  readonly serial: number;
}

export class SequenceQueue<Run> {
  current: Playing<Run> | null = null;
  #waiting: string[] = [];
  #serial = 0;

  constructor(
    private readonly animator: Animator,
    private readonly prepare: (batch: readonly string[]) => Run,
    private readonly changed: () => void,
    /** Told when a sequence starts, and how it ended (Story v3/005, FR-017). */
    private readonly phase: (phase: "start" | "end" | "cancelled") => void = () => undefined,
    /** Called when a sequence has started and stands at its first frame; `go` sets it moving. A `go` of a sequence that was stopped does nothing. */
    private readonly lead: (run: Run, go: () => void) => void = (_, go) => go(),
  ) {}

  play(batch: readonly string[]): void {
    if (batch.length === 0) return;
    if (this.current !== null) {
      this.#waiting = [...new Set([...this.#waiting, ...batch])];
      return;
    }
    this.#start([...batch]);
  }

  /** Ends at once, with nothing waiting: the drawings are the records' own again. */
  stop(): void {
    this.animator.cancel("release");
    this.#waiting = [];
    if (this.current === null) return;
    this.current = null;
    this.changed();
    this.phase("cancelled");
  }

  #start(batch: string[]): void {
    const serial = (this.#serial += 1);
    const run = this.prepare(batch);
    this.current = { batch, run, p: 0, serial };
    this.changed();
    this.phase("start");
    let gone = false;
    this.lead(run, () => {
      if (gone || this.current?.serial !== serial) return;
      gone = true;
      this.#fly(batch, run, serial);
    });
  }

  #fly(batch: string[], run: Run, serial: number): void {
    this.animator.tween("release", SEQUENCE_MS, (raw) => {
      if (raw < 1) {
        this.current = { batch, run, p: raw, serial };
        this.changed();
        return;
      }
      this.current = null;
      this.changed();
      this.phase("end");
      const next = this.#waiting;
      this.#waiting = [];
      if (next.length > 0) this.#start(next);
    });
  }
}

export function useReleaseSequence<Run>(animator: Animator, prepare: (batch: readonly string[]) => Run, onPhase?: (phase: "start" | "end" | "cancelled") => void, lead?: (run: Run, go: () => void) => void): SequenceQueue<Run> {
  const [, redraw] = useState(0);
  const latest = useRef(prepare);
  latest.current = prepare;
  const told = useRef(onPhase);
  told.current = onPhase;
  const leading = useRef(lead);
  leading.current = lead;
  const queue = useMemo(() => new SequenceQueue<Run>(animator, (batch) => latest.current(batch), () => redraw((n) => n + 1), (phase) => told.current?.(phase), (run, go) => (leading.current === undefined ? go() : leading.current(run, go))), [animator]);
  useEffect(() => () => queue.stop(), [queue]);
  return queue;
}
