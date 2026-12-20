// Story v2.1/011 (plan 5.1, 5.2; FR-007, NFR-1): the one notice of a drop for each terminal, and its reduction. Pure: no browser, no timer. The notice says only what failed and why, in
// words, with a sequence number so that a repeated sentence is announced again; it is gone at the next key typed in that terminal, at its close control or at the next drop,
// and never by a timer. Nothing is shown for a drop that succeeded.

export interface Notice {
  readonly seq: number;
  readonly text: string;
}

export type Notices = Readonly<Record<string, Notice>>;

/** The notices after `text` is shown for `id` (a new one replaces the old one of that terminal). */
export function showNotice(notices: Notices | undefined, id: string, text: string): Notices {
  const seq = (notices?.[id]?.seq ?? 0) + 1;
  return { ...notices, [id]: { seq, text } };
}

/** The notices without the one of `id` (the next key, the close control, the next drop). The same object when there is none, and an empty one when there is no notice at all. */
export function dismissNotice(notices: Notices | undefined, id: string): Notices {
  if (notices?.[id] === undefined) return notices ?? {};
  const { [id]: gone, ...rest } = notices;
  void gone;
  return rest;
}

/** The notices of the terminals that are still listed. */
export function pruneNotices(notices: Notices | undefined, listed: readonly string[]): Notices | undefined {
  if (notices === undefined) return undefined;
  const kept = Object.fromEntries(Object.entries(notices).filter(([id]) => listed.includes(id)));
  return Object.keys(kept).length === Object.keys(notices).length ? notices : kept;
}
