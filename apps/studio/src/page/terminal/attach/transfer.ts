import { IMAGE_LIMITS, causeOf, encodeAbort, encodeBegin, encodeChunk, encodeEnd } from "./protocol.js";
import type { Cause } from "./protocol.js";
import type { ImageServerMessage } from "../../../shared/attachments.js";

// Story v2.1/011 (plan 5.1; FR-003, FR-006, NFR-1): the transfer of the files of one drop, one file after another, each in chunks, over a channel that is shared with the user's
// typing. A pure state machine: the reader, the sender and the yield to the scheduler are handed to it, and it holds no timer and no browser object. A refused file never
// stops the files after it; a file's bytes are read one chunk at a time and never the whole file at once.

/** A dropped file as the transfer needs it (a browser `File` is one). */
export interface ImageFile {
  readonly size: number;
  slice(start: number, end: number): { arrayBuffer(): Promise<ArrayBuffer> };
}

export interface TransferPorts {
  sendText(text: string): boolean;
  sendFrame(data: Uint8Array): boolean;
  /** Gives the page's other work a turn between two chunks, so that a large image never holds up the user's typing. */
  yieldTurn(): Promise<void>;
  nextId(): number;
}

type Waited = { readonly kind: "ready" } | { readonly kind: "result"; readonly message: Extract<ImageServerMessage, { type: "image-result" }> } | { readonly kind: "lost"; readonly cause: Cause };

export class Transfers {
  #waiting: { readonly id: number; readonly resolve: (waited: Waited) => void } | undefined;
  /** What the server said for a transfer before the page looked: a result that came while the chunks were still being sent. */
  readonly #early = new Map<number, Waited>();
  #lost: Cause | undefined;

  constructor(private readonly ports: TransferPorts) {}

  /** The channel is back or the page starts afresh: later drops are tried again. */
  reset(): void {
    this.#lost = undefined;
  }

  /** The server accepted the transfer (`image-ready`) or answered it (`image-result`). */
  onServer(message: ImageServerMessage): void {
    const waited: Waited = message.type === "image-ready" ? { kind: "ready" } : { kind: "result", message };
    if (this.#waiting?.id === message.id) {
      const { resolve } = this.#waiting;
      this.#waiting = undefined;
      resolve(waited);
    } else if (message.type === "image-result" || !this.#early.has(message.id)) this.#early.set(message.id, waited);
  }

  /** The channel was lost, or the page may use none: what is waited for ends, and the files after it fail with the cause. */
  abandon(cause: Cause): void {
    this.#lost = cause;
    this.#early.clear();
    if (this.#waiting !== undefined) {
      const { resolve } = this.#waiting;
      this.#waiting = undefined;
      resolve({ kind: "lost", cause });
    }
  }

  #wait(id: number): Promise<Waited> {
    const early = this.#early.get(id);
    if (early !== undefined) {
      this.#early.delete(id);
      return Promise.resolve(early);
    }
    if (this.#lost !== undefined) return Promise.resolve({ kind: "lost", cause: this.#lost });
    return new Promise((resolve) => {
      this.#waiting = { id, resolve };
    });
  }

  /** The result already known for `id`, if any (the server refused it while the chunks were being sent). */
  #known(id: number): Extract<Waited, { kind: "result" }> | undefined {
    const early = this.#early.get(id);
    return early?.kind === "result" ? early : undefined;
  }

  /** Sends the files in order and returns the cause of each file that was not attached, in order. */
  async run(session: string, files: readonly ImageFile[]): Promise<Cause[]> {
    const failures: Cause[] = [];
    for (const [index, file] of files.entries()) {
      if (this.#lost !== undefined) {
        // The channel is gone: this file and every file after it fail with the same cause
        for (let rest = index; rest < files.length; rest += 1) failures.push(this.#lost);
        break;
      }
      const cause = await this.#one(session, file);
      if (cause !== undefined) failures.push(cause);
    }
    return failures;
  }

  async #one(session: string, file: ImageFile): Promise<Cause | undefined> {
    // Nothing is sent for what cannot be accepted: an empty file is not an image, and the size limit is the server's own
    if (file.size === 0) return "unsupported";
    if (file.size > IMAGE_LIMITS.imageBytes) return "too-large";
    const id = this.ports.nextId();
    if (!this.ports.sendText(encodeBegin(id, session, file.size))) return "lost";
    const accepted = await this.#wait(id);
    if (accepted.kind === "lost") return accepted.cause;
    if (accepted.kind === "result") return accepted.message.outcome === "delivered" ? undefined : causeOf(accepted.message.reason, accepted.message.which);
    for (let seq = 0, at = 0; at < file.size; seq += 1, at += IMAGE_LIMITS.chunkBytes) {
      // The server may have refused it already (the first bytes are not an image): the rest is not sent
      if (this.#known(id) !== undefined || this.#lost !== undefined) break;
      let body: Uint8Array;
      try {
        body = new Uint8Array(await file.slice(at, Math.min(at + IMAGE_LIMITS.chunkBytes, file.size)).arrayBuffer());
      } catch {
        this.ports.sendText(encodeAbort(id));
        return "invalid";
      }
      if (this.#known(id) !== undefined || this.#lost !== undefined) break;
      if (!this.ports.sendFrame(encodeChunk(id, seq, body))) return "lost";
      await this.ports.yieldTurn();
    }
    const early = this.#known(id);
    if (early === undefined) {
      if (this.#lost === undefined && !this.ports.sendText(encodeEnd(id))) return "lost";
    }
    const result = await this.#wait(id);
    if (result.kind === "lost") return result.cause;
    if (result.kind === "ready") return "invalid";
    return result.message.outcome === "delivered" ? undefined : causeOf(result.message.reason, result.message.which);
  }
}
