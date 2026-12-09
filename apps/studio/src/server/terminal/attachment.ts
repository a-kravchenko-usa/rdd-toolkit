import type { TerminalLimits } from "./limits.js";
import { encode } from "./protocol.js";
import type { Snapshot, TerminalSession } from "./session.js";

// Story v2/004, plan PD-5, PD-6 (FR-006, FR-008, FR-012): one page attached to one session. Attaching gives the page the session's current
// screen once (a snapshot taken between chunks, by the contract of PD-5) and then every chunk after it, as binary frames of at most 64 KiB.
// The page acknowledges what it has processed; while it is behind, the program is held back, so delivery to a responsive page is lossless.

/** Output frame: one byte of kind, the 16-byte session identifier, then at most 64 KiB of output. */
export const FRAME_OUTPUT = 1;

export interface AttachmentTransport {
  send(text: string): void;
  sendBinary(data: Buffer): void;
}

export class Attachment {
  /** Output bytes sent and not yet acknowledged. */
  unacked = 0;
  #ready = false;
  #lagging = false;
  #laggingTimer: NodeJS.Timeout | undefined;
  #slot: (<T>(work: () => Promise<T>) => Promise<T>) | undefined;
  #disposed = false;
  #held: Array<{ chunk: Buffer; seq: number }> = [];
  #heldBytes = 0;
  #unsubscribe: (() => void) | undefined;
  readonly #id: Buffer;
  readonly #holdReason: string;

  constructor(
    readonly session: TerminalSession,
    private readonly transport: AttachmentTransport,
    private readonly limits: TerminalLimits,
    private readonly changed: () => void,
    holdReason: string,
  ) {
    this.#id = Buffer.from(session.id, "hex");
    this.#holdReason = holdReason;
  }

  get ready(): boolean {
    return this.#ready;
  }

  /** Whether the page fell behind for too long: it then receives no live output until it has caught up and been given a fresh screen. */
  get lagging(): boolean {
    return this.#lagging;
  }

  /** Starts: subscribes to the session's output, asks for the screen (when a slot is free), sends it, then what arrived meanwhile. */
  async start(snapshotSlot: <T>(work: () => Promise<T>) => Promise<T>): Promise<void> {
    this.#slot = snapshotSlot;
    this.#unsubscribe = this.session.onOutput((chunk, seq) => this.#onChunk(chunk, seq));
    await this.#prepare(snapshotSlot);
  }

  async #prepare(snapshotSlot: <T>(work: () => Promise<T>) => Promise<T>): Promise<void> {
    let snapshot: Snapshot;
    try {
      snapshot = await snapshotSlot(() => this.session.snapshot());
    } catch {
      this.dispose();
      return;
    }
    if (this.#disposed) return;
    this.transport.send(encode({ type: "snapshot", session: this.session.id, data: snapshot.data, cols: snapshot.cols, rows: snapshot.rows, truncated: snapshot.truncated }));
    this.#ready = true;
    const held = this.#held;
    this.#held = [];
    this.#heldBytes = 0;
    this.session.releaseOutput(`${this.#holdReason}:prepare`);
    for (const item of held) if (item.seq > snapshot.atSeq) this.#deliver(item.chunk);
  }

  #onChunk(chunk: Buffer, seq: number): void {
    if (this.#disposed) return;
    // A lagging page is sent nothing live; it gets a fresh screen once it has caught up.
    if (this.#lagging) return;
    if (!this.#ready) {
      // Output that arrives while the screen is being prepared is kept (and the program is held back if it is a lot), then sent after it.
      this.#held.push({ chunk: Buffer.from(chunk), seq });
      this.#heldBytes += chunk.length;
      if (this.#heldBytes > this.limits.backlogHigh) this.session.holdOutput(`${this.#holdReason}:prepare`);
      return;
    }
    this.#deliver(chunk);
  }

  #deliver(chunk: Buffer): void {
    for (let offset = 0; offset < chunk.length; offset += this.limits.framePayloadBytes) {
      const payload = chunk.subarray(offset, offset + this.limits.framePayloadBytes);
      this.transport.sendBinary(Buffer.concat([Buffer.from([FRAME_OUTPUT]), this.#id, payload]));
      this.unacked += payload.length;
    }
    this.changed();
  }

  /** The page processed `bytes` more bytes of output. A lagging page that has caught up is given a fresh screen (PD-6). */
  ack(bytes: number): void {
    this.unacked = Math.max(0, this.unacked - bytes);
    if (this.#lagging && this.unacked < this.limits.resyncBytes && this.#slot !== undefined) {
      this.#lagging = false;
      this.#ready = false;
      this.#held = [];
      this.#heldBytes = 0;
      void this.#prepare(this.#slot);
    }
    this.changed();
  }

  /** Whether this attachment is behind enough to hold the program back, with a hysteresis so that it does not flap. A lagging page holds nothing back. */
  behind(holding: boolean): boolean {
    if (this.#lagging) return false;
    return holding ? this.unacked > this.limits.attachmentUnackedBytes / 2 : this.unacked > this.limits.attachmentUnackedBytes;
  }

  /**
   * Called as the flow control reconciles: a page that stays behind for the lagging time (a hidden or throttled tab) stops holding the program
   * back and receives no live output; one that caught up is not lagging (PD-6, R-5).
   */
  watch(isBehind: boolean): void {
    if (this.#disposed || this.#lagging) return;
    if (isBehind && this.#laggingTimer === undefined) {
      this.#laggingTimer = setTimeout(() => {
        this.#laggingTimer = undefined;
        if (this.#disposed) return;
        this.#lagging = true;
        this.#held = [];
        this.#heldBytes = 0;
        this.changed();
      }, this.limits.laggingMs);
    } else if (!isBehind && this.#laggingTimer !== undefined) {
      clearTimeout(this.#laggingTimer);
      this.#laggingTimer = undefined;
    }
  }

  get holdReason(): string {
    return `${this.#holdReason}:flow`;
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    if (this.#laggingTimer !== undefined) clearTimeout(this.#laggingTimer);
    this.#laggingTimer = undefined;
    this.#unsubscribe?.();
    this.#unsubscribe = undefined;
    this.#held = [];
    this.session.releaseOutput(`${this.#holdReason}:prepare`);
    this.session.releaseOutput(this.holdReason);
  }
}
