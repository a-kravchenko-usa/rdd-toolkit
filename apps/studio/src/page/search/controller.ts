import { QUERY_MAX } from "../../shared/search.js";
import type { Partial, SearchRequest, SearchResult } from "../../shared/search.js";

// THE PAGE'S SIDE OF KNOWLEDGE SEARCH (Story v2/011, FR-024, FR-025; plan section 2.13). The sail's state: what is typed, what was found, and the words to say. A request goes 250 ms
// after the last keystroke; only the answer to the newest one is taken. Nothing is kept once the sail is closed.

export const DEBOUNCE_MS = 250;

export interface Found {
  /** The query these answer. */
  readonly query: string;
  readonly results: readonly SearchResult[];
  readonly total: number;
  readonly partial?: Partial | undefined;
}

export interface SearchModel {
  readonly live: boolean;
  readonly open: boolean;
  readonly query: string;
  readonly contents: boolean;
  /** True from a change of what is asked until its answer. */
  readonly pending: boolean;
  readonly found: Found | undefined;
  /** What the last chosen result said, when the planet could not simply go there. */
  readonly said: string | undefined;
  /** The result last chosen, for the world to go to; the serial tells one choice from the next. */
  readonly chosen: { readonly serial: number; readonly result: SearchResult } | undefined;
}

export const initialSearch: SearchModel = { live: false, open: false, query: "", contents: false, pending: false, found: undefined, said: undefined, chosen: undefined };

export interface SearchScheduler {
  set: (callback: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
}

export class SearchController {
  #model: SearchModel = initialSearch;
  #seq = 0;
  #serial = 0;
  #waiting: unknown;

  constructor(private readonly deps: { readonly send: (text: string) => boolean; readonly scheduler: SearchScheduler; readonly changed: () => void }) {}

  get model(): SearchModel {
    return this.#model;
  }

  #set(patch: Partial_<SearchModel>): void {
    this.#model = { ...this.#model, ...patch };
    this.deps.changed();
  }

  #cancel(): void {
    if (this.#waiting !== undefined) this.deps.scheduler.clear(this.#waiting);
    this.#waiting = undefined;
  }

  #send(): void {
    this.#waiting = undefined;
    const { live, open, query, contents } = this.#model;
    if (!live || !open || query.trim() === "") return;
    const request: SearchRequest = { type: "search", seq: ++this.#seq, query, contents };
    this.deps.send(JSON.stringify(request));
  }

  /** What is asked changed: ask after the pause, and take no answer to what was asked before. */
  #ask(patch: Partial_<SearchModel>): void {
    this.#cancel();
    this.#seq++;
    const next = { ...this.#model, ...patch };
    const blank = next.query.trim() === "";
    this.#set({ ...patch, pending: !blank && next.live, said: undefined, ...(blank ? { found: undefined } : {}) });
    if (!blank) this.#waiting = this.deps.scheduler.set(() => this.#send(), DEBOUNCE_MS);
  }

  setLive(live: boolean): void {
    if (live === this.#model.live) return;
    if (!live) {
      this.#cancel();
      this.#seq++;
      return this.#set({ live, pending: false, found: undefined });
    }
    this.#set({ live });
    if (this.#model.open) this.#ask({});
  }

  open(): void {
    if (!this.#model.open) this.#set({ open: true });
  }

  close(): void {
    this.#cancel();
    this.#seq++;
    this.#set({ open: false, query: "", contents: false, pending: false, found: undefined, said: undefined, chosen: undefined });
  }

  type(query: string): void {
    this.#ask({ query: query.slice(0, QUERY_MAX) });
  }

  searchContents(contents: boolean): void {
    this.#ask({ contents });
  }

  choose(result: SearchResult): void {
    this.#set({ said: undefined, chosen: { serial: ++this.#serial, result } });
  }

  say(words: string): void {
    this.#set({ said: words });
  }

  receive(message: unknown): void {
    if (typeof message !== "object" || message === null) return;
    const reply = message as { type?: unknown; seq?: unknown; results?: unknown; total?: unknown; partial?: Partial };
    if (reply.type !== "search-result" || reply.seq !== this.#seq || !Array.isArray(reply.results) || typeof reply.total !== "number") return;
    this.#set({ pending: false, found: { query: this.#model.query, results: reply.results as SearchResult[], total: reply.total, partial: reply.partial } });
  }
}

type Partial_<T> = { [K in keyof T]?: T[K] };
