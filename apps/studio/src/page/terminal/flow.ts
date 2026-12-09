// Story v2/004, plan PD-6 (FR-008): the page's acknowledgment accounting. It tells the server how much output it has PROCESSED (written to the
// emulator), in steps, so that the server can hold the program back while the page is behind and let it go once the page has caught up.

export const ACK_STEP_BYTES = 32 * 1024;

export class AckCounter {
  #processed = 0;

  constructor(private readonly step: number = ACK_STEP_BYTES) {}

  /** `bytes` of output were processed; returns the acknowledgments to send now (each of one step or more, none for less than a step). */
  processed(bytes: number): number[] {
    this.#processed += bytes;
    if (this.#processed < this.step) return [];
    const send = this.#processed;
    this.#processed = 0;
    return [send];
  }

  /** What has been processed and not acknowledged (it is acknowledged when the screen is replaced by a snapshot, which resets the accounting). */
  get pending(): number {
    return this.#processed;
  }

  /** Output bytes the page will not process (a screen replaced by a snapshot): acknowledged at once, in one message. */
  reset(): number {
    const owed = this.#processed;
    this.#processed = 0;
    return owed;
  }
}
