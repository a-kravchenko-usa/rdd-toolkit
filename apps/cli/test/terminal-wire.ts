import { randomBytes } from "node:crypto";
import net from "node:net";
import { http, headerOf } from "./studio-helpers.js";

// A raw WebSocket client of the terminal protocol for the process-level scenarios (Story v2/004): the handshake by hand, masked client frames
// of any length, and the server's text, binary and close frames, with none of the product's code. It sends exactly what a browser (or a
// local program that merely holds the session cookie) would, or any other bytes a test wants.

export interface Frame {
  readonly opcode: number;
  readonly payload: Buffer;
}

export interface Wire {
  readonly status: number;
  readonly texts: Array<Record<string, unknown>>;
  readonly raw: string[];
  readonly binary: Buffer[];
  readonly closed: Promise<{ code: number; reason: string }>;
  isClosed(): boolean;
  send(message: Record<string, unknown> | string): void;
  sendBinary(data: Buffer): void;
  of(type: string): Array<Record<string, unknown>>;
  until(predicate: () => boolean, what: string, ms?: number): Promise<void>;
  next(type: string, ms?: number): Promise<Record<string, unknown>>;
  close(): void;
  /** Drops the connection without a close frame, as a crashed tab or a lost network does. */
  drop(): void;
}

function maskedFrame(opcode: number, payload: Buffer): Buffer {
  const mask = randomBytes(4);
  const length = payload.length;
  const head = length < 126 ? Buffer.from([0x80 | opcode, 0x80 | length]) : length < 65536 ? Buffer.from([0x80 | opcode, 0x80 | 126, length >> 8, length & 0xff]) : Buffer.concat([Buffer.from([0x80 | opcode, 0x80 | 127]), Buffer.alloc(4), Buffer.from([(length >>> 24) & 0xff, (length >>> 16) & 0xff, (length >>> 8) & 0xff, length & 0xff])]);
  return Buffer.concat([head, mask, Buffer.from(payload.map((byte, index) => byte ^ (mask[index % 4] as number)))]);
}

/** Opens the channel with the given extra header lines (cookie, origin...). Resolves once the handshake answered. */
export function openWire(port: number, headers: string[]): Promise<Wire> {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const texts: Array<Record<string, unknown>> = [];
    const raw: string[] = [];
    const binary: Buffer[] = [];
    let buffer = Buffer.alloc(0);
    let head = false;
    let status = 0;
    let ended = false;
    let settle: (value: { code: number; reason: string }) => void = () => undefined;
    const closed = new Promise<{ code: number; reason: string }>((r) => (settle = r));
    const wire: Wire = {
      get status() {
        return status;
      },
      texts,
      raw,
      binary,
      closed,
      isClosed: () => ended,
      send: (message) => void socket.write(maskedFrame(0x1, Buffer.from(typeof message === "string" ? message : JSON.stringify(message), "utf8"))),
      sendBinary: (data) => void socket.write(maskedFrame(0x2, data)),
      of: (type) => texts.filter((message) => message["type"] === type),
      async until(predicate, what, ms = 15_000) {
        const end = Date.now() + ms;
        while (!predicate()) {
          if (Date.now() > end) throw new Error(`timed out waiting for ${what}; received ${JSON.stringify(texts.map((message) => message["type"]))}`);
          await new Promise((r) => setTimeout(r, 10));
        }
      },
      async next(type, ms) {
        const seen = wire.of(type).length;
        await wire.until(() => wire.of(type).length > seen, `a ${type} message`, ms);
        return wire.of(type)[seen] as Record<string, unknown>;
      },
      close: () => socket.end(maskedFrame(0x8, Buffer.from([0x03, 0xe8]))),
      drop: () => socket.destroy(),
    };
    (wire as Wire & { framesAt: Map<number, number> }).framesAt = new Map();
    socket.on("error", () => undefined);
    socket.on("close", () => {
      ended = true;
      settle({ code: 0, reason: "connection ended" });
    });
    socket.on("connect", () => socket.write(["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${String(port)}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", ...headers, "", ""].join("\r\n")));
    socket.on("data", (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!head) {
        const end = buffer.indexOf("\r\n\r\n");
        if (end === -1) return;
        status = Number(/^HTTP\/1\.1 (\d{3})/.exec(buffer.subarray(0, end).toString("latin1"))?.[1] ?? 0);
        buffer = buffer.subarray(end + 4);
        head = true;
        if (status !== 101) {
          ended = true;
          settle({ code: 0, reason: `refused ${String(status)}` });
          resolve(wire);
          return;
        }
        resolve(wire);
      }
      for (;;) {
        if (buffer.length < 2) return;
        const opcode = (buffer[0] as number) & 0x0f;
        let length = (buffer[1] as number) & 0x7f;
        let offset = 2;
        if (length === 126) {
          if (buffer.length < 4) return;
          length = buffer.readUInt16BE(2);
          offset = 4;
        } else if (length === 127) {
          if (buffer.length < 10) return;
          length = Number(buffer.readBigUInt64BE(2));
          offset = 10;
        }
        if (buffer.length < offset + length) return;
        const payload = buffer.subarray(offset, offset + length);
        buffer = buffer.subarray(offset + length);
        if (opcode === 0x1) {
          const text = payload.toString("utf8");
          raw.push(text);
          (wire as Wire & { framesAt: Map<number, number> }).framesAt.set(raw.length - 1, binary.length);
          try {
            texts.push(JSON.parse(text) as Record<string, unknown>);
          } catch {
            texts.push({ type: "unparsed" });
          }
        } else if (opcode === 0x2) binary.push(Buffer.from(payload));
        else if (opcode === 0x8) {
          ended = true;
          settle({ code: payload.length >= 2 ? payload.readUInt16BE(0) : 1005, reason: payload.subarray(2).toString("utf8") });
          socket.end();
        } else if (opcode === 0x9) socket.write(maskedFrame(0xa, Buffer.from(payload)));
      }
    });
  });
}

export interface Launch {
  readonly cookie: string;
  readonly ticket: string;
  readonly location: string;
}

/** Opens the launch address as a browser does: the session cookie and the claim ticket of the redirect's fragment. */
export async function launchWire(launchAddress: string): Promise<Launch> {
  const url = new URL(launchAddress);
  const reply = await http(Number(url.port), { target: url.pathname + url.search, headers: ["Sec-Fetch-Site: none"] });
  const cookie = headerOf(reply, "set-cookie")?.split(";")[0];
  const location = headerOf(reply, "location") ?? "";
  const ticket = /#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(location)?.[1];
  if (reply.status !== 303 || cookie === undefined || ticket === undefined) throw new Error(`the launch did not give a session and a ticket: ${reply.raw}`);
  return { cookie, ticket, location };
}

/** The header lines of a page's own upgrade. */
export const pageHeaders = (port: number, cookie: string, origin = `http://127.0.0.1:${String(port)}`): string[] => [`Origin: ${origin}`, `Cookie: ${cookie}`];

/** Connects as the page, claims the ticket and returns the authenticated connection and the capability it was given. */
export async function claimWire(port: number, launch: Launch): Promise<{ wire: Wire; capability: string }> {
  const wire = await openWire(port, pageHeaders(port, launch.cookie));
  if (wire.status !== 101) throw new Error(`the channel was refused: ${String(wire.status)}`);
  wire.send({ type: "claim", ticket: launch.ticket });
  const reply = await wire.next("capability");
  await wire.until(() => wire.of("terminals").length > 0, "the terminal list");
  return { wire, capability: reply["value"] as string };
}

/** Connects as the page and presents the capability (a reload, a second window). */
export async function authWire(port: number, cookie: string, capability: string): Promise<Wire> {
  const wire = await openWire(port, pageHeaders(port, cookie));
  if (wire.status !== 101) throw new Error(`the channel was refused: ${String(wire.status)}`);
  wire.send({ type: "auth", capability });
  await wire.until(() => wire.of("terminals").length > 0, "the terminal list");
  return wire;
}

/** The output bytes a connection received for a session, in order (the payloads of its output frames). */
export function bytesOf(wire: Wire, session: string): Buffer {
  const id = Buffer.from(session, "hex");
  return Buffer.concat(wire.binary.filter((frame) => frame[0] === 1 && frame.subarray(1, 17).equals(id)).map((frame) => frame.subarray(17)));
}

/** Attaches to a session and waits for its screen. */
export async function attachWire(wire: Wire, session: string): Promise<void> {
  const seen = wire.of("snapshot").length;
  wire.send({ type: "attach", session });
  await wire.until(() => wire.of("snapshot").length > seen, "the snapshot");
}

/** Frames of a session that arrived after the last snapshot of it, with that snapshot, in order: what a page would show. */
export function pageScreen(wire: Wire, session: string): { snapshot: { data: string; cols: number; rows: number; truncated: boolean }; after: Buffer } | undefined {
  const snapshots = wire.texts.map((message, index) => ({ message, index })).filter(({ message }) => message["type"] === "snapshot" && message["session"] === session);
  const last = snapshots.at(-1);
  if (last === undefined) return undefined;
  // Texts and frames arrive on one socket in order; `orderAfter` counts the frames received when that snapshot arrived.
  const seenFrames = (wire as Wire & { framesAt?: Map<number, number> }).framesAt?.get(last.index) ?? 0;
  const id = Buffer.from(session, "hex");
  const after = Buffer.concat(wire.binary.slice(seenFrames).filter((frame) => frame[0] === 1 && frame.subarray(1, 17).equals(id)).map((frame) => frame.subarray(17)));
  return { snapshot: last.message as unknown as { data: string; cols: number; rows: number; truncated: boolean }, after };
}
