import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createSystemForeground } from "../src/server/terminal/activity/foreground.js";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { cleanupRoots, startInstance } from "./clients.js";
import { claimed, launch } from "./terminal-client.js";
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

// Story v3.1.1/003, slice 5 (NFR-2, AC-023): the same echo limit while the activity of the largest number of terminals is being asked for, with
// the real `ps` and `stty` at the times Studio uses.
describe("echo with 16 terminals, all working", () => {
  it("stays within 50 ms at the 95th percentile while the system is asked about every one of them", async () => {
    let registry: TerminalRegistry | undefined;
    const asked = { rounds: 0 };
    const system = createSystemForeground(1_000, 1024 * 1024);
    const instance = await startInstance({
      hooks: { terminal: { shell: harness.shellPorts, control: (created) => void (registry = created), foreground: { processes: (ttys) => ((asked.rounds += 1), system.processes(ttys)), keyboardTaken: system.keyboardTaken } } },
    });
    try {
      await waitUntil(() => registry !== undefined, 5_000, "the registry");
      const { client } = await claimed(instance, await launch(instance));
      const sessions = [];
      for (let n = 0; n < 16; n += 1) {
        client.send({ type: "create", cols: 100, rows: 30 });
        await client.waitFor(() => client.of("create-result").length === n + 1, `terminal ${String(n + 1)}`, 20_000);
        const session = registry!.get(client.of("create-result")[n]!["id"] as string)!;
        let printed = "";
        session.onOutput((chunk) => void (printed += chunk.toString("utf8")));
        session.write("echo rea''dy\n");
        await waitUntil(() => printed.includes("\r\nready\r\n"), 20_000, "the prompt");
        sessions.push(session);
      }
      // each shell must have been seen at its prompt once before a command counts
      await new Promise((resolve) => setTimeout(resolve, 2_500));
      for (const [n, session] of sessions.entries()) session.write(n === 0 ? "cat\n" : "sleep 120\n");
      await waitUntil(() => registry!.activities().filter(([, activity]) => activity.state === "working").length === 16, 30_000, "16 working terminals");

      const typed = sessions[0]!;
      let echoed: (() => void) | undefined;
      const off = typed.onOutput(() => echoed?.());
      const latencies: number[] = [];
      const before = asked.rounds;
      for (let i = 0; i < 200; i += 1) {
        const output = new Promise<void>((resolve) => (echoed = resolve));
        const at = performance.now();
        typed.write("k");
        await output;
        latencies.push(performance.now() - at);
        // spread over several rounds of questions
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      off();
      latencies.sort((a, b) => a - b);
      const p95 = latencies[Math.floor(latencies.length * 0.95) - 1] ?? 0;
      console.info(`NFR-2 echo with 16 working terminals: p50 ${(latencies[100] ?? 0).toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, max ${(latencies.at(-1) ?? 0).toFixed(1)} ms over 200 keystrokes and ${String(asked.rounds - before)} rounds of questions (limit p95 50 ms)`);
      expect(asked.rounds - before).toBeGreaterThanOrEqual(3);
      expect(registry!.activities().filter(([, activity]) => activity.state === "working")).toHaveLength(16);
      expect(p95).toBeLessThanOrEqual(50);
    } finally {
      await instance.stop("SIGINT");
      cleanupRoots();
    }
  });
});

