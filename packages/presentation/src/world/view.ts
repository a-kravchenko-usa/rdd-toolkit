// WHAT THE WORLD READS OF A PROJECT (Story v3/005, Slice 10): the `knowledge` area in the snapshot's form, and the words about how current it is, which are no part of a snapshot.
// A consumer gives a snapshot; Studio's page gives its snapshot and the words of its observation and connection.

export type EntryType = "directory" | "file" | "symbolic" | "other";

export interface Entry {
  readonly name: string;
  readonly type: EntryType;
  readonly size?: number;
  readonly unreadable?: true;
  readonly hidden?: number;
  readonly children?: readonly Entry[];
}

export type Presence = "present" | "absent" | "symbolic" | "not-directory";

export interface Incomplete {
  readonly notRead: readonly string[];
  readonly more: number;
}

export interface AreaView {
  readonly presence: Presence;
  readonly node?: Entry;
  readonly incomplete?: Incomplete;
}

export interface ActivityItem {
  readonly id: number;
  readonly kind: string;
  readonly label: string;
}

/** The state of a project as the composition reads it. */
export interface ObservationView {
  /** The words of the status line (about the project's observation, not the connection). */
  status: string;
  /** Why what is shown may be out of date, or `undefined` when nothing says so. */
  possiblyOutOfDate: string | undefined;
  /** Whether a tree is presented at all: not while scanning, unavailable, or before any state. */
  showTree: boolean;
  areas: ReadonlyArray<{ readonly name: string; readonly view: AreaView }>;
  activity: readonly ActivityItem[];
}

/** The words for an area that cannot be drawn from (the world's caption says them when a city is absent, a link or not a folder). */
export const PRESENCE_WORDS: Readonly<Record<Presence, string>> = {
  present: "",
  absent: "absent",
  symbolic: "not observable: it is a link",
  "not-directory": "not observable: it is not a folder",
};

/** A name as the page draws it: each control and direction-formatting character becomes U+FFFD, so a name cannot reorder, hide or overlap other text (FR-006, BR-7). Ids and paths are never altered. */
export function displayName(name: string): string {
  let out = "";
  for (const char of name) {
    const code = char.codePointAt(0) ?? 0;
    const unsafe =
      code <= 0x1f || (code >= 0x7f && code <= 0x9f) || code === 0x061c || code === 0x200e || code === 0x200f || (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
    out += unsafe ? "�" : char;
  }
  return out;
}
