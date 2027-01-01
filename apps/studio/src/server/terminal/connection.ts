import type { CommandService } from "../commands.js";
import { DOCUMENT_MESSAGE_PREFIX } from "../documents/protocol.js";
import type { DocumentConnection } from "../documents/connection.js";
import type { Documents } from "../documents/index.js";
import { TREE_MESSAGE_PREFIX, TreeConnection } from "../workingTree/connection.js";
import type { WorkingTree } from "../workingTree/service.js";
import { IMAGE_FRAME_KIND, IMAGE_MESSAGE_PREFIX } from "../attachments/protocol.js";
import { ImageConnection } from "../attachments/connection.js";
import type { AttachmentStore } from "../attachments/store.js";
import type { ContextReporting } from "../reporting/index.js";
import { STOP_MESSAGE_PREFIX, StopConnection } from "../launcher/stop.js";
import { LAUNCHER_MESSAGE_PREFIX, LauncherConnection } from "../launcher/connection.js";
import { ICON_UPLOAD_FRAME } from "../../shared/launcher.js";
import type { LauncherService } from "../launcher/service.js";
import type { StopControl } from "../launcher/stop.js";
import { SEARCH_MESSAGE_PREFIX, SearchConnection } from "../search.js";
import type { KnowledgeSearch } from "../search.js";
import { Attachment } from "./attachment.js";
import type { TerminalCapability } from "./capability.js";
import type { TerminalLimits } from "./limits.js";
import { THEME_MESSAGE_PREFIX, parseThemeSet, themeResult } from "../theme/messages.js";
import type { ThemeService } from "../theme/service.js";
import { MODE_MESSAGE_PREFIX, modeResult, parseModeSet } from "../mode/messages.js";
import type { ModeService } from "../mode/service.js";
import { TokenBucket, encode, isInput, parseClientMessage } from "./protocol.js";
import type { ClientMessage, ServerMessage } from "./protocol.js";
import type { CreateOutcome, TerminalRegistry } from "./registry.js";

// Story v2/004, plan PD-4, PD-10 (FR-017, FR-018, BR-10): what one channel connection may do with terminals. A connection that passed
// Story 002's gate can do nothing here until it presents the terminal capability: its FIRST terminal message must be `claim` (the single-use
// ticket of the launch exchange) or `auth` (the capability). Every message is validated; one that is not valid, in the order the protocol allows,
// or over its rate, is answered with the generic `refused` and closes THAT connection (1008) without touching any session. A refusal reveals nothing
// about sessions: no count, label, identifier or state.

/** What a connection needs from its transport (the channel provides it). */
export interface Transport {
  send(text: string): void;
  /** `sent`, when given, is called once the frame has been handed to the system (or cannot be). */
  sendBinary(data: Buffer, sent?: () => void): void;
  close(code: number, reason: string): void;
  /**
   * Called ONCE, when the connection has just proved the capability. The channel then raises that connection's message limit to what the
   * document surface needs; until then a connection is held to the channel's small limit (Story v2/005: the larger limit never precedes authorization).
   */
  authenticated?(): void;
}

/** Terminal messages keep their own small bound, whatever the channel allows an authenticated connection to send for documents (Story v2/005, PD-3). */
export const TERMINAL_MESSAGE_BYTES = 64 * 1024;

export interface ConnectionDeps {
  readonly registry: TerminalRegistry;
  readonly capability: TerminalCapability;
  readonly limits: TerminalLimits;
  readonly transport: Transport;
  readonly now: () => number;
  /** The instance's document surface (Story v2/005); absent in a test that exercises terminals alone. */
  readonly documents?: Documents;
  /** Working Tree Review (Story v2/011). */
  readonly tree?: WorkingTree;
  /** Knowledge Search (Story v2/011). */
  readonly search?: KnowledgeSearch;
  /** Stop Studio from the page (Story v2.2/005); absent in a test that exercises terminals alone. */
  readonly stop?: StopControl;
  /** The project's launcher (Story v2.2/005); absent in a test that exercises terminals alone. */
  readonly launcher?: LauncherService;
  /** The user's choice of theme (Story v3.1/007); absent in a test that exercises terminals alone. */
  readonly theme?: ThemeService | undefined;
  /** The presentation of the instance's next pages (Story v3.2/002); absent in a test that exercises terminals alone. */
  readonly mode?: ModeService | undefined;
  /** The instance's command dispatch (Story v2/010); absent in a test that exercises terminals alone. */
  readonly commands?: CommandService | undefined;
  /** The instance's context reporting (Story v3/006); absent in a test that exercises terminals alone. */
  readonly reporting?: ContextReporting | undefined;
  /** The instance's image attachments (Story v2.1/011); absent in a test that exercises terminals alone. */
  readonly attachments?: AttachmentStore | undefined;
}

export class TerminalConnection {
  /** An opaque identity of this connection (the active page of a session is kept by it). */
  readonly key: object = {};
  #authenticated = false;
  #closed = false;
  #documents: DocumentConnection | undefined;
  #tree: TreeConnection | undefined;
  #search: SearchConnection | undefined;
  #images: ImageConnection | undefined;
  #stop: StopConnection | undefined;
  #launcher: LauncherConnection | undefined;
  #unsubscribe: (() => void) | undefined;
  #unsubscribeCommands: (() => void) | undefined;
  #unsubscribeReporting: (() => void) | undefined;
  #unsubscribeActivity: (() => void) | undefined;
  readonly #attachments = new Map<string, Attachment>();
  readonly #holding = new Set<Attachment>();
  readonly #inputBucket: TokenBucket;
  readonly #otherBucket: TokenBucket;
  /** One request at a time per connection keeps the answers in the order of the requests. */
  #chain: Promise<void> = Promise.resolve();

  constructor(private readonly deps: ConnectionDeps) {
    this.#inputBucket = new TokenBucket(deps.limits.inputBurst, deps.limits.inputPerSecond, deps.now);
    this.#otherBucket = new TokenBucket(deps.limits.otherBurst, deps.limits.otherPerSecond, deps.now);
  }

  get authenticated(): boolean {
    return this.#authenticated;
  }

  #send(message: ServerMessage): void {
    if (!this.#closed) this.deps.transport.send(encode(message));
  }

  /** The generic refusal: the same bytes whatever failed. */
  #refuse(): void {
    if (this.#closed) return;
    this.#send({ type: "refused" });
    this.#closed = true;
    this.#cleanup();
    this.deps.transport.close(1008, "refused");
  }

  #cleanup(): void {
    this.#documents?.close();
    this.#search?.close();
    this.#images?.close();
    this.#stop?.close();
    this.#launcher?.close();
    this.#unsubscribe?.();
    this.#unsubscribe = undefined;
    this.#unsubscribeCommands?.();
    this.#unsubscribeCommands = undefined;
    this.#unsubscribeReporting?.();
    this.#unsubscribeReporting = undefined;
    this.#unsubscribeActivity?.();
    this.#unsubscribeActivity = undefined;
    for (const attachment of this.#attachments.values()) attachment.dispose();
    this.#attachments.clear();
    this.#holding.clear();
    this.deps.registry.release(this.key);
  }

  /**
   * Flow control (PD-6): while an attachment has more than 512 KiB unacknowledged, or the connection more than 2 MiB across all its
   * attachments, the session holds its program back; it is released once the page has caught up.
   */
  #reconcile(): void {
    let total = 0;
    for (const attachment of this.#attachments.values()) total += attachment.unacked;
    const overall = total > this.deps.limits.connectionUnackedBytes;
    for (const attachment of this.#attachments.values()) {
      const hold = attachment.behind(this.#holding.has(attachment)) || (overall && attachment.unacked > 0 && !attachment.lagging);
      attachment.watch(hold);
      if (hold && !this.#holding.has(attachment)) {
        this.#holding.add(attachment);
        attachment.session.holdOutput(attachment.holdReason);
      } else if (!hold && this.#holding.has(attachment)) {
        this.#holding.delete(attachment);
        attachment.session.releaseOutput(attachment.holdReason);
      }
    }
  }

  #attach(id: string): void {
    const session = this.deps.registry.get(id);
    if (session === undefined) {
      if (this.deps.registry.wasClosed(id)) return;
      return this.#refuse();
    }
    // Attaching again gives a fresh screen: the old attachment is replaced.
    this.#attachments.get(id)?.dispose();
    this.#holding.forEach((held) => held.session.id === id && this.#holding.delete(held));
    const attachment = new Attachment(session, { send: (text) => this.deps.transport.send(text), sendBinary: (data) => this.deps.transport.sendBinary(data) }, this.deps.limits, () => this.#reconcile(), `${this.#tag()}:${id}`);
    this.#attachments.set(id, attachment);
    void attachment.start((work) => this.deps.registry.withSnapshotSlot(work));
  }

  #serial = 0;
  #tag(): string {
    this.#serial += 1;
    return `attach-${String(this.#serial)}`;
  }

  /** The transport closed. */
  closed(): void {
    this.#closed = true;
    this.#cleanup();
  }

  /**
   * One message from the page. A binary frame, or a text message of the document surface, belongs to the documents and is accepted ONLY on a connection
   * that has proved the capability (checked in order, after every earlier message, so that a `claim` just before it has taken effect). Every other
   * text message is a terminal message, held to the terminal's own bound.
   */
  receive(data: Buffer, isBinary: boolean): void {
    if (this.#closed) return;
    const start = data.subarray(0, 40).toString("latin1");
    // Story v2/011: the working tree's messages, under the same rule as the documents'
    if (!isBinary && TREE_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#treeMessage(data)).catch(() => this.#refuse());
      return;
    }
    // Story v2.1/011: the image attachments' messages (three text messages and one binary frame kind), under the same rule as the documents'
    if (!isBinary && IMAGE_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#imageText(data)).catch(() => this.#refuse());
      return;
    }
    // Story v2.2/005: a piece of an uploaded launcher icon
    if (isBinary && data[0] === ICON_UPLOAD_FRAME) {
      this.#chain = this.#chain.then(() => this.#launcherFrame(data)).catch(() => this.#refuse());
      return;
    }
    if (isBinary && data[0] === IMAGE_FRAME_KIND) {
      this.#chain = this.#chain.then(() => this.#imageFrame(data)).catch(() => this.#refuse());
      return;
    }
    // Story v2.2/005: the two Stop messages, under the same rule as the documents'
    if (!isBinary && STOP_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#stopMessage(data)).catch(() => this.#refuse());
      return;
    }
    // Story v2.2/005: the launcher's messages, under the same rule
    if (!isBinary && LAUNCHER_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#launcherMessage(data)).catch(() => this.#refuse());
      return;
    }
    // Story v3.1/007: the choice of theme, under the same rule
    if (!isBinary && THEME_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#themeMessage(data)).catch(() => this.#refuse());
      return;
    }
    // Story v3.2/002: the choice of presentation, under the same rule
    if (!isBinary && MODE_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#modeMessage(data)).catch(() => this.#refuse());
      return;
    }
    if (!isBinary && SEARCH_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#searchMessage(data)).catch(() => this.#refuse());
      return;
    }
    if (isBinary || DOCUMENT_MESSAGE_PREFIX.test(start)) {
      this.#chain = this.#chain.then(() => this.#document(data, isBinary)).catch(() => this.#refuse());
      return;
    }
    if (data.length > TERMINAL_MESSAGE_BYTES) return this.#refuse();
    const message = parseClientMessage(data.toString("utf8"), this.deps.limits);
    if (message === undefined) return this.#refuse();
    if (!(isInput(message) ? this.#inputBucket : this.#otherBucket).take()) return this.#refuse();
    // Every message is handled in the order it arrived, one at a time, so that an `activate` takes effect before the input that follows it
    // and every answer keeps the order of its request.
    this.#chain = this.#chain.then(() => this.#handle(message)).catch(() => this.#refuse());
  }

  /** A working-tree message: refused unless this connection is authenticated and the instance has the feature; answered without holding up what follows. */
  #treeMessage(data: Buffer): void {
    if (this.#closed) return;
    const tree = this.deps.tree;
    if (!this.#authenticated || tree === undefined) return this.#refuse();
    this.#tree ??= new TreeConnection(tree, { send: (text) => this.deps.transport.send(text), refuse: () => this.#refuse() });
    this.#tree.receiveText(data.toString("utf8"));
  }

  /** An image attachment message: refused unless this connection is authenticated and the instance has the feature; handed over without waiting for its answer. */
  #imageConnection(): ImageConnection | undefined {
    const { attachments } = this.deps;
    if (this.#closed || !this.#authenticated || attachments === undefined) {
      this.#refuse();
      return undefined;
    }
    this.#images ??= new ImageConnection({
      store: attachments,
      host: this.deps.registry,
      key: this.key,
      now: this.deps.now,
      messageBurst: this.deps.limits.otherBurst,
      messagesPerSecond: this.deps.limits.otherPerSecond,
      send: (text) => {
        if (!this.#closed) this.deps.transport.send(text);
      },
      refuse: () => this.#refuse(),
    });
    return this.#images;
  }

  #imageText(data: Buffer): void {
    if (data.length > TERMINAL_MESSAGE_BYTES) return this.#refuse();
    this.#imageConnection()?.receiveText(data.toString("utf8"));
  }

  #imageFrame(data: Buffer): void {
    this.#imageConnection()?.receiveFrame(data);
  }

  /** A search: refused unless this connection is authenticated and the instance has the feature; answered without holding up what follows. */
  #searchMessage(data: Buffer): void {
    if (this.#closed) return;
    const search = this.deps.search;
    if (!this.#authenticated || search === undefined) return this.#refuse();
    this.#search ??= new SearchConnection(search, { send: (text) => this.deps.transport.send(text), refuse: () => this.#refuse() });
    this.#search.receiveText(data.toString("utf8"));
  }

  /** A Stop message: refused unless this connection is authenticated and the instance has the feature; answered without holding up what follows. */
  #stopMessage(data: Buffer): void {
    if (this.#closed) return;
    const stop = this.deps.stop;
    if (!this.#authenticated || stop === undefined || data.length > TERMINAL_MESSAGE_BYTES || !this.#otherBucket.take()) return this.#refuse();
    this.#stop ??= new StopConnection(stop, { send: (text) => this.deps.transport.send(text), refuse: () => this.#refuse() });
    this.#stop.receiveText(data.toString("utf8"));
  }

  /** A choice of theme: refused unless this connection is authenticated and the instance has the feature, and unless it is exactly a `theme-set`. */
  #themeMessage(data: Buffer): void {
    if (this.#closed) return;
    const { theme } = this.deps;
    if (!this.#authenticated || theme === undefined || data.length > TERMINAL_MESSAGE_BYTES || !this.#otherBucket.take()) return this.#refuse();
    const message = parseThemeSet(data.toString("utf8"));
    if (message === undefined) return this.#refuse();
    this.deps.transport.send(themeResult(message.id, theme.choose(message.theme)));
  }

  /** A choice of presentation: refused unless this connection is authenticated and the instance has the feature, and unless it is exactly a `mode-set`. The answer goes to this page alone. */
  #modeMessage(data: Buffer): void {
    if (this.#closed) return;
    const { mode } = this.deps;
    if (!this.#authenticated || mode === undefined || data.length > TERMINAL_MESSAGE_BYTES || !this.#otherBucket.take()) return this.#refuse();
    const message = parseModeSet(data.toString("utf8"));
    if (message === undefined) return this.#refuse();
    this.deps.transport.send(modeResult(message.id, mode.choose(message.mode)));
  }

  /** The launcher of this connection, made once it has proved the capability. */
  #launcherConnection(): LauncherConnection | undefined {
    const launcher = this.deps.launcher;
    if (launcher === undefined) return undefined;
    this.#launcher ??= new LauncherConnection(launcher, { send: (text) => this.deps.transport.send(text), sendBinary: (data) => this.deps.transport.sendBinary(data), refuse: () => this.#refuse() });
    return this.#launcher;
  }

  /** A launcher message: refused unless this connection is authenticated and the instance has the feature. */
  #launcherMessage(data: Buffer): void {
    if (this.#closed) return;
    if (!this.#authenticated || this.deps.launcher === undefined || data.length > TERMINAL_MESSAGE_BYTES || !this.#otherBucket.take()) return this.#refuse();
    this.#launcherConnection()?.receiveText(data.toString("utf8"));
  }

  /** A piece of an icon: under the same rule; its size is bounded by the upload itself. */
  #launcherFrame(data: Buffer): void {
    if (this.#closed) return;
    if (!this.#authenticated || this.deps.launcher === undefined) return this.#refuse();
    this.#launcherConnection()?.receiveFrame(data);
  }

  /** A document message: refused unless this connection is authenticated and the instance has documents; handed over without waiting for its answer. */
  #document(data: Buffer, isBinary: boolean): void {
    if (this.#closed) return;
    const documents = this.deps.documents;
    if (!this.#authenticated || documents === undefined) return this.#refuse();
    this.#documents ??= documents.forConnection(
      {
        send: (text) => this.deps.transport.send(text),
        sendBinary: (frame, sent) => this.deps.transport.sendBinary(frame, sent),
        refuse: () => this.#refuse(),
      },
      this.deps.now,
    );
    if (isBinary) void this.#documents.receiveBinary(data);
    else void this.#documents.receiveText(data.toString("utf8"));
  }

  async #handle(message: ClientMessage): Promise<void> {
    if (this.#closed) return;
    if (!this.#authenticated) {
      if (message.type === "claim") {
        const value = this.deps.capability.claim(message.ticket);
        if (value === undefined) return this.#refuse();
        this.#authenticated = true;
        this.deps.transport.authenticated?.();
        this.#send({ type: "capability", value });
        return this.#begin();
      }
      if (message.type === "auth") {
        if (!this.deps.capability.verify(message.capability)) return this.#refuse();
        this.#authenticated = true;
        this.deps.transport.authenticated?.();
        return this.#begin();
      }
      return this.#refuse();
    }
    const { registry } = this.deps;
    switch (message.type) {
      case "input":
        return this.#input(message);
      case "claim":
      case "auth":
        return this.#refuse();
      case "attach":
        return this.#attach(message.session);
      case "ack":
        // A late acknowledgment for a session this page is no longer attached to is ignored.
        return this.#attachments.get(message.session)?.ack(message.bytes);
      case "create": {
        const outcome = await registry.create(message.cols, message.rows);
        this.#send(this.#created(outcome));
        if (outcome.outcome === "created") registry.activate(outcome.session.id, this.key);
        return;
      }
      case "close": {
        if (registry.get(message.session) === undefined) {
          // A session another page closed is gone, not foreign; an identifier never issued is refused.
          if (registry.wasClosed(message.session)) return this.#send({ type: "close-result", session: message.session, outcome: "closed" });
          return this.#refuse();
        }
        const result = await registry.close(message.session, message.confirmed);
        if (result.outcome === "unknown-session") return this.#send({ type: "close-result", session: message.session, outcome: "closed" });
        return this.#send({ type: "close-result", session: message.session, outcome: result.outcome });
      }
      case "resize": {
        const session = registry.get(message.session);
        if (session === undefined) return registry.wasClosed(message.session) ? undefined : this.#refuse();
        if (registry.isActive(message.session, this.key)) session.resize(message.cols, message.rows);
        return;
      }
      case "label": {
        if (registry.setLabel(message.session, message.name)) return;
        // a session another page closed is gone, not foreign; an identifier never issued is refused
        return registry.wasClosed(message.session) ? undefined : this.#refuse();
      }
      case "activity-seen":
        // Ends that "finished" for every page; it reaches no program. A session another page closed is gone, not foreign
        if (registry.get(message.session) === undefined) return registry.wasClosed(message.session) ? undefined : this.#refuse();
        return registry.seen(message.session, message.id);
      case "activate":
        if (!registry.activate(message.session, this.key) && !registry.wasClosed(message.session)) return this.#refuse();
        return;
      case "preview": {
        const { commands } = this.deps;
        if (commands === undefined) return this.#refuse();
        // Answered when composed; a newer revision is told apart by its number, so nothing waits behind it.
        void commands.preview(message).then((result) => this.#send(result), () => this.#refuse());
        return;
      }
      case "dispatch": {
        const { commands } = this.deps;
        if (commands === undefined) return this.#refuse();
        // Not awaited: this connection's other messages (the input of its other terminals) must not wait, and the dispatch runs to
        // its end whatever happens to this connection (Story v2/010, T-2). Its answer is sent only while the connection is open.
        void commands.dispatch(message, (result, session) => {
          if (this.#closed) return;
          this.#send(result);
          if (session !== undefined) registry.activate(session, this.key);
        });
        return;
      }
      case "session-name": {
        const { commands } = this.deps;
        if (commands === undefined) return this.#refuse();
        // Not awaited, like a dispatch: the other terminals' input must not wait for an agent's command. Its answer is sent only while the connection is open.
        void commands.nameSession(message, (result) => {
          if (!this.#closed) this.#send(result);
        });
        return;
      }
      default:
        return this.#refuse();
    }
  }

  #created(outcome: CreateOutcome): ServerMessage {
    switch (outcome.outcome) {
      case "created":
        return { type: "create-result", outcome: "created", id: outcome.session.id };
      case "unavailable":
        return { type: "create-result", outcome: "unavailable", reason: outcome.reason };
      case "failed":
        return { type: "create-result", outcome: "failed", reason: outcome.reason };
      default:
        return { type: "create-result", outcome: outcome.outcome };
    }
  }

  #input(message: Extract<ClientMessage, { type: "input" }>): void {
    if (!this.#authenticated) return this.#refuse();
    const { registry } = this.deps;
    const session = registry.get(message.session);
    if (session === undefined) {
      if (registry.wasClosed(message.session)) return this.#send({ type: "input-refused", session: message.session, reason: "ended" });
      return this.#refuse();
    }
    // Only the active page's data reaches the program; another page's is dropped silently by design (PD-9).
    if (!registry.isActive(message.session, this.key)) return;
    const result = session.write(message.data);
    if (!result.ok) this.#send({ type: "input-refused", session: message.session, reason: result.reason });
  }

  /** The list of sessions with the availability of terminals, sent after authentication and on every change. */
  async #begin(): Promise<void> {
    await this.deps.registry.ready;
    if (this.#closed) return;
    const send = (): void => {
      for (const [id, attachment] of this.#attachments) {
        if (this.deps.registry.get(id) !== undefined) continue;
        attachment.dispose();
        this.#attachments.delete(id);
        this.#holding.delete(attachment);
      }
      this.#send(this.#list());
    };
    send();
    this.#unsubscribe = this.deps.registry.subscribe(send);
    // What each terminal shows of its activity follows the list, then each change (Story v3.1.1/003)
    for (const [session, activity] of this.deps.registry.activities()) this.#send({ type: "terminal-activity", session, activity, there: true });
    this.#unsubscribeActivity = this.deps.registry.subscribeActivity((session, activity) => this.#send({ type: "terminal-activity", session, activity: activity ?? null }));
    // the launcher's state, read from the disk now and after every change (Story v2.2/005)
    this.#launcherConnection()?.begin();
    // Each value there is now, once, then each change (Story v3/006)
    const { reporting } = this.deps;
    for (const [session, usage] of reporting?.values() ?? []) this.#send({ type: "context", session, usage });
    this.#unsubscribeReporting = reporting?.subscribe((session, usage) => this.#send({ type: "context", session, usage }));
    // The commands follow the terminals (Story v2/010, plan §4).
    const { commands } = this.deps;
    if (commands === undefined) return;
    const current = commands.message();
    if (current !== undefined) this.#send(current);
    this.#unsubscribeCommands = commands.subscribe((message) => this.#send(message));
  }

  #list(): ServerMessage {
    const { registry } = this.deps;
    const items = registry.list();
    const availability = registry.availability;
    return availability?.available === false ? { type: "terminals", status: "unavailable", reason: availability.reason, items } : { type: "terminals", status: "available", items };
  }
}
