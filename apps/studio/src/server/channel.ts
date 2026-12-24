import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { DEFAULT_DOCUMENT_LIMITS } from "./documents/limits.js";
import type { TerminalConnection, Transport } from "./terminal/connection.js";
import { withoutOptionalAddOns } from "./ws-add-ons.js";

// `ws` must not find optional native add-ons around it, so it is loaded inside `withoutOptionalAddOns` (see ws-add-ons.ts).
const { WebSocketServer } = await withoutOptionalAddOns(() => import("ws"));

// The live channel (FR-025, plan §4.8): one authenticated WebSocket per page. It carries connection state (the server says hello with the
// instance's identity and sends a heartbeat), the project's observation (Story v2/003) and, once the terminal capability has been
// presented, the terminal protocol (Story v2/004): a connection's messages go to its terminal connection, which validates every one and closes
// that connection on any that is not valid. A page that never presents the capability sends nothing; anything else it sends closes the socket.
// `ws` is used only as a server, only here.

export const CLIENT_LIMIT = 16;
/**
 * The largest message a connection may send until it has proved the terminal capability, and the largest terminal message ever (a paste is chunked below
 * this: Story v2/004, PD-10). It is the limit `ws` enforces from the first byte of a connection.
 */
export const MAX_PAYLOAD = 64 * 1024;
/**
 * The largest message an AUTHENTICATED connection may send: a document save frame (Story v2/005, PD-3). It is applied to ONE connection, once it has
 * proved the capability, never to the server as a whole: a client that has only passed the gate (the session cookie) is held to {@link MAX_PAYLOAD}.
 */
export const AUTHENTICATED_MAX_PAYLOAD = DEFAULT_DOCUMENT_LIMITS.authenticatedMessageBytes;
/** Close code of a normal ending of the instance: the page learns that Studio has stopped. */
export const STOPPED_CODE = 4001;
export const HEARTBEAT_MS = 10_000;
/** A client whose unsent data exceeds this receives no further `changes` until it is resynchronized (PD-3). */
export const BACKLOG_HIGH = 1024 * 1024;
/** Once its unsent data has fallen below this, a lagging client receives one fresh complete state. */
export const BACKLOG_LOW = 256 * 1024;

export interface Channel {
  /** Whether another client may connect. */
  hasRoom(): boolean;
  /** Whether any client is connected. */
  hasClients(): boolean;
  /** Completes the handshake of an already authenticated and validated upgrade. */
  accept(request: IncomingMessage, socket: Duplex, head: Buffer): void;
  /** Handshake failures that `ws` itself would answer are answered by `onRefusal` instead. */
  startHeartbeat(): () => void;
  /** Closes every client with the stopped code, and terminates those that do not answer within `graceMs`. */
  close(graceMs: number): Promise<void>;
  /**
   * Sets what a new client receives right after `hello` and before anything else (Story v2/003, FR-014): the handler gets a
   * `send` bound to that client.
   */
  onConnection(handler: (send: (text: string) => void) => void): void;
  /** Sends one message to every open client. */
  broadcast(text: string): void;
  /** Sets what handles a client's messages once the terminals exist (Story v2/004): one terminal connection per client. */
  setTerminals(create: (transport: Transport) => TerminalConnection): void;
}

/**
 * Raises ONE connection's message limit. `ws` fixes the limit for the whole server when the connection is made and offers no public way to change it for
 * one connection, so the receiver's own field is set; if a future `ws` has no such field nothing is raised, and the connection stays at the small limit
 * (fail closed: a larger save is then refused with 1009 instead of weakening the limit for everyone). A test asserts that the raise works with the pinned `ws`.
 *
 * DEPENDENCE ON A PRIVATE API (Story v2/005, gate PA-1 section 6): the field is `Receiver._maxPayload` of `ws` 8.23.1 (`lib/receiver.js`), which `haveLength`
 * (each frame) and `dataMessage` (each message) read on every use, so a change after the upgrade takes effect. `ws` is pinned to that exact version; this is
 * the only code that touches `_receiver` (a guard in `test/boundary.test.ts` asserts it); the regression test in `test/documents-channel.test.ts` fails
 * before anything ships if a `ws` upgrade changes the field; upgrading `ws` means re-reading `receiver.js` and re-running that test.
 */
export function raisePayloadLimit(client: object, limit: number): boolean {
  const receiver = (client as { _receiver?: { _maxPayload?: unknown } })._receiver;
  if (receiver === undefined || receiver === null || typeof receiver._maxPayload !== "number") return false;
  receiver._maxPayload = limit;
  return true;
}

export function createChannel(options: { instance: string; heartbeatMs: number; onRefusal: (socket: Duplex) => void; backlog?: { high: number; low: number }; authenticatedPayload?: number }): Channel {
  const authenticatedPayload = options.authenticatedPayload ?? AUTHENTICATED_MAX_PAYLOAD;
  const high = options.backlog?.high ?? BACKLOG_HIGH;
  const low = options.backlog?.low ?? BACKLOG_LOW;
  // Clients that fell behind: they are sent nothing but a fresh complete state once they have caught up (no queue is kept for them).
  const lagging = new Set<unknown>();
  let connectionHandler: ((send: (text: string) => void) => void) | undefined;
  let terminals: ((transport: Transport) => TerminalConnection) | undefined;
  const server = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD, perMessageDeflate: false, clientTracking: true });
  // `ws` answers a handshake it dislikes with its own text; a listener makes it hand the socket over instead.
  server.on("wsClientError", (_error, socket) => options.onRefusal(socket));
  server.on("connection", (client) => {
    client.on("error", () => client.terminate());
    // Messages belong to the connection's terminal handler; without one (the instance is still starting) any message ends the connection.
    const connection = terminals?.({
      send: (text) => {
        if (client.readyState === client.OPEN) client.send(text);
      },
      sendBinary: (data, sent) => {
        // `ws` calls back once the frame is written out, or with the error that stopped it: either way the sender may go on
        if (client.readyState === client.OPEN) client.send(data, { binary: true }, sent === undefined ? undefined : () => sent());
        else sent?.();
      },
      close: (code, reason) => client.close(code, reason),
      authenticated: () => void raisePayloadLimit(client, authenticatedPayload),
    });
    client.on("message", (data, isBinary) => {
      if (connection === undefined) return client.close(1008, "unexpected message");
      connection.receive(Buffer.isBuffer(data) ? data : Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data), isBinary);
    });
    client.send(JSON.stringify({ type: "hello", instance: options.instance }));
    connectionHandler?.((text) => {
      if (client.readyState === client.OPEN) client.send(text);
    });
    client.on("close", () => {
      lagging.delete(client);
      connection?.closed();
    });
  });
  const resynchronize = (client: { readyState: number; OPEN: number; send(text: string): void }): void => {
    connectionHandler?.((text) => {
      if (client.readyState === client.OPEN) client.send(text);
    });
  };
  return {
    onConnection(handler) {
      connectionHandler = handler;
    },
    setTerminals(create) {
      terminals = create;
    },
    broadcast(text) {
      for (const client of server.clients) {
        if (client.readyState !== client.OPEN) continue;
        const buffered = client.bufferedAmount;
        if (lagging.has(client)) {
          if (buffered >= low) continue;
          lagging.delete(client);
          resynchronize(client);
        } else if (buffered > high) lagging.add(client);
        else client.send(text);
      }
    },
    hasRoom: () => server.clients.size < CLIENT_LIMIT,
    hasClients: () => server.clients.size > 0,
    accept: (request, socket, head) => server.handleUpgrade(request, socket, head, (client) => server.emit("connection", client, request)),
    startHeartbeat() {
      const timer = setInterval(() => {
        for (const client of server.clients) {
          if (client.readyState !== client.OPEN) continue;
          if (lagging.has(client) && client.bufferedAmount < low) {
            lagging.delete(client);
            resynchronize(client);
          }
          client.send(JSON.stringify({ type: "heartbeat" }));
        }
      }, options.heartbeatMs);
      timer.unref();
      return () => clearInterval(timer);
    },
    close(graceMs) {
      return new Promise<void>((resolve) => {
        for (const client of server.clients) client.close(STOPPED_CODE, "stopped");
        const timer = setTimeout(() => {
          for (const client of server.clients) client.terminate();
        }, graceMs);
        const check = setInterval(() => {
          if (server.clients.size === 0) {
            clearTimeout(timer);
            clearInterval(check);
            server.close(() => resolve());
          }
        }, 20);
      });
    },
  };
}
