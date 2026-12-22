import { ANCHOR_BYTES_MAX, ANCHOR_DOCUMENTS_MAX, LINK_TARGETS_MAX } from "../../shared/documents.js";
import type { ContentHeader, LinkOutcome, RefusalReason } from "../../shared/documents.js";
import { classifyLink, internalPaths, sectionsWanted } from "./links.js";
import type { ImageInline, ImageView, LinkView } from "@rdd-toolkit/presentation/preview";
import { DocumentImages, IMAGE_WORDS } from "./images.js";
import type { Theme as ImageTheme } from "./images.js";
import { renderDocument } from "./render.js";
import { encodeImage, encodeLinks, encodeTheme } from "./protocol.js";
import type { Theme } from "./theme.js";
import { Navigation } from "./navigation.js";
import type { DocLocation, Mode } from "./navigation.js";
import { decodeDocumentFrame, encodeCheck, encodeOpen, encodeRecreate, encodeSave, parseDocumentReply } from "./protocol.js";
import type { DocumentFrame, DocumentReply } from "./protocol.js";
import { DocumentSession, textOfBytes } from "./session.js";
import type { Ports, SessionView } from "./session.js";

// Story v2/005, plan §2.3 (FR-003, FR-014, FR-019, FR-034, FR-047): the controller of the document workspace. It owns the open document's session, the mode, the
// requests in flight and the history, and it is the only module that sends document messages. A document opens only from an address the page holds (an observed
// entry, a link, history or reload). Leaving a document first saves it; if that is impossible the page STAYS with the status that explains it (FR-019).

export type Phase = "none" | "loading" | "open" | "refused" | "blocked" | "restart" | "stopped";

export interface WorkspaceModel {
  readonly phase: Phase;
  readonly path: string | undefined;
  readonly refusal: RefusalReason | undefined;
  readonly session: SessionView | undefined;
  readonly mode: Mode;
  readonly anchor: string | undefined;
  /** The section named by the address was not found: the document opened at the top and says so. */
  readonly anchorMissing: boolean;
  /** The line or heading to restore when the view is shown (history, mode switch). */
  readonly position: number | undefined;
  /** Why the page stayed on the open document instead of leaving it. */
  readonly stayed: string | undefined;
  /** What activating a broken or blocked link said (FR-033): a fixed sentence; the link never navigates and never creates anything. */
  readonly linkNote: string | undefined;
  /** A question the page waits on before it drops held text (Story v2/011, EC-6): leaving the document, or reading the disk's version in its place. */
  readonly asking: "leave" | "discard" | undefined;
}

/** The recorded lifecycle of the open document's version, or `undefined` when it has none or it cannot be read. */
export type VersionLifecycle = "in-development" | "released" | undefined;

export interface ControllerDeps {
  /** `id` is the request's, under which it will be answered. */
  readonly send: (text: string, id: number) => boolean;
  readonly sendBinary: (data: Uint8Array, id: number) => boolean;
  /** Sends an image request (Story v2.4/005); left out, the Preview is given no image. */
  readonly sendImage?: ((text: string, id: number) => boolean) | undefined;
  /** An image request that is no longer wanted. */
  readonly dropImage?: ((id: number) => void) | undefined;
  /** The next request identifier, where several controllers share a channel; left out, this one counts its own. */
  readonly nextId?: (() => number) | undefined;
  readonly scheduler: { set(callback: () => void, ms: number): unknown; clear(handle: unknown): void };
  readonly now: () => number;
  readonly changed: () => void;
  readonly navigation: Navigation;
  /** Told whether the user's choice of theme was remembered (false: it applies for the session only, and the page says so). */
  readonly themeRemembered?: ((remembered: boolean) => void) | undefined;
}

type Pending =
  | { readonly kind: "open"; readonly location: DocLocation; readonly push: boolean; readonly remark?: string | undefined }
  | { readonly kind: "links"; readonly path: string; readonly targets: readonly string[] }
  | { readonly kind: "probe"; readonly path: string; readonly fragments: readonly string[] }
  | { readonly kind: "image"; readonly path: string }
  | { readonly kind: "theme" }
  | { readonly kind: "load" | "check" | "save" | "recreate"; readonly session: DocumentSession };

const EMPTY: WorkspaceModel = { phase: "none", path: undefined, refusal: undefined, session: undefined, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, asking: undefined };

/** What the page says when it stays on a document because the unsaved text could not be saved (opening another one, or closing the window). */
export const STAY_UNSAVED = "Your unsaved text could not be saved, so this document stays open. Resolve its status first, or copy your text.";

/** The one file at the project's root that the Project README scroll stands for (Story v3/008). */
export const README_PATH = "README.md";

/** The message that asks the existing link check whether the root README.md opens: the one fixed target, made here as every document message is (the holder of the windows only passes it on). */
export const readmeCheck = (id: number): string => encodeLinks(id, README_PATH, [README_PATH]);

export class DocumentController {
  #model: WorkspaceModel = EMPTY;
  #session: DocumentSession | undefined;
  #unsubscribe: (() => void) | undefined;
  #next = 1;
  #navigation: Pick<Navigation, "push" | "replace" | "leave">;
  /** Where a followed link to another document opens. */
  #follow: (location: DocLocation) => void = (location) => void this.open(location, { push: true });
  readonly #pending = new Map<number, Pending>();
  #capabilityLost = false;
  #stopped = false;
  /** Outcome of each distinct internal target of the open document's rendering (keyed by the target's project path), and the sections found missing. */
  #outcomes = new Map<string, LinkOutcome>();
  #missingSections = new Set<string>();
  /** The heading anchors of the open document, with the text they were read from (Q-055). */
  #anchors: { readonly text: string; readonly names: ReadonlySet<string> } | undefined;
  #probeBytes = 0;
  /** The images of the open document (Story v2.4/005). */
  #images = new DocumentImages();
  /** What the Preview last reported, to ask again for what a lost connection took. */
  #imagesShown: { readonly images: readonly ImageInline[]; readonly theme: ImageTheme } | undefined;
  /** What leaving was for, while the page asks about held text. */
  #after: (() => void) | undefined;
  /** What the page last read about the version of the document at a path: the controller acts on a change of it, never on the same reading twice. */
  #known: { path: string; state: VersionLifecycle } | undefined;

  constructor(private readonly deps: ControllerDeps) {
    this.#navigation = deps.navigation;
  }

  #id(): number {
    return this.deps.nextId?.() ?? this.#next++;
  }

  /** This controller's window keeps its document from now on: it writes no history, and a link to another document is followed by `follow` (FR-033). */
  detach(follow: (location: DocLocation) => void): void {
    this.#navigation = { push: () => undefined, replace: () => undefined, leave: () => undefined };
    this.#follow = follow;
  }

  /** Shows a section of the open document, as a link to it does. */
  showAnchor(anchor: string): void {
    this.#set({ anchor, anchorMissing: false, linkNote: undefined });
  }

  get model(): WorkspaceModel {
    return this.#model;
  }

  #set(next: Partial<WorkspaceModel>): void {
    this.#model = { ...this.#model, ...next, session: this.#session?.view() };
    this.deps.changed();
  }

  // ---- the session's ports ------------------------------------------------------------------------------------------------

  #ports(session: () => DocumentSession): Ports {
    const register = (kind: "load" | "check" | "save" | "recreate", sent: (id: number) => boolean): number => {
      const id = this.#id();
      this.#pending.set(id, { kind, session: session() });
      if (!sent(id)) this.#pending.delete(id);
      return id;
    };
    return {
      now: this.deps.now,
      set: (callback, ms) => this.deps.scheduler.set(callback, ms),
      clear: (handle) => this.deps.scheduler.clear(handle),
      save: (path, base, bytes) => register("save", (id) => this.deps.sendBinary(encodeSave(id, path, base, bytes), id)),
      recreate: (path, bytes) => register("recreate", (id) => this.deps.sendBinary(encodeRecreate(id, path, bytes), id)),
      check: (path) => register("check", (id) => this.deps.send(encodeCheck(id, path), id)),
      load: (path) => register("load", (id) => this.deps.send(encodeOpen(id, path), id)),
    };
  }

  // ---- opening (FR-003, FR-019, FR-034) --------------------------------------------------------------------------------------

  /**
   * Opens a document the page holds an address for. First saves the open one; if that cannot be done the page stays where it is and says why. `push` records
   * the view in history (a link, an entry); a restoration from history does not.
   */
  async open(location: DocLocation, options: { readonly push: boolean }): Promise<void> {
    if (this.#capabilityLost) return this.#set({ phase: "restart" });
    const current = this.#session;
    if (current !== undefined && current.path !== location.path && current.mustAsk) return this.#askToLeave(() => void this.open(location, options));
    if (current !== undefined && current.path !== location.path) {
      const free = await current.flush();
      if (!free) {
        // the save just made may be what found the file gone
        if (current.mustAsk) return this.#askToLeave(() => void this.open(location, options));
        return this.#set({ stayed: STAY_UNSAVED });
      }
    }
    this.#discard();
    const id = this.#id();
    this.#pending.set(id, { kind: "open", location, push: options.push });
    this.#model = { ...EMPTY, phase: "loading", path: location.path, mode: location.mode ?? "preview", anchor: location.anchor, position: location.position };
    this.deps.changed();
    if (!this.deps.send(encodeOpen(id, location.path), id)) this.#pending.delete(id);
  }

  #discard(): void {
    this.#unsubscribe?.();
    this.#unsubscribe = undefined;
    this.#session?.dispose();
    this.#session = undefined;
    for (const [id, pending] of this.#pending) {
      if (pending.kind === "open") continue;
      if (pending.kind === "image") this.deps.dropImage?.(id);
      this.#pending.delete(id);
    }
    // opening a document again reads its images as they are then (BR-007)
    this.#images = new DocumentImages();
    this.#imagesShown = undefined;
  }

  /**
   * The close control of the document window (Story v2/007, FR-013): the pending edits are saved first, exactly as when another document is opened. If that cannot be done
   * (a failure, a conflict, Studio stopped) the window stays open and says why; nothing typed is lost. Returns whether the window closed. `close()` stays for the
   * history case it serves (a back or forward step that holds no document).
   */
  async requestClose(): Promise<boolean> {
    const current = this.#session;
    const ask = (): void =>
      this.#askToLeave(() => {
        this.close();
        this.#navigation.leave();
      });
    if (current !== undefined && current.mustAsk) {
      ask();
      return false;
    }
    if (current !== undefined && !(await current.flush())) {
      // the save just made may be what found the file gone
      if (current.mustAsk) ask();
      else this.#set({ stayed: STAY_UNSAVED });
      return false;
    }
    this.close();
    this.#navigation.leave();
    return true;
  }

  close(): void {
    if (this.#session?.mustAsk === true) return this.#askToLeave(() => this.close());
    this.#discard();
    this.#model = EMPTY;
    this.deps.changed();
  }

  // ---- the release of the open document's version (Story v2/011, FR-019) ----------------------------------------------------------

  /** The page's facts about the open document's version. A release stops every write; a document that was read-only for it and holds nothing follows the status back. */
  lifecycle(path: string, state: VersionLifecycle): void {
    if (this.#known?.path === path && this.#known.state === state) return;
    this.#known = { path, state };
    const session = this.#session;
    if (session === undefined || session.path !== path) return;
    if (state === "released") {
      session.released();
      this.#refresh();
    } else if (state === "in-development" && session.view().readOnly === "released-version" && !session.held) this.#reopen();
  }

  /** Reads the open document again from disk, keeping where the user was. */
  #reopen(remark?: string): void {
    const session = this.#session;
    if (session === undefined) return;
    const location: DocLocation = { path: session.path, mode: this.#model.mode, anchor: this.#model.anchor, position: this.#model.position };
    this.#discard();
    const id = this.#id();
    this.#pending.set(id, { kind: "open", location, push: false, ...(remark === undefined ? {} : { remark }) });
    this.#model = { ...EMPTY, phase: "loading", path: location.path, mode: location.mode ?? "preview", anchor: location.anchor, position: location.position };
    this.deps.changed();
    if (!this.deps.send(encodeOpen(id, location.path), id)) this.#pending.delete(id);
  }

  #askToLeave(after: () => void): void {
    this.#after = after;
    this.#set({ asking: "leave" });
  }

  /** The user asks to drop the held text and see the file: it is asked once more. */
  discardText(): void {
    if (this.#session?.held === true) this.#set({ asking: "discard" });
  }

  /** The user's explicit yes to the question being asked: the held text is dropped. */
  confirmAsking(): void {
    const asking = this.#model.asking;
    const after = this.#after;
    this.#after = undefined;
    if (asking === "discard") return this.#reopen();
    if (asking !== "leave" || after === undefined) return;
    this.#discard();
    this.#model = EMPTY;
    after();
  }

  keepText(): void {
    this.#after = undefined;
    this.#set({ asking: undefined });
  }

  // ---- what arrives ------------------------------------------------------------------------------------------------------------

  receiveFrame(data: ArrayBuffer | Uint8Array): void {
    const frame: DocumentFrame | undefined = decodeDocumentFrame(data);
    if (frame === undefined) return;
    if (frame.kind === "content") return this.#content(frame.header.id, frame.header, frame.bytes);
    if (frame.kind === "image") {
      const asked = this.#pending.get(frame.id);
      if (asked === undefined || asked.kind !== "image") return;
      this.#pending.delete(frame.id);
      this.#dropImages(this.#images.arrived(asked.path, frame.format, frame.bytes));
      return this.#set({});
    }
    const pending = this.#pending.get(frame.id);
    this.#pending.delete(frame.id);
    if (pending === undefined || pending.kind !== "save") return;
    const view = pending.session.view();
    pending.session.saveAnswer(frame.id, { kind: "conflict", version: frame.version, text: textOfBytes(frame.bytes, view.header.bom) });
    this.#refresh();
  }

  #content(id: number, header: ContentHeader, bytes: Uint8Array): void {
    const pending = this.#pending.get(id);
    this.#pending.delete(id);
    if (pending === undefined) return;
    if (pending.kind === "probe") return this.#probed(pending, header, bytes);
    if (pending.kind === "load") {
      pending.session.loadAnswer(id, { kind: "content", header, text: textOfBytes(bytes, header.bom) });
      return this.#refresh();
    }
    if (pending.kind !== "open") return;
    // The ports refer to the session they belong to, which does not exist until they do.
    const holder: { session: DocumentSession | undefined } = { session: undefined };
    const session = new DocumentSession(this.#ports(() => holder.session as DocumentSession), { header, text: textOfBytes(bytes, header.bom) });
    holder.session = session;
    this.#session = session;
    // opened under a release the page already read: read-only at once, without reading it a second time
    if (this.#known?.path === header.path && this.#known.state === "released") session.released(false);
    this.#unsubscribe = session.onChange(() => this.#refresh());
    const anchor = pending.location.anchor;
    // Markdown opens in Preview; anything else has only the source form (FR-014, FR-015).
    const mode: Mode = header.language === "markdown" ? (pending.location.mode ?? "preview") : "source";
    this.#model = { ...EMPTY, phase: "open", path: header.path, mode, anchor, position: pending.location.position };
    if (pending.push) this.#navigation.push({ path: header.path, anchor, mode, position: pending.location.position });
    else this.#navigation.replace({ path: header.path, anchor, mode, position: pending.location.position });
    const model = header.language === "markdown" ? renderDocument(textOfBytes(bytes, header.bom)) : undefined;
    const missing = anchor !== undefined && anchor !== "" && model !== undefined && !model.headings.some((heading) => heading.anchor === anchor);
    this.#outcomes = new Map();
    this.#missingSections = new Set();
    if (pending.remark !== undefined) session.remark(pending.remark);
    this.#set({ anchorMissing: missing, ...(missing ? { anchor: undefined } : {}) });
    if (mode === "preview") this.requestLinks();
  }

  receiveReply(message: unknown): void {
    const reply: DocumentReply | undefined = parseDocumentReply(message);
    if (reply === undefined) return;
    const pending = this.#pending.get(reply.id);
    this.#pending.delete(reply.id);
    if (pending === undefined) return;
    if (pending.kind === "open") {
      if (reply.type === "doc-refused") {
        this.#model = { ...EMPTY, phase: "refused", path: pending.location.path, refusal: reply.reason };
        this.#navigation.replace({ path: pending.location.path });
        this.deps.changed();
      }
      return;
    }
    if (pending.kind === "theme") {
      if (reply.type === "settings-result") this.deps.themeRemembered?.(reply.remembered);
      return;
    }
    if (pending.kind === "links") return this.#linked(pending, reply);
    if (pending.kind === "probe") return this.#set({});
    if (pending.kind === "image") {
      if (reply.type !== "doc-image-refused") return;
      this.#images.refused(pending.path, reply.reason);
      return this.#set({});
    }
    const session = pending.session;
    switch (reply.type) {
      case "doc-refused":
        if (pending.kind === "load") session.loadAnswer(reply.id, { kind: "refused", reason: reply.reason });
        else if (pending.kind === "check") session.checkAnswer(reply.id, { kind: "refused", reason: reply.reason });
        break;
      case "doc-version":
        session.checkAnswer(reply.id, { kind: "version", version: reply.version });
        break;
      case "doc-saved":
        session.saveAnswer(reply.id, { kind: "saved", version: reply.version });
        break;
      case "doc-written-unconfirmed":
        session.saveAnswer(reply.id, { kind: "written-unconfirmed", version: reply.version, reason: reply.reason });
        break;
      case "doc-unavailable":
        session.saveAnswer(reply.id, { kind: "unavailable", reason: reply.reason });
        break;
      case "doc-cannot-save":
        session.saveAnswer(reply.id, { kind: "cannot-save", reason: reply.reason });
        break;
      case "doc-read-only":
        session.saveAnswer(reply.id, { kind: "read-only", reason: reply.reason });
        break;
      default:
        break;
    }
    this.#refresh();
  }

  #refresh(): void {
    this.#set({});
    // a release that found nothing to hold: the server's own read-only reading replaces the view
    const reopen = this.#session?.view().reopen;
    if (reopen !== undefined) this.#reopen(reopen === "saved" ? "Your last edits were saved." : undefined);
  }

  // ---- links (FR-032, FR-033, FR-034) ---------------------------------------------------------------------------------------------

  /**
   * Asks the server, in ONE bounded request per rendering, what each internal link leads to; targets beyond the bound stay *not checked* (never shown as working). Section
   * fragments of the same document are checked here; those of up to 16 other documents (and 4 MiB) by reading them with the ordinary open.
   */
  requestLinks(): void {
    const session = this.#session;
    if (session === undefined || session.view().header.language !== "markdown" || this.#capabilityLost) return;
    const path = session.path;
    const model = renderDocument(session.view().text);
    const targets = internalPaths(model.blocks, path).slice(0, LINK_TARGETS_MAX);
    if (targets.length === 0) return this.#set({});
    const id = this.#id();
    this.#pending.set(id, { kind: "links", path, targets });
    if (!this.deps.send(encodeLinks(id, path, targets), id)) this.#pending.delete(id);
  }

  #linked(pending: Extract<Pending, { kind: "links" }>, reply: DocumentReply): void {
    if (this.#session?.path !== pending.path) return;
    if (reply.type !== "doc-link-outcomes") return this.#set({});
    pending.targets.forEach((path, index) => {
      const outcome = reply.outcomes[index];
      if (outcome !== undefined) this.#outcomes.set(path, outcome);
    });
    this.#probeSections(pending.path);
    this.#set({});
  }

  /** Reads the target documents whose sections the links name (at most 16 documents, 4 MiB), to mark a missing section at render time. */
  #probeSections(path: string): void {
    const session = this.#session;
    if (session === undefined) return;
    const wanted = sectionsWanted(renderDocument(session.view().text).blocks, path, this.#outcomes);
    this.#probeBytes = 0;
    for (const [target, fragments] of [...wanted].slice(0, ANCHOR_DOCUMENTS_MAX)) {
      const id = this.#id();
      this.#pending.set(id, { kind: "probe", path: target, fragments: [...fragments] });
      if (!this.deps.send(encodeOpen(id, target), id)) this.#pending.delete(id);
    }
  }

  #probed(pending: Extract<Pending, { kind: "probe" }>, header: ContentHeader, bytes: Uint8Array): void {
    this.#probeBytes += bytes.length;
    if (this.#probeBytes > ANCHOR_BYTES_MAX || header.language !== "markdown") return;
    const anchors = new Set(renderDocument(textOfBytes(bytes, header.bom)).headings.flatMap((heading) => (heading.anchor === undefined ? [] : [heading.anchor])));
    for (const fragment of pending.fragments) if (!anchors.has(fragment)) this.#missingSections.add(`${pending.path}#${fragment}`);
    this.#set({});
  }

  /** The anchors of `text`'s headings, read again only when the text is another: reading them parses the whole document, and `linkView` asks for every link of every drawing. */
  #anchorsOf(text: string): ReadonlySet<string> {
    if (this.#anchors?.text !== text) this.#anchors = { text, names: new Set(renderDocument(text).headings.flatMap((heading) => (heading.anchor === undefined ? [] : [heading.anchor]))) };
    return this.#anchors.names;
  }

  /** How a link is presented (FR-032, FR-033): its outcome is always visible, never silent, and never by color alone. */
  linkView = (target: string): LinkView => {
    const session = this.#session;
    if (session === undefined) return { kind: "unchecked" };
    const anchors = this.#anchorsOf(session.view().text);
    const link = classifyLink(target, { fromPath: session.path, anchors, outcomes: this.#outcomes, missingSections: this.#missingSections });
    if (link.kind === "external") return { kind: "external", href: link.href };
    const note = link.note;
    const open = link.open;
    const scrollTo = link.scrollTo;
    // Activation re-checks: it asks to open the target and never creates anything (EC-5); a broken or blocked link only says its fixed reason.
    const activate = open !== undefined ? () => this.#follow({ path: open.path, anchor: open.anchor }) : scrollTo !== undefined ? () => this.#set({ anchor: scrollTo, anchorMissing: false, linkNote: undefined }) : note !== undefined ? () => this.#set({ linkNote: note }) : undefined;
    return { kind: "internal", state: link.state, label: link.label, activate };
  };

  // ---- images (Story v2.4/005, FR-011, FR-012; BR-006) ----------------------------------------------------------------------------

  /** The Preview shows a text that names these images: each one not yet known is asked for, of a picture only the variant of the theme shown, and nothing else is read. */
  showImages(images: readonly ImageInline[], theme: ImageTheme): void {
    const session = this.#session;
    if (session === undefined || this.#capabilityLost) return;
    this.#imagesShown = { images, theme };
    const { ask, dropped } = this.#images.show(images, session.path, theme);
    this.#dropImages(dropped);
    for (const path of ask) {
      const id = this.#id();
      this.#pending.set(id, { kind: "image", path });
      this.#images.asked(path, id);
      if (!(this.deps.sendImage?.(encodeImage(id, path), id) ?? false)) {
        this.#pending.delete(id);
        this.#images.refused(path, "unavailable");
      }
    }
    if (ask.length > 0 || dropped.length > 0) this.#set({});
  }

  /** Requests that are no longer wanted: one that still waits is never sent, and no answer to one is read. */
  #dropImages(ids: readonly number[]): void {
    for (const id of ids) {
      this.#pending.delete(id);
      this.deps.dropImage?.(id);
    }
  }

  /** The requests in flight will never be answered: what had not arrived is *Not available now* (FR-010). */
  #interruptImages(): void {
    for (const [id, pending] of this.#pending) if (pending.kind === "image") this.#pending.delete(id);
    this.#images.interrupted();
  }

  /** What the Preview draws for one image of the open document. */
  imageView = (image: ImageInline, theme: ImageTheme): ImageView => {
    const session = this.#session;
    return session === undefined ? { state: "refused", reason: IMAGE_WORDS.unavailable } : this.#images.view(image, session.path, theme);
  };

  /** The user's choice of theme: it is applied by the page at once; this tells the server so that it is remembered for the project (the only setting). */
  setTheme(theme: Theme): void {
    const id = this.#id();
    this.#pending.set(id, { kind: "theme" });
    if (!this.deps.send(encodeTheme(id, theme), id)) {
      this.#pending.delete(id);
      this.deps.themeRemembered?.(false);
    }
  }

  // ---- the workspace's actions --------------------------------------------------------------------------------------------------

  setMode(mode: Mode, position?: number): void {
    if (this.#model.phase !== "open") return;
    this.#set({ mode, position: position ?? this.#model.position, linkNote: undefined });
    if (mode === "preview") this.requestLinks();
  }

  edit(text: string): void {
    this.#session?.edit(text);
  }
  saveNow(): void {
    this.#session?.saveNow();
  }
  keepMine(): void {
    this.#session?.keepMine();
  }
  useDisk(): void {
    this.#session?.useDisk();
  }
  clearDiscarded(): void {
    this.#session?.clearDiscarded();
  }
  recreate(): void {
    this.#session?.recreate();
  }
  checkDisk(): void {
    this.#session?.checkDisk();
  }
  setComposing(composing: boolean): void {
    this.#session?.setComposing(composing);
  }
  dismissStay(): void {
    this.#set({ stayed: undefined });
  }

  /** Whether closing or reloading the tab must raise the browser's own confirmation (FR-019). */
  get blocksLeaving(): boolean {
    return this.#session?.blocksLeaving ?? false;
  }

  // ---- the channel and the capability -------------------------------------------------------------------------------------------

  channelOpened(): void {
    this.#stopped = false;
    if (this.#session !== undefined && !this.#capabilityLost) this.#session.checkDisk();
    // the images that had not arrived are asked for again; in Source they are asked for when Preview is shown
    if (this.#model.mode === "preview" && this.#imagesShown !== undefined) this.showImages(this.#imagesShown.images, this.#imagesShown.theme);
  }

  channelClosed(stopped: boolean): void {
    this.#interruptImages();
    this.#set({});
    if (stopped) {
      this.#stopped = true;
      this.#session?.stopped();
      if (this.#model.phase === "loading") this.#model = { ...EMPTY, phase: "stopped" };
      this.#refresh();
    }
  }

  capabilityLost(): void {
    if (this.#capabilityLost) return;
    this.#capabilityLost = true;
    this.#interruptImages();
    this.#session?.capabilityLost();
    if (this.#session === undefined) this.#model = { ...EMPTY, phase: "restart" };
    this.#refresh();
  }

  get stopped(): boolean {
    return this.#stopped;
  }
}

export { Navigation };
