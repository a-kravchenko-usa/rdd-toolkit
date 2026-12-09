import type { HistoryEnvironment } from "./navigation.js";

// Story v2/005: the browser's real address and history, kept apart from `navigation.ts` so that the pure navigation logic can be tested (and used by the
// scenarios) with no DOM types. With `navigation.ts` and `capability-store.ts` it is one of the only modules of the page that touch the address and the history.

export function browserHistory(): HistoryEnvironment {
  const location = globalThis.location;
  const history = globalThis.history;
  const path = (): string => location.pathname + location.search;
  return {
    state: () => history.state as unknown,
    hash: () => location.hash,
    push: (state, hash) => history.pushState(state, "", path() + hash),
    replace: (state, hash) => history.replaceState(state, "", path() + hash),
    onPop: (callback) => {
      globalThis.addEventListener("popstate", callback);
      return () => globalThis.removeEventListener("popstate", callback);
    },
  };
}
