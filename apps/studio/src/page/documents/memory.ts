import type { KeptEditor } from "./editor-config.js";

// Story v3.2/002 (plan 3.5; FR-004, FR-006): what a document's view keeps while it is not drawn: behind another title, or while the other presentation is shown. The editor's undo history, selection and
// place, and the place the user reads at. In the page's memory; the text itself is the session's, and an editor whose text is another one's is not used.

/** Where a document was read: the line of the heading at the top, and the exact place, which holds at the same width. */
export interface ReadingPlace {
  readonly line: number;
  readonly top: number;
  readonly width: number;
  /** What the document was asked to show when it was left: another anchor or position asked for since goes first. */
  readonly asked: string;
}

export interface DocumentMemory {
  editor: KeptEditor | undefined;
  place: ReadingPlace | undefined;
}

export class DocumentMemories {
  readonly #held = new Map<string, DocumentMemory>();

  /** The memory of a window's document: another document in the same window has its own. */
  of(key: number, path: string): DocumentMemory {
    const id = `${String(key)}:${path}`;
    let memory = this.#held.get(id);
    if (memory === undefined) {
      memory = { editor: undefined, place: undefined };
      this.#held.set(id, memory);
    }
    return memory;
  }

  /** Only these are open: what others kept is forgotten. */
  keep(open: ReadonlyArray<{ readonly key: number; readonly path: string }>): void {
    const ids = new Set(open.map(({ key, path }) => `${String(key)}:${path}`));
    for (const id of [...this.#held.keys()]) if (!ids.has(id)) this.#held.delete(id);
  }
}
