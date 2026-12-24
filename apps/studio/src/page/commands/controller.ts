import type { Scheduler } from "../connection";
import { DISPATCH_MESSAGE_BYTES, textProblem } from "@rdd-toolkit/presentation/commands";
import { agentOf, answered, blocker, chooseAgent, chooseDestination, chooseEffort, chooseModel, choosePart, chooseSuperstory, destinationOf, edit, lost, messageBytes, offerParts, openDraft, preselectedAgent, previewed, sameRequest, sending, sentText, stale, startedSentence, textWords, typeModel } from "./composer.js";
import type { ComposerRequest, Draft } from "./composer.js";
import { terminalNameOf } from "../terminal/protocol.js";
import { encodeClient, parseServerMessage } from "./protocol.js";
import type { Commands } from "./protocol.js";

// Story v2/010 (plan §2.5): the page's command controller. Framework-free: it holds what Studio said the commands are, the one draft that may
// be open, and sends the only three messages there are (preview, dispatch and, Story v3/007, rename). A command is sent by `send` alone, once per activation; nothing is retried, resent or
// stored, and everything here lives in page memory only (FR-026).

/** How long after the last change of the text its preview is asked for (PD-4). */
export const PREVIEW_DEBOUNCE_MS = 150;

export interface CommandsModel {
  readonly commands?: Commands | undefined;
  readonly draft?: Draft | undefined;
  /** Counts the drafts opened: a new one is a new sheet. */
  readonly serial: number;
  readonly connected: boolean;
  /** The sentence of the last confirmed start. */
  readonly sentence?: string | undefined;
  /** The terminal this page started and has not shown yet (its sheet is still leaving). */
  readonly held?: string | undefined;
  /** The running terminal this page typed a command into, to be brought forward once its sheet has left. */
  readonly delivered?: string | undefined;
  /** The terminal that was just brought forward after a command typed into it: a new object each time, so that the same terminal comes forward again. */
  readonly raised?: { readonly session: string } | undefined;
  /** The terminals this page started, shown as they arrive: they grow from where the airplane vanished. */
  readonly arrived: ReadonlySet<string>;
  /** Story v3/007: the rename this page asked for and has no answer to yet (one at a time). */
  readonly renaming?: { readonly conversation: string; readonly request: string } | undefined;
  /** What the last rename that changed nothing said, for the conversation it concerned: a class, or that the outcome is not known. */
  readonly renameNote?: { readonly conversation: string; readonly reason: string } | undefined;
}

export interface CommandsDeps {
  /** Sends one message on the channel; false when the channel is not open. */
  send(text: string): boolean;
  scheduler: Scheduler;
  changed(): void;
  /** A terminal this page started is being shown: the page selects it, so that the focus goes into it. */
  arrived(session: string): void;
  /** The size a new session starts at. */
  size(): { cols: number; rows: number };
  /** 32 hexadecimal characters that name one request. */
  id?(): string;
}

const randomId = (): string => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

export class CommandsController {
  #model: CommandsModel = { serial: 0, connected: false, arrived: new Set() };
  #timer: unknown;
  /** The conversation a Send in flight continues, by the label it had. */
  #continuing: string | undefined;
  /** The preview request last sent for the open letter: an answer to any other, of an earlier letter or an earlier agent, is not taken. */
  #asked: string | undefined;

  constructor(private readonly deps: CommandsDeps) {}

  get model(): CommandsModel {
    return this.#model;
  }

  #set(patch: Partial<CommandsModel>): void {
    this.#model = { ...this.#model, ...patch };
    this.deps.changed();
  }

  #draft(draft: Draft | undefined): void {
    if (draft !== this.#model.draft) this.#set({ draft });
  }

  /** The channel can carry commands (connected and holding the terminal capability), or no longer can. */
  setConnected(connected: boolean): void {
    if (connected === this.#model.connected) return;
    const draft = this.#model.draft;
    this.#cancelTimer();
    const renaming = this.#model.renaming;
    // a rename with no answer when the channel is lost: whether it was done is not known, and it is never sent again
    this.#set({
      connected,
      ...(!connected && draft !== undefined ? { draft: lost(draft) } : {}),
      ...(!connected && renaming !== undefined ? { renaming: undefined, renameNote: { conversation: renaming.conversation, reason: "not-known" } } : {}),
    });
    if (connected) this.#askPreview(0);
  }

  receive(value: unknown): void {
    const message = parseServerMessage(value);
    if (message === undefined) return;
    if (message.type === "session-name-result") {
      const renaming = this.#model.renaming;
      if (renaming === undefined || renaming.request !== message.request) return;
      this.#set({ renaming: undefined, renameNote: message.outcome === "refused" ? { conversation: renaming.conversation, reason: message.reason } : undefined });
      return;
    }
    if (message.type === "commands") {
      // The preview is the recorded adapter's: with the first reading, and whenever another adapter (or none) is what would compose it, the
      // open draft's preview is asked again.
      // A letter that has no agent yet takes the preselected one, if there is now one; a letter that has one keeps it, offered or not.
      const current = this.#model.draft;
      const draft = current !== undefined && current.phase === "editing" && current.agent === null ? { ...current, agent: preselectedAgent(message) } : current;
      const composer = (commands: Commands | undefined, of: Draft | undefined): string | undefined =>
        commands === undefined ? undefined : commands.status === "unavailable" ? commands.reason : of === undefined ? "" : (agentOf(of, commands)?.id ?? "none");
      const changed = composer(this.#model.commands, current) !== composer(message, draft);
      this.#set({ commands: message, ...(draft !== undefined && draft.phase === "editing" && (changed || draft !== current) ? { draft: changed ? stale(draft) : draft } : {}) });
      if (changed) this.#askPreview(0);
      return;
    }
    const draft = this.#model.draft;
    if (draft === undefined) return;
    if (message.type === "preview-result") return message.request === this.#asked ? this.#draft(previewed(draft, message)) : undefined;
    const next = answered(draft, message, this.#model.commands);
    if (next === draft) return;
    if (message.outcome === "started") {
      this.#set({ draft: next, held: message.session, sentence: startedSentence(message, this.#model.commands, this.#continuing) });
      return;
    }
    // typed into a terminal that was already there: nothing grows out of the sheet, the terminal comes forward when the sheet has left
    if (message.outcome === "delivered") {
      this.#set({ draft: next, delivered: message.session });
      return;
    }
    this.#draft(next);
    this.#askPreview(0);
  }

  /**
   * Opens the composer. `opened`: a new sheet. `same`: the composer that is out is already this one, and keeps what was typed. `busy`:
   * another composer is out; no second one opens. `parts` are what a New Story in a Superstory can be started for now (Story v3.1/005).
   */
  open(request: ComposerRequest, parts?: readonly string[]): "opened" | "same" | "busy" {
    const current = this.#model.draft;
    if (current !== undefined) return sameRequest(current, request) ? "same" : "busy";
    this.#asked = undefined;
    this.#set({ draft: openDraft(request, this.#model.commands, parts), serial: this.#model.serial + 1, sentence: undefined });
    this.#askPreview(0);
    return "opened";
  }

  /** Gives the draft up; nothing is sent. Not while a Send is in flight. */
  cancel(): boolean {
    const draft = this.#model.draft;
    if (draft === undefined || draft.phase !== "editing") return false;
    this.#cancelTimer();
    this.#draft(undefined);
    return true;
  }

  edit(text: string): void {
    const draft = this.#model.draft;
    if (draft === undefined) return;
    const next = edit(draft, text);
    this.#draft(next);
    if (next !== draft) this.#askPreview(PREVIEW_DEBOUNCE_MS);
  }

  /** Another command, or another beginning of it, with the user's words kept: its preview is asked for at once. */
  #restart(next: Draft): void {
    const before = this.#model.draft;
    this.#draft(next);
    if (next.revision !== before?.revision) this.#askPreview(0);
  }

  /** "Superstory" or "Story" in a version's New Story letter (Story v3.1/005, FR-025). */
  chooseSuperstory(superstory: boolean): void {
    if (this.#model.draft !== undefined) this.#restart(chooseSuperstory(this.#model.draft, superstory));
  }

  /** Which Story a New Story letter of a Superstory starts (FR-024). */
  choosePart(choice: string): void {
    if (this.#model.draft !== undefined) this.#restart(choosePart(this.#model.draft, choice));
  }

  /** The parts that can be started, whenever the records say so anew. */
  offerParts(parts: readonly string[] | undefined): void {
    if (this.#model.draft !== undefined) this.#restart(offerParts(this.#model.draft, parts));
  }

  /** The preview is the chosen agent's: it is asked for again, under a new revision, so that a late answer for the other agent is not taken. */
  chooseAgent(agent: string): void {
    const draft = this.#model.draft;
    if (draft === undefined) return;
    const next = chooseAgent(draft, agent);
    this.#draft(next);
    if (next !== draft) this.#askPreview(0);
  }

  typeModel(modelId: string): void {
    if (this.#model.draft !== undefined) this.#draft(typeModel(this.#model.draft, modelId));
  }

  chooseModel(model: string | null): void {
    if (this.#model.draft !== undefined) this.#draft(chooseModel(this.#model.draft, model));
  }
  chooseEffort(effort: string | null): void {
    if (this.#model.draft !== undefined) this.#draft(chooseEffort(this.#model.draft, effort));
  }
  chooseDestination(destination: Draft["destination"]): void {
    if (this.#model.draft !== undefined) this.#draft(chooseDestination(this.#model.draft, destination));
  }

  /** The one way a command is sent: a deliberate activation of Send, at most one in flight (FR-011). */
  dispatch(): void {
    const draft = this.#model.draft;
    if (draft === undefined || draft.phase !== "editing" || draft.agent === null || blocker(draft, this.#model.commands, this.#model.connected) !== undefined) return;
    const request = (this.deps.id ?? randomId)();
    const commands = this.#model.commands;
    const destination = destinationOf(draft, commands);
    this.#continuing = destination.kind === "continue" && commands?.status === "available" ? commands.conversations.find((item) => item.id === destination.conversation)?.label : undefined;
    const { cols, rows } = this.deps.size();
    if (!this.deps.send(encodeClient({ type: "dispatch", request, agent: draft.agent, command: draft.command, target: draft.target, destination, text: sentText(draft), cols, rows }))) return;
    this.#draft(sending(draft, request));
  }

  /**
   * Story v3/007 (FR-006 to FR-008): asks the server to rename a conversation, as the user typed the name. Only a conversation that has ended, of an agent that declares a rename, with a name that
   * follows the terminal-naming rule, and only one at a time; nothing else is sent. The name is shown when the server says the agent stored it, never before. Returns whether it was sent.
   */
  rename(conversation: string, text: string): boolean {
    const commands = this.#model.commands;
    const name = terminalNameOf(text);
    if (name === undefined || commands?.status !== "available" || !this.#model.connected || this.#model.renaming !== undefined) return false;
    const item = commands.conversations.find((one) => one.id === conversation);
    if (item === undefined || (item.state !== "ended-normally" && item.state !== "ended-forcibly") || commands.agents.find((agent) => agent.id === item.agent)?.canRename !== true) return false;
    const request = (this.deps.id ?? randomId)();
    if (!this.deps.send(encodeClient({ type: "session-name", request, agent: item.agent, conversation, name }))) return false;
    this.#set({ renaming: { conversation, request }, renameNote: undefined });
    return true;
  }

  /** The user went on (began another rename, or looked away): what the last refusal said is no longer shown. */
  clearRenameNote(): void {
    if (this.#model.renameNote !== undefined) this.#set({ renameNote: undefined });
  }

  /** The sheet has left after a confirmed start: the composer is gone and the terminal it started is shown. */
  sent(): void {
    if (this.#model.draft?.phase !== "started") return;
    const delivered = this.#model.delivered;
    if (delivered !== undefined) {
      this.#set({ draft: undefined, delivered: undefined, raised: { session: delivered } });
      this.deps.arrived(delivered);
      return;
    }
    const session = this.#model.held;
    this.#set({ draft: undefined, held: undefined, ...(session === undefined ? {} : { arrived: new Set([...this.#model.arrived, session]) }) });
    if (session !== undefined) this.deps.arrived(session);
  }

  #cancelTimer(): void {
    if (this.#timer !== undefined) this.deps.scheduler.clear(this.#timer);
    this.#timer = undefined;
  }

  #askPreview(after: number): void {
    this.#cancelTimer();
    if (this.#model.draft === undefined) return;
    const ask = (): void => {
      this.#timer = undefined;
      const draft = this.#model.draft;
      // A text over its bound is refused here and never sent, not even to be previewed.
      if (draft === undefined || !this.#model.connected || draft.phase !== "editing" || draft.agent === null || messageTooLong(draft)) return;
      // a New Story in a Superstory has no command to show before it is said which Story
      if (draft.superstory !== undefined && textWords(draft) !== undefined) return;
      const request = (this.deps.id ?? randomId)();
      if (this.deps.send(encodeClient({ type: "preview", request, revision: draft.revision, agent: draft.agent, command: draft.command, text: sentText(draft) }))) this.#asked = request;
    };
    if (after === 0) ask();
    else this.#timer = this.deps.scheduler.set(ask, after);
  }

  dispose(): void {
    this.#cancelTimer();
  }
}

function messageTooLong(draft: Draft): boolean {
  return textProblem(sentText(draft)) === "too-long" || messageBytes(draft) > DISPATCH_MESSAGE_BYTES;
}
