import type { ImageLimit, ImageRefusal } from "../../shared/attachments.js";
import { TokenBucket } from "../terminal/protocol.js";
import { deliver } from "./delivery.js";
import type { DeliverableSession } from "./delivery.js";
import { SNIFF_BYTES, sniff } from "./format.js";
import { encodeDelivered, encodeReady, encodeRefused, parseImageFrame, parseImageMessage } from "./protocol.js";
import type { AttachableSession, AttachmentStore, Reservation } from "./store.js";

// Story v2.1/011 (plan sections 2.3, 2.4 and 4; FR-003, FR-005, FR-007, FR-009 to FR-013, FR-022): what one channel connection may do to attach
// images. ONE transfer at a time for each connection, and four in the instance (the store's reservations). The bytes are assembled in memory
// and nothing is on disk until they are complete and judged, so a refused or interrupted transfer leaves no partial file. There is NO timer: a
// transfer that stalls is dropped with its connection or by the next `image-begin` (decision P-4). The delivery is the one write of delivery.ts.

/** A session as image attachments sees it: stored for, and pasted into. */
export interface ImageSession extends AttachableSession, DeliverableSession {
  /** What a command started the session with; `undefined` for a shell. */
  readonly started: string | undefined;
  /** What Studio knows of how the session was started; the agent's declaration was copied here by the command service. */
  readonly details: { readonly imageDelivery?: string } | undefined;
}

/** What the connection needs of the terminals' registry. */
export interface ImageHost {
  get(id: string): ImageSession | undefined;
  /** Whether this instance once had, and closed, a session with this identifier. */
  wasClosed(id: string): boolean;
  /** Makes `key` (a connection) the session's active page. */
  activate(id: string, key: object): boolean;
}

export interface ImageConnectionDeps {
  readonly store: AttachmentStore;
  readonly host: ImageHost;
  /** The terminal connection's identity: the dropping page becomes the session's active one. */
  readonly key: object;
  readonly now: () => number;
  /** The rate of the text messages of this connection: burst, then per second. */
  readonly messageBurst: number;
  readonly messagesPerSecond: number;
  send(text: string): void;
  /** Closes this connection with the generic refusal. */
  refuse(): void;
}

interface Transfer {
  readonly id: number;
  readonly session: ImageSession;
  readonly size: number;
  readonly reservation: Reservation;
  /** The bytes as they arrive, in one buffer of the declared size (never more than it): memory held is at most the size, with no second copy at the end. */
  buffer: Buffer | undefined;
  received: number;
  nextSeq: number;
  completing: boolean;
}

export class ImageConnection {
  readonly #deps: ImageConnectionDeps;
  readonly #messages: TokenBucket;
  readonly #frames: TokenBucket;
  #transfer: Transfer | undefined;
  /** The transfer that was just refused: what the page had already sent for it is ignored, not punished. */
  #refusedId: number | undefined;
  #closed = false;

  constructor(deps: ImageConnectionDeps) {
    this.#deps = deps;
    this.#messages = new TokenBucket(deps.messageBurst, deps.messagesPerSecond, deps.now);
    this.#frames = new TokenBucket(deps.store.limits.framesBurst, deps.store.limits.framesPerSecond, deps.now);
  }

  /** The connection ended: an unfinished transfer is dropped, and nothing is left. */
  close(): void {
    this.#closed = true;
    this.#drop();
  }

  receiveText(text: string): void {
    if (this.#closed) return;
    if (!this.#messages.take()) return this.#deps.refuse();
    const message = parseImageMessage(text);
    if (message === undefined) return this.#deps.refuse();
    switch (message.type) {
      case "image-begin":
        return this.#begin(message.id, message.session, message.size);
      case "image-end":
        return this.#end(message.id);
      default:
        // An abort for a transfer that is no longer there (it finished or was refused) is harmless
        if (this.#transfer?.id === message.id && !this.#transfer.completing) this.#drop();
        return;
    }
  }

  receiveFrame(data: Buffer): void {
    if (this.#closed) return;
    if (!this.#frames.take()) return this.#deps.refuse();
    const chunk = parseImageFrame(data, this.#deps.store.limits.chunkBytes);
    if (chunk === undefined) return this.#deps.refuse();
    const transfer = this.#transfer;
    if (transfer === undefined || transfer.id !== chunk.id) return chunk.id === this.#refusedId ? undefined : this.#deps.refuse();
    if (transfer.completing || chunk.seq !== transfer.nextSeq) return this.#deps.refuse();
    if (transfer.received + chunk.body.length > transfer.size) return this.#refuse(transfer, "invalid");
    chunk.body.copy(transfer.buffer as Buffer, transfer.received);
    transfer.received += chunk.body.length;
    transfer.nextSeq += 1;
    // The format is judged on the first bytes, so that a file that is not an image is not transferred in full
    if (chunk.seq === 0 && chunk.body.length >= SNIFF_BYTES && sniff(chunk.body) === undefined) this.#refuse(transfer, "unsupported");
  }

  #begin(id: number, sessionId: string, size: number): void {
    if (this.#transfer?.completing === true) return this.#answerRefused(id, "busy");
    // A transfer that was not finished is abandoned by the next one
    this.#drop();
    this.#refusedId = undefined;
    const session = this.#deps.host.get(sessionId);
    if (session === undefined) {
      // A session another page closed is gone, not foreign; an identifier never issued closes the connection
      if (!this.#deps.host.wasClosed(sessionId)) return this.#deps.refuse();
      return this.#answerRefused(id, "unavailable");
    }
    // Issue Q-069: only a command-started terminal depends on the agent's declaration; a shell takes a path as any terminal does
    if (session.started !== undefined && session.details?.imageDelivery === undefined) return this.#answerRefused(id, "unavailable");
    if (session.state !== "running") return this.#answerRefused(id, "ended");
    if (!session.bracketedPaste) return this.#answerRefused(id, "no-paste");
    // An empty file cannot be an image
    if (size === 0) return this.#answerRefused(id, "unsupported");
    const reserved = this.#deps.store.reserve(session, size);
    if (!reserved.ok) return this.#answerRefused(id, reserved.reason, reserved.reason === "limit" ? reserved.which : undefined);
    this.#transfer = { id, session, size, reservation: reserved.reservation, buffer: Buffer.allocUnsafe(size), received: 0, nextSeq: 0, completing: false };
    this.#deps.send(encodeReady(id));
  }

  #end(id: number): void {
    const transfer = this.#transfer;
    if (transfer === undefined || transfer.id !== id) return id === this.#refusedId ? undefined : this.#deps.refuse();
    if (transfer.completing) return this.#deps.refuse();
    if (transfer.received !== transfer.size) return this.#refuse(transfer, "invalid");
    transfer.completing = true;
    void this.#complete(transfer).catch(() => this.#finish(transfer, "storage"));
  }

  /** Judges, stores and delivers; the decision is taken again here, because the state may have changed since the transfer began. */
  async #complete(transfer: Transfer): Promise<void> {
    const { store } = this.#deps;
    const bytes = transfer.buffer as Buffer;
    transfer.buffer = undefined;
    const format = sniff(bytes);
    if (format === undefined) return this.#finish(transfer, "unsupported");
    const session = transfer.session;
    if (session.state !== "running") return this.#finish(transfer, "ended");
    if (!session.bracketedPaste) return this.#finish(transfer, "no-paste");
    const file = await store.keep(transfer.reservation, bytes, format);
    if (file === undefined) return this.#finish(transfer, "storage", undefined, false);
    // Between the write of the file and the paste nothing else happens: the state is read once more, and a closed connection pastes nothing
    const outcome = this.#closed ? ({ ok: false, reason: "ended" } as const) : deliver(session, file);
    if (!outcome.ok) {
      store.discard(session, file, bytes.length);
      return this.#finish(transfer, outcome.reason, undefined, false);
    }
    this.#deps.host.activate(session.id, this.#deps.key);
    this.#transfer = undefined;
    if (!this.#closed) this.#deps.send(encodeDelivered(transfer.id));
  }

  /** Ends the transfer with a refusal: its room is given back (unless the store already settled it) and the page is told the class. */
  #finish(transfer: Transfer, reason: ImageRefusal, which?: ImageLimit, release = true): void {
    if (release) this.#deps.store.release(transfer.reservation);
    if (this.#transfer === transfer) this.#transfer = undefined;
    this.#refusedId = transfer.id;
    if (!this.#closed) this.#deps.send(encodeRefused(transfer.id, reason, which));
  }

  #refuse(transfer: Transfer, reason: ImageRefusal): void {
    transfer.buffer = undefined;
    this.#finish(transfer, reason);
  }

  #answerRefused(id: number, reason: ImageRefusal, which?: ImageLimit): void {
    this.#refusedId = id;
    this.#deps.send(encodeRefused(id, reason, which));
  }

  /** Drops what is held, giving the room back. A transfer whose completion is under way is left to finish. */
  #drop(): void {
    const transfer = this.#transfer;
    if (transfer === undefined || transfer.completing) return;
    transfer.buffer = undefined;
    this.#deps.store.release(transfer.reservation);
    this.#transfer = undefined;
  }
}
