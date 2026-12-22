import { TokenBucket } from "../terminal/protocol.js";
import type { DocumentLimits } from "./limits.js";
import { DOCUMENT_MESSAGE_PREFIX, FRAME_KIND, decodeFrame, encodeFrame, encodeReply, parseDocumentRequest, parseSaveFrame } from "./protocol.js";
import type { DocumentReply } from "./protocol.js";
import type { DocumentService, WriteOutcome } from "./service.js";
import type { Settings } from "./settings.js";

// Story v2/005, plan §2.2, §4 (FR-039, FR-042, FR-047): what ONE authenticated channel connection may do with documents. The terminal connection hands a
// message here only after the connection proved the capability (`claim` or `auth`); a document message before that is refused exactly as a terminal
// message is. Every message is validated; one that is not valid, over its rate, or beyond the in-flight bound is answered with the generic `refused`
// and closes THAT connection. A refusal names a class, never a path beyond the one the page sent, a name, a size or anything outside the project.

export interface DocumentTransport {
  send(text: string): void;
  /** `sent`, when given, is called once the frame has been handed to the system (or cannot be). */
  sendBinary(data: Buffer, sent?: () => void): void;
  /** The generic refusal: the same bytes whatever failed; closes the connection. */
  refuse(): void;
}

export interface DocumentConnectionDeps {
  readonly service: DocumentService;
  readonly settings: Settings;
  readonly limits: DocumentLimits;
  readonly transport: DocumentTransport;
  readonly now: () => number;
}

export class DocumentConnection {
  readonly #bucket: TokenBucket;
  /** Saves per document: a burst, then one a second (FR-017). The number of documents one connection may save is bounded. */
  readonly #saveBuckets = new Map<string, TokenBucket>();
  #inFlight = 0;
  #closed = false;
  /** Image requests (Story v2.4/005, plan §3.3): answered one after another; how many are not yet answered. */
  #images: Promise<void> = Promise.resolve();
  #imagesOutstanding = 0;

  constructor(private readonly deps: DocumentConnectionDeps) {
    this.#bucket = new TokenBucket(deps.limits.requestBurst, deps.limits.requestPerSecond, deps.now);
  }

  close(): void {
    this.#closed = true;
  }

  #refuse(): void {
    this.#closed = true;
    this.deps.transport.refuse();
  }

  #reply(reply: DocumentReply): void {
    if (!this.#closed) this.deps.transport.send(encodeReply(reply));
  }

  /** A text message of the document surface. Returns when it has been answered. */
  async receiveText(text: string): Promise<void> {
    if (this.#closed) return;
    if (!DOCUMENT_MESSAGE_PREFIX.test(text)) return this.#refuse();
    const request = parseDocumentRequest(text);
    if (request === undefined) return this.#refuse();
    // images are bounded by their own delivery, one at a time, not by the request rate or the places of document requests
    if (request.type === "doc-image") return this.#image(request.id, request.path);
    if (!this.#bucket.take() || this.#inFlight >= this.deps.limits.inFlightPerConnection) return this.#refuse();
    this.#inFlight++;
    try {
      const { service } = this.deps;
      if (request.type === "settings-theme") {
        const result = await this.deps.settings.set(request.theme);
        if (this.#closed) return;
        return this.#reply(result.remembered ? { type: "settings-result", id: request.id, remembered: true } : { type: "settings-result", id: request.id, remembered: false, reason: result.reason });
      }
      if (request.type === "doc-open") {
        const outcome = await service.open(request.path);
        if (this.#closed) return;
        if (!outcome.ok) return this.#reply({ type: "doc-refused", id: request.id, reason: outcome.reason });
        const path = outcome.header.path;
        this.deps.transport.sendBinary(encodeFrame(FRAME_KIND.content, { id: request.id, ...outcome.header, path }, outcome.bytes));
        return;
      }
      if (request.type === "doc-links") {
        if (typeof request.from !== "string") return this.#refuse();
        const links = await service.links(request.targets);
        if (this.#closed) return;
        if (!links.ok) return this.#reply({ type: "doc-refused", id: request.id, reason: links.reason });
        return this.#reply({ type: "doc-link-outcomes", id: request.id, outcomes: links.outcomes });
      }
      const outcome = await service.check(request.path);
      if (outcome.ok) this.#reply({ type: "doc-version", id: request.id, version: outcome.version });
      else this.#reply({ type: "doc-refused", id: request.id, reason: outcome.reason });
    } catch {
      this.#refuse();
    } finally {
      this.#inFlight--;
    }
  }

  /**
   * One image (Story v2.4/005): read and sent only after the previous one has been handed to the system, so that a slow page never makes the server hold
   * several images. A request beyond the outstanding bound closes the connection.
   */
  #image(id: number, path: unknown): Promise<void> {
    if (this.#imagesOutstanding >= this.deps.limits.imageOutstanding) {
      this.#refuse();
      return Promise.resolve();
    }
    this.#imagesOutstanding++;
    this.#images = this.#images.then(async () => {
      try {
        if (this.#closed) return;
        const outcome = await this.deps.service.image(path);
        if (this.#closed) return;
        if (!outcome.ok) return this.#reply({ type: "doc-image-refused", id, reason: outcome.reason });
        const frame = encodeFrame(FRAME_KIND.image, { id, format: outcome.format, size: outcome.bytes.length }, outcome.bytes);
        await new Promise<void>((sent) => this.deps.transport.sendBinary(frame, sent));
      } catch {
        this.#refuse();
      } finally {
        this.#imagesOutstanding--;
      }
    });
    return this.#images;
  }

  /** A binary frame of the document surface: a save or a recreation. Returns when it has been answered. */
  async receiveBinary(data: Buffer): Promise<void> {
    if (this.#closed) return;
    const frame = decodeFrame(data, this.deps.limits.headerBytes);
    const request = frame === undefined ? undefined : parseSaveFrame(frame);
    if (request === undefined) return this.#refuse();
    if (!this.#bucket.take() || this.#inFlight >= this.deps.limits.inFlightPerConnection) return this.#refuse();
    const key = typeof request.path === "string" ? request.path : "";
    let bucket = this.#saveBuckets.get(key);
    if (bucket === undefined) {
      if (this.#saveBuckets.size >= 256) return this.#refuse();
      bucket = new TokenBucket(this.deps.limits.saveBurst, this.deps.limits.savePerSecond, this.deps.now);
      this.#saveBuckets.set(key, bucket);
    }
    if (!bucket.take()) return this.#refuse();
    this.#inFlight++;
    try {
      const outcome: WriteOutcome = request.kind === "save" ? await this.deps.service.save(request.path, request.base ?? "", request.body) : await this.deps.service.recreate(request.path, request.body);
      this.#answer(request.id, outcome);
    } catch {
      this.#refuse();
    } finally {
      this.#inFlight--;
    }
  }

  #answer(id: number, outcome: WriteOutcome): void {
    if (this.#closed) return;
    switch (outcome.kind) {
      case "saved":
        return this.#reply({ type: "doc-saved", id, version: outcome.version });
      case "written-unconfirmed":
        return this.#reply({ type: "doc-written-unconfirmed", id, version: outcome.version, reason: outcome.reason });
      case "conflict":
        this.deps.transport.sendBinary(encodeFrame(FRAME_KIND.conflict, { id, version: outcome.version }, outcome.bytes));
        return;
      case "unavailable":
        return this.#reply({ type: "doc-unavailable", id, reason: outcome.reason });
      case "cannot-save":
        return this.#reply({ type: "doc-cannot-save", id, reason: outcome.reason });
      case "read-only":
        return this.#reply({ type: "doc-read-only", id, reason: outcome.reason });
    }
  }
}
