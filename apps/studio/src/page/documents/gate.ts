// Story v2/011, plan revision 6 §0.3 D (FR-033, AC-043): the one way every document window's requests leave the page. The server refuses, AND CLOSES THE CHANNEL, when a connection has
// more than four document requests in flight (`inFlightPerConnection`); one window stays under that by itself, several re-checking their files at once would not. So at most four are
// sent at a time and the rest wait their turn, a save before anything else. Every request is answered once, under its id: that answer frees its place.
// Images (Story v2.4/005, plan §5) have a lane of their own, one in flight for the whole page: the server sends them one at a time, and no document or save waits for one.

/** The server's bound on document requests in flight per connection (server/documents/limits.ts). */
export const IN_FLIGHT = 4;

export interface Outlet {
  readonly send: (text: string) => boolean;
  readonly sendBinary: (data: Uint8Array) => boolean;
}

type Waiting = { readonly id: number; readonly save: boolean; readonly go: () => boolean };

export class RequestGate {
  readonly #flying = new Set<number>();
  #waiting: Waiting[] = [];
  #imageFlying: number | undefined;
  #imagesWaiting: Waiting[] = [];

  constructor(private readonly outlet: Outlet) {}

  /** Sends now when there is a place, else keeps it for later. `false` only when it was to go now and the channel would not take it. */
  send(text: string, id: number): boolean {
    return this.#offer({ id, save: false, go: () => this.outlet.send(text) });
  }

  sendBinary(data: Uint8Array, id: number): boolean {
    return this.#offer({ id, save: true, go: () => this.outlet.sendBinary(data) });
  }

  /** An image request: outside the document places, one at a time. */
  sendImage(text: string, id: number): boolean {
    const request: Waiting = { id, save: false, go: () => this.outlet.send(text) };
    if (this.#imageFlying !== undefined) {
      this.#imagesWaiting.push(request);
      return true;
    }
    return this.#goImage(request);
  }

  /** An image that is no longer wanted: one that still waits is never sent; one in flight is answered as usual. */
  dropImage(id: number): void {
    this.#imagesWaiting = this.#imagesWaiting.filter((request) => request.id !== id);
  }

  /** The server answered this request: its place is free. */
  answered(id: number): void {
    if (id === this.#imageFlying) {
      this.#imageFlying = undefined;
      const next = this.#imagesWaiting.shift();
      if (next !== undefined && !this.#goImage(next)) this.reset();
      return;
    }
    if (!this.#flying.delete(id)) return;
    while (this.#flying.size < IN_FLIGHT) {
      const next = this.#waiting.shift();
      if (next === undefined) return;
      // a channel that will not take it is gone: what waits is dropped with it, as a request sent on it and never answered is
      if (!this.#go(next)) return this.reset();
    }
  }

  /** The channel is gone: nothing in flight will be answered, and nothing that waits is sent on another. */
  reset(): void {
    this.#flying.clear();
    this.#waiting = [];
    this.#imageFlying = undefined;
    this.#imagesWaiting = [];
  }

  #goImage(request: Waiting): boolean {
    if (!request.go()) return false;
    this.#imageFlying = request.id;
    return true;
  }

  #offer(request: Waiting): boolean {
    if (this.#flying.size < IN_FLIGHT) return this.#go(request);
    // saves go first, in the order they were made
    const at = request.save ? this.#waiting.findIndex((other) => !other.save) : -1;
    if (at < 0) this.#waiting.push(request);
    else this.#waiting.splice(at, 0, request);
    return true;
  }

  #go(request: Waiting): boolean {
    if (!request.go()) return false;
    this.#flying.add(request.id);
    return true;
  }
}
