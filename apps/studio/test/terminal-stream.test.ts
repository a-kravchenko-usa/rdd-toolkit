import { createHash } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { authenticated, claimed, frames, launch, snapshotOf } from "./terminal-client.js";
import type { TerminalClient } from "./terminal-client.js";
import { createHarness, settledIdle, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";
import { contractOf, feed, referenceEmulator } from "./terminal-reference.js";

// Story v2/004, slice 5 (FR-005 to FR-008, FR-012 attach, PD-5, PD-6, PD-9; AC-007, AC-009, AC-031): attaching, the live stream as binary frames,
// acknowledgments and the flow control that holds the program back while a page is behind. Raw clients, real sessions on real pseudo-terminals.

vi.setConfig({ testTimeout: 60_000 });
let harness: Harness;
beforeAll(async () => {
  harness = await createHarness();
});
const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});
afterAll(async () => {
  await harness.dispose();
});

async function started(tuning: Record<string, number> = {}): Promise<{ instance: TestInstance; registry: TerminalRegistry }> {
  let registry: TerminalRegistry | undefined;
  const instance = await startInstance({ hooks: { terminal: { shell: harness.shellPorts, control: (created) => void (registry = created), tuning } } });
  running.push(instance);
  await waitUntil(() => registry !== undefined, 5_000, "the registry");
  return { instance, registry: registry as unknown as TerminalRegistry };
}

async function open(client: TerminalClient): Promise<string> {
  client.send({ type: "create", cols: 100, rows: 30 });
  const result = await client.next("create-result");
  if (result["outcome"] !== "created") throw new Error(JSON.stringify(result));
  return result["id"] as string;
}

const textOf = (client: TerminalClient, session: string): string => frames(client, session).toString("utf8");
const PROMPT = "\x1b[?2004h";

describe("attaching and the live stream (FR-006, PD-5)", () => {
  it("gives the screen once, then every chunk as a binary frame of the session's identifier, in order and unchanged", async () => {
    const { instance } = await started();
    const { client } = await claimed(instance, await launch(instance));
    const id = await open(client);
    client.send({ type: "attach", session: id });
    await client.waitFor((c) => snapshotOf(c, id) !== undefined, "the snapshot");
    await waitUntil(() => textOf(client, id).includes(PROMPT) || (snapshotOf(client, id)?.data ?? "").length > 0, 10_000, "the prompt");
    client.send({ type: "input", session: id, data: "echo STREAMED-123\n" });
    await waitUntil(() => textOf(client, id).includes("STREAMED-123\r\n"), 10_000, "the echo");
    const first = client.binary[0] as Buffer;
    expect(first[0]).toBe(1);
    expect(first.subarray(1, 17).toString("hex")).toBe(id);
    for (const frame of client.binary) expect(frame.length - 17).toBeLessThanOrEqual(64 * 1024);
    expect(client.of("snapshot")).toHaveLength(1);
  });

  it("restores a screen on attach that equals a reference fed the output, and then continues live without a gap or a repeat", async () => {
    const { instance, registry } = await started();
    const { client } = await claimed(instance, await launch(instance));
    const id = await open(client);
    const session = registry.get(id);
    const record: Buffer[] = [];
    session?.onOutput((chunk) => record.push(Buffer.from(chunk)));
    client.send({ type: "input", session: id, data: `${harness.command("counter.mjs")}\n` });
    await waitUntil(() => Buffer.concat(record).toString().includes("COUNT 8"), 10_000, "the counter");
    client.send({ type: "attach", session: id });
    await client.waitFor((c) => snapshotOf(c, id) !== undefined, "the snapshot");
    await waitUntil(() => textOf(client, id).includes("COUNT 25"), 10_000, "output after the snapshot");
    client.send({ type: "input", session: id, data: "\x03" });
    await waitUntil(() => textOf(client, id).includes("^C"), 10_000, "the interrupt");
    await settledIdle(session as NonNullable<typeof session>);
    await new Promise((resolve) => setTimeout(resolve, 200));
    const snapshot = snapshotOf(client, id) as { data: string; cols: number; rows: number };
    const mine = referenceEmulator(snapshot.cols, snapshot.rows);
    await feed(mine, snapshot.data);
    await feed(mine, frames(client, id));
    const reference = referenceEmulator(100, 30);
    await feed(reference, Buffer.concat(record));
    expect(contractOf(mine)).toEqual(contractOf(reference));
  });

  it("refuses to attach to a session that was never issued by closing that connection, and ignores a late attach to one that was closed", async () => {
    const { instance } = await started();
    const launched = await launch(instance);
    const { client, capability } = await claimed(instance, launched);
    const id = await open(client);
    client.send({ type: "close", session: id, confirmed: true });
    await client.next("close-result");
    client.send({ type: "attach", session: id });
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(client.isClosed).toBe(false);
    const probe = await authenticated(instance, launched.cookie, capability);
    probe.send({ type: "attach", session: "e".repeat(32) });
    expect((await probe.closed).code).toBe(1008);
  });
});

describe("terminal queries (PD-9, FR-006, FR-021)", () => {
  it("are answered only by the active page: the reply of another page is dropped, the active page's reaches the program", async () => {
    const { instance } = await started();
    const launched = await launch(instance);
    const { client: active, capability } = await claimed(instance, launched);
    const other = await authenticated(instance, launched.cookie, capability);
    const id = await open(active);
    active.send({ type: "attach", session: id });
    other.send({ type: "attach", session: id });
    await waitUntil(() => snapshotOf(active, id) !== undefined && snapshotOf(other, id) !== undefined, 10_000, "both snapshots");
    active.send({ type: "input", session: id, data: `${harness.command("query.mjs")}\n` });
    await waitUntil(() => textOf(other, id).includes("\x1b[6n") && textOf(active, id).includes("\x1b[6n"), 10_000, "the query reaching both pages");
    other.send({ type: "input", session: id, data: "\x1b[1;1R" });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(textOf(active, id)).not.toContain("REPLY");
    active.send({ type: "input", session: id, data: "\x1b[9;9R" });
    await waitUntil(() => textOf(other, id).includes("REPLY"), 10_000, "the reply of the active page");
    expect(textOf(other, id)).toContain('REPLY "\\u001b[9;9R"');
    expect(textOf(active, id)).toBe(textOf(other, id));
  });
});

describe("flow control (FR-008, PD-6, AC-009, AC-031)", () => {
  it("holds the program back while the page does not acknowledge, within the bound, and delivers everything in order once it does", async () => {
    const { instance } = await started({ attachmentUnackedBytes: 64 * 1024, connectionUnackedBytes: 128 * 1024 });
    const { client } = await claimed(instance, await launch(instance));
    const id = await open(client);
    client.send({ type: "attach", session: id });
    await client.waitFor((c) => snapshotOf(c, id) !== undefined, "the snapshot");
    const size = 4 * 1024 * 1024;
    client.send({ type: "input", session: id, data: `${harness.command("flood.mjs", String(size))}\n` });
    await waitUntil(() => textOf(client, id).includes("00000000 x"), 10_000, "the flood to start");
    // Without acknowledgments the stream stops near the bound (the program is held back), and stays stopped.
    await new Promise((resolve) => setTimeout(resolve, 700));
    const stopped = frames(client, id).length;
    expect(stopped).toBeGreaterThan(64 * 1024);
    expect(stopped).toBeLessThan(64 * 1024 + 1024 * 1024);
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(frames(client, id).length).toBe(stopped);
    // Acknowledging everything received lets it run to the end, losslessly.
    let acked = 0;
    const pump = setInterval(() => {
      const received = frames(client, id).length;
      if (received > acked) {
        client.send({ type: "ack", session: id, bytes: received - acked });
        acked = received;
      }
    }, 10);
    try {
      await waitUntil(() => /FLOOD-END [0-9a-f]{64} \d+/.test(textOf(client, id)), 60_000, "the flood to finish");
    } finally {
      clearInterval(pump);
    }
    const all = frames(client, id);
    const marker = all.indexOf("\nFLOOD-END ");
    const trailer = /FLOOD-END ([0-9a-f]{64}) (\d+)/.exec(all.toString("utf8", marker));
    const body = all.subarray(all.indexOf("00000000 x"), marker);
    expect(Number(trailer?.[2])).toBe(size);
    const written = Buffer.from(body.toString("latin1").replace(/\r+\n/g, "\n").replace(/\r$/, ""), "latin1");
    expect(createHash("sha256").update(written).digest("hex")).toBe(trailer?.[1]);
  });

  it("prepares at most two snapshots at a time: the others wait their turn, in order, and every page still gets its screen", async () => {
    const { instance, registry } = await started();
    const launched = await launch(instance);
    const { client: first, capability } = await claimed(instance, launched);
    const id = await open(first);
    const session = registry.get(id);
    await waitUntil(() => (session?.seq ?? 0) > 0, 10_000, "the prompt");
    let running = 0;
    let most = 0;
    const real = session?.snapshot.bind(session);
    if (session !== undefined && real !== undefined) {
      session.snapshot = async () => {
        running += 1;
        most = Math.max(most, running);
        await new Promise((resolve) => setTimeout(resolve, 40));
        try {
          return await real();
        } finally {
          running -= 1;
        }
      };
    }
    const pages = await Promise.all(Array.from({ length: 6 }, () => authenticated(instance, launched.cookie, capability)));
    for (const page of pages) page.send({ type: "attach", session: id });
    await waitUntil(() => pages.every((page) => snapshotOf(page, id) !== undefined), 15_000, "every snapshot");
    expect(most).toBe(2);
    expect(registry.snapshotsInPreparation).toBe(0);
  });
});
