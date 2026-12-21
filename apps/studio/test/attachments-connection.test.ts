import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ImageConnection } from "../src/server/attachments/connection.js";
import type { ImageHost, ImageSession } from "../src/server/attachments/connection.js";
import { IMAGE_FRAME_KIND } from "../src/server/attachments/protocol.js";
import { AttachmentStore } from "../src/server/attachments/store.js";
import type { AttachmentTuning } from "../src/server/attachments/limits.js";
import { AttachmentTree } from "../src/server/attachments/tree.js";
import type { Step } from "../src/server/attachments/tree.js";
import { FakeSession, cleanup, jpeg, makeTemp, png, sessionId } from "./attachments-helpers.js";

// Story v2.1/011, slice 3 (FR-003, FR-005, FR-007, FR-009 to FR-013; AC-003, AC-005, AC-007, AC-009 to AC-013): the connection, with a fake host and fake sessions.
const created: string[] = [];
afterEach(() => cleanup(created));

class Session extends FakeSession implements ImageSession {
  bracketedPaste = true;
  started: string | undefined = "rdd-plan";
  details: { imageDelivery?: string } | undefined = { imageDelivery: "path-per-paste" };
  readonly written: string[] = [];
  write(data: string | Buffer): { ok: true } | { ok: false; reason: "ended" | "too-large" } {
    if (this.state !== "running") return { ok: false, reason: "ended" };
    this.written.push(data.toString());
    return { ok: true };
  }
}

const frameOf = (id: number, seq: number, body: Buffer): Buffer => {
  const json = Buffer.from(JSON.stringify({ id, seq }));
  const prefix = Buffer.alloc(5);
  prefix[0] = IMAGE_FRAME_KIND;
  prefix.writeUInt32BE(json.length, 1);
  return Buffer.concat([prefix, json, body]);
};

function bench(tuning?: AttachmentTuning, options: { store?: (tree: AttachmentTree | undefined, tuning?: AttachmentTuning) => AttachmentStore; fail?: (step: Step) => boolean } = {}) {
  const temp = makeTemp(created);
  const tree = AttachmentTree.open({ directory: temp, ...(options.fail === undefined ? {} : { fail: options.fail }) });
  const store = options.store?.(tree, tuning) ?? new AttachmentStore(tree, tuning);
  const sessions = new Map<string, Session>();
  const closed = new Set<string>();
  const activated: Array<[string, object]> = [];
  const host: ImageHost = { get: (id) => sessions.get(id), wasClosed: (id) => closed.has(id), activate: (id, key) => (activated.push([id, key]), true) };
  const sent: Array<Record<string, unknown>> = [];
  let refused = 0;
  const key = {};
  let now = 0;
  const connection = new ImageConnection({ store, host, key, now: () => now, messageBurst: 64, messagesPerSecond: 32, send: (text) => sent.push(JSON.parse(text) as Record<string, unknown>), refuse: () => void (refused += 1) });
  const add = (n: number): Session => {
    const session = new Session(sessionId(n));
    sessions.set(session.id, session);
    return session;
  };
  const begin = (id: number, session: string, size: number): void => connection.receiveText(JSON.stringify({ type: "image-begin", id, session, size }));
  const end = (id: number): void => connection.receiveText(JSON.stringify({ type: "image-end", id }));
  const abort = (id: number): void => connection.receiveText(JSON.stringify({ type: "image-abort", id }));
  const frame = (id: number, seq: number, body: Buffer): void => connection.receiveFrame(frameOf(id, seq, body));
  /** Sends a whole image as chunks of `chunk` bytes and waits for the answer. */
  const transfer = async (id: number, session: Session, bytes: Buffer, chunk = 1024): Promise<Record<string, unknown>> => {
    begin(id, session.id, bytes.length);
    if (sent.at(-1)?.["id"] === id && sent.at(-1)?.["type"] === "image-result") return sent.at(-1) as Record<string, unknown>;
    for (let seq = 0, at = 0; at < bytes.length; seq += 1, at += chunk) frame(id, seq, bytes.subarray(at, at + chunk));
    end(id);
    await waitFor(() => sent.some((message) => message["type"] === "image-result" && message["id"] === id), "the result");
    return sent.filter((message) => message["type"] === "image-result" && message["id"] === id).at(-1) as Record<string, unknown>;
  };
  const files = (): string[] => (existsSync(temp) ? (readdirSync(temp, { recursive: true }) as string[]).filter((name) => /\.(png|jpg|gif|webp)$/.test(name)) : []);
  return { temp, store, add, begin, end, abort, frame, transfer, connection, sent, files, closed, activated, key, tick: (ms: number) => (now += ms), refused: () => refused };
}

const waitFor = async (condition: () => boolean, what: string): Promise<void> => {
  for (let i = 0; i < 300; i++) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`never: ${what}`);
};

describe("a transfer (FR-009, FR-010, AC-009)", () => {
  it("answers ready at the begin, stores the bytes, pastes the path once and says delivered", async () => {
    const b = bench();
    const session = b.add(1);
    const bytes = png(3000);
    const result = await b.transfer(1, session, bytes);
    expect(b.sent[0]).toEqual({ type: "image-ready", id: 1 });
    expect(result).toEqual({ type: "image-result", id: 1, outcome: "delivered" });
    expect(session.written).toHaveLength(1);
    const pasted = (session.written[0] as string).slice("\u001b[200~".length, -"\u001b[201~".length);
    expect(session.written[0]).toBe(`\u001b[200~${pasted}\u001b[201~`);
    expect(path.isAbsolute(pasted)).toBe(true);
    expect(readFileSync(pasted).equals(bytes)).toBe(true);
    expect(b.activated).toEqual([[session.id, b.key]]);
    expect(JSON.stringify(b.sent)).not.toContain(pasted);
  });

  it("delivers several images in the order sent, one paste each, and a refused one never stops the others (FR-003, AC-003)", async () => {
    const b = bench();
    const session = b.add(1);
    const first = await b.transfer(1, session, png(100));
    const refused = await b.transfer(2, session, Buffer.from("this is not an image at all, and it is long enough to judge"));
    const third = await b.transfer(3, session, jpeg(100));
    expect([first["outcome"], refused["reason"], third["outcome"]]).toEqual(["delivered", "unsupported", "delivered"]);
    expect(session.written).toHaveLength(2);
    expect(session.written.map((paste) => path.extname(paste.replace("\x1b[201~", "")))).toEqual([".png", ".jpg"]);
    expect(b.files()).toHaveLength(2);
  });

  it("judges the format on the first chunk and ignores the rest of that transfer without punishing the page", async () => {
    const b = bench();
    const session = b.add(1);
    b.begin(1, session.id, 5000);
    b.frame(1, 0, Buffer.alloc(1024, 65));
    expect(b.sent.at(-1)).toEqual({ type: "image-result", id: 1, outcome: "refused", reason: "unsupported" });
    b.frame(1, 1, Buffer.alloc(1024, 65));
    b.frame(1, 2, Buffer.alloc(1024, 65));
    b.end(1);
    expect(b.refused()).toBe(0);
    expect(b.sent.filter((message) => message["type"] === "image-result")).toHaveLength(1);
    expect(b.store.accounts()).toMatchObject({ instanceBytes: 0, inFlight: 0 });
    expect(b.files()).toEqual([]);
  });
});

describe("refusals, each with its class and no file (FR-007, FR-010, AC-007, AC-010)", () => {
  it("refuses at the begin, with no bytes wasted: no bracketed paste, a size over the limit, an exceeded quota, an empty file", async () => {
    const b = bench({ imageBytes: 1000, imagesPerTerminal: 1 });
    const quiet = b.add(1);
    quiet.bracketedPaste = false;
    expect((await b.transfer(1, quiet, png(100)))["reason"]).toBe("no-paste");
    const session = b.add(2);
    expect(await b.transfer(2, session, png(1001))).toMatchObject({ outcome: "refused", reason: "too-large" });
    expect(await b.transfer(3, session, Buffer.alloc(0))).toMatchObject({ reason: "unsupported" });
    expect((await b.transfer(4, session, png(100)))["outcome"]).toBe("delivered");
    expect(await b.transfer(5, session, png(100))).toMatchObject({ reason: "limit", which: "images" });
    expect(session.written).toHaveLength(1);
    expect(quiet.written).toEqual([]);
    expect(b.files()).toHaveLength(1);
  });

  it("refuses a session that is not eligible, ended, or closed, and closes the connection only for an identifier never issued", async () => {
    const b = bench();
    const shell = b.add(1);
    shell.details = undefined;
    expect((await b.transfer(1, shell, png()))["reason"]).toBe("unavailable");
    // Issue Q-069: a shell has no declaration to have, and takes the path as any terminal does
    const manual = b.add(4);
    manual.started = undefined;
    manual.details = undefined;
    expect((await b.transfer(4, manual, png()))["outcome"]).toBe("delivered");
    expect(manual.written).toHaveLength(1);
    expect(manual.written[0]).not.toMatch(/[\r\n]/);
    manual.bracketedPaste = false;
    expect((await b.transfer(5, manual, png()))["reason"]).toBe("no-paste");
    expect(manual.written).toHaveLength(1);
    const ended = b.add(2);
    ended.confirmEnd();
    expect((await b.transfer(2, ended, png()))["reason"]).toBe("ended");
    b.closed.add(sessionId(3));
    b.begin(3, sessionId(3), 10);
    expect(b.sent.at(-1)).toMatchObject({ id: 3, reason: "unavailable" });
    expect(b.refused()).toBe(0);
    b.begin(4, sessionId(99), 10);
    expect(b.refused()).toBe(1);
  });

  it("refuses when the declared size and the bytes do not agree, and abandons the transfer", async () => {
    const b = bench();
    const session = b.add(1);
    b.begin(1, session.id, 100);
    b.frame(1, 0, png(60));
    b.end(1);
    expect(b.sent.at(-1)).toMatchObject({ id: 1, reason: "invalid" });
    b.begin(2, session.id, 100);
    b.frame(2, 0, png(101));
    expect(b.sent.at(-1)).toMatchObject({ id: 2, reason: "invalid" });
    expect(b.store.accounts()).toMatchObject({ instanceBytes: 0, inFlight: 0 });
    expect(session.written).toEqual([]);
  });

  it("closes the connection for a frame of no transfer, a repeated or skipped sequence number, a second end, a malformed message and a flood", async () => {
    const closes = async (act: (b: ReturnType<typeof bench>, session: Session) => void | Promise<void>): Promise<number> => {
      const b = bench();
      await act(b, b.add(1));
      return b.refused();
    };
    expect(await closes((b) => b.frame(9, 0, png()))).toBe(1);
    expect(await closes((b, s) => (b.begin(1, s.id, 200), b.frame(1, 0, png(100)), b.frame(1, 0, png(100))))).toBe(1);
    expect(await closes((b, s) => (b.begin(1, s.id, 200), b.frame(1, 1, png(100))))).toBe(1);
    expect(await closes(async (b, s) => (await b.transfer(1, s, png()), b.end(1)))).toBe(1);
    expect(await closes((b) => b.connection.receiveText('{"type":"image-begin"}'))).toBe(1);
    expect(await closes((b) => b.connection.receiveFrame(Buffer.from([IMAGE_FRAME_KIND, 1])))).toBe(1);
    const flooded = bench();
    const session = flooded.add(1);
    flooded.begin(1, session.id, 100 * 1024);
    for (let i = 0; i < 1100; i++) flooded.frame(1, i, Buffer.alloc(10));
    expect(flooded.refused()).toBeGreaterThan(0);
  });

  it("tolerates an abort of a transfer that is gone, and an abort drops the transfer and gives its room back", async () => {
    const b = bench();
    const session = b.add(1);
    b.abort(5);
    expect(b.refused()).toBe(0);
    b.begin(1, session.id, 100);
    expect(b.store.accounts().inFlight).toBe(1);
    b.abort(1);
    expect(b.store.accounts()).toMatchObject({ inFlight: 0, instanceBytes: 0 });
    expect(b.refused()).toBe(0);
  });
});

describe("interruption, ending and storage (FR-011, AC-011, AC-023)", () => {
  it("leaves no file and no accounting when the connection closes in the middle of a transfer, and again for the next one begun first", async () => {
    const b = bench();
    const session = b.add(1);
    b.begin(1, session.id, 3000);
    b.frame(1, 0, png(1000));
    b.connection.close();
    expect(b.files()).toEqual([]);
    expect(b.store.accounts()).toMatchObject({ inFlight: 0, instanceBytes: 0 });
    const second = bench();
    const other = second.add(1);
    second.begin(1, other.id, 3000);
    second.frame(1, 0, png(1000));
    second.begin(2, other.id, 100);
    expect(second.store.accounts().inFlight).toBe(1);
    expect(second.store.accounts().instanceBytes).toBe(100);
  });

  it("removes the file and pastes nothing when the session ends between the write of the file and the paste", async () => {
    const b = bench(undefined, {
      store: (tree, tuning) =>
        new (class extends AttachmentStore {
          override async keep(...args: Parameters<AttachmentStore["keep"]>): ReturnType<AttachmentStore["keep"]> {
            const file = await super.keep(...args);
            session.state = "ended";
            return file;
          }
        })(tree, tuning),
    });
    const session = b.add(1);
    const result = await b.transfer(1, session, png(500));
    expect(result).toMatchObject({ outcome: "refused", reason: "ended" });
    expect(session.written).toEqual([]);
    expect(b.files()).toEqual([]);
    expect(b.store.accounts().instanceBytes).toBe(0);
  });

  it("pastes nothing for a connection that closed while the file was being written, and leaves no file", async () => {
    const b = bench();
    const session = b.add(1);
    b.begin(1, session.id, png().length);
    b.frame(1, 0, png());
    b.end(1);
    b.connection.close();
    await waitFor(() => b.store.accounts().inFlight === 0, "the transfer to settle");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(session.written).toEqual([]);
    expect(b.files()).toEqual([]);
  });

  it("says storage, pastes nothing and leaves nothing, whichever step of storing fails, and when there is no private tree at all", async () => {
    for (const step of ["write", "mkdir"] as const) {
      const b = bench(undefined, { fail: (s) => s === step });
      const session = b.add(1);
      // `mkdir` also fails the tree's own opening, so only the write step is made to fail after it is open
      const result = await b.transfer(1, session, png());
      expect(result).toMatchObject({ outcome: "refused", reason: "storage" });
      expect(session.written).toEqual([]);
      expect(b.files()).toEqual([]);
      expect(b.store.accounts()).toMatchObject({ instanceBytes: 0, inFlight: 0 });
    }
  });
});
