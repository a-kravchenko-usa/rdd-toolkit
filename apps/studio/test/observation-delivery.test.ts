import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, exchange, send, sleep, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage, sessionOf } from "./observation-client.js";
import { cleanupObservationRoots, temporaryProject, put } from "./observation-helpers.js";
import type { ObservationHooks } from "../src/server/observation/types.js";

// Story v2/003, slice 2 (plan §4.4, §7.3): what a page receives, in order, over the live channel, and nothing else.

const FAST = { quietMs: 20, maxHintMs: 100, fullMs: 400, flushMs: 20, retryMs: 100, maxHints: 1_000 };
const instances: TestInstance[] = [];

afterEach(async () => {
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  cleanupObservationRoots();
});

async function start(root: string, observation: ObservationHooks = {}): Promise<TestInstance> {
  const instance = await startInstance({ root, hooks: { observation: { intervals: FAST, ...observation } } });
  instances.push(instance);
  return instance;
}

describe("the first messages of a channel (FR-014, AC-012)", () => {
  it("sends `hello`, then the complete state, before anything else about the project", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a/b.md");
    const instance = await start(root);
    const page = await connectPage(instance);
    await page.converged(root);
    expect(page.messages[0]?.type).toBe("hello");
    expect(page.messages[1]?.type).toBe("state");
    const state = page.messages[1] as unknown as { seq: number; status: { kind: string }; areas: Record<string, unknown> };
    expect(typeof state.seq).toBe("number");
    expect(Object.keys(state.areas).length === 0 || Object.keys(state.areas)[0] === "knowledge").toBe(true);
  });

  it("presents `scanning` and no entries while the first scan is held, and the instance is ready and answers meanwhile (AC-011)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    const instance = await start(root, { holdFirstScan: () => held });
    const reply = await send(instance.port, { target: "/api/project", headers: [`Cookie: ${await sessionOf(instance)}`, "Sec-Fetch-Site: same-origin"] });
    expect(reply.status).toBe(200);
    const page = await connectPage(instance);
    await sleep(200);
    // `activity` follows the state (slice 4), then the user's theme (Story v3.1/007), which is not about the project; nothing else about the project arrives while the scan is held.
    expect(page.messages.map((message) => message.type)).toEqual(["hello", "state", "activity", "theme-state"]);
    expect(page.messages[1]).toMatchObject({ status: { kind: "scanning" }, areas: {} });
    release();
    const view = await page.converged(root);
    expect(view.areas["knowledge"]?.node?.children?.map((c) => c.name)).toEqual(["a.md"]);
  });

  it("sends the same first state and the same changes, in the same order, to every client from two up to the limit, and clients never have to ask", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const instance = await start(root);
    const first = await connectPage(instance);
    await first.converged(root);
    const pages = [first];
    for (let index = 1; index < 16; index++) pages.push(await connectPage(instance));
    put(root, "knowledge/b.md");
    put(root, "knowledge/c/d.md");
    await Promise.all(pages.map((page) => page.converged(root)));
    const states = pages.slice(1).map((page) => page.raw.filter((text) => JSON.parse(text).type === "state")[0]);
    expect(new Set(states).size).toBe(1);
    const seqs = pages.slice(1).map((page) => page.messages.filter((m) => m.type === "changes").map((m) => m.seq));
    for (const list of seqs) expect(list).toEqual([...list].sort((a, b) => (a as number) - (b as number)));
    // Every change a client received, the others received too from the point they connected.
    const lastSeq = (page: (typeof pages)[number]): unknown => page.messages.filter((m) => m.type === "changes").at(-1)?.seq;
    expect(new Set(pages.map(lastSeq)).size).toBe(1);
  });

  it("gives a page that connects after changes the complete current state first, with the sequence its next changes continue", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const instance = await start(root);
    const early = await connectPage(instance);
    await early.converged(root);
    put(root, "knowledge/later.md");
    await early.converged(root);
    const late = await connectPage(instance);
    await late.until(() => true);
    const state = late.messages.find((message) => message.type === "state") as unknown as { seq: number; areas: unknown };
    expect(JSON.stringify(state.areas)).toContain("later.md");
    put(root, "knowledge/again.md");
    const view = await late.converged(root);
    expect(view.seq).toBeGreaterThan(state.seq);
  });
});

describe("the channel stays a one-way channel behind the unchanged gate (AC-024)", () => {
  it("ends the channel with 1008 when a page sends anything", async () => {
    const root = temporaryProject();
    const instance = await start(root);
    const page = await connectPage(instance);
    page.socket.send("hello?");
    expect(await page.closed).toMatchObject({ code: 1008 });
  });

  it("sends nothing about the project to a client with no or a wrong credential, a foreign origin or a foreign host: the fixed refusal and no protocol switch", async () => {
    const root = temporaryProject();
    put(root, "knowledge/SECRET-marker.md");
    const instance = await start(root);
    const cookie = await sessionOf(instance);
    const upgrade = (headers: string[], host = `127.0.0.1:${instance.port}`): string =>
      ["GET /api/channel HTTP/1.1", `Host: ${host}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", ...headers, "", ""].join("\r\n");
    const own = `Origin: http://127.0.0.1:${instance.port}`;
    const cases: Array<[string, string]> = [
      ["no credential", upgrade([own])],
      ["a wrong credential", upgrade([own, "Cookie: studio-x=wrong"])],
      ["a foreign origin", upgrade([`Cookie: ${cookie}`, "Origin: http://example.net"])],
      ["a foreign host", upgrade([own, `Cookie: ${cookie}`], "example.net")],
    ];
    for (const [label, text] of cases) {
      const reply = await exchange(instance.port, text, 300);
      expect(reply, label).toMatch(/^HTTP\/1\.1 403/);
      expect(reply, label).not.toMatch(/SECRET-marker|"state"|101 Switching/);
    }
  });

  it("keeps the heartbeat alongside the project messages", async () => {
    const root = temporaryProject();
    const instance = await startInstance({ root, hooks: { tuning: { heartbeatMs: 50 }, observation: { intervals: FAST } } });
    instances.push(instance);
    const page = await connectPage(instance);
    await page.until(() => page.messages.filter((m) => m.type === "heartbeat").length >= 2);
  });
});

describe("a client that falls behind is resynchronized, never queued for (FR-018, FR-019, AC-016, AC-017)", () => {
  // Kernel socket buffers decide how much must be sent before a paused client lags. On Linux loopback they absorb more than the observed area can
  // produce within its entry bound (20,000), so the lag cannot be made here; the test runs on macOS only (listed with this reason).
  (process.platform === "darwin" ? it : it.skip)("sends a lagging client no more changes, and one fresh complete state once it has caught up, while the others and the heartbeat carry on", async () => {
    const root = temporaryProject();
    put(root, "knowledge/seed.md");
    const instance = await startInstance({
      root,
      hooks: { tuning: { heartbeatMs: 100, backlog: { high: 8 * 1024, low: 2 * 1024 } }, observation: { intervals: { ...FAST, flushMs: 10 } } },
    });
    instances.push(instance);
    const healthy = await connectPage(instance);
    const slow = await connectPage(instance);
    await healthy.converged(root);
    await slow.converged(root);
    // The slow client stops reading: what the server sends it piles up in its connection until the kernel's buffers are full.
    const raw = (slow.socket as unknown as { _socket: { pause(): void; resume(): void } })._socket;
    raw.pause();
    const name = "x".repeat(200);
    let round = 0;
    const started = Date.now();
    while (Date.now() - started < 20_000) {
      for (let index = 0; index < 400; index++) put(root, `knowledge/${name}-${round}-${index}.md`);
      round++;
      await healthy.converged(root, 15_000);
      // The server stops sending changes to a client whose backlog is above the threshold: the healthy one keeps receiving them.
      if (round >= 12) break;
    }
    const slowSeqBefore = slow.messages.filter((m) => m.type === "changes").length;
    const healthySeq = healthy.messages.filter((m) => m.type === "changes").length;
    expect(healthySeq).toBeGreaterThan(slowSeqBefore);
    raw.resume();
    // It catches up with one fresh complete state, then follows the later changes in order.
    await slow.until((view) => view.status.kind === "current" && JSON.stringify(view.areas).includes(`${round - 1}-399.md`), 15_000);
    put(root, "knowledge/after-catch-up.md");
    const view = await slow.converged(root, 15_000);
    expect(view.areas["knowledge"]?.node?.children?.some((c) => c.name === "after-catch-up.md")).toBe(true);
    const states = slow.messages.filter((m) => m.type === "state");
    expect(states.length).toBeGreaterThanOrEqual(2);
    expect(healthy.messages.filter((m) => m.type === "heartbeat").length).toBeGreaterThan(2);
  });
});
