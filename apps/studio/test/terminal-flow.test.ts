import { spawnSync } from "node:child_process";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Attachment } from "../src/server/terminal/attachment.js";
import { BoundaryCarrier } from "../src/server/terminal/boundary.js";
import { resolveLimits } from "../src/server/terminal/limits.js";
import type { TerminalSession } from "../src/server/terminal/session.js";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { claimed, frames, launch, snapshotOf } from "./terminal-client.js";
import { createHarness, fixturesDirectory, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/004, slice 5 (NFR-3, AC-031, PD-6): each bound of the table, at, one below and one above its limit, with deterministic counters,
// and the single memory check. (The bounds of messages, sizes and rates are in terminal-protocol; the session's input and the emulator's
// backlog are in terminal-session; the safe-boundary carry is below; the number of sessions is in terminal-lifecycle.)

vi.setConfig({ testTimeout: 90_000 });
let harness: Harness;
beforeAll(async () => {
  harness = await createHarness();
});
afterAll(async () => {
  await harness.dispose();
});
const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});

describe("unacknowledged output per attachment (512 KiB)", () => {
  const holds: string[] = [];
  const fake = (): TerminalSession =>
    ({
      id: "ab".repeat(16),
      onOutput: () => () => undefined,
      holdOutput: (reason: string) => void holds.push(`hold ${reason}`),
      releaseOutput: (reason: string) => void holds.push(`release ${reason}`),
      snapshot: () => Promise.resolve({ data: "", cols: 80, rows: 24, truncated: false, atSeq: 0 }),
    }) as unknown as TerminalSession;

  it("is behind only above the limit, and, once behind, stays so until it has caught up to half of it", () => {
    const limits = resolveLimits();
    const attachment = new Attachment(fake(), { send: () => undefined, sendBinary: () => undefined }, limits, () => undefined, "t");
    for (const [unacked, holding, behind] of [
      [limits.attachmentUnackedBytes - 1, false, false],
      [limits.attachmentUnackedBytes, false, false],
      [limits.attachmentUnackedBytes + 1, false, true],
      [limits.attachmentUnackedBytes, true, true],
      [limits.attachmentUnackedBytes / 2 + 1, true, true],
      [limits.attachmentUnackedBytes / 2, true, false],
    ] as const) {
      attachment.unacked = unacked;
      expect(attachment.behind(holding), `${String(unacked)} unacknowledged, holding ${String(holding)}`).toBe(behind);
    }
    attachment.ack(attachment.unacked + 1000);
    expect(attachment.unacked).toBe(0);
  });
});

describe("unacknowledged output per connection (2 MiB across attachments)", () => {
  async function started(): Promise<{ instance: TestInstance; registry: TerminalRegistry }> {
    let registry: TerminalRegistry | undefined;
    const instance = await startInstance({ hooks: { terminal: { shell: harness.shellPorts, control: (created) => void (registry = created), tuning: { attachmentUnackedBytes: 8 * 1024 * 1024, connectionUnackedBytes: 256 * 1024 } } } });
    running.push(instance);
    await waitUntil(() => registry !== undefined, 5_000, "the registry");
    return { instance, registry: registry as unknown as TerminalRegistry };
  }

  it("holds every flooding session back when the connection as a whole is behind, even though no attachment is over its own bound", async () => {
    const { instance } = await started();
    const { client } = await claimed(instance, await launch(instance));
    const ids: string[] = [];
    for (let i = 0; i < 2; i += 1) {
      client.send({ type: "create", cols: 100, rows: 30 });
      ids.push((await client.next("create-result"))["id"] as string);
    }
    for (const id of ids) client.send({ type: "attach", session: id });
    await waitUntil(() => ids.every((id) => snapshotOf(client, id) !== undefined), 10_000, "the snapshots");
    for (const id of ids) client.send({ type: "input", session: id, data: `${harness.command("flood.mjs", String(8 * 1024 * 1024))}\n` });
    await waitUntil(() => client.binary.length > 4, 10_000, "output");
    await new Promise((resolve) => setTimeout(resolve, 900));
    const first = ids.map((id) => frames(client, id).length);
    await new Promise((resolve) => setTimeout(resolve, 600));
    const second = ids.map((id) => frames(client, id).length);
    expect(second).toEqual(first);
    // Both together stay far below what two 8 MiB floods would have delivered unrestrained.
    expect(first[0]! + first[1]!).toBeLessThan(3 * 1024 * 1024);
    for (const id of ids) {
      client.send({ type: "close", session: id, confirmed: true });
      await client.next("close-result");
    }
  });
});

describe("the snapshot (4 MiB) and the carry-over (64 KiB)", () => {
  it("is cut to fewer scrollback lines, and says so, only when it would exceed its bound: at the bound it is whole, one byte under it is not", async () => {
    // Three sessions run the same commands, so their serializations have the same length L; only the bound differs.
    const sessions = [{}, {}, {}].map(() => harness.start({ cols: 80, rows: 24 }));
    const tuned = (bound: number | undefined) => harness.start({ cols: 80, rows: 24, ...(bound === undefined ? {} : { tuning: { snapshotBytes: bound } }) });
    const first = sessions[0]!;
    await first.ready();
    await first.run("seq 1 900");
    const whole = await first.session.snapshot();
    const length = Buffer.byteLength(whole.data);
    expect(whole.truncated).toBe(false);
    const results: Array<{ bound: number; truncated: boolean; size: number }> = [];
    for (const bound of [length, length - 1]) {
      const term = tuned(bound);
      await term.ready();
      await term.run("seq 1 900");
      const snapshot = await term.session.snapshot();
      results.push({ bound, truncated: snapshot.truncated, size: Buffer.byteLength(snapshot.data) });
    }
    expect(results[0]).toEqual({ bound: length, truncated: false, size: length });
    expect(results[1]?.truncated).toBe(true);
    expect(results[1]?.size).toBeLessThanOrEqual(length - 1);
  });

  it("holds an incomplete sequence up to 64 KiB and flushes it beyond: at the bound it is held, one byte over it is not", () => {
    const limit = 64 * 1024;
    const start = Buffer.from("\x1b]0;");
    const atBound = new BoundaryCarrier(limit);
    expect(atBound.push(Buffer.concat([start, Buffer.alloc(limit - start.length, 0x61)])).length).toBe(0);
    expect(atBound.held).toBe(limit);
    const over = new BoundaryCarrier(limit);
    expect(over.push(Buffer.concat([start, Buffer.alloc(limit - start.length + 1, 0x61)])).length).toBe(limit + 1);
    expect(over.held).toBe(0);
  });
});

describe("memory (PD-6, estimates and not guarantees): one check", () => {
  it("grows the process by under 32 MiB for one session at the largest size, filled past its scrollback (its own process, after a full collection before and after)", () => {
    const probe = path.join(fixturesDirectory, "memory-probe.mjs");
    const run = spawnSync(process.execPath, ["--expose-gc", probe], { encoding: "utf8", timeout: 80_000 });
    expect(run.status, run.stderr.slice(0, 500)).toBe(0);
    const result = JSON.parse(run.stdout) as { grown: number; lines: number };
    console.info(`PD-6 memory check: one session at 500x200 with ${String(result.lines)} long lines of output grew heap and array buffers by ${(result.grown / 1024 / 1024).toFixed(1)} MiB (ceiling 32 MiB; the plan's estimate is about 9 MiB)`);
    expect(result.grown).toBeLessThan(32 * 1024 * 1024);
  });
});
