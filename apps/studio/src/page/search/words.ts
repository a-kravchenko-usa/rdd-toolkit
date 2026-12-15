import type { Partial } from "../../shared/search.js";

// What Knowledge Search says (Story v2/011, FR-025, EC-12, EC-17, NFR-2). Pure.

export const PARTIAL_WORDS: Record<Partial, string> = {
  bounds: "The search is partial: it stopped at its limits.",
  "not-current": "The search is partial: what Studio sees of knowledge/ is not current or not complete.",
};

export const NOT_CONNECTED = "Studio is not connected, so nothing can be searched.";
export const SEARCHING = "Searching…";

/** The line above the results. */
export function countWords(query: string, total: number, shown: number, partial: Partial | undefined): string {
  const count = total === 0 ? `Nothing in knowledge/ matches “${query}”.` : total > shown ? `First ${String(shown)} of ${String(total)} results: type more to narrow them.` : `${String(total)} ${total === 1 ? "result" : "results"}`;
  return partial === undefined ? count : `${count} ${PARTIAL_WORDS[partial]}`;
}

export const goneWords = (name: string): string => `${name} is no longer there.`;
export const NEITHER_CITY = "It stands in neither city.";
export const NOT_DRAWN = (name: string): string => `${name} cannot be shown: its city is not drawn now.`;
