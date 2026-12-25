import type { Scheduler } from "../connection";
import { forgetCapability, loadCapability, saveCapability } from "./capability-store";
import type { BrowserEnvironment } from "./capability-store";
import { dismissNotice, showNotice } from "./attach/notice";
import { noticeOf } from "./attach/protocol";
import type { ImageFile } from "./attach/transfer";
import { Transfers } from "./attach/transfer";
import { AckCounter } from "./flow";
import { chunkInput, encodeClient, parseOutputFrame, parseServerMessage, pasteAllowed, terminalNameOf } from "./protocol";
import type { Cause } from "./attach/protocol";
import type { ClientMessage } from "./protocol";
import { RESTART_TEXT, applyServer, cancelConfirm, channelLost, closeConfirmed, closeRequest, initialTerminals, needsRestart, select } from "./terminals";
import type { TerminalsModel } from "./terminals";

// Story v2/004, plan PD-9, PD-12 (FR-005 to FR-013, FR-018, FR-021): the page's terminal controller. Framework-free and emulator-free: it owns the
// model, the capability handshake and, for each open tab, a PANE that connects an emulator port to the channel. The ONLY things the page ever sends
// to a session are the user's keyboard and paste input and the emulator's replies to terminal queries (both arrive as `onData`), and nothing is derived
// from what a program prints.

/** An emulator as the controller sees it; the xterm.js adapter implements it and a test supplies a fake. */
export interface PanePort {
  write(data: Uint8Array | string, done?: () => void): void;
  /** Clears the screen before a snapshot replaces it. */
  reset(): void;
  /** Gives the emulator a width and a height of its own, until the next `fit`. */
  resize(cols: number, rows: number): void;
  /** Fits the emulator to its container; the new size then follows through `onResize`. */
  fit(): void;
  onData(listener: (data: string) => void): void;
  onFocus(listener: () => void): void;
  onResize(listener: (cols: number, rows: number) => void): void;
  /** Called for each key the user types (not for what the emulator answers to a program's query). Optional: an emulator without it never ends a notice by a key. */
  onKey?(listener: () => void): void;
  size(): { cols: number; rows: number };
  focus(): void;
  /** Puts text at the program's prompt as a paste: it reaches the program through `onData`, like anything the user pastes, and adds no line break. */
  paste(text: string): void;
  dispose(): void;
}

export interface ControllerDeps {
  /** Sends one message on the channel; only called while the channel is open. */
  send(text: string): void;
  /** Sends one binary frame (a piece of a dropped image, Story v2.1/011); false when the channel is not open. Absent in a page that cannot send one. */
  sendBinary?(data: Uint8Array): boolean;
  scheduler: Scheduler;
  /** The model or a pane changed: render again. */
  changed(): void;
  instance: string;
  env: BrowserEnvironment;
  /** The claim ticket taken from the address, if the page was opened by a launch. Held in memory only. */
  ticket: string | undefined;
  /** The size to start a new session at when no pane gives one. */
  defaultSize(): { cols: number; rows: number };
}

/** How long size changes are coalesced before one is sent (PD-6). */
export const RESIZE_COALESCE_MS = 100;

interface Pane {
  readonly id: string;
  readonly port: PanePort;
  readonly ack: AckCounter;
  activated: boolean;
  attached: boolean;
  resizeTimer: unknown;
  sent: { cols: number; rows: number } | undefined;
}

export class TerminalController {
  #model: TerminalsModel = initialTerminals();
  #ticket: string | undefined;
  #claiming = false;
  #open = false;
  /** A session to select once the server's list holds it. */
  #wanted: string | undefined;
  readonly #panes = new Map<string, Pane>();
  /** The transfers of dropped images (Story v2.1/011): one at a time over the channel, the drops of any terminal in the order they were made. */
  readonly #transfers: Transfers;
  #imageId = 0;
  #drops: Promise<void> = Promise.resolve();

  constructor(private readonly deps: ControllerDeps) {
    this.#ticket = deps.ticket;
    this.#transfers = new Transfers({
      sendText: (text) => {
        if (!this.#open) return false;
        this.deps.send(text);
        return true;
      },
      sendFrame: (data) => this.#open && this.deps.sendBinary?.(data) === true,
      yieldTurn: () => new Promise<void>((resolve) => void this.deps.scheduler.set(resolve, 0)),
      nextId: () => ++this.#imageId,
    });
  }

  get model(): TerminalsModel {
    return this.#model;
  }

  #set(model: TerminalsModel): void {
    this.#model = model;
    this.deps.changed();
  }

  #send(message: ClientMessage): void {
    if (this.#open) this.deps.send(encodeClient(message));
  }

  // The channel -------------------------------------------------------------------------------------------------------------

  /** The socket opened: the first message is the claim of the launch's ticket or the stored capability, or nothing when the page has neither. */
  channelOpened(): string | undefined {
    this.#open = true;
    this.#transfers.reset();
    if (this.#ticket !== undefined) {
      this.#claiming = true;
      const ticket = this.#ticket;
      this.#ticket = undefined;
      return encodeClient({ type: "claim", ticket });
    }
    if (this.#claiming) {
      // The ticket was used by an earlier connection that ended before the capability arrived: it cannot be redeemed again.
      this.#claiming = false;
      this.#set(needsRestart(this.#model));
      return undefined;
    }
    const capability = loadCapability(this.deps.env, this.deps.instance);
    if (capability === undefined) {
      this.#set(needsRestart(this.#model));
      return undefined;
    }
    return encodeClient({ type: "auth", capability });
  }

  /** The channel is not connected (lost, or ended for good): input is disabled until it is back. */
  channelClosed(stopped: boolean): void {
    this.#open = false;
    this.#transfers.abandon("lost");
    for (const pane of this.#panes.values()) {
      pane.attached = false;
      pane.activated = false;
    }
    if (stopped) forgetCapability(this.deps.env);
    this.#set(channelLost(this.#model));
  }

  /** A text message of the channel that belongs to terminals. */
  receive(value: unknown): void {
    const message = parseServerMessage(value);
    if (message === undefined) return;
    if (message.type === "capability") {
      this.#claiming = false;
      saveCapability(this.deps.env, this.deps.instance, message.value);
      return;
    }
    if (message.type === "image-ready" || message.type === "image-result") {
      this.#transfers.onServer(message);
      return;
    }
    if (message.type === "refused") {
      this.#transfers.abandon("no-capability");
      forgetCapability(this.deps.env);
      this.#claiming = false;
      this.#set(needsRestart(this.#model));
      return;
    }
    if (message.type === "snapshot") {
      const pane = this.#panes.get(message.session);
      if (pane !== undefined) {
        pane.port.reset();
        // The screen was drawn at the program's own width and places its cursor by it: it is replayed at that width and then fitted to this view. Replayed at another, the cursor lands elsewhere.
        pane.port.resize(message.cols, message.rows);
        pane.port.write(message.data, () => pane.port.fit());
        const owed = pane.ack.reset();
        if (owed > 0) this.#send({ type: "ack", session: pane.id, bytes: owed });
        pane.attached = true;
        this.#sendSize(pane);
      }
    }
    this.#set(applyServer(this.#model, message));
    if (message.type === "terminals") {
      if (this.#wanted !== undefined && this.#model.sessions.some((session) => session.id === this.#wanted)) this.select(this.#wanted);
      // A new list on a connection that has not attached yet: every open tab attaches (a reload, a restored channel).
      for (const pane of this.#panes.values()) {
        if (!this.#model.sessions.some((session) => session.id === pane.id)) continue;
        if (!pane.attached) this.#attach(pane);
      }
    }
  }

  /** A binary frame of output. */
  receiveFrame(data: ArrayBuffer | Uint8Array): void {
    const frame = parseOutputFrame(data);
    if (frame === undefined) return;
    const pane = this.#panes.get(frame.session);
    if (pane === undefined) return;
    const length = frame.payload.length;
    // Acknowledged once the emulator has processed it, so that a page that is slow to draw is held back, not flooded.
    pane.port.write(frame.payload, () => {
      for (const bytes of pane.ack.processed(length)) this.#send({ type: "ack", session: pane.id, bytes });
    });
  }

  // The tabs ----------------------------------------------------------------------------------------------------------------

  /** The size a new session starts at: the selected terminal's, or the default. */
  startSize(): { cols: number; rows: number } {
    const selected = this.#model.selected === undefined ? undefined : this.#panes.get(this.#model.selected);
    return selected?.port.size() ?? this.deps.defaultSize();
  }

  newTerminal(): void {
    const size = this.startSize();
    this.#send({ type: "create", cols: size.cols, rows: size.rows });
  }

  /** The user gave a terminal a name: only a name that is not empty or white space, and not too long, is sent. The terminal itself is not touched; the server's list brings the new name back. */
  rename(id: string, text: string): boolean {
    const name = terminalNameOf(text);
    if (name === undefined || !this.#model.sessions.some((session) => session.id === id)) return false;
    this.#send({ type: "label", session: id, name });
    return true;
  }

  /** The user saw that a terminal finished: the server ends its green, for every page (Story v3.1.1/003). */
  seen(session: string, id: number): void {
    if (this.#model.live) this.#send({ type: "activity-seen", session, id });
  }

  select(id: string): void {
    this.#wanted = undefined;
    this.#set(select(this.#model, id));
  }

  /** Selects a session, now or as soon as the list holds it (Story v2/010, FR-019): a terminal the user's own command started. */
  selectWhenListed(id: string): void {
    if (this.#model.sessions.some((session) => session.id === id)) return this.select(id);
    this.#wanted = id;
  }

  /** The user closes a tab: the server says whether the command running in it needs a confirmation. */
  requestClose(id: string): void {
    this.#send(closeRequest(id));
  }

  confirmClose(): void {
    const id = this.#model.confirm;
    if (id === undefined) return;
    this.#send(closeConfirmed(id));
    this.#set(cancelConfirm(this.#model));
  }

  cancelClose(): void {
    this.#set(cancelConfirm(this.#model));
  }

  // Dropped images (Story v2.1/011) -------------------------------------------------------------------------------------------------------

  /**
   * The user dropped files on the terminal `id`: each is sent to the server in turn, which keeps a private copy and pastes its path at the agent's prompt. Only a terminal that the
   * server lists as taking images, and that runs, is given any; what could not be attached is said in one notice, and nothing is said when everything was. The terminal's input has the focus afterwards.
   */
  attachImages(id: string, files: readonly ImageFile[]): Promise<void> {
    const run = async (): Promise<void> => {
      const pane = this.#panes.get(id);
      const session = this.#model.sessions.find((item) => item.id === id);
      if (pane === undefined || session === undefined || session.images !== true || files.length === 0) return;
      // The next drop ends the notice of the last one
      this.#set({ ...this.#model, notices: dismissNotice(this.#model.notices, id) });
      let failures: Cause[];
      if (this.#model.access === "needs-restart") failures = files.map(() => "no-capability" as const);
      else if (!this.#model.live || !this.#open) failures = files.map(() => "lost" as const);
      else if (session.state !== "running") failures = files.map(() => "ended" as const);
      else {
        // The dropping page becomes the one whose input reaches the program, as the page that types does
        this.#activate(pane);
        failures = await this.#transfers.run(id, files);
      }
      const text = noticeOf(failures, files.length);
      if (text !== undefined) this.#set({ ...this.#model, notices: showNotice(this.#model.notices, id, text) });
      if (this.#panes.get(id) === pane) pane.port.focus();
    };
    // One drop after another, whatever terminal it was made on: the channel carries one transfer at a time
    this.#drops = this.#drops.then(run, run);
    return this.#drops;
  }

  /** The user closed a notice, or typed in the terminal: its notice is gone. */
  dismissNotice(id: string): void {
    if (this.#model.notices?.[id] === undefined) return;
    this.#set({ ...this.#model, notices: dismissNotice(this.#model.notices, id) });
  }

  // The panes ---------------------------------------------------------------------------------------------------------------

  registerPane(id: string, port: PanePort): void {
    const pane: Pane = { id, port, ack: new AckCounter(), activated: false, attached: false, resizeTimer: undefined, sent: undefined };
    this.#panes.set(id, pane);
    port.onFocus(() => this.#activate(pane));
    port.onKey?.(() => this.dismissNotice(id));
    port.onData((data) => this.#input(pane, data));
    port.onResize(() => this.#scheduleSize(pane));
    if (this.#open && this.#model.live && this.#model.sessions.some((session) => session.id === id)) this.#attach(pane);
  }

  unregisterPane(id: string): void {
    const pane = this.#panes.get(id);
    if (pane === undefined) return;
    if (pane.resizeTimer !== undefined) this.deps.scheduler.clear(pane.resizeTimer);
    this.#panes.delete(id);
    pane.port.dispose();
  }

  #attach(pane: Pane): void {
    pane.attached = true;
    pane.activated = false;
    this.#send({ type: "attach", session: pane.id });
  }

  #activate(pane: Pane): void {
    if (!this.#model.live || pane.activated) return;
    pane.activated = true;
    this.#send({ type: "activate", session: pane.id });
    // The active page sets the size: a page that has just become active tells the server the size it shows.
    this.#sendSize(pane);
  }

  /** Everything that reaches a session: the user's keys and pastes, and the emulator's answers to terminal queries. */
  #input(pane: Pane, data: string): void {
    if (!this.#model.live || data.length === 0) return;
    const session = this.#model.sessions.find((item) => item.id === pane.id);
    if (session === undefined || session.state === "ended") return;
    if (!pasteAllowed(data)) {
      this.#set({ ...this.#model, status: "That paste is larger than 4 MiB: it was refused and nothing was sent." });
      return;
    }
    this.#activate(pane);
    for (const piece of chunkInput(data)) this.#send({ type: "input", session: pane.id, data: piece });
  }

  #scheduleSize(pane: Pane): void {
    if (pane.resizeTimer !== undefined) this.deps.scheduler.clear(pane.resizeTimer);
    pane.resizeTimer = this.deps.scheduler.set(() => {
      pane.resizeTimer = undefined;
      this.#sendSize(pane);
    }, RESIZE_COALESCE_MS);
  }

  #sendSize(pane: Pane): void {
    if (!this.#model.live) return;
    const size = pane.port.size();
    if (size.cols < 2 || size.rows < 1) return;
    if (pane.sent !== undefined && pane.sent.cols === size.cols && pane.sent.rows === size.rows) return;
    // Only the page that is active sets the size; becoming active is the user's own gesture.
    if (!pane.activated) return;
    pane.sent = size;
    this.#send({ type: "resize", session: pane.id, cols: size.cols, rows: size.rows });
  }

  /** A pane became visible or the window changed: ask the emulator's fit, then the size follows through `onResize`. */
  sizeChanged(id: string): void {
    const pane = this.#panes.get(id);
    if (pane !== undefined) this.#scheduleSize(pane);
  }

  get restartText(): string {
    return RESTART_TEXT;
  }
}
