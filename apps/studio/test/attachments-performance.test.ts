import { rmSync } from "node:fs";
import type { AttachmentStore } from "../src/server/attachments/index.js";
import path from "node:path";
import v8 from "node:v8";
import vm from "node:vm";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { IMAGE_FRAME_KIND } from "../src/server/attachments/protocol.js";
import { cleanupRoots } from "./clients.js";
import { answer, createCommandsBench, planStory, STORY } from "./commands-harness.js";
import type { CommandsBench, Running } from "./commands-harness.js";
import { cleanup, makeTemp, png } from "./attachments-helpers.js";
import { TerminalClient, authenticated, frames } from "./terminal-client.js";
import type { Json } from "./terminal-client.js";
import { waitUntil } from "./terminal-harness.js";

// Story v2.1/011, slice 3 (NFR-1, NFR-2; AC-022; VC-16, VC-17): what a 10 MiB image costs, checked once against the limits the plan fixes, deterministically, not as a
// benchmark. VC-17: the echo of another terminal while a 10 MiB image is on the same instance (the existing 50 ms bound of the terminal). VC-16: the memory held by
// four transfers at once is bounded and given back. The observed values are printed for the implementation log.

vi.setConfig({ testTimeout: 120_000 });
let bench: CommandsBench;
const temps: string[] = [];
beforeAll(async () => {
  bench = await createCommandsBench();
  v8.setFlagsFromString("--expose-gc");
});
afterEach(() => cleanup(temps));
afterAll(async () => {
  rmSync(path.join(bench.bin, "input.log"), { force: true });
  await bench.dispose();
  cleanupRoots();
});

const MIB = 1024 * 1024;
const collect = (): void => {
  const gc = vm.runInNewContext("gc") as () => void;
  gc();
  gc();
};

const frameOf = (id: number, seq: number, body: Buffer): Buffer => {
  const json = Buffer.from(JSON.stringify({ id, seq }));
  const prefix = Buffer.alloc(5);
  prefix[0] = IMAGE_FRAME_KIND;
  prefix.writeUInt32BE(json.length, 1);
  return Buffer.concat([prefix, json, body]);
};

async function agentTerminal(running: Running, client: TerminalClient = running.client): Promise<string> {
  const message = planStory(`${STORY} images`);
  client.send(message);
  const result = await answer(client, message.request);
  const session = result["session"] as string;
  client.send({ type: "attach", session });
  await waitUntil(() => running.registry.get(session) !== undefined, 5_000, "the session");
  return session;
}

const bigImage = (megabytes: number): Buffer => png(megabytes * MIB);

let ids = 0;
/** Sends an image as the page does: chunks of 256 KiB with a yield to the scheduler between two of them, then waits for the answer. */
async function sendPaced(client: TerminalClient, session: string, data: Buffer): Promise<Json> {
  const id = ++ids;
  const answered = (): Json | undefined => client.of("image-result").find((message) => message["id"] === id);
  client.send({ type: "image-begin", id, session, size: data.length });
  await client.waitFor((c) => answered() !== undefined || c.of("image-ready").some((message) => message["id"] === id), "the image to be accepted", 30_000);
  if (answered() === undefined) {
    for (let seq = 0, at = 0; at < data.length; seq += 1, at += 256 * 1024) {
      client.socket.send(frameOf(id, seq, data.subarray(at, at + 256 * 1024)), { binary: true });
      await new Promise((resolve) => setImmediate(resolve));
    }
    client.send({ type: "image-end", id });
  }
  await client.waitFor(() => answered() !== undefined, "the image's result", 60_000);
  return answered() as Json;
}

describe("a 10 MiB image costs another terminal's echo nothing beyond the bound (VC-17, NFR-1, AC-022)", () => {
  it("keeps the echo of a typed character within 50 ms at the 95th percentile while images of 10 MiB are transferred on the same connection", async () => {
    const temp = makeTemp(temps);
    const running = await bench.start({ hooks: { attachments: { root: temp } } });
    try {
      const targets = [await agentTerminal(running), await agentTerminal(running)];
      const typing = await agentTerminal(running);
      // The third terminal stays in line mode: the kernel echoes what is typed into it, which is what the echo measures
      const data = bigImage(10);
      const latencies: number[] = [];
      let busy = true;
      const transfers = (async () => {
        // The programs have not asked for bracketed paste, so turn it on; the transfer is the thing measured
        for (const target of targets) {
          running.client.send({ type: "input", session: target, data: "bracketed on\r" });
          await waitUntil(() => running.registry.get(target)?.bracketedPaste === true, 10_000, "bracketed paste");
        }
        // 12 images of 10 MiB, one after another (the instance's bound is 200 MiB, a terminal's 100 MiB), as a page that drops many large files would
        for (let i = 0; i < 12; i += 1) expect((await sendPaced(running.client, targets[i % 2] as string, data))["outcome"]).toBe("delivered");
        busy = false;
      })();
      await new Promise((resolve) => setTimeout(resolve, 30));
      for (let i = 0; i < 400 && busy; i += 1) {
        const before = frames(running.client, typing).length;
        const at = performance.now();
        running.client.send({ type: "input", session: typing, data: "k" });
        await waitUntil(() => frames(running.client, typing).length > before, 3_000, `the echo of keystroke ${String(i)} (${String(latencies.length)} before; output so far ${JSON.stringify(frames(running.client, typing).toString("utf8"))})`);
        latencies.push(performance.now() - at);
      }
      await transfers;
      latencies.sort((a, b) => a - b);
      const p95 = latencies[Math.max(0, Math.floor(latencies.length * 0.95) - 1)] ?? 0;
      console.info(`VC-17 echo during twelve 10 MiB transfers: ${String(latencies.length)} keystrokes, p50 ${(latencies[Math.floor(latencies.length / 2)] ?? 0).toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, max ${(latencies.at(-1) ?? 0).toFixed(1)} ms (limit p95 50 ms; the poll interval of the helper is 20 ms)`);
      expect(latencies.length).toBeGreaterThan(12);
      expect(p95).toBeLessThanOrEqual(50);
    } finally {
      await running.instance.stop("SIGINT");
    }
  });
});

describe("what four transfers at once leave behind (VC-16, NFR-2, R-9)", () => {
  it("holds at most 40 MiB in four transfers at once and returns the memory after the images are stored (the size of the server process is observed in the process-level scenarios)", async () => {
    const temp = makeTemp(temps);
    let store: AttachmentStore | undefined;
    const running = await bench.start({ hooks: { attachments: { root: temp, control: (made) => void (store = made) } } });
    const clients: TerminalClient[] = [];
    try {
      const sessions: string[] = [];
      for (let i = 0; i < 4; i += 1) {
        const client = i === 0 ? running.client : await authenticated(running.instance, running.cookie, running.capability);
        clients.push(client);
        const session = await agentTerminal(running, client);
        client.send({ type: "input", session, data: "bracketed on\r" });
        await waitUntil(() => running.registry.get(session)?.bracketedPaste === true, 10_000, "bracketed paste");
        sessions.push(session);
      }
      const data = bigImage(10);
      collect();
      const baseline = process.memoryUsage().arrayBuffers;
      // The bytes the transfers hold are the bytes they reserved (a transfer allocates exactly its declared size): sampled all the while, they never pass 40 MiB
      let peakHeld = 0;
      let peakInFlight = 0;
      const sampler = setInterval(() => {
        const held = (store as AttachmentStore).accounts();
        peakHeld = Math.max(peakHeld, held.inFlightBytes);
        peakInFlight = Math.max(peakInFlight, held.inFlight);
      }, 1);
      const results = await Promise.all(clients.map((client, index) => sendPaced(client, sessions[index] as string, data)));
      clearInterval(sampler);
      expect(results.map((result) => result["outcome"])).toEqual(["delivered", "delivered", "delivered", "delivered"]);
      console.info(`VC-16 held by the transfers: peak ${(peakHeld / MIB).toFixed(1)} MiB in ${String(peakInFlight)} transfers (limit 40 MiB in 4)`);
      expect(peakInFlight).toBeLessThanOrEqual(4);
      expect(peakHeld).toBeLessThanOrEqual(40 * MIB);
      expect((store as AttachmentStore).accounts().inFlightBytes).toBe(0);
      await new Promise((resolve) => setTimeout(resolve, 200));
      collect();
      const after = process.memoryUsage().arrayBuffers;
      console.info(`VC-16 memory after four 10 MiB transfers at once and their storage: baseline ${(baseline / MIB).toFixed(1)} MiB, after collection ${(after / MIB).toFixed(1)} MiB (+${((after - baseline) / MIB).toFixed(1)}); limit +8 MiB`);
      expect(after - baseline).toBeLessThanOrEqual(8 * MIB);
    } finally {
      for (const client of clients.slice(1)) client.close();
      await running.instance.stop("SIGINT");
    }
  });
});
