import crypto from "node:crypto";
import type { CommandId } from "./commands.js";
import type { ConversationItem, ConversationState } from "./commands-protocol.js";
import type { ExitInfo, TerminalSession } from "./terminal/session.js";

// Story v2/010 (FR-013, FR-017; plan §2.3): the CONVERSATION BOOK: the conversations this instance started through its dispatch, and nothing
// else. Its states come from Studio's own facts only (whether its terminal's agent ran, ended by itself, or was ended), never from output.
// It is held in memory, at most `BOOK_LIMIT` entries, and is gone when Studio stops. It never ends, signals or writes to a session.
//
// RESERVING is one synchronous step (the state is checked and set with nothing awaited between), so that of any number of dispatches that
// would continue one conversation, from any connection, exactly one does.

export const BOOK_LIMIT = 64;

interface Ending {
  /** Ended by a signal, or because Studio ended it: its last turn may be incomplete. */
  readonly forced: boolean;
  readonly exit: ExitInfo;
}

export interface Conversation {
  /** What the page calls it: opaque, and not the identity the agent knows. */
  readonly id: string;
  /** The identity the agent knows: never sent to any page. Absent for an agent without continuation (OpenAI Codex), whose conversation is listed only while its terminal runs. */
  readonly identity: string | undefined;
  readonly agent: string;
}

interface Entry extends Conversation {
  label: string;
  /** The terminal that runs or last ran it. */
  session: string;
  command: CommandId;
  ending: Ending | undefined;
  reserved: boolean;
  /** The name given through the name change (Story v3/007), in memory only. */
  name: string | undefined;
  /** A name change of this conversation is under way: it can be neither renamed again nor continued meanwhile. */
  renaming: boolean;
}

export type Reservation = { readonly ok: true; readonly conversation: Conversation } | { readonly ok: false; readonly reason: "conversation-unknown" | "conversation-running" | "conversation-reserved" };

export type Running = { readonly ok: true; readonly conversation: Conversation; readonly session: string } | { readonly ok: false; readonly reason: "conversation-unknown" | "conversation-ended" };

export class ConversationBook {
  readonly #entries = new Map<string, Entry>();

  constructor(private readonly changed: () => void) {}

  /** The list the page is told, in the order the conversations were started. */
  items(agents: readonly string[]): ConversationItem[] {
    return [...this.#entries.values()]
      .filter((entry) => agents.includes(entry.agent) && (entry.identity !== undefined || entry.ending === undefined))
      .map((entry) => {
        const state: ConversationState = entry.reserved ? "reserved" : entry.ending === undefined ? "running" : entry.ending.forced ? "ended-forcibly" : "ended-normally";
        return { id: entry.id, agent: entry.agent, label: entry.label, started: entry.command, state, ...(entry.name === undefined ? {} : { name: entry.name }), ...(entry.ending === undefined ? {} : { exit: entry.ending.exit }) };
      });
  }

  /** A new conversation, in the step that adds its terminal. */
  add(agent: string, identity: string | undefined, command: CommandId, session: TerminalSession): void {
    const entry: Entry = { id: crypto.randomBytes(16).toString("hex"), identity, agent, session: session.id, label: session.label, command, ending: undefined, reserved: false, name: undefined, renaming: false };
    if (this.#entries.size >= BOOK_LIMIT) {
      // The oldest ended one is forgotten first; there are always some, as fewer terminals than the book holds can run at once.
      const oldest = [...this.#entries.values()].find((candidate) => candidate.ending !== undefined && !candidate.reserved && !candidate.renaming);
      if (oldest !== undefined) this.#entries.delete(oldest.id);
    }
    this.#entries.set(entry.id, entry);
    this.#watch(entry, session);
    this.changed();
  }

  /** Reserves an ENDED conversation of `agent` for one continuation. */
  reserve(id: string, agent: string): Reservation {
    const entry = this.#entries.get(id);
    if (entry === undefined || entry.agent !== agent) return { ok: false, reason: "conversation-unknown" };
    if (entry.reserved || entry.renaming) return { ok: false, reason: "conversation-reserved" };
    if (entry.ending === undefined) return { ok: false, reason: "conversation-running" };
    entry.reserved = true;
    this.changed();
    return { ok: true, conversation: entry };
  }

  /** The terminal of a conversation that is running now, for a command typed into it. One that ended since the user chose it is refused, never continued in its place. */
  running(id: string, agent: string): Running {
    const entry = this.#entries.get(id);
    if (entry === undefined || entry.agent !== agent) return { ok: false, reason: "conversation-unknown" };
    if (entry.ending !== undefined || entry.reserved) return { ok: false, reason: "conversation-ended" };
    return { ok: true, conversation: entry, session: entry.session };
  }

  /** Story v3/007: marks an ENDED conversation of `agent` as being renamed, in one synchronous step, so that exactly one name change of it runs and no continuation starts meanwhile. */
  beginRename(id: string, agent: string): Reservation {
    const entry = this.#entries.get(id);
    if (entry === undefined || entry.agent !== agent) return { ok: false, reason: "conversation-unknown" };
    if (entry.reserved || entry.renaming) return { ok: false, reason: "conversation-reserved" };
    if (entry.ending === undefined) return { ok: false, reason: "conversation-running" };
    entry.renaming = true;
    return { ok: true, conversation: entry };
  }

  /** The agent confirmed the name change: the name is shown from now on. */
  renamed(id: string, name: string): void {
    const entry = this.#entries.get(id);
    if (entry === undefined) return;
    entry.name = name;
    entry.renaming = false;
    this.changed();
  }

  /** The name change ended, whatever its outcome. */
  endRename(id: string): void {
    const entry = this.#entries.get(id);
    if (entry !== undefined) entry.renaming = false;
  }

  /** The reserved conversation now runs in `session`, in the step that adds it. */
  continued(id: string, command: CommandId, session: TerminalSession): void {
    const entry = this.#entries.get(id);
    if (entry === undefined) return;
    entry.reserved = false;
    entry.ending = undefined;
    entry.label = session.label;
    entry.session = session.id;
    entry.command = command;
    this.#watch(entry, session);
    this.changed();
  }

  /** A continuation started nothing: the conversation is as it was. */
  unreserve(id: string): void {
    const entry = this.#entries.get(id);
    if (entry?.reserved !== true) return;
    entry.reserved = false;
    this.changed();
  }

  #watch(entry: Entry, session: TerminalSession): void {
    session.onEnded((exit) => {
      entry.ending = { forced: session.endedByStudio || "signal" in exit, exit };
      this.changed();
    });
  }
}
