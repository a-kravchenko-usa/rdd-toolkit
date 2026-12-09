import { WebSocket } from "ws";
import { header, send } from "./clients.js";
import type { TestInstance } from "./clients.js";

// A raw client of the terminal protocol (Story v2/004): it sends exactly the frames a page would, or any others a test wants to, and records
// everything it receives. It is not part of the product.

export interface Launched {
  readonly cookie: string;
  /** The claim ticket from the fragment of the launch redirect's Location. */
  readonly ticket: string;
  readonly location: string;
}

/** Opens the launch address as a browser would and returns the session cookie and the claim ticket of the redirect. */
export async function launch(instance: TestInstance): Promise<Launched> {
  const url = new URL(instance.launchAddress);
  const reply = await send(instance.port, { target: url.pathname + url.search, headers: ["Sec-Fetch-Site: none"] });
  const cookie = header(reply, "set-cookie")?.split(";")[0];
  const location = header(reply, "location") ?? "";
  const ticket = /#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(location)?.[1];
  if (reply.status !== 303 || cookie === undefined || ticket === undefined) throw new Error(`the launch did not establish a session and a ticket: ${reply.raw}`);
  return { cookie, ticket, location };
}

export type Json = Record<string, unknown>;

export class TerminalClient {
  readonly texts: Json[] = [];
  readonly raw: string[] = [];
  readonly binary: Buffer[] = [];
  /** Everything received, in arrival order (text messages parsed, binary frames as they are). */
  readonly order: Array<{ text?: Json; binary?: Buffer }> = [];
  readonly socket: WebSocket;
  readonly opened: Promise<void>;
  readonly closed: Promise<{ code: number; reason: string }>;
  isClosed = false;

  constructor(instance: TestInstance, cookie: string | undefined, origin: string | null = `http://127.0.0.1:${instance.port}`) {
    this.socket = instance.connect(cookie, origin);
    this.opened = new Promise<void>((resolve, reject) => {
      this.socket.once("open", () => resolve());
      this.socket.once("error", reject);
      this.socket.once("unexpected-response", (_request, response) => reject(new Error(`unexpected response ${String(response.statusCode)}`)));
    });
    this.opened.catch(() => undefined);
    this.closed = new Promise((resolve) =>
      this.socket.once("close", (code, reason) => {
        this.isClosed = true;
        resolve({ code, reason: reason.toString() });
      }),
    );
    this.socket.on("message", (data, isBinary) => {
      if (isBinary) {
        const frame = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
        this.binary.push(frame);
        this.order.push({ binary: frame });
      } else {
        const text = data.toString();
        this.raw.push(text);
        const parsed = JSON.parse(text) as Json;
        this.texts.push(parsed);
        this.order.push({ text: parsed });
      }
    });
  }

  send(message: Json | string): void {
    this.socket.send(typeof message === "string" ? message : JSON.stringify(message));
  }

  of(type: string): Json[] {
    return this.texts.filter((message) => message["type"] === type);
  }

  async waitFor(predicate: (client: TerminalClient) => boolean, what: string, ms = 10_000): Promise<void> {
    const end = Date.now() + ms;
    while (!predicate(this)) {
      if (Date.now() > end) throw new Error(`timed out waiting for ${what}; received ${JSON.stringify(this.texts.map((message) => message["type"]))}`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  /** Waits for the next message of `type` after the ones already received. */
  async next(type: string, ms = 10_000): Promise<Json> {
    const seen = this.of(type).length;
    await this.waitFor((client) => client.of(type).length > seen, `a ${type} message`, ms);
    return this.of(type)[seen] as Json;
  }

  close(): void {
    this.socket.close();
  }
}

/** Opens a client with the cookie and claims the ticket: the connection is then authenticated and holds the capability. */
export async function claimed(instance: TestInstance, session: Launched): Promise<{ client: TerminalClient; capability: string }> {
  const client = new TerminalClient(instance, session.cookie);
  await client.opened;
  client.send({ type: "claim", ticket: session.ticket });
  const reply = await client.next("capability");
  await client.waitFor((c) => c.of("terminals").length > 0, "the terminal list");
  return { client, capability: reply["value"] as string };
}

/** Opens a client with the cookie and presents the capability: what a reload or a second window does. */
export async function authenticated(instance: TestInstance, cookie: string, capability: string): Promise<TerminalClient> {
  const client = new TerminalClient(instance, cookie);
  await client.opened;
  client.send({ type: "auth", capability });
  await client.waitFor((c) => c.of("terminals").length > 0, "the terminal list");
  return client;
}

/** The output a client received for a session: the snapshot's data (if any) and every output frame's payload, in order. */
export function frames(client: TerminalClient, session: string): Buffer {
  const id = Buffer.from(session, "hex");
  return Buffer.concat(client.binary.filter((frame) => frame[0] === 1 && frame.subarray(1, 17).equals(id)).map((frame) => frame.subarray(17)));
}

export function snapshotOf(client: TerminalClient, session: string): { data: string; cols: number; rows: number; truncated: boolean } | undefined {
  return client.of("snapshot").find((message) => message["session"] === session) as { data: string; cols: number; rows: number; truncated: boolean } | undefined;
}

/** The screen a page would have: the last snapshot of the session, then every output frame that arrived after it, in order. */
export function screenBytes(client: TerminalClient, session: string): { snapshot: { data: string; cols: number; rows: number }; after: Buffer } | undefined {
  const id = Buffer.from(session, "hex");
  let at = -1;
  client.order.forEach((item, index) => {
    if (item.text?.["type"] === "snapshot" && item.text["session"] === session) at = index;
  });
  if (at < 0) return undefined;
  const after = Buffer.concat(
    client.order
      .slice(at + 1)
      .filter((item) => item.binary !== undefined && item.binary[0] === 1 && item.binary.subarray(1, 17).equals(id))
      .map((item) => (item.binary as Buffer).subarray(17)),
  );
  return { snapshot: client.order[at]?.text as unknown as { data: string; cols: number; rows: number }, after };
}
