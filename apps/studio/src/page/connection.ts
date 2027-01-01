// The page's view of its connection to the instance (FR-025, AC-033, BR-9): a pure state machine with an
// injected socket factory and scheduler, so that it can be tested with no browser and no timers. It never
// shows a state it cannot verify, never reconnects to another address than the factory's, and never reaches
// another instance: a `hello` that names another instance ends it.

export type ConnectionState = "connecting" | "connected" | "disconnected" | "stopped" | "gave-up";

/** The close code with which an instance that ends normally closes every channel. */
export const STOPPED_CODE = 4001;
/** How long the channel may be silent before it is taken for lost (the instance sends a heartbeat every 10 seconds). */
export const SILENCE_MS = 25_000;
/** The pauses before the bounded reconnection attempts. */
export const RETRY_DELAYS_MS: readonly number[] = [1_000, 2_000, 4_000, 8_000, 16_000];

export interface SocketHandlers {
  open(): void;
  message(data: unknown): void;
  close(code: number): void;
  error(): void;
}

export interface ChannelSocket {
  close(): void;
  /** Sends one text message (the terminals' handshake and requests). */
  send(text: string): void;
  /** Sends one binary frame (a document save or recreation, Story v2/005). */
  sendBinary(data: Uint8Array): void;
}

export interface Scheduler {
  set(callback: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export interface ConnectionOptions {
  /** The identity of the instance this page came from; a `hello` that names another ends the connection. */
  instance: string;
  createSocket(handlers: SocketHandlers): ChannelSocket;
  scheduler: Scheduler;
  onChange(state: ConnectionState): void;
  /** Takes every message of the project's observation (`state`, `changes`, `activity`) and the recorded facts (`records`); each also proves the channel is alive. */
  onMessage?(message: unknown): void;
  /**
   * The socket opened: returns the first message to send, if any (Story v2/004: the terminal capability, as `claim` or `auth`). It is sent
   * before anything else, on every connection, so that a reload, a second window and a restored channel all present it the same way.
   */
  onOpen?(): string | undefined;
  /** Takes every message of the terminals' protocol; each also proves the channel is alive. */
  onTerminalMessage?(message: unknown): void;
  /** Takes every message of the command dispatch; each also proves the channel is alive. */
  onCommandMessage?(message: unknown): void;
  /** Working Tree Review's answers (Story v2/011). */
  onTreeMessage?(message: unknown): void;
  /** Knowledge Search's answers (Story v2/011). */
  onSearchMessage?(message: unknown): void;
  /** The answers about stopping Studio (Story v2.2/005). */
  onStopMessage?(message: unknown): void;
  /** The launcher's state and results (Story v2.2/005). */
  onLauncherMessage?(message: unknown): void;
  /** The remembered theme and the answer to a choice (Story v3.1/007). */
  onThemeMessage?(message: unknown): void;
  /** The answer to a choice of presentation (Story v3.2/002). */
  onModeMessage?(message: unknown): void;
  /** A piece of the launcher's icon (binary frame kind 4). */
  onLauncherFrame?(data: ArrayBuffer | Uint8Array): void;
  /** Takes every binary frame of terminal output (kind 1). */
  onBinary?(data: ArrayBuffer | Uint8Array): void;
  /** Takes every text message of the document surface (Story v2/005); each also proves the channel is alive. */
  onDocumentMessage?(message: unknown): void;
  /** Takes every binary frame of the document surface (kinds 2, 3 and 5). */
  onDocumentFrame?(data: ArrayBuffer | Uint8Array): void;
  silenceMs?: number;
  retryDelaysMs?: readonly number[];
}

export interface Connection {
  start(): void;
  /** Ends the connection for good (the page is going away); no state change is reported. */
  stop(): void;
  /** Closes the channel and reconnects through the same bounded attempts, to receive a complete state. */
  resync(): void;
  /** Sends a text message on the open channel; false when there is none. */
  send(text: string): boolean;
  /** Sends a binary frame on the open channel; false when there is none. */
  sendBinary(data: Uint8Array): boolean;
  state(): ConnectionState;
}

/** The messages of the terminals' protocol that the server sends (Story v2/004). */
const TERMINAL_TYPES: ReadonlySet<string> = new Set(["capability", "terminals", "snapshot", "create-result", "close-result", "input-refused", "refused", "image-ready", "image-result", "terminal-activity"]);
/** The messages of the command dispatch that the server sends (Story v2/010). */
const COMMAND_TYPES: ReadonlySet<string> = new Set(["commands", "preview-result", "dispatch-result", "session-name-result"]);

/** The messages of Working Tree Review that the server sends (Story v2/011). */
const TREE_TYPES: ReadonlySet<string> = new Set(["tree-state", "tree-diff-result", "tree-discard-result"]);

/** The answers about stopping Studio (Story v2.2/005). */
const STOP_TYPES: ReadonlySet<string> = new Set(["studio-stop-summary", "studio-stop-accepted"]);

/** The launcher's state and results (Story v2.2/005). */
const LAUNCHER_TYPES: ReadonlySet<string> = new Set(["launcher-state", "launcher-result", "launcher-icon-result", "launcher-icon-data"]);

/** The messages of the document surface that the server sends (Story v2/005). */
const DOCUMENT_TYPES: ReadonlySet<string> = new Set(["doc-refused", "doc-image-refused", "doc-version", "doc-saved", "doc-written-unconfirmed", "doc-unavailable", "doc-cannot-save", "doc-read-only", "doc-link-outcomes"]);

/** The messages of the theme that the server sends (Story v3.1/007). */
const THEME_TYPES: ReadonlySet<string> = new Set(["theme-state", "theme-result"]);

function parse(data: unknown): { type?: unknown; instance?: unknown } | undefined {
  if (typeof data !== "string") return undefined;
  try {
    const value: unknown = JSON.parse(data);
    return typeof value === "object" && value !== null ? (value as { type?: unknown; instance?: unknown }) : undefined;
  } catch {
    return undefined;
  }
}

export function createConnection(options: ConnectionOptions): Connection {
  const silenceMs = options.silenceMs ?? SILENCE_MS;
  const delays = options.retryDelaysMs ?? RETRY_DELAYS_MS;
  let state: ConnectionState = "connecting";
  let socket: ChannelSocket | undefined;
  let generation = 0;
  let attempts = 0;
  let retry: unknown;
  let silence: unknown;
  let final = false;

  const set = (next: ConnectionState): void => {
    if (state === next) return;
    state = next;
    options.onChange(next);
  };
  const clearTimers = (): void => {
    if (retry !== undefined) options.scheduler.clear(retry);
    if (silence !== undefined) options.scheduler.clear(silence);
    retry = undefined;
    silence = undefined;
  };
  const closeSocket = (): void => {
    const current = socket;
    socket = undefined;
    generation++;
    try {
      current?.close();
    } catch {
      // Already closed.
    }
  };
  const finish = (next: "stopped" | "gave-up"): void => {
    final = true;
    clearTimers();
    closeSocket();
    set(next);
  };
  const lost = (): void => {
    clearTimers();
    closeSocket();
    set("disconnected");
    const delay = delays[attempts];
    if (delay === undefined) return finish("gave-up");
    attempts++;
    retry = options.scheduler.set(connect, delay);
  };
  const armSilence = (): void => {
    if (silence !== undefined) options.scheduler.clear(silence);
    silence = options.scheduler.set(() => {
      if (!final) lost();
    }, silenceMs);
  };
  function connect(): void {
    retry = undefined;
    if (final) return;
    const mine = ++generation;
    const live = (): boolean => !final && generation === mine;
    socket = options.createSocket({
      open() {
        if (!live()) return;
        const first = options.onOpen?.();
        if (first !== undefined) socket?.send(first);
      },
      message(data) {
        if (!live()) return;
        if (typeof data !== "string") {
          if (state === "connected" && (data instanceof ArrayBuffer || data instanceof Uint8Array)) {
            armSilence();
            const kind = data instanceof Uint8Array ? data[0] : new Uint8Array(data)[0];
            if (kind === 2 || kind === 3 || kind === 5) options.onDocumentFrame?.(data);
            else if (kind === 4) options.onLauncherFrame?.(data);
            else options.onBinary?.(data);
          }
          return;
        }
        const message = parse(data);
        if (message?.type === "hello") {
          if (message.instance !== options.instance) return finish("stopped");
          attempts = 0;
          set("connected");
          armSilence();
        } else if (message?.type === "heartbeat" && state === "connected") {
          armSilence();
        } else if (state === "connected" && (message?.type === "state" || message?.type === "changes" || message?.type === "activity" || message?.type === "records")) {
          armSilence();
          options.onMessage?.(message);
        } else if (state === "connected" && typeof message?.type === "string" && DOCUMENT_TYPES.has(message.type)) {
          armSilence();
          options.onDocumentMessage?.(message);
        } else if (state === "connected" && typeof message?.type === "string" && TERMINAL_TYPES.has(message.type)) {
          armSilence();
          options.onTerminalMessage?.(message);
        } else if (state === "connected" && typeof message?.type === "string" && COMMAND_TYPES.has(message.type)) {
          armSilence();
          options.onCommandMessage?.(message);
        } else if (state === "connected" && typeof message?.type === "string" && TREE_TYPES.has(message.type)) {
          armSilence();
          options.onTreeMessage?.(message);
        } else if (state === "connected" && typeof message?.type === "string" && STOP_TYPES.has(message.type)) {
          armSilence();
          options.onStopMessage?.(message);
        } else if (state === "connected" && typeof message?.type === "string" && LAUNCHER_TYPES.has(message.type)) {
          armSilence();
          options.onLauncherMessage?.(message);
        } else if (state === "connected" && typeof message?.type === "string" && THEME_TYPES.has(message.type)) {
          armSilence();
          options.onThemeMessage?.(message);
        } else if (state === "connected" && message?.type === "mode-result") {
          armSilence();
          options.onModeMessage?.(message);
        } else if (state === "connected" && message?.type === "search-result") {
          armSilence();
          options.onSearchMessage?.(message);
        }
      },
      close(code) {
        if (!live()) return;
        if (code === STOPPED_CODE) return finish("stopped");
        lost();
      },
      error() {
        if (live()) lost();
      },
    });
  }

  return {
    start() {
      if (!final && socket === undefined && retry === undefined) connect();
    },
    stop() {
      final = true;
      clearTimers();
      closeSocket();
    },
    resync() {
      if (!final && state === "connected") lost();
    },
    send(text) {
      if (state !== "connected" || socket === undefined) return false;
      socket.send(text);
      return true;
    },
    sendBinary(data) {
      if (state !== "connected" || socket === undefined) return false;
      socket.sendBinary(data);
      return true;
    },
    state: () => state,
  };
}
