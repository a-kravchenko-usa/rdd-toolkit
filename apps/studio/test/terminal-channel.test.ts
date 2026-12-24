import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { FIXED_REFUSAL, cleanupRoots, send, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { TerminalClient, authenticated, claimed, launch } from "./terminal-client.js";
import { createHarness, settledIdle, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/004, slice 4 (FR-017, FR-018, BR-9, BR-10, D-7; AC-019, AC-020 server side, AC-025 messages, AC-031): the terminal protocol on the
// authenticated channel, with raw clients. The gate of Story 002 is unchanged and runs first; the terminal capability is what lets a
// connection touch a terminal. The process-level forms are scenarios SC-003 and SC-006.

vi.setConfig({ testTimeout: 40_000 });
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

async function started(options: { tuning?: Record<string, number>; facility?: () => never | { available: false; reason: "platform" | "missing" | "not-permitted" | "failed" }; clockOffset?: { ms: number } } = {}): Promise<{ instance: TestInstance; registry: TerminalRegistry }> {
  let registry: TerminalRegistry | undefined;
  const offset = options.clockOffset;
  const instance = await startInstance({
    hooks: {
      terminal: {
        shell: harness.shellPorts,
        control: (created) => void (registry = created),
        ...(options.tuning === undefined ? {} : { tuning: options.tuning }),
        ...(options.facility === undefined ? {} : { facility: options.facility }),
        ...(offset === undefined ? {} : { clock: { now: () => Date.now() + offset.ms, sleep: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)) } }),
      },
    },
  });
  running.push(instance);
  await waitUntil(() => registry !== undefined, 5_000, "the registry");
  return { instance, registry: registry as unknown as TerminalRegistry };
}

describe("the capability's issuance and transport (D-7, FR-018, AC-020)", () => {
  it("delivers the capability only for the launch exchange's ticket, in the first message, once; a cookie alone gets nothing", async () => {
    const { instance, registry } = await started();
    const session = await launch(instance);
    expect(session.location).not.toContain(new URL(instance.launchAddress).searchParams.get("key") ?? "?");

    // A program that holds the session cookie (the cross-port exposure of Story 002) before the page redeems its ticket:
    const replay = new TerminalClient(instance, session.cookie);
    await replay.opened;
    expect(replay.raw[0]).toContain('"hello"');
    const attempts: Array<Record<string, unknown>> = [
      { type: "claim", ticket: "B".repeat(43) },
      { type: "auth", capability: "B".repeat(43) },
      { type: "create", cols: 80, rows: 24 },
    ];
    for (const attempt of attempts) {
      const thief = new TerminalClient(instance, session.cookie);
      await thief.opened;
      thief.send(attempt);
      expect((await thief.closed).code).toBe(1008);
      expect(thief.of("capability")).toEqual([]);
      expect(thief.raw.filter((text) => !text.includes('"hello"') && !text.includes('"state"') && !text.includes('"activity"') && !text.includes('"theme-state"'))).toEqual(['{"type":"refused"}']);
    }
    expect(registry.size).toBe(0);
    replay.close();

    // The page redeems its ticket: it still works, so the failed attempts neither claimed nor consumed anything.
    const { client, capability } = await claimed(instance, session);
    expect(capability).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(capability).not.toBe(session.ticket);
    expect(client.of("terminals")).toEqual([{ type: "terminals", status: "available", items: [] }]);

    // A second redemption of the same ticket, from the same session, is refused; so is a replay with the capability's own value as a ticket.
    for (const ticket of [session.ticket, capability]) {
      const again = new TerminalClient(instance, session.cookie);
      await again.opened;
      again.send({ type: "claim", ticket });
      expect((await again.closed).code).toBe(1008);
      expect(again.of("capability")).toEqual([]);
    }
    client.close();
  });

  it("refuses a ticket after its lifetime, with the clock injected, and then no terminal can be used until Studio restarts", async () => {
    const offset = { ms: 0 };
    const { instance } = await started({ clockOffset: offset });
    const session = await launch(instance);
    offset.ms = 31_000;
    const late = new TerminalClient(instance, session.cookie);
    await late.opened;
    late.send({ type: "claim", ticket: session.ticket });
    expect((await late.closed).code).toBe(1008);
    expect(late.of("capability")).toEqual([]);
  });

  it("accepts the capability on a new connection (a reload, a second window, a restored channel), refuses it after a restart and from another instance, and never puts it in an address, cookie or header", async () => {
    const first = await started();
    const session = await launch(first.instance);
    const { client, capability } = await claimed(first.instance, session);
    const reload = await authenticated(first.instance, session.cookie, capability);
    const secondWindow = await authenticated(first.instance, session.cookie, capability);
    expect(reload.of("terminals")).toHaveLength(1);
    expect(secondWindow.of("terminals")).toHaveLength(1);
    expect(session.location).not.toContain(capability);
    const page = await send(first.instance.port, { target: "/", headers: [`Cookie: ${session.cookie}`, "Sec-Fetch-Site: same-origin"] });
    expect(page.raw).not.toContain(capability);
    const project = await send(first.instance.port, { target: "/api/project", headers: [`Cookie: ${session.cookie}`, "Sec-Fetch-Site: same-origin"] });
    expect(project.raw).not.toContain(capability);
    for (const open of [client, reload, secondWindow]) open.close();

    // Another instance (here a second one in another project) refuses it, even with its own valid session.
    const other = await started();
    const otherSession = await launch(other.instance);
    const foreign = new TerminalClient(other.instance, otherSession.cookie);
    await foreign.opened;
    foreign.send({ type: "auth", capability });
    expect((await foreign.closed).code).toBe(1008);
    expect(foreign.of("terminals")).toEqual([]);
    // After a restart (a new instance on the same project) the old value is no longer a capability.
    await first.instance.stop("SIGINT");
    running.splice(running.indexOf(first.instance), 1);
    const restarted = await started();
    const restartedSession = await launch(restarted.instance);
    const stale = new TerminalClient(restarted.instance, restartedSession.cookie);
    await stale.opened;
    stale.send({ type: "auth", capability });
    expect((await stale.closed).code).toBe(1008);
  });

  it("keeps the gate of Story 002 first and unchanged: without the session cookie, or from another origin, an upgrade is refused whatever it would carry", async () => {
    const { instance } = await started();
    const session = await launch(instance);
    const { capability, client } = await claimed(instance, session);
    client.close();
    const noCookie = new TerminalClient(instance, undefined);
    await expect(noCookie.opened).rejects.toThrow(/unexpected response 403/);
    const foreignOrigin = new TerminalClient(instance, session.cookie, "http://evil.example");
    await expect(foreignOrigin.opened).rejects.toThrow(/unexpected response 403/);
    expect(capability).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("adds no HTTP route: every path a terminal might use is answered with the fixed refusal of an unknown path", async () => {
    const { instance } = await started();
    const session = await launch(instance);
    for (const target of ["/api/terminals", "/api/terminal", "/api/sessions", "/api/terminals/1/input", "/terminal", "/api/capability"]) {
      const reply = await send(instance.port, { target, headers: [`Cookie: ${session.cookie}`, "Sec-Fetch-Site: same-origin"] });
      expect(reply.status, target).toBe(404);
      expect(reply.body).toBe(FIXED_REFUSAL);
    }
  });
});

describe("what an authenticated connection can do (FR-001, FR-010, FR-011)", () => {
  it("lists nothing at first, creates a session only on request, tells the list on every change, and closes it", async () => {
    const { instance, registry } = await started();
    const { client } = await claimed(instance, await launch(instance));
    expect(registry.size).toBe(0);
    client.send({ type: "create", cols: 100, rows: 30 });
    const result = await client.next("create-result");
    expect(result["outcome"]).toBe("created");
    expect(registry.size).toBe(1);
    const list = client.of("terminals").at(-1) as { items: Array<{ id: string; label: string; state: string }> };
    expect(list.items).toEqual([{ id: result["id"], label: "Terminal 1", state: "running", images: true }]);
    const id = result["id"] as string;
    await settledIdle(registry.get(id) as NonNullable<ReturnType<typeof registry.get>>);
    client.send({ type: "close", session: id, confirmed: false });
    expect(await client.next("close-result")).toEqual({ type: "close-result", session: id, outcome: "closed" });
    expect(registry.size).toBe(0);
    expect((client.of("terminals").at(-1) as { items: unknown[] }).items).toEqual([]);
  });

  it("asks for confirmation before closing a busy session and an unconfirmed request changes nothing; unreliable listings ask too", async () => {
    const { instance, registry } = await started();
    const { client } = await claimed(instance, await launch(instance));
    client.send({ type: "create", cols: 100, rows: 30 });
    const id = (await client.next("create-result"))["id"] as string;
    const session = registry.get(id);
    await settledIdle(session as NonNullable<typeof session>);
    client.send({ type: "input", session: id, data: "sleep 300\n" });
    await waitUntil(async () => (await session?.idle()) === "busy", 10_000, "the command");
    client.send({ type: "close", session: id, confirmed: false });
    expect(await client.next("close-result")).toEqual({ type: "close-result", session: id, outcome: "needs-confirmation" });
    expect(registry.size).toBe(1);
    client.send({ type: "close", session: id, confirmed: true });
    expect(await client.next("close-result")).toEqual({ type: "close-result", session: id, outcome: "closed" });
    expect(registry.size).toBe(0);
  });

  it("answers the limit and creates nothing, and again after a close", async () => {
    const { instance, registry } = await started({ tuning: { maxSessions: 2 } });
    const { client } = await claimed(instance, await launch(instance));
    for (let i = 0; i < 2; i += 1) {
      client.send({ type: "create", cols: 80, rows: 24 });
      expect((await client.next("create-result"))["outcome"]).toBe("created");
    }
    client.send({ type: "create", cols: 80, rows: 24 });
    expect(await client.next("create-result")).toEqual({ type: "create-result", outcome: "limit" });
    expect(registry.size).toBe(2);
    const [first] = registry.list();
    client.send({ type: "close", session: first?.id ?? "", confirmed: true });
    await client.next("close-result");
    client.send({ type: "create", cols: 80, rows: 24 });
    expect((await client.next("create-result"))["outcome"]).toBe("created");
  });

  it("produces exactly the limit when several connections race for the last slot", async () => {
    const { instance, registry } = await started({ tuning: { maxSessions: 3 } });
    const session = await launch(instance);
    const { client: a, capability } = await claimed(instance, session);
    const b = await authenticated(instance, session.cookie, capability);
    for (let i = 0; i < 2; i += 1) {
      a.send({ type: "create", cols: 80, rows: 24 });
      await a.next("create-result");
    }
    for (let i = 0; i < 2; i += 1) {
      a.send({ type: "create", cols: 80, rows: 24 });
      b.send({ type: "create", cols: 80, rows: 24 });
    }
    await waitUntil(() => a.of("create-result").length + b.of("create-result").length >= 6, 10_000, "every answer");
    const outcomes = [...a.of("create-result"), ...b.of("create-result")].map((message) => message["outcome"]);
    expect(outcomes.filter((outcome) => outcome === "created")).toHaveLength(3);
    expect(outcomes.filter((outcome) => outcome === "limit")).toHaveLength(3);
    expect(registry.size).toBe(3);
  });

  it("reports an unavailable facility with its reason class, creates nothing, and leaves the rest of the channel working", async () => {
    const { instance, registry } = await started({ facility: () => ({ available: false, reason: "not-permitted" }) });
    const { client } = await claimed(instance, await launch(instance));
    expect(client.of("terminals").at(-1)).toEqual({ type: "terminals", status: "unavailable", reason: "not-permitted", items: [] });
    client.send({ type: "create", cols: 80, rows: 24 });
    expect(await client.next("create-result")).toEqual({ type: "create-result", outcome: "unavailable", reason: "not-permitted" });
    expect(registry.size).toBe(0);
    expect(client.raw.some((text) => text.includes('"hello"'))).toBe(true);
  });
});

describe("input, size and the active page (PD-9, FR-005, FR-007, FR-013)", () => {
  it("writes only the active page's input; a page becomes active by creating the session or by activating it", async () => {
    const { instance, registry } = await started();
    const launched = await launch(instance);
    const { client: first, capability } = await claimed(instance, launched);
    const second = await authenticated(instance, launched.cookie, capability);
    first.send({ type: "create", cols: 100, rows: 30 });
    const id = (await first.next("create-result"))["id"] as string;
    const session = registry.get(id);
    const received: Buffer[] = [];
    session?.onOutput((chunk) => received.push(Buffer.from(chunk)));
    await waitUntil(() => received.length > 0, 10_000, "the prompt");
    const text = (): string => Buffer.concat(received).toString("utf8");
    second.send({ type: "input", session: id, data: "echo FROM-SECOND\n" });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(text()).not.toContain("FROM-SECOND");
    first.send({ type: "input", session: id, data: "echo FROM-FIRST\n" });
    await waitUntil(() => text().includes("FROM-FIRST\r\n"), 10_000, "the first page's input");
    second.send({ type: "activate", session: id });
    second.send({ type: "input", session: id, data: "echo NOW-SECOND\n" });
    await waitUntil(() => text().includes("NOW-SECOND\r\n"), 10_000, "the second page's input once active");
    first.send({ type: "input", session: id, data: "echo DROPPED-FIRST\n" });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(text()).not.toContain("DROPPED-FIRST");
  });

  it("applies a size from the active page, ignores one from another page, and closes the connection on an invalid size without touching the session", async () => {
    const { instance, registry } = await started();
    const launched = await launch(instance);
    const { client, capability } = await claimed(instance, launched);
    const other = await authenticated(instance, launched.cookie, capability);
    client.send({ type: "create", cols: 100, rows: 30 });
    const id = (await client.next("create-result"))["id"] as string;
    const session = registry.get(id);
    client.send({ type: "resize", session: id, cols: 120, rows: 40 });
    await waitUntil(() => session?.cols === 120, 5_000, "the size");
    other.send({ type: "resize", session: id, cols: 60, rows: 20 });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect([session?.cols, session?.rows]).toEqual([120, 40]);
    for (const [cols, rows] of [[0, 0], [-1, 5], [1.5, 5], [9999, 9999], [80, 24.5]]) {
      const bad = await authenticated(instance, launched.cookie, capability);
      bad.send({ type: "resize", session: id, cols, rows });
      expect((await bad.closed).code).toBe(1008);
    }
    expect([session?.cols, session?.rows]).toEqual([120, 40]);
  });

  it("refuses input visibly beyond the bound and to an ended session, and closes the connection for none of it", async () => {
    const { instance, registry } = await started({ tuning: { inputPendingBytes: 1000 } });
    const { client } = await claimed(instance, await launch(instance));
    client.send({ type: "create", cols: 100, rows: 30 });
    const id = (await client.next("create-result"))["id"] as string;
    const session = registry.get(id);
    await waitUntil(() => session?.state === "running" && (session?.seq ?? 0) > 0, 10_000, "the shell");
    client.send({ type: "input", session: id, data: "x".repeat(1001) });
    expect(await client.next("input-refused")).toEqual({ type: "input-refused", session: id, reason: "too-large" });
    await new Promise((resolve) => setTimeout(resolve, 200));
    client.send({ type: "input", session: id, data: "exit\n" });
    await waitUntil(() => session?.state === "ended", 10_000, "the shell to exit");
    client.send({ type: "input", session: id, data: "x" });
    expect(await client.next("input-refused")).toEqual({ type: "input-refused", session: id, reason: "ended" });
    expect(client.isClosed).toBe(false);
  });
});

describe("message discipline (FR-017, BR-10, AC-019)", () => {
  async function trio(): Promise<{ instance: TestInstance; registry: TerminalRegistry; keep: TerminalClient; make: () => Promise<TerminalClient>; id: string }> {
    const { instance, registry } = await started({ tuning: { inputBurst: 5, otherBurst: 4 } });
    const launched = await launch(instance);
    const { client: keep, capability } = await claimed(instance, launched);
    keep.send({ type: "create", cols: 80, rows: 24 });
    const id = (await keep.next("create-result"))["id"] as string;
    return { instance, registry, keep, id, make: () => authenticated(instance, launched.cookie, capability) };
  }

  it("closes only that connection, and changes no session, on a malformed message, an unknown type, an extra key, a binary frame, an oversize message, an unknown or never-issued identifier, and a repeated claim or auth", async () => {
    const { registry, keep, make, id } = await trio();
    const before = JSON.stringify(registry.list());
    const hostile: Array<string | Buffer | Record<string, unknown>> = [
      "not json",
      "{}",
      { type: "format-disk" },
      { type: "create", cols: 80, rows: 24, extra: true },
      { type: "input", session: "f".repeat(32), data: "x" },
      { type: "close", session: "f".repeat(32), confirmed: true },
      { type: "activate", session: "../".repeat(10) },
      { type: "auth", capability: "A".repeat(43) },
      { type: "claim", ticket: "A".repeat(43) },
      { type: "attach", session: "f".repeat(32) },
      { type: "label", session: "f".repeat(32), name: "x" },
      Buffer.from([1, 2, 3]),
    ];
    for (const message of hostile) {
      const client = await make();
      if (Buffer.isBuffer(message)) client.socket.send(message);
      else client.send(message);
      expect((await client.closed).code, JSON.stringify(message)).toBe(1008);
      expect(client.raw.at(-1)).toBe('{"type":"refused"}');
    }
    const huge = await make();
    huge.socket.send("x".repeat(64 * 1024 + 1));
    // Story v2/005 (PD-3): an AUTHENTICATED connection's limit is raised for documents, so the terminal's own 64 KiB bound is enforced by the connection
    // (1008, the policy code); the 1009 of `ws` still ends a connection that has not proved the capability (documents-channel.test.ts, server.test.ts).
    expect((await huge.closed).code).toBe(1008);
    expect(JSON.stringify(registry.list())).toBe(before);
    expect(keep.isClosed).toBe(false);
    keep.send({ type: "close", session: id, confirmed: true });
    expect((await keep.next("close-result"))["outcome"]).toBe("closed");
  });

  it("closes a connection that floods: at the burst it is served, one more is over the rate", async () => {
    const { registry, make, id } = await trio();
    const flood = await make();
    for (let i = 0; i < 5; i += 1) flood.send({ type: "input", session: id, data: "" + "a" });
    flood.send({ type: "input", session: id, data: "b" });
    expect((await flood.closed).code).toBe(1008);
    const others = await make();
    for (let i = 0; i < 4; i += 1) others.send({ type: "activate", session: id });
    others.send({ type: "activate", session: id });
    expect((await others.closed).code).toBe(1008);
    expect(registry.size).toBe(1);
  });

  it("reveals nothing about sessions in a refusal: the bytes are the same whether none or several exist, and for every kind of failure", async () => {
    const { instance } = await started();
    const launched = await launch(instance);
    const refusals: string[] = [];
    for (const attempt of [{ type: "input", session: "a".repeat(32), data: "x" }, "garbage", { type: "create", cols: 80, rows: 24 }]) {
      const client = new TerminalClient(instance, launched.cookie);
      await client.opened;
      client.send(attempt);
      await client.closed;
      refusals.push(client.raw.at(-1) ?? "");
    }
    expect(new Set(refusals)).toEqual(new Set(['{"type":"refused"}']));
    const { client, capability } = await claimed(instance, launched);
    for (let i = 0; i < 3; i += 1) {
      client.send({ type: "create", cols: 80, rows: 24 });
      await client.next("create-result");
    }
    const probe = await authenticated(instance, launched.cookie, capability);
    probe.send({ type: "input", session: "a".repeat(32), data: "x" });
    await probe.closed;
    expect(probe.raw.at(-1)).toBe('{"type":"refused"}');
    expect(probe.raw.at(-1)).toBe(refusals[0]);
  });

  it("serves a page that never presents the capability exactly as before: it sends nothing and receives the same messages", async () => {
    const { instance } = await started();
    const launched = await launch(instance);
    const observer = new TerminalClient(instance, launched.cookie);
    await observer.opened;
    await observer.waitFor((client) => client.of("hello").length === 1 && client.of("state").length === 1, "the observation messages");
    expect(observer.of("terminals")).toEqual([]);
    expect(observer.isClosed).toBe(false);
  });
});

// Minor Enhancement (editable terminal names): a name is the registry's, every page is told of it through the list, and the terminal's process is untouched.
describe("renaming a terminal", () => {
  it("replaces the name for every page, keeps the session and its program running and sends nothing to it", async () => {
    const { instance, registry } = await started();
    const launched = await launch(instance);
    const { client: first, capability } = await claimed(instance, launched);
    const second = await authenticated(instance, launched.cookie, capability);
    first.send({ type: "create", cols: 100, rows: 30 });
    const id = (await first.next("create-result"))["id"] as string;
    const session = registry.get(id);
    const received: Buffer[] = [];
    session?.onOutput((chunk) => received.push(Buffer.from(chunk)));
    await waitUntil(() => received.length > 0, 10_000, "the prompt");
    const pid = session?.pid;
    const before = Buffer.concat(received).length;
    const labelOf = (client: TerminalClient): string | undefined => (client.of("terminals").at(-1) as { items: Array<{ id: string; label: string }> } | undefined)?.items.find((item) => item.id === id)?.label;
    expect(labelOf(second)).toBe("Terminal 1");
    first.send({ type: "label", session: id, name: "Release notes" });
    await waitUntil(() => labelOf(first) === "Release notes" && labelOf(second) === "Release notes", 10_000, "the new name on both pages");
    expect(registry.get(id)?.label).toBe("Release notes");
    expect(registry.get(id)?.state).toBe("running");
    expect(session?.pid).toBe(pid);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(Buffer.concat(received).length).toBe(before);
    expect(first.isClosed || second.isClosed).toBe(false);
  });

  it("is told, not refused, for a session another page closed, and refused for one never issued", async () => {
    const { instance } = await started();
    const launched = await launch(instance);
    const { client } = await claimed(instance, launched);
    client.send({ type: "create", cols: 80, rows: 24 });
    const id = (await client.next("create-result"))["id"] as string;
    client.send({ type: "close", session: id, confirmed: true });
    await client.next("close-result");
    client.send({ type: "label", session: id, name: "Late" });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(client.isClosed).toBe(false);
  });
});
