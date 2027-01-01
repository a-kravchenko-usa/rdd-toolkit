import type { ReactNode } from "react";
import type { SearchResult } from "../../shared/search.js";
import { QUERY_MAX } from "../../shared/search.js";
import { ResultIcon } from "@rdd-toolkit/presentation/foundation";
import type { SearchController, SearchModel } from "./controller.js";
import { NOT_CONNECTED, SEARCHING, countWords } from "./words.js";

// WHAT IS WRITTEN ON THE SAIL (Story v2/011, FR-025): the search field, the choice to look inside Markdown documents, the count in words, and ruled rows that each say what was found,
// with the matched letters marked and the path it stands at.

export type SearchActions = Pick<SearchController, "type" | "searchContents" | "choose">;

const TAGS: Record<SearchResult["kind"], string> = { folder: "folder", document: "document", text: "text" };

function Marked({ text, match }: { text: string; match: readonly [number, number] }) {
  const [start, end] = match;
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

/** `icon` draws what was found; left out, it is the world's object for it. */
export function SearchForm({ model, actions, icon = (found) => <ResultIcon found={found} /> }: { model: SearchModel; actions: SearchActions; icon?: ((found: SearchResult["kind"]) => ReactNode) | undefined }) {
  const found = model.found;
  const words = !model.live ? NOT_CONNECTED : model.said ?? (model.query.trim() === "" ? "" : model.pending || found === undefined ? SEARCHING : countWords(found.query, found.total, found.results.length, found.partial));
  return (
    <div className="search-form">
      <input type="text" className="search-field" aria-label="Search knowledge" placeholder="Search knowledge/…" maxLength={QUERY_MAX} value={model.query} onChange={(event) => actions.type(event.target.value)} spellCheck={false} autoComplete="off" />
      <label className="search-contents">
        <input type="checkbox" checked={model.contents} onChange={(event) => actions.searchContents(event.target.checked)} /> Also search inside Markdown documents
      </label>
      <div className="search-count" role="status" aria-live="polite">{words}</div>
      <ul className="search-results" aria-label="Results">
        {(model.query.trim() === "" ? [] : (found?.results ?? [])).map((result) => {
          const cut = result.path.lastIndexOf("/");
          const name = result.path.slice(cut + 1);
          return (
            <li key={`${result.kind}:${result.path}`}>
              <button type="button" onClick={() => actions.choose(result)}>
                {icon(result.kind)}
                <span className="search-row">
                  <span className="search-head">
                    <b>{result.kind === "text" ? name : <Marked text={name} match={result.match} />}</b>
                    <small>{TAGS[result.kind]}</small>
                  </span>
                  <span className="search-path">{result.path.slice(0, cut + 1)}</span>
                  {result.line === undefined ? null : (
                    <span className="search-line">
                      <Marked text={result.line} match={result.match} />
                      {(result.lines ?? 1) > 1 ? <small> and {(result.lines ?? 1) - 1} more {result.lines === 2 ? "line" : "lines"}</small> : null}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
