import type { AreaPresence, IncompleteMarker, ObservedNode, ProjectDocuments } from "@rdd-toolkit/core";
import { LINE_MAX, QUERY_MAX, RESULTS_MAX } from "../shared/search.js";
import type { Partial, SearchReply, SearchRequest, SearchResult } from "../shared/search.js";
import { isProtected } from "./documents/protected.js";
import { analyzeText } from "./documents/text.js";

// KNOWLEDGE SEARCH (Story v2/011, plan section 2.13; FR-025, PD-18), read-only. Names come from what Studio already observes of the observed area, so containment and the protected names
// are the observation's and are checked again here. The words inside Markdown documents are read only when asked, each through Core's contained reader and the document workspace's
// rules: never through a link, never a protected name, never outside the area, only valid text of at most 1 MiB. Nothing is written, kept or indexed: every search reads afresh. A query
// is matched as written, without regard to letter case; it is never a pattern.

export const DOCUMENT_BYTES_MAX = 1024 * 1024;

export interface SearchBounds {
  readonly documents: number;
  readonly bytes: number;
  readonly milliseconds: number;
  readonly results: number;
}

export const SEARCH_BOUNDS: SearchBounds = { documents: 5_000, bytes: 64 * 1024 * 1024, milliseconds: 2_000, results: RESULTS_MAX };

/** What the observation holds now: its areas, and whether it can be relied on. */
export interface Observed {
  readonly current: boolean;
  readonly areas: ReadonlyMap<string, { readonly presence: AreaPresence; readonly node?: ObservedNode; readonly incomplete?: IncompleteMarker }>;
}

export interface SearchHost {
  readonly observed: () => Observed;
  readonly reader: () => ProjectDocuments | undefined;
  readonly now?: () => number;
  readonly bounds?: SearchBounds;
}

/** Where `needle` (already lower-cased) first stands in `text`, as indexes of `text` itself, or `undefined`. */
export function matchOf(text: string, needle: string): [number, number] | undefined {
  const lower = text.toLowerCase();
  // lower-casing keeps the positions except for a few characters; then each position is compared on its own
  if (lower.length === text.length) {
    const at = lower.indexOf(needle);
    return at < 0 ? undefined : [at, at + needle.length];
  }
  for (let at = 0; at < text.length; at++) {
    for (let end = at + 1; end <= Math.min(text.length, at + needle.length); end++) if (text.slice(at, end).toLowerCase() === needle) return [at, end];
  }
  return undefined;
}

const lowSurrogate = (text: string, at: number): boolean => (text.charCodeAt(at) & 0xfc00) === 0xdc00;

/** The line cut to `LINE_MAX` characters around its match, with the match's place in what is left. */
export function cutLine(line: string, [start, end]: [number, number]): { line: string; match: [number, number] } {
  if (line.length <= LINE_MAX) return { line, match: [start, end] };
  let from = Math.max(0, Math.min(start - 60, line.length - LINE_MAX));
  if (lowSurrogate(line, from)) from++;
  let to = Math.min(line.length, from + LINE_MAX);
  if (lowSurrogate(line, to)) to--;
  return { line: line.slice(from, to), match: [start - from, Math.min(end, to) - from] };
}

interface Named {
  readonly path: string;
  readonly name: string;
  readonly directory: boolean;
}

/** Every folder and Markdown document of the observed areas, by project-relative path; never a link, never a protected name. */
function namesOf(observed: Observed): { entries: Named[]; complete: boolean } {
  const entries: Named[] = [];
  let complete = true;
  const visit = (node: ObservedNode, segments: string[]): void => {
    for (const child of node.children ?? []) {
      const path = [...segments, child.name];
      if (isProtected(path)) continue;
      if (child.type === "directory") {
        entries.push({ path: path.join("/"), name: child.name, directory: true });
        if (child.unreadable === true) complete = false;
        visit(child, path);
      } else if (child.type === "file" && /\.md$/i.test(child.name)) entries.push({ path: path.join("/"), name: child.name, directory: false });
    }
  };
  for (const [area, state] of observed.areas) {
    if (state.incomplete !== undefined) complete = false;
    if (state.presence === "present" && state.node !== undefined) visit(state.node, [area]);
  }
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return { entries, complete };
}

export class KnowledgeSearch {
  readonly #host: SearchHost;

  constructor(host: SearchHost) {
    this.#host = host;
  }

  /** The answer to a query, or `undefined` when a newer one replaced it. */
  async search(query: string, contents: boolean, replaced: () => boolean): Promise<Omit<SearchReply, "type" | "seq"> | undefined> {
    const bounds = this.#host.bounds ?? SEARCH_BOUNDS;
    const now = this.#host.now ?? Date.now;
    const started = now();
    const needle = query.toLowerCase();
    const observed = this.#host.observed();
    const { entries, complete } = namesOf(observed);
    let partial: Partial | undefined = observed.current && complete ? undefined : "not-current";
    const results: SearchResult[] = [];
    let total = 0;
    const found = (result: SearchResult): void => {
      total++;
      if (results.length < bounds.results) results.push(result);
    };
    for (const directory of [true, false]) {
      for (const entry of entries) {
        if (entry.directory !== directory) continue;
        const match = matchOf(entry.name, needle);
        if (match !== undefined) found({ path: entry.path, kind: directory ? "folder" : "document", match });
      }
    }
    if (contents) {
      const core = this.#host.reader();
      let documents = 0;
      let bytes = 0;
      for (const entry of entries) {
        if (entry.directory) continue;
        if (core === undefined || documents >= bounds.documents || bytes >= bounds.bytes || now() - started >= bounds.milliseconds) {
          partial = "bounds";
          break;
        }
        // the next reading waits its turn, so that a newer query and everything else are not held up
        await new Promise<void>((resolve) => setImmediate(resolve));
        if (replaced()) return undefined;
        const read = await core.readExact(entry.path, { maxBytes: DOCUMENT_BYTES_MAX });
        documents++;
        if (read.status !== "read") continue;
        bytes += read.bytes.length;
        const analysis = analyzeText(read.bytes);
        if (!analysis.valid) continue;
        const lines = new TextDecoder("utf-8").decode(read.bytes).split(/\r\n|\n|\r/);
        let first: { line: string; match: [number, number] } | undefined;
        let count = 0;
        for (const line of lines) {
          const match = matchOf(line, needle);
          if (match === undefined) continue;
          count++;
          first ??= cutLine(line, match);
        }
        if (first !== undefined) found({ path: entry.path, kind: "text", match: first.match, line: first.line, lines: count });
      }
    }
    return replaced() ? undefined : { results, total, ...(partial === undefined ? {} : { partial }) };
  }
}

export const SEARCH_MESSAGE_PREFIX = /^\{"type":"search"/;
const SEARCH_MESSAGE_BYTES = 4 * 1024;

export function parseSearchRequest(text: string): SearchRequest | undefined {
  if (Buffer.byteLength(text) > SEARCH_MESSAGE_BYTES) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const { type, seq, query, contents } = record;
  if (Object.keys(record).length !== 4 || type !== "search" || typeof seq !== "number" || !Number.isSafeInteger(seq) || seq < 1) return undefined;
  if (typeof query !== "string" || query.length > QUERY_MAX || query.trim() === "" || typeof contents !== "boolean") return undefined;
  return { type, seq, query, contents };
}

/** One page's searches. Accepted only on a connection that proved the terminal capability (its owner checks that); only the newest query is answered. */
export class SearchConnection {
  #newest = 0;
  #closed = false;

  constructor(
    private readonly search: KnowledgeSearch,
    private readonly transport: { send(text: string): void; refuse(): void },
  ) {}

  close(): void {
    this.#closed = true;
  }

  receiveText(text: string): void {
    const request = parseSearchRequest(text);
    if (request === undefined || request.seq <= this.#newest) return this.transport.refuse();
    this.#newest = request.seq;
    const replaced = (): boolean => this.#closed || this.#newest !== request.seq;
    void this.search
      .search(request.query, request.contents, replaced)
      .then((answer) => {
        if (answer !== undefined && !replaced()) this.transport.send(JSON.stringify({ type: "search-result", seq: request.seq, ...answer } satisfies SearchReply));
      })
      // nothing could be read: the page is told it is partial, never that there is nothing
      .catch(() => {
        if (!replaced()) this.transport.send(JSON.stringify({ type: "search-result", seq: request.seq, results: [], total: 0, partial: "not-current" } satisfies SearchReply));
      });
  }
}
