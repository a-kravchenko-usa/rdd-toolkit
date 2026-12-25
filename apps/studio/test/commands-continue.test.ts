import { readFileSync, renameSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { BOOK_LIMIT, ConversationBook } from "../src/server/conversations.js";
import type { TerminalSession } from "../src/server/terminal/session.js";
import { cleanupRoots, sleep } from "./clients.js";
import { STORY, answer, createCommandsBench, dispatch, planStory } from "./commands-harness.js";
import type { CommandsBench, Running } from "./commands-harness.js";
import { madeRoots } from "./records-helpers.js";
import { TerminalClient, authenticated } from "./terminal-client.js";
import { waitUntil } from "./terminal-harness.js";

// Story v2/010, slice 4 (VC-04, VC-05, VC-10, VC-13, VC-14, continuation parts; FR-013, FR-017; AC-013, AC-017, AC-018): continuing a
// conversation Studio started, end to end with the FIXTURE agent. No real agent and no model is reached.

vi.setConfig({ testTimeout: 60_000 });
let bench: CommandsBench;
beforeAll(async () => {
  bench = await createCommandsBench();
});
afterEach(() => {
  bench.assertIsolation(bench.bin);
});
afterAll(async () => {
  await bench.dispose();
  cleanupRoots();
  madeRoots().splice(0);
});

async function withInstance(run: (running: Running) => Promise<void>, options: Parameters<CommandsBench["start"]>[0] = {}): Promise<void> {
  const running = await bench.start(options);
  try {
    await run(running);
  } finally {
    await running.instance.stop("SIGINT");
  }
}

interface Listed {
  id: string;
  label: string;
  started: string;
  state: string;
  exit?: { code?: number; signal?: string };
}
const conversations = (client: TerminalClient): Listed[] => (client.of("commands").at(-1)?.["conversations"] ?? []) as Listed[];
const stateOf = (client: TerminalClient, id: string): string | undefined => conversations(client).find((item) => item.id === id)?.state;

const resume = (conversation: string, text = STORY): Record<string, unknown> & { request: string } => planStory(text, { kind: "continue", conversation });

/** Starts a new conversation and waits for its agent; answers its terminal, its opaque id and the identity the agent was given. */
async function conversation(running: Running): Promise<{ session: string; id: string; identity: string; pid: number }> {
  const before = bench.agentRuns().length;
  const known = new Set(conversations(running.client).map((item) => item.id));
  const message = dispatch("rdd-specify", { kind: "story", path: STORY }, "");
  running.client.send(message);
  const session = (await answer(running.client, message.request))["session"] as string;
  await waitUntil(() => bench.agentRuns().length > before, 10_000, "the agent");
  await running.client.waitFor((c) => conversations(c).some((item) => !known.has(item.id)), "the conversation");
  const run = bench.agentRuns()[before] as { arguments: string[]; pid: number };
  return { session, id: conversations(running.client).find((item) => !known.has(item.id))?.id as string, identity: run.arguments[1] as string, pid: run.pid };
}

/** Types into the terminal's agent (this connection is its active page). */
const type = (client: TerminalClient, session: string, line: string): void => {
  client.send({ type: "activate", session });
  client.send({ type: "input", session, data: `${line}\r` });
};

async function ended(running: Running, started: { session: string; id: string }, line = "/exit"): Promise<void> {
  await sleep(150);
  type(running.client, started.session, line);
  await running.client.waitFor((c) => stateOf(c, started.id)?.startsWith("ended") === true, "the ending");
}

describe("the book lists what Studio started, with states from its own facts (VC-05)", () => {
  it("lists no shell terminal and no agent run by hand, and says how each ended", async () => {
    await withInstance(async (running) => {
      const { client, registry } = running;
      client.send({ type: "create", cols: 80, rows: 24 });
      await client.waitFor((c) => c.of("create-result").length > 0, "a shell");
      const shell = client.of("create-result")[0]?.["id"] as string;
      const runs = bench.agentRuns().length;
      await sleep(600);
      type(client, shell, `"${path.join(bench.bin, "claude")}" by-hand`);
      await waitUntil(() => bench.agentRuns().length > runs, 20_000, "the hand-run fixture");
      expect(conversations(client)).toEqual([]);

      const first = await conversation(running);
      expect(conversations(client)).toEqual([{ id: first.id, agent: "claude-code", label: "Terminal 2", started: "rdd-specify", state: "running" }]);
      expect(first.id).toMatch(/^[0-9a-f]{32}$/);
      expect(first.id).not.toBe(first.identity.replaceAll("-", ""));
      expect(client.raw.join("\n")).not.toContain(first.identity);
      await ended(running, first);
      expect(conversations(client)[0]).toMatchObject({ state: "ended-normally", exit: { code: 0 } });

      const failed = await conversation(running);
      await ended(running, failed, "/exit 1");
      expect(conversations(client).find((item) => item.id === failed.id)).toMatchObject({ state: "ended-normally", exit: { code: 1 } });

      const killed = await conversation(running);
      process.kill(killed.pid, "SIGKILL");
      await client.waitFor((c) => stateOf(c, killed.id) === "ended-forcibly", "the signal's ending");
      expect(conversations(client).find((item) => item.id === killed.id)?.exit).toEqual({ signal: "SIGKILL" });

      const closed = await conversation(running);
      expect(await registry.close(closed.session, false)).toEqual({ outcome: "needs-confirmation" });
      expect(await registry.close(closed.session, true)).toEqual({ outcome: "closed" });
      await client.waitFor((c) => stateOf(c, closed.id) === "ended-forcibly", "the confirmed close");
    });
  });

  it("is empty in a restarted instance, which refuses an earlier instance's conversation as unknown", async () => {
    let earlier = "";
    await withInstance(async (running) => {
      const started = await conversation(running);
      await ended(running, started);
      earlier = started.id;
    });
    await withInstance(async (running) => {
      expect(conversations(running.client)).toEqual([]);
      const message = resume(earlier);
      running.client.send(message);
      expect(await answer(running.client, message.request)).toMatchObject({ outcome: "refused", reason: "conversation-unknown" });
    });
  });
});

describe("continuing (FR-017, AC-017)", () => {
  it("refuses a running conversation and does not touch its agent", async () => {
    await withInstance(async (running) => {
      const { client, registry } = running;
      const started = await conversation(running);
      const session = registry.get(started.session) as TerminalSession;
      const end = vi.spyOn(session, "end");
      const endSync = vi.spyOn(session, "endSync");
      const write = vi.spyOn(session, "write");
      const runs = bench.agentRuns().length;
      const spawns = bench.spawned.length;
      const message = resume(started.id);
      client.send(message);
      expect(await answer(client, message.request)).toEqual({ type: "dispatch-result", request: message.request, outcome: "refused", reason: "conversation-running" });
      await sleep(100);
      expect(bench.spawned.length).toBe(spawns);
      expect(bench.agentRuns().length).toBe(runs);
      for (const spy of [end, endSync, write]) expect(spy).not.toHaveBeenCalled();
      expect(session.state).toBe("running");
      expect(stateOf(client, started.id)).toBe("running");
      end.mockRestore();
      endSync.mockRestore();
      write.mockRestore();
    });
  });

  it("types the composed command into a running conversation's own terminal: no new terminal, session or agent process (fix: running sessions are selectable)", async () => {
    await withInstance(async (running) => {
      const { client, registry } = running;
      const started = await conversation(running);
      const session = registry.get(started.session) as TerminalSession;
      const write = vi.spyOn(session, "write");
      const end = vi.spyOn(session, "end");
      const runs = bench.agentRuns().length;
      const spawns = bench.spawned.length;
      const sessions = registry.size;
      const message = planStory(`${STORY} now plan`, { kind: "running", conversation: started.id });
      client.send(message);
      expect(await answer(client, message.request)).toEqual({ type: "dispatch-result", request: message.request, outcome: "delivered", session: started.session, label: "Terminal 1", agent: "claude-code", command: "rdd-plan" });
      await sleep(150);
      expect(write).toHaveBeenCalledTimes(1);
      // not bracketed: the fixture agent never asked for it; the line is the command and Enter
      expect(write).toHaveBeenCalledWith(`/rdd-plan ${STORY} now plan\r`);
      expect(bench.spawned.length).toBe(spawns);
      expect(bench.agentRuns().length).toBe(runs);
      expect(registry.size).toBe(sessions);
      expect(end).not.toHaveBeenCalled();
      expect(session.state).toBe("running");
      expect(stateOf(client, started.id)).toBe("running");
      write.mockRestore();
      end.mockRestore();
    });
  });

  it("brackets the command as a paste when the program asked for that, so that its line breaks stay in the text", async () => {
    await withInstance(async (running) => {
      const { client, registry } = running;
      const started = await conversation(running);
      const session = registry.get(started.session) as TerminalSession;
      const write = vi.spyOn(session, "write");
      vi.spyOn(session, "bracketedPaste", "get").mockReturnValue(true);
      const message = dispatch("rdd-fix", { kind: "version", path: "knowledge/ongoing/v2" }, "first line\nsecond line", { kind: "running", conversation: started.id });
      client.send(message);
      expect(await answer(client, message.request)).toMatchObject({ outcome: "delivered", command: "rdd-fix" });
      expect(write).toHaveBeenCalledWith("\x1b[200~/rdd-fix first line\nsecond line\x1b[201~\r");
    });
  });

  it("refuses, and starts nothing, when the conversation ended between the choice and the dispatch", async () => {
    await withInstance(async (running) => {
      const { client, registry } = running;
      const started = await conversation(running);
      await ended(running, started);
      const spawns = bench.spawned.length;
      const runs = bench.agentRuns().length;
      const sessions = registry.size;
      const session = registry.get(started.session) as TerminalSession;
      const write = vi.spyOn(session, "write");
      const message = planStory(STORY, { kind: "running", conversation: started.id });
      client.send(message);
      expect(await answer(client, message.request)).toEqual({ type: "dispatch-result", request: message.request, outcome: "refused", reason: "conversation-ended" });
      await sleep(150);
      expect(write).not.toHaveBeenCalled();
      expect(bench.spawned.length).toBe(spawns);
      expect(bench.agentRuns().length).toBe(runs);
      expect(registry.size).toBe(sessions);
      // it stays an ended conversation: continuing it is the user's own choice
      expect(stateOf(client, started.id)).toBe("ended-normally");
    });
  });

  it("refuses an unknown conversation, and an invalid text, as it does for a new session", async () => {
    await withInstance(async (running) => {
      const { client } = running;
      const started = await conversation(running);
      const unknown = planStory(STORY, { kind: "running", conversation: "f".repeat(32) });
      client.send(unknown);
      expect(await answer(client, unknown.request)).toMatchObject({ outcome: "refused", reason: "conversation-unknown" });
      const control = planStory(`${STORY}\u0007`, { kind: "running", conversation: started.id });
      client.send(control);
      expect(await answer(client, control.request)).toMatchObject({ outcome: "refused", reason: "text" });
    });
  });

  it("starts one new terminal that resumes the same identity with the composed command, and no model or effort", async () => {
    await withInstance(async (running) => {
      const { client, registry } = running;
      const started = await conversation(running);
      await ended(running, started);
      const runs = bench.agentRuns().length;
      const message = resume(started.id, `${STORY} now plan`);
      const from = performance.now();
      client.send(message);
      const result = await answer(client, message.request);
      expect(result).toMatchObject({ outcome: "started", continued: true, command: "rdd-plan", label: "Terminal 2" });
      expect(result).not.toHaveProperty("model");
      await client.waitFor((c) => c.of("terminals").some((m) => (m["items"] as Array<{ id: string }>).some((item) => item.id === result["session"])), "the list");
      process.stdout.write(`DISPATCH-MEASUREMENT ${JSON.stringify({ continueMs: Math.round(performance.now() - from) })}\n`);
      await waitUntil(() => bench.agentRuns().length > runs, 10_000, "the resumed agent");
      await sleep(100);
      expect(bench.agentRuns().length).toBe(runs + 1);
      expect(bench.agentRuns()[runs]?.arguments).toEqual(["--resume", started.identity, "--", `/rdd-plan ${STORY} now plan`]);
      await client.waitFor((c) => stateOf(c, started.id) === "running", "running again");
      expect(conversations(client)).toEqual([{ id: started.id, agent: "claude-code", label: "Terminal 2", started: "rdd-plan", state: "running" }]);
      // The page is told it carries on a conversation, so that it claims no model or effort of its own for it.
      const listed = client.of("terminals").at(-1)?.["items"] as Array<Record<string, unknown>>;
      expect(listed.find((item) => item["id"] === result["session"])).toMatchObject({ started: "rdd-plan", target: STORY, resumed: true });
      // The ended terminal it continues is left as it is.
      expect(registry.get(started.session)?.state).toBe("ended");
      expect(registry.size).toBe(2);
    });
  });

  it("starts exactly one of 2, 5 and 20 concurrent continuations, from one and from two connections", async () => {
    await withInstance(async (running) => {
      const { client, instance, cookie, capability, registry } = running;
      const other = await authenticated(instance, cookie, capability);
      const started = await conversation(running);
      let latest = started.session;
      await ended(running, started);
      for (const [count, connections] of [[2, [client]], [5, [client]], [20, [client, other]]] as const) {
        const runs = bench.agentRuns().length;
        const sent = Array.from({ length: count }, (_, i) => ({ from: connections[i % connections.length] as TerminalClient, message: resume(started.id) }));
        for (const { from, message } of sent) from.send(message);
        const results = await Promise.all(sent.map(({ from, message }) => answer(from, message.request)));
        const won = results.filter((result) => result["outcome"] === "started");
        expect(won, `${String(count)} concurrent`).toHaveLength(1);
        for (const lost of results.filter((result) => result["outcome"] === "refused")) expect(["conversation-reserved", "conversation-running"]).toContain(lost["reason"]);
        await waitUntil(() => bench.agentRuns().length > runs, 10_000, "the one start");
        await sleep(300);
        expect(bench.agentRuns().length).toBe(runs + 1);
        // Both pages learn the state; then end it for the next round and close its tab to stay within the session limit.
        await other.waitFor((c) => stateOf(c, started.id) === "running", "the other page");
        await registry.close(latest, true);
        latest = won[0]?.["session"] as string;
        await ended(running, { session: latest, id: started.id });
      }
    });
  });

  it("releases its reservation when the continuation is refused afterwards, and a later one succeeds", async () => {
    await withInstance(
      async (running) => {
        const { client, registry } = running;
        const started = await conversation(running);
        await ended(running, started);
        const refused = async (reason: string): Promise<void> => {
          const message = resume(started.id);
          client.send(message);
          expect(await answer(client, message.request)).toMatchObject({ outcome: "refused", reason });
          await client.waitFor((c) => stateOf(c, started.id) === "ended-normally", "the release");
        };
        // The session limit: the ended terminal still holds its place.
        await refused("limit");
        await registry.close(started.session, false);
        const agent = path.join(bench.bin, "claude");
        renameSync(agent, `${agent}.away`);
        try {
          await refused("agent-not-found");
        } finally {
          renameSync(`${agent}.away`, agent);
        }
        const skill = path.join(bench.root, ".claude", "skills", "rdd-plan", "SKILL.md");
        renameSync(skill, `${skill}.away`);
        try {
          await refused("command-unavailable");
        } finally {
          renameSync(`${skill}.away`, skill);
        }
        const message = resume(started.id);
        client.send(message);
        expect(await answer(client, message.request)).toMatchObject({ outcome: "started", continued: true });
      },
      { tuning: { maxSessions: 1 } },
    );
  });

  it("completes a continuation whose page left before the answer, and leaves a refused one released", async () => {
    await withInstance(async (running) => {
      const { instance, cookie, capability, registry } = running;
      const started = await conversation(running);
      await ended(running, started);
      const leaving = await authenticated(instance, cookie, capability);
      const runs = bench.agentRuns().length;
      leaving.send(dispatch("rdd-plan", { kind: "story", path: "knowledge/ongoing/v2/stories/009-gone" }, "", { kind: "continue", conversation: started.id }));
      leaving.socket.close();
      await sleep(400);
      expect(bench.agentRuns().length).toBe(runs);
      expect(stateOf(running.client, started.id)).toBe("ended-normally");

      const second = await authenticated(instance, cookie, capability);
      second.send(resume(started.id));
      await sleep(5);
      second.socket.terminate();
      await waitUntil(() => bench.agentRuns().length > runs, 10_000, "the resumed agent");
      await sleep(300);
      expect(bench.agentRuns().length).toBe(runs + 1);
      expect(registry.size).toBe(2);
      const next = await authenticated(instance, cookie, capability);
      // Story v2/012 slice 2: the message of a failure also says what the connection was told (a diagnostic only; the condition is unchanged).
      await next.waitFor((c) => stateOf(c, started.id) === "running", "the state on a new connection").catch((error: unknown) => {
        throw new Error(`${(error as Error).message}; the conversations it was told: ${JSON.stringify(conversations(next))}; the agent started ${String(bench.agentRuns().length - runs)} time(s) since the first answer`);
      });
      expect((next.of("terminals").at(-1)?.["items"] as Array<{ started?: string }>).map((item) => item.started)).toEqual(["rdd-specify", "rdd-plan"]);
    });
  });
});

describe("the book's bound (PD-7)", () => {
  const fake = (label: string) => {
    let listener: ((exit: { code: number }) => void) | undefined;
    const session = { label, endedByStudio: false, onEnded: (next: (exit: { code: number }) => void) => void (listener = next) } as unknown as TerminalSession;
    return { session, end: () => listener?.({ code: 0 }) };
  };

  it("holds at most 64, forgetting the oldest ended one first and never a running or reserved one", () => {
    const book = new ConversationBook(() => undefined);
    const terminals = Array.from({ length: BOOK_LIMIT }, (_, i) => fake(`Terminal ${String(i + 1)}`));
    for (const [i, terminal] of terminals.entries()) book.add("agent", `identity-${String(i)}`, "rdd-plan", terminal.session);
    terminals[0]?.end();
    terminals[1]?.end();
    terminals[2]?.end();
    const first = book.items(["agent"])[0]?.id as string;
    expect(book.reserve(first, "agent").ok).toBe(true);
    book.add("agent", "identity-new", "rdd-plan", fake("Terminal 65").session);
    const labels = book.items(["agent"]).map((item) => item.label);
    expect(labels).toHaveLength(BOOK_LIMIT);
    expect(labels).toContain("Terminal 1");
    expect(labels).not.toContain("Terminal 2");
    expect(labels).toContain("Terminal 3");
    expect(book.items(["another-agent"])).toEqual([]);
    expect(book.reserve(first, "another-agent")).toEqual({ ok: false, reason: "conversation-unknown" });
    expect(book.reserve(first, "agent")).toEqual({ ok: false, reason: "conversation-reserved" });
    book.unreserve(first);
    expect(book.items(["agent"])[0]?.state).toBe("ended-normally");
    expect(readFileSync(new URL("../src/server/conversations.ts", import.meta.url), "utf8")).not.toMatch(/node:fs/);
  });
});
