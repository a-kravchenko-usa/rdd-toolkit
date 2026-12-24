import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { WebSocket } from "ws";
import { fileURLToPath } from "node:url";
import { runStudio } from "../src/server/run.js";
import type { StudioEvent, StudioHooks, StudioResult } from "../src/server/types.js";

// Raw clients and an in-process instance for the server suites (Story v2/002, slice 3). The clients send
// exactly the bytes a browser would, or any others a test wants to; none of them is part of the product.

/** The built page: tests run the server from its sources, whose own page directory does not exist, so they say where the built page is. */
export const BUILT_PAGE = fileURLToPath(new URL("../dist/page/", import.meta.url));

export interface Reply {
  raw: string;
  status: number;
  /** Header names lower-cased; a repeated header keeps every value. */
  headers: Map<string, string[]>;
  body: string;
}

export const header = (reply: Reply, name: string): string | undefined => reply.headers.get(name.toLowerCase())?.[0];

export function parseReply(raw: string): Reply {
  const split = raw.indexOf("\r\n\r\n");
  const head = split === -1 ? raw : raw.slice(0, split);
  const body = split === -1 ? "" : raw.slice(split + 4);
  const [statusLine = "", ...lines] = head.split("\r\n");
  const headers = new Map<string, string[]>();
  for (const line of lines) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const name = line.slice(0, colon).toLowerCase();
    headers.set(name, [...(headers.get(name) ?? []), line.slice(colon + 1).trim()]);
  }
  return { raw, status: Number(/^HTTP\/1\.[01] (\d{3})/.exec(statusLine)?.[1] ?? 0), headers, body };
}

/** Sends `text` as is and returns everything received until the peer closes or `idleMs` passes without data. */
export function exchange(port: number, text: string, idleMs = 600): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    let received = "";
    let timer: NodeJS.Timeout | undefined;
    const done = (): void => {
      if (timer !== undefined) clearTimeout(timer);
      socket.destroy();
      resolve(received);
    };
    const arm = (): void => {
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(done, idleMs);
    };
    socket.setEncoding("latin1");
    socket.on("connect", () => {
      socket.write(text, "latin1");
      arm();
    });
    socket.on("data", (chunk: string) => {
      received += chunk;
      arm();
    });
    socket.on("close", done);
    socket.on("error", (error) => {
      if (timer !== undefined) clearTimeout(timer);
      reject(error);
    });
  });
}

export interface RequestOptions {
  method?: string;
  /** Extra header lines `Name: value`, after the Host line. */
  headers?: string[];
  /** Overrides the Host line entirely (`null` sends none). */
  host?: string | null;
  /** The request target. */
  target?: string;
}

/** One request on its own connection, closed by the server or by `Connection: close`. */
export async function send(port: number, options: RequestOptions = {}): Promise<Reply> {
  const lines = [`${options.method ?? "GET"} ${options.target ?? "/"} HTTP/1.1`];
  if (options.host !== null) lines.push(`Host: ${options.host ?? `127.0.0.1:${port}`}`);
  lines.push(...(options.headers ?? []), "Connection: close", "", "");
  return parseReply(await exchange(port, lines.join("\r\n")));
}

const FIXED_REFUSAL = 'This request was refused. Open the address printed by "rdd studio" in the project.\n';
export { FIXED_REFUSAL };

export interface TestInstance {
  port: number;
  root: string;
  address: string;
  launchAddress: string;
  events: StudioEvent[];
  result: Promise<StudioResult>;
  controller: AbortController;
  /** Opens the launch address and returns the `Cookie` header value of the session. */
  login(): Promise<string>;
  stop(signal?: string): Promise<StudioResult>;
  /** Runs what a second signal runs, synchronously, without ending anything else. */
  forceEnd(): void;
  /** A WebSocket client with the instance's own origin and the given cookie. */
  connect(cookie: string | undefined, origin?: string | null): WebSocket;
}

const created: string[] = [];

export function cleanupRoots(): void {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
}

/** A folder for the user's settings that is this harness's own (Story v3.1/007, plan §7.1): no test reads or writes the developer's. Removed with the other roots. */
export function settingsRoot(): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-studio-settings-")));
  created.push(directory);
  return directory;
}

function attachmentsRoot(): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-studio-att-")));
  created.push(directory);
  return directory;
}

export function makeProject(prefix = "rdd-studio-srv-"): string {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  created.push(root);
  mkdirSync(path.join(root, ".rdd"));
  return root;
}

/** Starts an instance in this process, as the command does, without opening a browser, and waits until it serves. */
export async function startInstance(options: { root?: string; port?: number; hooks?: StudioHooks } = {}): Promise<TestInstance> {
  const root = options.root ?? makeProject();
  const controller = new AbortController();
  const events: StudioEvent[] = [];
  let announce: (event: StudioEvent & { kind: "ready" }) => void = () => undefined;
  const ready = new Promise<StudioEvent & { kind: "ready" }>((resolve) => (announce = resolve));
  const forced = new Set<() => void>();
  const result = runStudio({
    root,
    port: options.port,
    open: false,
    signal: controller.signal,
    report: (event) => {
      events.push(event);
      if (event.kind === "ready") announce(event);
    },
    onForcedEnding: (listener) => {
      forced.add(listener);
      return () => void forced.delete(listener);
    },
    // The records delivery (Story v2/009) is switched off by default in this harness, so that the suites that count the channel's messages keep testing the
    // observation, the terminals and the documents exactly as before; the records suites pass their own `records` hooks.
    // The command dispatch (Story v2/010) is off for the same reason, and so that no suite can reach an agent's search path by default.
    // The private tree of image attachments (Story v2.1/011) is made in a temporary directory of this harness's own, so that no suite leaves anything in the real one.
    hooks: { assetsDirectory: BUILT_PAGE, records: { disabled: true }, commands: { disabled: true }, attachments: { root: attachmentsRoot() }, settingsFolder: settingsRoot(), ...options.hooks },
  });
  const first = await Promise.race([ready, result.then((outcome) => outcome)]);
  if ("status" in first) throw new Error(`the instance did not start: ${JSON.stringify(first)}`);
  const port = Number(new URL(first.address).port);
  const launchAddress = first.launchAddress ?? "";
  const instance: TestInstance = {
    port,
    root,
    address: first.address,
    launchAddress,
    events,
    result,
    controller,
    async login() {
      const reply = await send(port, { target: new URL(launchAddress).pathname + new URL(launchAddress).search, headers: ["Sec-Fetch-Site: none"] });
      const cookie = header(reply, "set-cookie");
      if (reply.status !== 303 || cookie === undefined) throw new Error(`the launch address did not establish a session: ${reply.raw}`);
      return cookie.split(";")[0] ?? "";
    },
    async stop(signal = "SIGTERM") {
      controller.abort(signal);
      return result;
    },
    forceEnd() {
      for (const listener of [...forced]) listener();
    },
    connect(cookie, origin = `http://127.0.0.1:${port}`) {
      return new WebSocket(`ws://127.0.0.1:${port}/api/channel`, { headers: { ...(origin === null ? {} : { Origin: origin }), ...(cookie === undefined ? {} : { Cookie: cookie }) } });
    },
  };
  return instance;
}

/** The outcome of an opened WebSocket: its first message and its close. */
export function watch(socket: WebSocket): { messages: string[]; closed: Promise<{ code: number; reason: string }>; opened: Promise<void> } {
  const messages: string[] = [];
  const opened = new Promise<void>((resolve, reject) => {
    socket.once("open", () => resolve());
    socket.once("error", reject);
    socket.once("unexpected-response", (_request, response) => reject(new Error(`unexpected response ${response.statusCode}`)));
  });
  opened.catch(() => undefined);
  const closed = new Promise<{ code: number; reason: string }>((resolve) => socket.once("close", (code, reason) => resolve({ code, reason: reason.toString() })));
  socket.on("message", (data) => messages.push(data.toString()));
  return { messages, closed, opened };
}

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
