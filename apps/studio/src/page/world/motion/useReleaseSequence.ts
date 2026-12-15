import { useEffect, useMemo, useRef, useState } from "react";
import { SEQUENCE_MS } from "../objects/releaseSequence.js";
import type { Animator } from "./animator.js";

// PLAYING THE RELEASE SEQUENCE (Story v2/011, FR-011): sequences never overlap. A batch that arrives while one plays waits; waiting batches merge and are prepared again when they play, so
// that nothing shows what is no longer so. It runs one tween of the animator; under reduced motion that is the end state at once. It names nothing: a batch is a list of ids.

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
  }

  #start(batch: string[]): void {
    const serial = (this.#serial += 1);
    const run = this.prepare(batch);
    this.current = { batch, run, p: 0, serial };
    this.changed();
    this.animator.tween("release", SEQUENCE_MS, (raw) => {
      if (raw < 1) {
        this.current = { batch, run, p: raw, serial };
        this.changed();
        return;
      }
      this.current = null;
      this.changed();
      const next = this.#waiting;
      this.#waiting = [];
      if (next.length > 0) this.#start(next);
    });
  }
}

export function useReleaseSequence<Run>(animator: Animator, prepare: (batch: readonly string[]) => Run): SequenceQueue<Run> {
  const [, redraw] = useState(0);
  const latest = useRef(prepare);
  latest.current = prepare;
  const queue = useMemo(() => new SequenceQueue<Run>(animator, (batch) => latest.current(batch), () => redraw((n) => n + 1)), [animator]);
  useEffect(() => () => queue.stop(), [queue]);
  return queue;
}
