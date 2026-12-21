import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { StopConnection, StopControl, parseStopRequest } from "../src/server/launcher/stop.js";
import type { StopTerminals } from "../src/server/launcher/stop.js";
import type { IdleState } from "../src/server/terminal/session.js";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { LOCK_FILE } from "./project.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { TerminalClient, authenticated, claimed, launch } from "./terminal-client.js";
import { createHarness, settledIdle, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2.2/005, slice 2 (PD-5; FR-021, FR-022; AC-019, AC-020): Stop from the page. The counts and tickets alone, then a real instance: what a stop ends, what it refuses, and what a
// changed set of terminals does.

vi.setConfig({ testTimeout: 60_000 });

interface Fake {
  id: string;
  agent: boolean;
  idle: IdleState | "never";
}

const fake = (list: Fake[]): { terminals: StopTerminals; list: Fake[]; refused: () => number } => {
  let refused = 0;
  return {
    list,
    refused: () => refused,
    terminals: {
      running: () => list.map(({ id, agent }) => ({ id, agent })),
      idle: (id) => {
        const idle = list.find((item) => item.id === id)?.idle;
        return idle === "never" ? new Promise<IdleState>(() => undefined) : Promise.resolve(idle ?? "unknown");
      },
      refuseNew: () => void refused++,
    },
  };
};

describe("what would end (FR-022)", () => {
  it("counts the running terminals, those with an agent, and the shells without one that are not known to be idle", async () => {
    const { terminals } = fake([
      { id: "c", agent: true, idle: "busy" },
      { id: "a", agent: false, idle: "idle" },
      { id: "b", agent: false, idle: "busy" },
      { id: "d", agent: false, idle: "unknown" },
    ]);
    expect(await new StopControl(terminals, () => undefined).look()).toEqual({ ids: ["a", "b", "c", "d"], terminals: 4, agents: 1, busy: 2 });
  });

  it("counts a shell that does not answer within the bound as busy, and answers then", async () => {
    const { terminals } = fake([{ id: "a", agent: false, idle: "never" }]);
    expect(await new StopControl(terminals, () => undefined, 30).look()).toMatchObject({ terminals: 1, busy: 1 });
  });

  it("is all zero with no terminal", async () => {
    expect(await new StopControl(fake([]).terminals, () => undefined).look()).toEqual({ ids: [], terminals: 0, agents: 0, busy: 0 });
  });
});

describe("the two messages (PD-5)", () => {
  it("accepts exactly the two shapes and nothing else", () => {
    expect(parseStopRequest('{"type":"studio-stop-ask"}')).toEqual({ type: "studio-stop-ask" });
    expect(parseStopRequest(`{"type":"studio-stop","ticket":"${"a".repeat(32)}"}`)).toEqual({ type: "studio-stop", ticket: "a".repeat(32) });
    for (const text of ['{"type":"studio-stop-ask","now":true}', '{"type":"studio-stop"}', '{"type":"studio-stop","ticket":"short"}', `{"type":"studio-stop","ticket":"${"A".repeat(32)}"}`, `{"type":"studio-stop","ticket":"${"a".repeat(32)}","force":true}`, '{"type":"studio-stop-now"}', "[]", "null", "{"]) {
      expect(parseStopRequest(text), text).toBeUndefined();
    }
  });
});

const conversation = (control: StopControl): { connection: StopConnection; said: Array<Record<string, unknown>>; refused: () => number; next(): Promise<Record<string, unknown>> } => {
  const said: Array<Record<string, unknown>> = [];
  let refused = 0;
  let read = 0;
  const connection = new StopConnection(control, { send: (text) => void said.push(JSON.parse(text) as Record<string, unknown>), refuse: () => void refused++ });
  return {
    connection,
    said,
    refused: () => refused,
    async next() {
      await waitUntil(() => said.length > read, 5_000, "an answer");
      return said[read++] as Record<string, unknown>;
    },
  };
};

describe("the ticket stands for the set of terminals the user saw (PD-5, FR-022)", () => {
  const two = (): Fake[] => [{ id: "a", agent: false, idle: "idle" }, { id: "b", agent: true, idle: "busy" }];
  const stopping = (list: Fake[]): { requests: () => number; refused: () => number; talk: ReturnType<typeof conversation> } => {
    let requests = 0;
    const kit = fake(list);
    return { requests: () => requests, refused: kit.refused, talk: conversation(new StopControl(kit.terminals, () => void requests++)) };
  };
  const stop = (ticket: unknown): string => JSON.stringify({ type: "studio-stop", ticket });

  it("stops once when nothing changed: it says so first, then asks for the shutdown", async () => {
    const { talk, requests, refused } = stopping(two());
    talk.connection.receiveText('{"type":"studio-stop-ask"}');
    const summary = await talk.next();
    expect(summary).toMatchObject({ type: "studio-stop-summary", terminals: 2, agents: 1, busy: 0 });
    talk.connection.receiveText(stop(summary["ticket"]));
    expect(await talk.next()).toEqual({ type: "studio-stop-accepted" });
    expect([requests(), refused()]).toEqual([1, 1]);
    talk.connection.receiveText('{"type":"studio-stop-ask"}');
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(talk.said).toHaveLength(2);
  });

  it("asks again, and stops nothing, when one terminal was replaced by another so that the total is unchanged", async () => {
    const list = two();
    const { talk, requests, refused } = stopping(list);
    talk.connection.receiveText('{"type":"studio-stop-ask"}');
    const summary = await talk.next();
    list.splice(0, 1, { id: "z", agent: false, idle: "idle" });
    talk.connection.receiveText(stop(summary["ticket"]));
    const again = await talk.next();
    expect(again).toMatchObject({ type: "studio-stop-summary", terminals: 2, agents: 1, busy: 0 });
    expect(again["ticket"]).not.toBe(summary["ticket"]);
    expect([requests(), refused()]).toEqual([0, 0]);
    talk.connection.receiveText(stop(again["ticket"]));
    expect(await talk.next()).toEqual({ type: "studio-stop-accepted" });
  });

  it.each([
    ["a terminal was added", (list: Fake[]) => void list.push({ id: "c", agent: false, idle: "idle" })],
    ["a terminal ended", (list: Fake[]) => void list.pop()],
    ["a shell became busy", (list: Fake[]) => void ((list[0] as Fake).idle = "busy")],
  ])("asks again when %s", async (_name, change) => {
    const list = two();
    const { talk, requests } = stopping(list);
    talk.connection.receiveText('{"type":"studio-stop-ask"}');
    const summary = await talk.next();
    change(list);
    talk.connection.receiveText(stop(summary["ticket"]));
    expect((await talk.next())["type"]).toBe("studio-stop-summary");
    expect(requests()).toBe(0);
  });

  it("answers a ticket it never gave, or one already used, with the counts again", async () => {
    const { talk, requests } = stopping(two());
    talk.connection.receiveText(stop("f".repeat(32)));
    expect((await talk.next())["type"]).toBe("studio-stop-summary");
    talk.connection.receiveText('{"type":"studio-stop-ask"}');
    const first = await talk.next();
    talk.connection.receiveText('{"type":"studio-stop-ask"}');
    await talk.next();
    talk.connection.receiveText(stop(first["ticket"]));
    expect((await talk.next())["type"]).toBe("studio-stop-summary");
    expect(requests()).toBe(0);
  });

  it("refuses a malformed message", () => {
    const { talk } = stopping(two());
    talk.connection.receiveText('{"type":"studio-stop","ticket":1}');
    expect(talk.refused()).toBe(1);
  });
});

describe("Stop on a real instance (AC-019, AC-020)", () => {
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

  async function started(): Promise<{ instance: TestInstance; registry: TerminalRegistry }> {
    let registry: TerminalRegistry | undefined;
    const instance = await startInstance({ hooks: { terminal: { shell: harness.shellPorts, control: (created) => void (registry = created) } } });
    running.push(instance);
    await waitUntil(() => registry !== undefined, 5_000, "the registry");
    return { instance, registry: registry as unknown as TerminalRegistry };
  }

  async function open(client: TerminalClient, registry: TerminalRegistry): Promise<string> {
    client.send({ type: "create", cols: 100, rows: 30 });
    const result = await client.next("create-result");
    if (result["outcome"] !== "created") throw new Error(JSON.stringify(result));
    const id = result["id"] as string;
    const session = registry.get(id);
    if (session === undefined) throw new Error("no session");
    await settledIdle(session);
    return id;
  }

  const listening = (port: number): Promise<boolean> =>
    new Promise((resolve) => {
      const socket = net.connect({ host: "127.0.0.1", port }, () => {
        socket.destroy();
        resolve(true);
      });
      socket.on("error", () => resolve(false));
    });

  it("refuses a connection that holds only the session cookie, and stops nothing", async () => {
    const { instance } = await started();
    const session = await launch(instance);
    for (const message of ['{"type":"studio-stop-ask"}', `{"type":"studio-stop","ticket":"${"a".repeat(32)}"}`]) {
      const client = new TerminalClient(instance, session.cookie);
      await client.opened;
      client.send(message);
      expect(await client.closed).toEqual({ code: 1008, reason: "refused" });
      expect(client.of("refused")).toHaveLength(1);
      expect(client.of("studio-stop-summary")).toHaveLength(0);
    }
    expect(await listening(instance.port)).toBe(true);
  });

  it("asks again when a terminal was replaced while the question was open, and on confirmation ends every terminal, closes every page with 4001, and leaves no lock and no listener", async () => {
    const { instance, registry } = await started();
    const session = await launch(instance);
    const { client, capability } = await claimed(instance, session);
    const other = await authenticated(instance, session.cookie, capability);
    const first = await open(client, registry);
    const busy = await open(client, registry);
    client.send({ type: "activate", session: busy });
    client.send({ type: "input", session: busy, data: "sleep 600\n" });
    await waitUntil(async () => (await registry.get(busy)?.idle()) === "busy", 20_000, "the busy shell");

    client.send({ type: "studio-stop-ask" });
    const summary = await client.next("studio-stop-summary");
    expect(summary).toMatchObject({ terminals: 2, agents: 0, busy: 1 });

    // another page replaces the idle shell: the total is the same, one identity differs
    await open(other, registry);
    other.send({ type: "close", session: first, confirmed: true });
    await other.waitFor((c) => c.of("close-result").some((message) => message["outcome"] === "closed"), "the close");
    await waitUntil(() => registry.size === 2, 10_000, "two terminals again");

    client.send({ type: "studio-stop", ticket: summary["ticket"] as string });
    const again = await client.next("studio-stop-summary");
    expect(again).toMatchObject({ terminals: 2, agents: 0, busy: 1 });
    expect(registry.size).toBe(2);
    expect(await listening(instance.port)).toBe(true);

    const sessions = [...registry.list()].map((item) => registry.get(item.id));
    const began = Date.now();
    client.send({ type: "studio-stop", ticket: again["ticket"] as string });
    await client.next("studio-stop-accepted");
    expect(await instance.result).toEqual({ status: "stopped" });
    expect(Date.now() - began).toBeLessThan(7_000);
    expect((await client.closed).code).toBe(4001);
    expect((await other.closed).code).toBe(4001);
    for (const ended of sessions) expect(ended?.state).not.toBe("running");
    expect(existsSync(path.join(instance.root, LOCK_FILE))).toBe(false);
    expect(await listening(instance.port)).toBe(false);
  });

  it("stops with no terminal at all, with the same result as a signal", async () => {
    const { instance } = await started();
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    client.send({ type: "studio-stop-ask" });
    const summary = await client.next("studio-stop-summary");
    expect(summary).toMatchObject({ terminals: 0, agents: 0, busy: 0 });
    client.send({ type: "studio-stop", ticket: summary["ticket"] as string });
    expect(await instance.result).toEqual({ status: "stopped" });
    expect(existsSync(path.join(instance.root, LOCK_FILE))).toBe(false);
  });
});
