import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { authenticated, claimed, frames, launch, screenBytes, snapshotOf } from "./terminal-client.js";
import type { TerminalClient } from "./terminal-client.js";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";
import { contractOf, feed, referenceEmulator } from "./terminal-reference.js";

// Story v2/004, slice 6 (FR-008, FR-012, FR-013, PD-5, PD-6, R-5, R-13; AC-013, AC-014): sessions belong to the instance. A page that drops
// finds its session running and its screen restored (exactly the PD-5 contract); several pages see the same sessions; a page that lags is
// not allowed to stall the program, and is given a fresh screen when it catches up. Raw clients and real sessions.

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

/** Everything each session wrote since its creation, recorded the moment it is created (the independent oracle: no page is involved). */
const recorded = new Map<string, Buffer[]>();

async function started(tuning: Record<string, number> = {}): Promise<{ instance: TestInstance; registry: TerminalRegistry }> {
  let registry: TerminalRegistry | undefined;
  const instance = await startInstance({
    hooks: {
      terminal: {
        shell: harness.shellPorts,
        control: (created) => {
          registry = created;
          created.subscribe(() => {
            for (const item of created.list()) {
              if (recorded.has(item.id)) continue;
              const chunks: Buffer[] = [];
              recorded.set(item.id, chunks);
              created.get(item.id)?.onOutput((chunk) => chunks.push(Buffer.from(chunk)));
            }
          });
        },
        tuning,
      },
    },
  });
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

/** The page's screen (snapshot then frames) fed to a reference emulator, as the contract of PD-5. */
async function pageContract(client: TerminalClient, session: string): Promise<unknown> {
  const screen = screenBytes(client, session);
  if (screen === undefined) throw new Error("no snapshot");
  const term = referenceEmulator(screen.snapshot.cols, screen.snapshot.rows);
  await feed(term, screen.snapshot.data);
  await feed(term, screen.after);
  return contractOf(term);
}

describe("a page that drops and comes back (FR-012, AC-013)", () => {
  it("finds the session running and its screen restored on the contract: the alternate screen with attributes, modes and a positioned cursor; output produced while it was away appears", async () => {
    const { instance, registry } = await started();
    const launched = await launch(instance);
    const { client: watcher, capability } = await claimed(instance, launched);
    const alt = await open(watcher);
    const counter = await open(watcher);
    const record: Record<string, Buffer[]> = { [alt]: recorded.get(alt) ?? [], [counter]: recorded.get(counter) ?? [] };
    const gone = await authenticated(instance, launched.cookie, capability);
    for (const id of [alt, counter]) gone.send({ type: "attach", session: id });
    watcher.send({ type: "input", session: alt, data: `${harness.command("altscreen.mjs")}\n` });
    watcher.send({ type: "input", session: counter, data: `${harness.command("counter.mjs")}\n` });
    await waitUntil(() => Buffer.concat(record[alt] ?? []).toString().includes("\x1b[7;20H") && Buffer.concat(record[counter] ?? []).toString().includes("COUNT 5"), 15_000, "the fixtures");
    const countBefore = Number(/COUNT (\d+)/g.exec(Buffer.concat(record[counter] ?? []).toString().slice(-30))?.[1] ?? 0);

    // The page drops without a close frame, as a crashed tab would.
    gone.socket.terminate();
    await gone.closed;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(registry.get(alt)?.state).toBe("running");
    expect(registry.get(counter)?.state).toBe("running");

    const back = await authenticated(instance, launched.cookie, capability);
    const list = back.of("terminals").at(-1) as { items: Array<{ id: string; state: string }> };
    expect(list.items.map((item) => [item.id, item.state])).toEqual([[alt, "running"], [counter, "running"]]);
    for (const id of [alt, counter]) back.send({ type: "attach", session: id });
    await waitUntil(() => snapshotOf(back, alt) !== undefined && snapshotOf(back, counter) !== undefined, 10_000, "both screens");
    await waitUntil(() => textOf(back, counter).includes(`COUNT ${String(countBefore + 15)}`) || Number(/COUNT (\d+)/g.exec(textOf(back, counter).slice(-40))?.[1] ?? 0) > countBefore + 12, 10_000, "the counter to go on");
    // The counter advanced while the page was away, and what follows the screen is exactly what follows, without a gap or a repeat.
    const screen = screenBytes(back, counter);
    const last = [...(snapshotOf(back, counter)?.data ?? "").matchAll(/COUNT (\d+)/g)].at(-1);
    const firstAfter = /COUNT (\d+)/.exec(screen?.after.toString("utf8") ?? "");
    expect(Number(last?.[1])).toBeGreaterThan(countBefore);
    expect(Number(firstAfter?.[1])).toBeLessThanOrEqual(Number(last?.[1]) + 2);
    expect(Number(firstAfter?.[1])).toBeGreaterThanOrEqual(Number(last?.[1]));
    // The alternate screen is restored exactly on the contract of PD-5.
    const reference = referenceEmulator(100, 30);
    await feed(reference, Buffer.concat(record[alt] ?? []));
    expect(await pageContract(back, alt)).toEqual(contractOf(reference));
    expect(snapshotOf(back, alt)?.truncated).toBe(false);
  });

  it("says when history was dropped: truncated only once more lines scrolled out than the bound", async () => {
    const { instance } = await started({ scrollbackLines: 10 });
    const { client } = await claimed(instance, await launch(instance));
    const id = await open(client);
    client.send({ type: "attach", session: id });
    await waitUntil(() => snapshotOf(client, id) !== undefined, 10_000, "the first screen");
    // The wait is for the last line of the output, which begins after a line break: the typed command's own echo ends in the same digits, and a snapshot taken at the echo
    // (a fast shell prints it before `seq` has run) would be taken before anything scrolled out.
    client.send({ type: "input", session: id, data: "seq 1 4\n" });
    await waitUntil(() => textOf(client, id).includes("\r\n4\r\n"), 10_000, "a few lines");
    client.send({ type: "attach", session: id });
    await waitUntil(() => client.of("snapshot").length === 2, 10_000, "a second screen");
    expect(client.of("snapshot")[1]?.["truncated"]).toBe(false);
    client.send({ type: "input", session: id, data: "seq 1 200\n" });
    await waitUntil(() => textOf(client, id).includes("\r\n200\r\n"), 10_000, "many lines");
    client.send({ type: "attach", session: id });
    await waitUntil(() => client.of("snapshot").length === 3, 10_000, "a third screen");
    expect(client.of("snapshot")[2]?.["truncated"]).toBe(true);
  });
});

describe("several pages of one instance (FR-013, AC-014)", () => {
  it("show the same sessions and output; input from either reaches the program; the size follows the most recently active page; closing a page changes no session; ending or closing is shown to both", async () => {
    const { instance, registry } = await started();
    const launched = await launch(instance);
    const { client: first, capability } = await claimed(instance, launched);
    const second = await authenticated(instance, launched.cookie, capability);
    const id = await open(first);
    const other = await open(first);
    for (const page of [first, second]) page.send({ type: "attach", session: id });
    await waitUntil(() => snapshotOf(first, id) !== undefined && snapshotOf(second, id) !== undefined, 10_000, "both screens");
    first.send({ type: "input", session: id, data: "echo FROM-ONE\n" });
    await waitUntil(() => textOf(first, id).includes("FROM-ONE\r\n") && textOf(second, id).includes("FROM-ONE\r\n"), 10_000, "output on both pages");
    second.send({ type: "activate", session: id });
    second.send({ type: "input", session: id, data: "echo FROM-TWO\n" });
    await waitUntil(() => textOf(first, id).includes("FROM-TWO\r\n") && textOf(second, id).includes("FROM-TWO\r\n"), 10_000, "the second page's input");
    expect(textOf(first, id)).toBe(textOf(second, id));
    // The size follows the page that was most recently active.
    first.send({ type: "activate", session: id });
    first.send({ type: "resize", session: id, cols: 110, rows: 33 });
    await waitUntil(() => registry.get(id)?.cols === 110, 5_000, "the first page's size");
    second.send({ type: "activate", session: id });
    second.send({ type: "resize", session: id, cols: 90, rows: 25 });
    await waitUntil(() => registry.get(id)?.cols === 90 && registry.get(id)?.rows === 25, 5_000, "the second page's size");
    first.send({ type: "resize", session: id, cols: 70, rows: 20 });
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect([registry.get(id)?.cols, registry.get(id)?.rows]).toEqual([90, 25]);
    // Closing a page leaves the sessions; the other page sees one close.
    second.close();
    await second.closed;
    expect(registry.size).toBe(2);
    first.send({ type: "close", session: other, confirmed: true });
    await first.next("close-result");
    expect((first.of("terminals").at(-1) as { items: Array<{ id: string }> }).items.map((item) => item.id)).toEqual([id]);
  });

  it("shows a session that ended by itself, with how, to every page", async () => {
    const { instance } = await started();
    const launched = await launch(instance);
    const { client: first, capability } = await claimed(instance, launched);
    const second = await authenticated(instance, launched.cookie, capability);
    const id = await open(first);
    await new Promise((resolve) => setTimeout(resolve, 600));
    first.send({ type: "input", session: id, data: "exit 7\n" });
    for (const page of [first, second]) await waitUntil(() => (page.of("terminals").at(-1) as { items: Array<{ state: string; exit?: unknown }> }).items.some((item) => item.state === "ended" && JSON.stringify(item.exit) === '{"code":7}'), 10_000, "the end on every page");
  });
});

describe("a page that lags (PD-6, R-5)", () => {
  it("does not stall the program: after the lagging time it is sent nothing live, and when it catches up it is given a fresh screen and then the live stream", async () => {
    const { instance } = await started({ attachmentUnackedBytes: 32 * 1024, connectionUnackedBytes: 512 * 1024, laggingMs: 300, resyncBytes: 16 * 1024 });
    const { client } = await claimed(instance, await launch(instance));
    const id = await open(client);
    const record: Buffer[] = recorded.get(id) ?? [];
    client.send({ type: "attach", session: id });
    await waitUntil(() => snapshotOf(client, id) !== undefined, 10_000, "the first screen");
    const size = 3 * 1024 * 1024;
    client.send({ type: "input", session: id, data: `${harness.command("flood.mjs", String(size))}\n` });
    // Without acknowledgments the page is soon behind; after the lagging time the program is released and finishes on its own.
    await waitUntil(() => /FLOOD-END [0-9a-f]{64} \d+/.test(Buffer.concat(record).toString()), 30_000, "the program to finish while the page lags");
    const received = frames(client, id).length;
    expect(received).toBeLessThan(size / 2);
    expect(client.of("snapshot")).toHaveLength(1);
    // The page catches up: it acknowledges everything it holds and is given one fresh screen, then the live stream.
    client.send({ type: "ack", session: id, bytes: received });
    await waitUntil(() => client.of("snapshot").length === 2, 10_000, "the fresh screen");
    client.send({ type: "input", session: id, data: "echo AFTER-RESYNC\n" });
    await waitUntil(() => screenBytes(client, id)?.after.toString("utf8").includes("AFTER-RESYNC\r\n") === true, 10_000, "the live stream after the screen");
    await new Promise((resolve) => setTimeout(resolve, 300));
    const reference = referenceEmulator(100, 30);
    await feed(reference, Buffer.concat(record));
    expect(await pageContract(client, id)).toEqual(contractOf(reference));
  });
});
