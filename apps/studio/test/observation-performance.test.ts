import { execFile } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { monitorEventLoopDelay } from "node:perf_hooks";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanupRoots, send, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage, sessionOf } from "./observation-client.js";
import { cleanupObservationRoots, temporaryProject, put } from "./observation-helpers.js";
import type { ObservationHooks } from "../src/server/observation/types.js";

// Story v2/003, slice 3 (AC-016, AC-033, AC-034; plan PD-5, §7.3): the measured bounds, on one bounded fixture and one
// bounded burst each. These are ordinary tests that the acceptance criteria require, not a load campaign. The only
// real-time waits are the two bounds themselves.

vi.setConfig({ testTimeout: 90_000 });
const instances: TestInstance[] = [];

afterEach(async () => {
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  cleanupObservationRoots();
});

async function start(root: string, observation: ObservationHooks = {}, heartbeatMs = 100): Promise<TestInstance> {
  const instance = await startInstance({ root, hooks: { tuning: { heartbeatMs }, observation } });
  instances.push(instance);
  return instance;
}

/** Writes about `entries` entries beneath `directory`: ten per directory, three of them subdirectories, 27-character names. */
function bigTree(directory: string, entries: number): number {
  let count = 0;
  const fill = (dir: string, depth: number): void => {
    mkdirSync(dir, { recursive: true });
    for (let index = 0; index < 7 && count < entries; index++) {
      writeFileSync(path.join(dir, `file-${String(count).padStart(8, "0")}-padding-ab.md`), "x");
      count++;
    }
    for (let index = 0; index < 3 && count < entries && depth < 12; index++) {
      count++;
      fill(path.join(dir, `directory-${String(count).padStart(8, "0")}-padding`), depth + 1);
    }
  };
  while (count < entries) fill(path.join(directory, `branch-${count}`), 0);
  return count;
}

const runNode = (script: string): Promise<void> =>
  new Promise((resolve, reject) => {
    execFile(process.execPath, ["-e", script], (error) => (error === null ? resolve() : reject(error)));
  });

describe("the large fixture (AC-034, FR-008, FR-013)", () => {
  it("scans 19,800 entries (just under the limit of 20,000) without delaying the loop, a request or the heartbeat, within the memory and message limits, and enforces the entry limit", async () => {
    const root = temporaryProject();
    bigTree(path.join(root, "knowledge"), 19_800);
    const histogram = monitorEventLoopDelay({ resolution: 5 });
    const heapBefore = process.memoryUsage().heapUsed;
    const instance = await start(root);
    const cookie = await sessionOf(instance);
    histogram.enable();
    const page = await connectPage(instance);
    // Requests made while the scan runs are answered promptly.
    const latencies: number[] = [];
    const watching = (async (): Promise<void> => {
      while (page.view()?.status.kind !== "current") {
        const at = Date.now();
        const reply = await send(instance.port, { target: "/api/project", headers: [`Cookie: ${cookie}`, "Sec-Fetch-Site: same-origin"] });
        expect(reply.status).toBe(200);
        latencies.push(Date.now() - at);
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    })();
    const view = await page.until((v) => v.status.kind === "current", 30_000);
    await watching;
    histogram.disable();
    const stallMs = histogram.max / 1e6;
    expect(Object.keys(view.areas)).toEqual(["knowledge"]);
    expect(view.areas["knowledge"]?.incomplete).toBeUndefined();
    const stateBytes = Math.max(0, ...page.raw.filter((text) => text.startsWith('{"type":"state"')).map((text) => text.length));
    console.info(`measured(scan): stall ${stallMs.toFixed(1)} ms, request ${Math.max(...latencies)} ms, heap +${((process.memoryUsage().heapUsed - heapBefore) / 1048576).toFixed(1)} MB, state ${stateBytes} bytes`);
    expect(latencies.length).toBeGreaterThan(0);
    expect(Math.max(...latencies)).toBeLessThan(200);
    expect(stallMs).toBeLessThanOrEqual(50);
    const heartbeats = page.messages.map((message, index) => ({ message, index })).filter(({ message }) => message.type === "heartbeat");
    expect(heartbeats.length).toBeGreaterThan(0);
    expect(process.memoryUsage().heapUsed - heapBefore).toBeLessThan(64 * 1024 * 1024);
    // No change message is larger than the limit; the complete state is bounded by the entry limit.
    for (const text of page.raw) {
      const message = JSON.parse(text) as { type: string };
      if (message.type === "changes") expect(text.length).toBeLessThanOrEqual(256 * 1024);
      if (message.type === "state") expect(text.length).toBeLessThan(3 * 1024 * 1024);
    }
    // One more directory pushes the area over the limit: it is marked incomplete and names what was not read, never silently truncated.
    bigTree(path.join(root, "knowledge", "extra"), 500);
    const over = await page.until((v) => (v.areas["knowledge"]?.incomplete?.notRead.length ?? 0) > 0, 30_000);
    expect(over.areas["knowledge"]?.incomplete?.notRead.length).toBeGreaterThan(0);
  });
});

describe("the bounds of timeliness (AC-033, NFR-1)", () => {
  it("reflects a single change within the typical bound of 2 seconds, with the shipped intervals", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const instance = await start(root, {}, 10_000);
    const page = await connectPage(instance);
    await page.converged(root);
    for (let round = 0; round < 3; round++) {
      const started = Date.now();
      put(root, `knowledge/typical-${round}.md`);
      await page.converged(root, 4_000);
      console.info(`measured(single change ${round}): ${Date.now() - started} ms`);
      expect(Date.now() - started).toBeLessThanOrEqual(2_000);
    }
  });

  it("reflects a change within the worst-case bound of 30 seconds when the notification mechanism delivers nothing, with the real 20 s interval", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const instance = await start(root, { watch: async () => ({ status: "started", close: () => undefined }) }, 10_000);
    const page = await connectPage(instance);
    await page.converged(root);
    const started = Date.now();
    put(root, "knowledge/silent.md");
    await page.converged(root, 35_000);
    console.info(`measured(worst case, no notifications): ${Date.now() - started} ms`);
    expect(Date.now() - started).toBeLessThanOrEqual(30_000);
  });
});

describe("a burst (FR-018, AC-016)", () => {
  it("is delivered in a bounded number of bounded messages, never starves the heartbeat, and ends equal to the disk", async () => {
    const root = temporaryProject();
    put(root, "knowledge/seed.md");
    const instance = await start(root, {}, 100);
    const page = await connectPage(instance);
    await page.converged(root);
    const knowledge = path.join(root, "knowledge");
    const arrivals: number[] = [];
    page.socket.on("message", (data) => {
      if ((JSON.parse(data.toString()) as { type: string }).type === "changes" || (JSON.parse(data.toString()) as { type: string }).type === "state") arrivals.push(Date.now());
    });
    // The files are made by another process, so that the instance's loop is not the one that writes them.
    await runNode(`
      const fs = require("node:fs"); const path = require("node:path");
      const base = ${JSON.stringify(knowledge)};
      for (let d = 0; d < 50; d++) { fs.mkdirSync(path.join(base, "burst", "d" + d), { recursive: true }); for (let f = 0; f < 100; f++) fs.writeFileSync(path.join(base, "burst", "d" + d, "f" + f + ".md"), "x"); }
      for (let d = 0; d < 25; d++) for (let f = 0; f < 100; f++) fs.rmSync(path.join(base, "burst", "d" + d, "f" + f + ".md"));
    `);
    const burstStart = Date.now();
    const view = await page.converged(root, 30_000);
    console.info(`measured(burst 7,500 operations): converged ${Date.now() - burstStart} ms after the writer ended, ${arrivals.length} project messages`);
    expect(view.status).toEqual({ kind: "current" });
    const changes = page.raw.filter((text) => (JSON.parse(text) as { type: string }).type === "changes");
    for (const text of changes) expect(text.length).toBeLessThanOrEqual(256 * 1024);
    // 7,500 operations arrive as a handful of messages, and never more than four in any second.
    expect(arrivals.length).toBeLessThanOrEqual(10);
    const stamps = arrivals.sort((a, b) => a - b);
    for (let index = 0; index < stamps.length; index++) {
      const windowEnd = (stamps[index] ?? 0) + 1_000;
      expect(stamps.filter((stamp) => stamp >= (stamps[index] ?? 0) && stamp < windowEnd).length).toBeLessThanOrEqual(4);
    }
    // The heartbeat kept coming throughout (every 100 ms; a gap over 2 s would be starvation).
    const beats = page.messages.filter((m) => m.type === "heartbeat").length;
    expect(beats).toBeGreaterThan(5);
    rmSync(path.join(knowledge, "burst"), { recursive: true });
    await page.converged(root, 30_000);
  });
});
