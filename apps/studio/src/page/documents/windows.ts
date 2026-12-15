// Story v2/011, plan revision 6 §0.3 D (FR-033): the document windows. Each window is one `DocumentController`, which holds one document and all of its rules; this holds the windows: the
// PINNED one, which every chosen document opens in, and the DETACHED ones, each of which keeps the document it was unpinned with until it is closed. Unpinning hands the pinned
// controller, with its live session, to the detached ones and makes a new pinned one: nothing is read again, saved or moved. A document is in at most one window.

import { DocumentController } from "./controller.js";
import type { ControllerDeps, VersionLifecycle, WorkspaceModel } from "./controller.js";
import { RequestGate, type Outlet } from "./gate.js";
import type { DocLocation, Navigation } from "./navigation.js";
import { decodeDocumentFrame, parseDocumentReply } from "./protocol.js";
import type { Theme } from "./theme.js";

export type WindowsDeps = Omit<ControllerDeps, "send" | "sendBinary" | "nextId" | "navigation"> & Outlet & { readonly navigation: Navigation };

export interface DocumentWindow {
  /** The window's identity: it does not change when the window is unpinned. */
  readonly key: number;
  readonly pinned: boolean;
  readonly model: WorkspaceModel;
}

/** The window that last came forward, and how many times any has: the page raises on a new count. */
export interface Front {
  readonly key: number;
  readonly serial: number;
}

interface Entry {
  readonly key: number;
  readonly controller: DocumentController;
}

export class DocumentWindows {
  readonly #gate: RequestGate;
  #pinned: Entry;
  #detached: Entry[] = [];
  #nextKey = 1;
  #nextId = 1;
  #front: Front = { key: 0, serial: 0 };
  #lost = false;

  constructor(private readonly deps: WindowsDeps) {
    this.#gate = new RequestGate({ send: deps.send, sendBinary: deps.sendBinary });
    this.#pinned = this.#entry();
  }

  #entry(): Entry {
    const controller = new DocumentController({
      ...this.deps,
      send: (text, id) => this.#gate.send(text, id),
      sendBinary: (data, id) => this.#gate.sendBinary(data, id),
      nextId: () => this.#nextId++,
      changed: () => this.#changed(),
    });
    return { key: this.#nextKey++, controller };
  }

  /** A window that was closed is gone; the pinned one stays, empty. */
  #changed(): void {
    this.#detached = this.#detached.filter((entry) => entry.controller.model.phase !== "none");
    this.deps.changed();
  }

  get #all(): readonly Entry[] {
    return [...this.#detached, this.#pinned];
  }

  /** The windows there are to draw, in the order they were made. */
  list(): readonly DocumentWindow[] {
    return this.#all
      .filter((entry) => entry.controller.model.phase !== "none")
      .map((entry) => ({ key: entry.key, pinned: entry === this.#pinned, model: entry.controller.model }))
      .sort((a, b) => a.key - b.key);
  }

  get front(): Front {
    return this.#front;
  }

  get pinnedPath(): string | undefined {
    return this.#pinned.controller.model.path;
  }

  /** The window's controller, for what is done in that window; `undefined` once it is closed. */
  of(key: number): DocumentController | undefined {
    return this.#all.find((entry) => entry.key === key)?.controller;
  }

  #raise(key: number): void {
    this.#front = { key, serial: this.#front.serial + 1 };
  }

  /** Opens a document the page holds an address for: in the window it already has, else in the pinned one. */
  async open(location: DocLocation, options: { readonly push: boolean }): Promise<void> {
    const kept = this.#detached.find((entry) => entry.controller.model.path === location.path);
    if (kept !== undefined) {
      this.#raise(kept.key);
      if (location.anchor !== undefined) kept.controller.showAnchor(location.anchor);
      this.deps.changed();
      return;
    }
    this.#raise(this.#pinned.key);
    await this.#pinned.controller.open(location, options);
  }

  /** Takes the pinned window's document into a window of its own, which keeps it; the next one opens in a new pinned window. */
  unpin(): number | undefined {
    const taken = this.#pinned;
    if (taken.controller.model.phase !== "open") return undefined;
    taken.controller.detach((location) => void this.open(location, { push: true }));
    this.#detached.push(taken);
    this.#pinned = this.#entry();
    if (this.#lost) this.#pinned.controller.capabilityLost();
    // the address holds the pinned window's document, and it has none now
    this.deps.navigation.leave();
    this.#raise(taken.key);
    this.deps.changed();
    return taken.key;
  }

  /** The window's close control: its edits are saved first, as always. */
  async requestClose(key: number): Promise<boolean> {
    return (await this.of(key)?.requestClose()) ?? false;
  }

  /** A history entry that holds no document: the pinned window shows none. */
  leaveHistory(): void {
    this.#pinned.controller.close();
  }

  // ---- what arrives, and what every window is told ----------------------------------------------------------------------------

  receiveReply(message: unknown): void {
    const reply = parseDocumentReply(message);
    if (reply !== undefined) this.#gate.answered(reply.id);
    for (const entry of this.#all) entry.controller.receiveReply(message);
  }

  receiveFrame(data: ArrayBuffer | Uint8Array): void {
    const frame = decodeDocumentFrame(data);
    if (frame !== undefined) this.#gate.answered(frame.kind === "content" ? frame.header.id : frame.id);
    for (const entry of this.#all) entry.controller.receiveFrame(data);
  }

  channelOpened(): void {
    for (const entry of this.#all) entry.controller.channelOpened();
  }

  channelClosed(stopped: boolean): void {
    this.#gate.reset();
    for (const entry of this.#all) entry.controller.channelClosed(stopped);
  }

  capabilityLost(): void {
    this.#lost = true;
    this.#gate.reset();
    for (const entry of this.#all) entry.controller.capabilityLost();
  }

  checkDisk(): void {
    for (const entry of this.#all) entry.controller.checkDisk();
  }

  /** What the page reads of each open document's version (FR-019). */
  lifecycle(stateOf: (path: string) => VersionLifecycle): void {
    for (const entry of this.#all) {
      const path = entry.controller.model.path;
      if (path !== undefined) entry.controller.lifecycle(path, stateOf(path));
    }
  }

  setTheme(theme: Theme): void {
    this.#pinned.controller.setTheme(theme);
  }

  /** Whether closing or reloading the tab must ask first: any window with text that is not safely on disk. */
  get blocksLeaving(): boolean {
    return this.#all.some((entry) => entry.controller.blocksLeaving);
  }
}
