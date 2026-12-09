import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/004, slice 5 (NFR-4, AC-032): the responsiveness candidates, each checked ONCE against the limit the plan fixes, deterministically,
// not as a benchmark (plan §7.0). The observed values are printed for the implementation log. The shutdown with sessions is in
// terminal-lifecycle and in scenario SC-005.

vi.setConfig({ testTimeout: 90_000 });
let harness: Harness;
beforeAll(async () => {
  harness = await createHarness();
});
afterAll(async () => {
  await harness.dispose();
});

describe("NFR-4 candidates", () => {
  it("makes a session ready within a second: from the request to its first output", async () => {
    const began = performance.now();
    const term = harness.start();
    await term.waitFor(/./s, 5_000);
    const elapsed = performance.now() - began;
    console.info(`NFR-4 readiness: first output ${elapsed.toFixed(0)} ms (limit 1000 ms)`);
    expect(elapsed).toBeLessThan(1000);
  });

  it("echoes a typed character within 50 ms at the 95th percentile, over 200 keystrokes, on loopback", async () => {
    const term = harness.start();
    await term.ready();
    term.type("cat\n");
    await waitUntil(async () => (await term.session.idle()) === "busy", 10_000, "cat");
    const latencies: number[] = [];
    for (let i = 0; i < 200; i += 1) {
      const before = term.bytes().length;
      const at = performance.now();
      term.type("k");
      await waitUntil(() => term.bytes().length > before, 2_000, "the echo");
      latencies.push(performance.now() - at);
    }
    term.type("\x04");
    latencies.sort((a, b) => a - b);
    const p95 = latencies[Math.floor(latencies.length * 0.95) - 1] ?? 0;
    console.info(`NFR-4 echo: p50 ${(latencies[100] ?? 0).toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, max ${(latencies.at(-1) ?? 0).toFixed(1)} ms over 200 keystrokes (limit p95 50 ms; the poll interval of the helper is 20 ms)`);
    expect(p95).toBeLessThanOrEqual(50);
  });

  it("ends a session whose program ignores the hang-up after about one second (900 to 1,500 ms)", async () => {
    const state = harness.stateFile("grace.txt");
    const term = harness.start();
    await term.ready();
    term.type(`${harness.command("ignore-hup.mjs", state)}\n`);
    await waitUntil(() => (harness.stateFile("grace.txt") !== "" && Boolean(term.text().includes("IGNORE-HUP-READY"))), 10_000, "the fixture");
    const began = performance.now();
    await expect(term.session.end()).resolves.toBe("closed");
    const elapsed = performance.now() - began;
    console.info(`NFR-4 grace: the ending of a hang-up-ignoring program took ${elapsed.toFixed(0)} ms (900 to 1500 ms)`);
    expect(elapsed).toBeGreaterThanOrEqual(900);
    expect(elapsed).toBeLessThanOrEqual(1500);
  });
});
