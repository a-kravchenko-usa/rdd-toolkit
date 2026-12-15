// Story v2/011 (plan section 4): what Knowledge Search says across the channel, stated once for the page and the server. Paths are project-relative.

export const QUERY_MAX = 200;
/** At most this many results are returned; all are counted. */
export const RESULTS_MAX = 200;
/** A line that holds a match is cut to this many characters around it. */
export const LINE_MAX = 200;

export type FoundKind = "folder" | "document" | "text";

export interface SearchResult {
  readonly path: string;
  readonly kind: FoundKind;
  /** Where the matched letters stand: in the name (the last segment), or in `line` for words in a document. */
  readonly match: readonly [start: number, end: number];
  /** The first line that holds the words, cut around them. */
  readonly line?: string;
  /** How many lines of the document hold them. */
  readonly lines?: number;
}

/** Why a search may have missed something. */
export type Partial = "bounds" | "not-current";

export interface SearchRequest {
  readonly type: "search";
  readonly seq: number;
  readonly query: string;
  /** True: the words inside Markdown documents are searched too. */
  readonly contents: boolean;
}

export interface SearchReply {
  readonly type: "search-result";
  readonly seq: number;
  readonly results: readonly SearchResult[];
  readonly total: number;
  readonly partial?: Partial;
}
