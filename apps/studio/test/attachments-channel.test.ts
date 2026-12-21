import { existsSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { AttachmentStore } from "../src/server/attachments/index.js";
import { IMAGE_FRAME_KIND } from "../src/server/attachments/protocol.js";
import { cleanupRoots } from "./clients.js";
import { answer, createCommandsBench, planStory, STORY } from "./commands-harness.js";
import type { CommandsBench, Running } from "./commands-harness.js";
import { cleanup, jpeg, makeTemp, png } from "./attachments-helpers.js";
import { TerminalClient, authenticated, frames } from "./terminal-client.js";
import type { Json } from "./terminal-client.js";
import { waitUntil } from "./terminal-harness.js";

// Story v2.1/011, slice 3 (plan sections 2.4 and 4; FR-001, FR-003, FR-005, FR-007, FR-009 to FR-013, FR-016, FR-022; AC-003, AC-005, AC-007, AC-009 to AC-012, AC-016,
// AC-020): image attachments over the REAL authenticated channel into a real pseudo-terminal, with the fixture agent standing in for the agent. It asks for
// bracketed paste and captures every byte it is sent, so what Studio writes is read exactly.

vi.setConfig({ testTimeout: 40_000 });
let bench: CommandsBench;
const temps: string[] = [];
beforeAll(async () => {
  bench = await createCommandsBench();
});
afterEach(() => {
  rmSync(path.join(bench.bin, "input.log"), { force: true });
  cleanup(temps);
});
afterAll(async () => {
  await bench.dispose();
  cleanupRoots();
});

interface Agent {
  readonly running: Running;
  readonly session: string;
  readonly temp: string;
  readonly store: AttachmentStore;
}

const UID = String(process.getuid?.() ?? 0);
const treeOf = (temp: string): string => path.join(temp, `rdd-studio-attachments-${UID}`);
const imagesIn = (temp: string): string[] => (existsSync(treeOf(temp)) ? (readdirSync(treeOf(temp), { recursive: true }) as string[]).filter((name) => /\.(png|jpg|gif|webp)$/.test(name)) : []);

/** The bytes the fixture agent received since `capture`, as it was sent them. */
const captured = (): Buffer => {
  const log = path.join(bench.bin, "input.log");
  return existsSync(log) ? Buffer.concat(readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => Buffer.from(line, "hex"))) : Buffer.alloc(0);
};

const type = (running: Running, session: string, data: string): void => running.client.send({ type: "input", session, data });

/** Starts an instance with its own temporary directory, a command-started fixture agent terminal, bracketed paste on and its input captured. */
async function withAgent(run: (agent: Agent) => Promise<void>, options: { tuning?: Record<string, number>; bracketed?: boolean } = {}): Promise<void> {
  const temp = makeTemp(temps);
  let store: AttachmentStore | undefined;
  const running = await bench.start({ hooks: { attachments: { root: temp, ...(options.tuning === undefined ? {} : { tuning: options.tuning }), control: (made) => void (store = made) } } });
  try {
    const message = planStory(`${STORY} images`);
    running.client.send(message);
    const result = await answer(running.client, message.request);
    const session = result["session"] as string;
    running.client.send({ type: "attach", session });
    await waitUntil(() => running.registry.get(session) !== undefined, 5_000, "the session");
    type(running, session, "capture\r");
    await running.client.waitFor((c) => frames(c, session).toString("utf8").includes("capturing"), "the fixture agent to capture");
    if (options.bracketed !== false) {
      type(running, session, "bracketed on\r");
      await waitUntil(() => running.registry.get(session)?.bracketedPaste === true, 10_000, "bracketed paste");
    }
    await run({ running, session, temp, store: store as unknown as AttachmentStore });
  } finally {
    await running.instance.stop("SIGINT");
  }
}

const frameOf = (id: number, seq: number, body: Buffer): Buffer => {
  const json = Buffer.from(JSON.stringify({ id, seq }));
  const prefix = Buffer.alloc(5);
  prefix[0] = IMAGE_FRAME_KIND;
  prefix.writeUInt32BE(json.length, 1);
  return Buffer.concat([prefix, json, body]);
};

let nextId = 0;
/** Sends one image as a page would and waits for its answer. */
async function sendImage(client: TerminalClient, session: string, bytes: Buffer, chunk = 256 * 1024): Promise<Json> {
  nextId += 1;
  const id = nextId;
  const answered = (): Json | undefined => client.of("image-result").find((message) => message["id"] === id);
  client.send({ type: "image-begin", id, session, size: bytes.length });
  await client.waitFor((c) => answered() !== undefined || c.of("image-ready").some((message) => message["id"] === id), "the image to be accepted or refused");
  if (answered() === undefined) {
    for (let seq = 0, at = 0; at < bytes.length; seq += 1, at += chunk) client.socket.send(frameOf(id, seq, bytes.subarray(at, at + chunk)), { binary: true });
    client.send({ type: "image-end", id });
  }
  await client.waitFor(() => answered() !== undefined, "the image's result");
  return answered() as Json;
}

const PASTE = (file: string): Buffer => Buffer.concat([Buffer.from("\x1b[200~"), Buffer.from(file), Buffer.from("\x1b[201~")]);

describe("an image on a command-started agent terminal (SC-001, SC-002 server side; AC-009, AC-016)", () => {
  it("lists the terminal as taking images, stores the image privately, and the agent receives exactly one bracketed paste of its path and nothing else", async () => {
    await withAgent(async ({ running, session, temp }) => {
      expect((running.client.of("terminals").at(-1)?.["items"] as Json[]).find((item) => item["id"] === session)?.["images"]).toBe(true);
      const bytes = png(2000);
      const before = captured().length;
      const result = await sendImage(running.client, session, bytes);
      expect(result["outcome"]).toBe("delivered");
      const [stored] = imagesIn(temp);
      const file = path.join(treeOf(temp), stored as string);
      expect(readFileSync(file).equals(bytes)).toBe(true);
      expect(statSync(file).mode & 0o777).toBe(0o600);
      await waitUntil(() => captured().length > before, 10_000, "the paste to reach the agent");
      expect(captured().subarray(before).equals(PASTE(file))).toBe(true);
      expect(captured().subarray(before).includes(0x0d), "no Enter").toBe(false);
      // The user's own typing still goes through, after the paste
      type(running, session, "ok");
      await waitUntil(() => captured().toString().endsWith("ok"), 10_000, "typing after the paste");
      expect(JSON.stringify(running.client.texts)).not.toContain(file);
    });
  });

  it("delivers several images in order, one paste each, refuses the one that is not an image, and keeps the files while the process runs (AC-003, AC-016)", async () => {
    await withAgent(async ({ running, session, temp }) => {
      const results = [await sendImage(running.client, session, png(500)), await sendImage(running.client, session, Buffer.from("plain text, not an image, but long enough to judge by")), await sendImage(running.client, session, jpeg(500))];
      expect(results.map((result) => result["outcome"] === "delivered" ? "delivered" : result["reason"])).toEqual(["delivered", "unsupported", "delivered"]);
      const files = imagesIn(temp).map((name) => path.join(treeOf(temp), name));
      expect(files).toHaveLength(2);
      const paste = (file: string): Buffer => PASTE(file);
      const pasted = (): Buffer => captured();
      await waitUntil(() => pasted().length >= paste(files[0] as string).length * 2 - 10, 10_000, "both pastes");
      const text = pasted().toString();
      const order = text.split("\u001b[200~").slice(1).map((part) => path.extname(part.split("\u001b[201~")[0] as string));
      expect(order).toEqual([".png", ".jpg"]);
      type(running, session, "\rsay still here\r");
      await running.client.waitFor((c) => frames(c, session).toString("utf8").includes("still here"), "more output");
      for (const file of files) expect(existsSync(file)).toBe(true);
    });
  });

  it("makes the dropping page the session's active one, so that its typing reaches the agent and another page's does not, and writes nothing else", async () => {
    await withAgent(async ({ running, session }) => {
      const other = await authenticated(running.instance, running.cookie, running.capability);
      other.send({ type: "activate", session });
      other.send({ type: "input", session, data: "!" });
      await waitUntil(() => captured().toString().endsWith("!"), 10_000, "the other page being active");
      const before = captured().length;
      expect((await sendImage(running.client, session, png(100)))["outcome"]).toBe("delivered");
      await waitUntil(() => captured().length > before, 10_000, "the paste");
      other.send({ type: "input", session, data: "?" });
      type(running, session, "xyz");
      await waitUntil(() => captured().toString().endsWith("xyz"), 10_000, "the dropping page's typing");
      // "?" and "!" cannot be in a stored path, so a stray one could only be a key of the other page
      expect(captured().subarray(before).toString()).not.toContain("?");
      other.close();
    });
  });
});

describe("the user's own input is untouched (FR-012, AC-012)", () => {
  // A recorded set of key sequences: letters, a multi-byte character, an escape sequence, a paste of the user's own, a long line
  const SEQUENCES = ["hello", "é€😀", "\x1b[A", "\x1b[200~user paste\x1b[201~", "x".repeat(5000), "tail"];

  it("writes the bytes of every key sequence exactly as the page sent them, with an image delivered in the middle, which adds only its own paste", async () => {
    await withAgent(async ({ running, session, temp }) => {
      const start = captured().length;
      for (const sequence of SEQUENCES.slice(0, 3)) type(running, session, sequence);
      const delivering = sendImage(running.client, session, png(300));
      for (const sequence of SEQUENCES.slice(3)) type(running, session, sequence);
      expect((await delivering)["outcome"]).toBe("delivered");
      const expectedLength = Buffer.from(SEQUENCES.join("")).length;
      await waitUntil(() => captured().length - start >= expectedLength + PASTE(path.join(treeOf(temp), imagesIn(temp)[0] as string)).length, 15_000, "everything to arrive");
      const received = captured().subarray(start);
      const file = path.join(treeOf(temp), imagesIn(temp)[0] as string);
      // Take the one paste of the image out: what is left is the user's input, byte for byte and in order, and the paste is whole (never inside a message)
      const at = received.indexOf(PASTE(file));
      expect(at).toBeGreaterThanOrEqual(0);
      expect(Buffer.concat([received.subarray(0, at), received.subarray(at + PASTE(file).length)]).equals(Buffer.from(SEQUENCES.join("")))).toBe(true);
      let boundary = 0;
      const messages = SEQUENCES.map((sequence) => (boundary += Buffer.from(sequence).length));
      const user = Buffer.concat([received.subarray(0, at), received.subarray(at + PASTE(file).length)]);
      expect(user.length).toBe(messages.at(-1));
      // The paste starts at a boundary between two of the user's messages: it never splits one
      const before = at;
      expect([0, ...messages]).toContain(before);
    });
  });
});

describe("what is refused, each with its class and nothing left (SC-005 server side; AC-005, AC-007, AC-010, AC-023)", () => {
  it("refuses a program that has not asked for bracketed paste, writes nothing and stores nothing", async () => {
    await withAgent(async ({ running, session, temp }) => {
      type(running, session, "bracketed off\r");
      await waitUntil(() => running.registry.get(session)?.bracketedPaste === false, 10_000, "bracketed paste off");
      const before = captured().length;
      expect(await sendImage(running.client, session, png())).toMatchObject({ outcome: "refused", reason: "no-paste" });
      expect(imagesIn(temp)).toEqual([]);
      expect(captured().length).toBe(before);
    });
  });

  it("refuses over the limits, naming which, and leaves exactly the images that were delivered", async () => {
    await withAgent(
      async ({ running, session, temp }) => {
        expect(await sendImage(running.client, session, png(2048))).toMatchObject({ outcome: "refused", reason: "too-large" });
        expect((await sendImage(running.client, session, png(500)))["outcome"]).toBe("delivered");
        expect((await sendImage(running.client, session, jpeg(500)))["outcome"]).toBe("delivered");
        expect(await sendImage(running.client, session, png(500))).toMatchObject({ outcome: "refused", reason: "limit", which: "images" });
        expect(imagesIn(temp)).toHaveLength(2);
      },
      { tuning: { imageBytes: 1024, imagesPerTerminal: 2 } },
    );
  });

  it("refuses an ended terminal", async () => {
    await withAgent(async ({ running, session, temp }) => {
      type(running, session, "/exit 0\r");
      await waitUntil(() => running.registry.get(session)?.state === "ended", 10_000, "the agent to exit");
      expect(await sendImage(running.client, session, png())).toMatchObject({ reason: "ended" });
      expect(imagesIn(temp)).toEqual([]);
    });
  });

  it("closes the connection of a client that has only the cookie, with nothing stored and nothing pasted", async () => {
    await withAgent(async ({ running, session, temp }) => {
      const before = captured().length;
      const cookieOnly = new TerminalClient(running.instance, running.cookie);
      await cookieOnly.opened;
      cookieOnly.send({ type: "image-begin", id: 1, session, size: 10 });
      expect((await cookieOnly.closed).code).toBe(1008);
      expect(cookieOnly.of("image-ready")).toEqual([]);
      expect(imagesIn(temp)).toEqual([]);
      expect(captured().length).toBe(before);
    });
  });

  it("closes only the connection of a client that sends a malformed image message, and leaves the others and the session as they were", async () => {
    await withAgent(async ({ running, session, temp }) => {
      const other = await authenticated(running.instance, running.cookie, running.capability);
      other.send('{"type":"image-begin","id":1,"session":"nothex","size":3}');
      expect((await other.closed).code).toBe(1008);
      expect(running.client.isClosed).toBe(false);
      expect((await sendImage(running.client, session, png(100)))["outcome"]).toBe("delivered");
      expect(imagesIn(temp)).toHaveLength(1);
    });
  });
});

describe("an interrupted transfer leaves nothing (AC-011, AC-023)", () => {
  it("drops a transfer whose connection closes in the middle: no file, no paste, the room given back", async () => {
    await withAgent(async ({ running, session, temp, store }) => {
      const page = await authenticated(running.instance, running.cookie, running.capability);
      const before = captured().length;
      page.send({ type: "image-begin", id: 1, session, size: 4000 });
      await page.next("image-ready");
      page.socket.send(frameOf(1, 0, png(1000)), { binary: true });
      page.close();
      await waitUntil(() => store.accounts().inFlight === 0, 10_000, "the transfer to be dropped");
      expect(store.accounts().instanceBytes).toBe(0);
      expect(imagesIn(temp)).toEqual([]);
      expect(captured().length).toBe(before);
    });
  });
});

// Issue Q-069: a terminal the user opened takes an image as a native terminal does. The fixture agent is started BY TYPING, as a user starts an agent.
describe("an image on a manually created terminal (Issue Q-069)", () => {
  async function withShell(run: (shell: Omit<Agent, "store">) => Promise<void>): Promise<void> {
    const temp = makeTemp(temps);
    const running = await bench.start({ hooks: { attachments: { root: temp } } });
    try {
      running.client.send({ type: "create", cols: 100, rows: 30 });
      const session = (await running.client.next("create-result"))["id"] as string;
      running.client.send({ type: "attach", session });
      await running.client.waitFor((c) => c.of("terminals").some((m) => (m["items"] as Json[]).some((item) => item["id"] === session)), "the list");
      await run({ running, session, temp });
    } finally {
      await running.instance.stop("SIGINT");
    }
  }

  it("is pasted once, without Enter, into a program started by typing; is refused when bracketed paste is off; and stays until the shell ends", async () => {
    await withShell(async ({ running, session, temp }) => {
      expect((running.client.of("terminals").at(-1)?.["items"] as Json[]).find((item) => item["id"] === session)?.["images"]).toBe(true);
      type(running, session, `'${path.join(bench.bin, "claude")}'\r`);
      await running.client.waitFor((c) => frames(c, session).toString("utf8").includes("FIXTURE AGENT"), "the typed agent to start");
      type(running, session, "capture\r");
      await running.client.waitFor((c) => frames(c, session).toString("utf8").includes("capturing"), "the typed agent to capture");
      type(running, session, "bracketed off\r");
      await waitUntil(() => running.registry.get(session)?.bracketedPaste === false, 10_000, "bracketed paste off");
      expect(await sendImage(running.client, session, png(500))).toMatchObject({ outcome: "refused", reason: "no-paste" });
      expect(imagesIn(temp)).toEqual([]);

      type(running, session, "bracketed on\r");
      await waitUntil(() => running.registry.get(session)?.bracketedPaste === true, 10_000, "bracketed paste on");
      const before = captured().length;
      expect((await sendImage(running.client, session, png(500)))["outcome"]).toBe("delivered");
      const file = path.join(treeOf(temp), imagesIn(temp)[0] as string);
      await waitUntil(() => captured().subarray(before).includes(PASTE(file)), 10_000, "the paste");
      expect(captured().subarray(before).includes(0x0d), "no Enter").toBe(false);

      // The program ends; the shell does not, so the copy stays (cleanup follows the terminal)
      // The pasted path is still on the program's line (nothing submitted it): end that line first
      type(running, session, "\r");
      type(running, session, "/exit\r");
      await waitUntil(async () => (await running.registry.get(session)?.idle()) === "idle", 10_000, "the shell after the program ended");
      expect(imagesIn(temp)).toHaveLength(1);
    });
  });

  it("is removed when the shell ends, and an ended shell takes none", async () => {
    await withShell(async ({ running, session, temp }) => {
      type(running, session, `'${path.join(bench.bin, "claude")}'\r`);
      await running.client.waitFor((c) => frames(c, session).toString("utf8").includes("FIXTURE AGENT"), "the typed agent to start");
      type(running, session, "bracketed on\r");
      await waitUntil(() => running.registry.get(session)?.bracketedPaste === true, 10_000, "bracketed paste");
      expect((await sendImage(running.client, session, png(500)))["outcome"]).toBe("delivered");
      expect(imagesIn(temp)).toHaveLength(1);
      running.client.send({ type: "close", session, confirmed: true });
      await running.client.next("close-result");
      await waitUntil(() => imagesIn(temp).length === 0, 10_000, "the copy to be removed");
      expect(await sendImage(running.client, session, png(500))).toMatchObject({ outcome: "refused" });
    });
  });
});
