import http from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Duplex } from "node:stream";
import { pathOf } from "./assets.js";
import type { AssetTable } from "./assets.js";
import type { Channel } from "./channel.js";
import { gate } from "./gate.js";
import type { GateDecision, GateRequest } from "./gate.js";
import { REFUSAL_BODY, hardeningHeaders } from "./headers.js";
import { sessionCookie } from "./session.js";
import type { Credentials } from "./session.js";
import { CLAIM_FRAGMENT } from "./terminal/capability.js";
import type { TerminalCapability } from "./terminal/capability.js";

/** The only address Studio ever listens on (FR-005). Nothing derived from input reaches `listen`. */
export const LOOPBACK_HOST = "127.0.0.1";

/** Bounds (NFR-3, plan §4.5). A test may lower them; the shipped command never does. */
export interface Limits {
  maxHeaderSize: number;
  headersTimeout: number;
  requestTimeout: number;
  keepAliveTimeout: number;
  maxConnections: number;
  /** How often Node checks connections for the header and request timeouts (its default of 30 seconds would make them much longer). */
  checkingInterval: number;
}

export const LIMITS: Limits = {
  maxHeaderSize: 8 * 1024,
  headersTimeout: 5_000,
  requestTimeout: 10_000,
  keepAliveTimeout: 5_000,
  maxConnections: 64,
  checkingInterval: 1_000,
};

/** What the server knows about its instance. The port is known once the listener is bound; no request can arrive before. */
export interface InstanceState {
  port: number;
  readonly root: string;
  /** The directory name of the project, as launched. */
  readonly name: string;
  /** A random identifier of this instance, so that a page can tell that the instance behind its address is still the one it came from. */
  readonly id: string;
  readonly credentials: Credentials;
  /** The terminal capability and the claim ticket that delivers it (Story v2/004, PD-4). */
  readonly capability: TerminalCapability;
  /** The choice of theme the first paint is served with (Story v3.1/007, FR-018): `light`, `dark` or `auto`. */
  themeChoice: () => "light" | "dark" | "auto";
  /** The presentation the page is served in (Story v3.2/002, FR-008). */
  pageMode: () => "world" | "workbench";
  readonly assets: AssetTable;
  readonly channel: Channel;
  /**
   * Linux, when Studio asked the opener to open the launch address (Story v2.2/004, L-4): decides whether the credential may be used over this
   * connection. A connection that does not belong to the user running Studio is refused, and the credential is not used up.
   */
  launchPeer?: (request: IncomingMessage) => boolean;
  /** Linux (Story v2.2/005, PD-3): the same check for a key of a re-entry exchange, which is always made through an opened browser. */
  entryPeer?: (request: IncomingMessage) => boolean;
}

const STATUS_TEXT: Readonly<Record<number, string>> = {
  400: "Bad Request",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  408: "Request Timeout",
  413: "Payload Too Large",
  417: "Expectation Failed",
  426: "Upgrade Required",
  431: "Request Header Fields Too Large",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

/** Answers a request with the fixed refusal and nothing else (FR-023). A refusal of a request that carries a body also ends the connection. */
export function refuse(response: ServerResponse, status: number, state: Pick<InstanceState, "port">, options: { close?: boolean; allow?: string } = {}): void {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  const body = Buffer.from(REFUSAL_BODY, "utf8");
  response.writeHead(status, {
    ...hardeningHeaders(state.port),
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": String(body.length),
    ...(options.allow === undefined ? {} : { Allow: options.allow }),
    ...(options.close === true ? { Connection: "close" } : {}),
  });
  response.end(body);
}

/** Answers a raw socket (an upgrade, a CONNECT or a parser error) with the fixed refusal and closes it. */
export function refuseSocket(socket: Duplex, status: number, state: Pick<InstanceState, "port">): void {
  if (!socket.writable || socket.destroyed) {
    socket.destroy();
    return;
  }
  const body = Buffer.from(REFUSAL_BODY, "utf8");
  const head = [
    `HTTP/1.1 ${status} ${STATUS_TEXT[status] ?? "Error"}`,
    ...Object.entries({ ...hardeningHeaders(state.port), "Content-Type": "text/plain; charset=utf-8", "Content-Length": String(body.length), Connection: "close" }).map(([name, value]) => `${name}: ${value}`),
    "",
    "",
  ].join("\r\n");
  socket.end(Buffer.concat([Buffer.from(head, "latin1"), body]));
}

/** The one literal of the page that the server replaces by the remembered choice (asserted at start: the server refuses to start without it). */
export const FIRST_PAINT_TOKEN = 'data-theme-choice="auto"';
/** The literal that says which presentation the page opens in (Story v3.2/002), replaced and asserted in the same way. */
export const MODE_TOKEN = 'data-mode="world"';

const gateInput = (request: IncomingMessage, upgrade: boolean): GateRequest => ({ method: request.method, url: request.url, rawHeaders: request.rawHeaders, upgrade });

function sendJson(response: ServerResponse, state: InstanceState, value: unknown, head: boolean): void {
  const body = Buffer.from(JSON.stringify(value), "utf8");
  response.writeHead(200, { ...hardeningHeaders(state.port), "Content-Type": "application/json; charset=utf-8", "Content-Length": String(body.length) });
  response.end(head ? undefined : body);
}

/** Answers a request that passed the gate (plan §4.5): the routes of this Story and nothing else. Unknown paths are 404, other methods 405. */
function answer(request: IncomingMessage, response: ServerResponse, state: InstanceState, decision: GateDecision): void {
  if (decision.kind === "launch") {
    const entry = state.credentials.isEntryKey(decision.key);
    const peer = entry ? state.entryPeer : state.launchPeer;
    if (peer !== undefined && !peer(request)) return refuse(response, 403, state);
    const session = state.credentials.consumeLaunch(decision.key);
    if (session === undefined) return refuse(response, 403, state);
    // The claim ticket of this launch exchange travels in the redirect's fragment (never sent in a request or a Referer) and is redeemed
    // once, over the channel, by the page that follows the redirect (Story v2/004, PD-4, design A). The cookie, status and headers are unchanged.
    const ticket = entry ? state.capability.issueEntryTicket() : state.capability.issueTicket();
    response.writeHead(303, { ...hardeningHeaders(state.port), Location: `/#${CLAIM_FRAGMENT}=${ticket}`, "Set-Cookie": sessionCookie(state.port, session), "Content-Length": "0" });
    response.end();
    return;
  }
  const target = pathOf(request.url ?? "");
  const method = request.method ?? "";
  const head = method === "HEAD";
  const asset = state.assets.get(target);
  if (asset !== undefined || target === "/api/project" || target === "/api/channel") {
    if (method !== "GET" && !(head && target !== "/api/channel")) return refuse(response, 405, state, { allow: target === "/api/channel" ? "GET" : "GET, HEAD" });
    if (target === "/api/channel") return refuse(response, 426, state);
    if (asset !== undefined) {
      // The page carries the choice of theme as ONE literal, `data-theme-choice="auto"`, replaced at each request: its first-paint script sets the theme from it, with no request and no flash.
      const body = target === "/" ? Buffer.from(asset.body.toString("utf8").replace(FIRST_PAINT_TOKEN, `data-theme-choice="${state.themeChoice()}"`).replace(MODE_TOKEN, `data-mode="${state.pageMode()}"`), "utf8") : asset.body;
      response.writeHead(200, { ...hardeningHeaders(state.port), "Content-Type": asset.contentType, "Content-Length": String(body.length) });
      response.end(head ? undefined : body);
      return;
    }
    return sendJson(response, state, { name: state.name, root: state.root, instance: state.id }, head);
  }
  refuse(response, 404, state);
}

/** The one handler of every request-entry listener: the gate first, then, only if it accepts, the route. A failure inside answers the fixed refusal and never stops the instance. */
function handle(request: IncomingMessage, response: ServerResponse, state: InstanceState): void {
  try {
    const decision = gate(gateInput(request, false), state);
    if (decision.kind === "refuse") return refuse(response, decision.status, state, { close: decision.status === 413 });
    answer(request, response, state, decision);
  } catch {
    refuse(response, 500, state);
  }
}

/** Whether the handshake of an upgrade is well formed, checked here so that `ws` never writes a response of its own. */
function wellFormedHandshake(request: IncomingMessage): boolean {
  const upgrade = request.headers["upgrade"];
  const connection = request.headers["connection"];
  const key = request.headers["sec-websocket-key"];
  return (
    request.method === "GET" &&
    typeof upgrade === "string" &&
    upgrade.toLowerCase() === "websocket" &&
    typeof connection === "string" &&
    connection.split(",").some((token) => token.trim().toLowerCase() === "upgrade") &&
    request.headers["sec-websocket-version"] === "13" &&
    typeof key === "string" &&
    /^[A-Za-z0-9+/]{22}==$/.test(key)
  );
}

function handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer, state: InstanceState): void {
  try {
    const decision = gate(gateInput(request, true), state);
    if (decision.kind !== "accept") return refuseSocket(socket, decision.kind === "refuse" ? decision.status : 403, state);
    if (pathOf(request.url ?? "") !== "/api/channel") return refuseSocket(socket, 404, state);
    if (!wellFormedHandshake(request)) return refuseSocket(socket, 400, state);
    if (!state.channel.hasRoom()) return refuseSocket(socket, 503, state);
    state.channel.accept(request, socket, head);
  } catch {
    refuseSocket(socket, 500, state);
  }
}

/**
 * Creates the server. Every entry that can answer a client is registered here and nowhere else: a request,
 * an `Expect` handshake, a parser error, a CONNECT and an upgrade, each taken over so that no byte is written
 * to a client before the gate has run, except the fixed refusal (plan §4.3.1).
 */
export function createStudioServer(state: InstanceState, limits: Limits = LIMITS): http.Server {
  const server = http.createServer({
    maxHeaderSize: limits.maxHeaderSize,
    headersTimeout: limits.headersTimeout,
    requestTimeout: limits.requestTimeout,
    keepAliveTimeout: limits.keepAliveTimeout,
    connectionsCheckingInterval: limits.checkingInterval,
    insecureHTTPParser: false,
    joinDuplicateHeaders: false,
    // The gate refuses a missing Host with the fixed refusal; Node's own automatic answer would not carry it.
    requireHostHeader: false,
  });
  server.maxConnections = limits.maxConnections;
  server.on("request", (request, response) => handle(request, response, state));
  // `Expect: 100-continue` would receive an interim `100 Continue` before the handler runs; the listener takes it over and never sends one.
  server.on("checkContinue", (request, response) => handle(request, response, state));
  server.on("checkExpectation", (request, response) => {
    const decision = gate(gateInput(request, false), state);
    refuse(response, decision.kind === "refuse" ? decision.status : 417, state, { close: true });
  });
  server.on("clientError", (error: NodeJS.ErrnoException, socket) => {
    const status = error.code === "HPE_HEADER_OVERFLOW" ? 431 : error.code === "ERR_HTTP_REQUEST_TIMEOUT" ? 408 : 400;
    refuseSocket(socket, status, state);
  });
  server.on("connect", (_request, socket) => refuseSocket(socket, 403, state));
  server.on("upgrade", (request, socket, head) => handleUpgrade(request, socket, head, state));
  return server;
}

/** Binds the listener to the loopback address, on `port` or on one the system assigns (0). */
export function listen(server: http.Server, port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen({ host: LOOPBACK_HOST, port, exclusive: true }, () => {
      server.off("error", reject);
      const address = server.address();
      if (address === null || typeof address === "string") reject(new Error("the listener has no network address"));
      else resolve(address.port);
    });
  });
}

/** Stops accepting, ends idle connections at once and every other connection after the grace period. */
export function closeServer(server: http.Server, graceMs: number): Promise<void> {
  if (!server.listening) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => server.closeAllConnections(), graceMs);
    server.close(() => {
      clearTimeout(timer);
      resolve();
    });
    server.closeIdleConnections();
  });
}
