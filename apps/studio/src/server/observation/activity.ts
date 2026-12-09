// The activity boundary (Story v2/003, FR-024, FR-025, plan §4.6): what is being done right now, as a state of its own.
// It is held only in the instance's memory, is owned by the instance and discarded with it, is delivered to pages as a
// distinct kind of message and has **no reference to the filesystem state**: the state of the project is a function of
// the disk alone, so no activity can add, hide, mark or change an entry or the observation status, and the end of an
// activity changes none (BR-5). **No producer exists in the product**: nothing in this Story calls `begin`; a later Story's
// producers (a command, a terminal, an agent) add records through this same boundary.

/** The most records at once. */
export const MAX_ACTIVITY_RECORDS = 64;
/** The longest label, in characters; a longer one is cut. */
export const MAX_ACTIVITY_LABEL = 200;

export interface ActivityRecord {
  readonly id: number;
  readonly kind: string;
  readonly label: string;
}

export interface ActivityMessage {
  readonly type: "activity";
  readonly items: readonly ActivityRecord[];
}

export interface ActivityHandle {
  readonly id: number;
  /** Ends the activity (once); the complete list is broadcast without it. */
  end(): void;
}

export class ActivityRegistry {
  readonly #records = new Map<number, ActivityRecord>();
  #next = 1;
  #disposed = false;

  constructor(private readonly broadcast: (text: string) => void) {}

  /** The complete current list, as the page receives it. */
  message(): string {
    const message: ActivityMessage = { type: "activity", items: [...this.#records.values()] };
    return JSON.stringify(message);
  }

  /** Begins an activity. Returns `undefined`, recording nothing, when the registry is full or has ended. */
  begin(record: { readonly kind: string; readonly label: string }): ActivityHandle | undefined {
    if (this.#disposed || this.#records.size >= MAX_ACTIVITY_RECORDS) return undefined;
    const id = this.#next++;
    this.#records.set(id, { id, kind: record.kind.slice(0, MAX_ACTIVITY_LABEL), label: record.label.slice(0, MAX_ACTIVITY_LABEL) });
    this.broadcast(this.message());
    return {
      id,
      end: () => {
        if (this.#disposed || !this.#records.delete(id)) return;
        this.broadcast(this.message());
      },
    };
  }

  /** Discards every record, silently: the instance is ending. */
  dispose(): void {
    this.#disposed = true;
    this.#records.clear();
  }
}
