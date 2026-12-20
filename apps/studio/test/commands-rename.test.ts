import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { AGENT_ADAPTERS } from "@rdd-toolkit/agents";
import type { TerminalSession } from "../src/server/terminal/session.js";
import { cleanupRoots, sleep } from "./clients.js";
import { STORY, answer, createCommandsBench, dispatch, planStory, requestId } from "./commands-harness.js";
import type { CommandsBench, Running } from "./commands-harness.js";
import { madeRoots } from "./records-helpers.js";
import type { TerminalClient } from "./terminal-client.js";
import { waitUntil } from "./terminal-harness.js";

// Story v3/007, Slice 2 (plan 3, VC for FR-006 to FR-010; AC-003 to AC-006): renaming a conversation Studio started, end to end with the FIXTURE agent's rename (no real agent, no model). The
// fixture answers the agent's `/rename` in print mode as Claude Code does, and keeps the name in its own record, which is where the oracle reads it.

vi.setConfig({ testTimeout: 60_000 });
let bench: CommandsBench;
beforeAll(async () => {
  bench = await createCommandsBench();
});
afterEach(() => {
  rmSync(path.join(bench.bin, "rename-mode"), { force: true });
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
  name?: string;
}
const conversations = (client: TerminalClient): Listed[] => (client.of("commands").at(-1)?.["conversations"] ?? []) as Listed[];
const stateOf = (client: TerminalClient, id: string): string | undefined => conversations(client).find((item) => item.id === id)?.state;
const nameOf = (client: TerminalClient, id: string): string | undefined => conversations(client).find((item) => item.id === id)?.name;

const type = (client: TerminalClient, session: string, line: string): void => {
  client.send({ type: "activate", session });
  client.send({ type: "input", session, data: `${line}\r` });
};

async function conversation(running: Running): Promise<{ session: string; id: string; identity: string }> {
  const before = bench.agentRuns().length;
  const known = new Set(conversations(running.client).map((item) => item.id));
  const message = dispatch("rdd-specify", { kind: "story", path: STORY }, "");
  running.client.send(message);
  const session = (await answer(running.client, message.request))["session"] as string;
  await waitUntil(() => bench.agentRuns().length > before, 10_000, "the agent");
  await running.client.waitFor((c) => conversations(c).some((item) => !known.has(item.id)), "the conversation");
  const run = bench.agentRuns()[before] as { arguments: string[] };
  return { session, id: conversations(running.client).find((item) => !known.has(item.id))?.id as string, identity: run.arguments[1] as string };
}

async function ended(running: Running, started: { session: string; id: string }): Promise<void> {
  await sleep(150);
  type(running.client, started.session, "/exit");
  await running.client.waitFor((c) => stateOf(c, started.id)?.startsWith("ended") === true, "the ending");
}

const rename = (conversation: string, name: string, agent = "claude-code"): Record<string, unknown> & { request: string } => ({ type: "session-name", request: requestId(), agent, conversation, name });
async function renamed(client: TerminalClient, request: string): Promise<Record<string, unknown>> {
  const found = (): Record<string, unknown> | undefined => client.of("session-name-result").find((message) => message["request"] === request);
  await client.waitFor(() => found() !== undefined, `the answer to ${request}`, 20_000);
  return found() as Record<string, unknown>;
}
const renameCalls = (): Array<{ arguments: string[]; cwd: string; pid: number; mode: string }> => {
  const log = path.join(bench.bin, "renames.log");
  return existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as { arguments: string[]; cwd: string; pid: number; mode: string }) : [];
};
const recorded = (): Record<string, string> => {
  const file = path.join(bench.bin, "session-names.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, string>) : {};
};
const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

describe("a rename of an ended conversation (FR-006, FR-008, FR-009; AC-003, AC-005)", () => {
  it("runs the agent's own command once, in the project root, with the identity and the name as separate arguments, and every page then lists the name", async () => {
    await withInstance(async (running) => {
      const { client } = running;
      const started = await conversation(running);
      await ended(running, started);
      const startsBefore = bench.agentRuns().length;
      const name = `Plan: "q" ; $(touch pwned) \`id\` -x ü`;
      const message = rename(started.id, name);
      client.send(message);
      expect(await renamed(client, message.request)).toEqual({ type: "session-name-result", request: message.request, outcome: "renamed" });
      expect(renameCalls()).toHaveLength(1);
      expect(renameCalls()[0]?.arguments).toEqual(["-p", `/rename ${name}`, "--resume", started.identity]);
      expect(renameCalls()[0]?.cwd).toBe(bench.root);
      expect(recorded()[started.identity]).toBe(name);
      expect(bench.agentRuns().length, "a rename is not a start").toBe(startsBefore);
      await client.waitFor((c) => nameOf(c, started.id) === name, "the name in the list");
      expect(existsSync(path.join(bench.root, "pwned"))).toBe(false);
      // the identity never reaches the page; the name is the only new thing
      expect(client.raw.join("\n")).not.toContain(started.identity);
      // renamed again: the newer name replaces the older one
      const again = rename(started.id, "Second name");
      client.send(again);
      expect(await renamed(client, again.request)).toMatchObject({ outcome: "renamed" });
      await client.waitFor((c) => nameOf(c, started.id) === "Second name", "the second name");
      expect(recorded()[started.identity]).toBe("Second name");
    });
  });

  it("ends no session and signals no process: a running conversation's terminal is untouched while another is renamed", async () => {
    await withInstance(async (running) => {
      const { client, registry } = running;
      const first = await conversation(running);
      await ended(running, first);
      const live = await conversation(running);
      const session = registry.get(live.session) as TerminalSession;
      const spies = [vi.spyOn(session, "end"), vi.spyOn(session, "endSync"), vi.spyOn(session, "write")];
      const message = rename(first.id, "Quiet");
      client.send(message);
      expect(await renamed(client, message.request)).toMatchObject({ outcome: "renamed" });
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
      expect(stateOf(client, live.id)).toBe("running");
    });
  });
});

describe("what a rename refuses, and what it changes then: nothing (FR-007, FR-009; AC-004, AC-006)", () => {
  async function refused(client: TerminalClient, message: Record<string, unknown> & { request: string }, reason: string): Promise<void> {
    const calls = renameCalls().length;
    client.send(message);
    expect(await renamed(client, message.request)).toEqual({ type: "session-name-result", request: message.request, outcome: "refused", reason });
    expect(renameCalls().length, "the agent's command was not run").toBe(calls);
  }

  it("refuses a conversation that is unknown, a running one, an agent that offers no rename and an agent this project does not offer", async () => {
    await withInstance(async (running) => {
      const { client } = running;
      const live = await conversation(running);
      await refused(client, rename("f".repeat(32), "x"), "conversation-unknown");
      await refused(client, rename(live.id, "x"), "conversation-running");
      expect(nameOf(client, live.id)).toBeUndefined();
      await refused(client, rename(live.id, "x", "codex"), "name-unsupported");
      expect(Object.keys(recorded())).not.toContain(live.identity);
    });
    const claude = AGENT_ADAPTERS.find((adapter) => adapter.id === "claude-code")!;
    const invocation = { ...claude.invocation, sessionRename: undefined } as unknown as typeof claude.invocation;
    await withInstance(
      async (running) => {
        const started = await conversation(running);
        await ended(running, started);
        await refused(running.client, rename(started.id, "x"), "name-unsupported");
        expect(nameOf(running.client, started.id)).toBeUndefined();
      },
      { commands: { adapters: [{ ...claude, invocation }] } },
    );
  });

  it("changes nothing when the agent answers something else, ends with an error, cannot be found or is not usable", async () => {
    await withInstance(async (running) => {
      const { client } = running;
      const started = await conversation(running);
      await ended(running, started);
      const attempt = async (reason: string): Promise<void> => {
        const message = rename(started.id, "Never kept");
        client.send(message);
        expect(await renamed(client, message.request)).toMatchObject({ outcome: "refused", reason });
        expect(nameOf(client, started.id)).toBeUndefined();
      };
      writeFileSync(path.join(bench.bin, "rename-mode"), "wrong");
      await attempt("failed");
      writeFileSync(path.join(bench.bin, "rename-mode"), "fail");
      await attempt("failed");
      rmSync(path.join(bench.bin, "rename-mode"));
      const agent = path.join(bench.bin, "claude");
      renameSync(agent, `${agent}.away`);
      try {
        await attempt("agent-not-found");
      } finally {
        renameSync(`${agent}.away`, agent);
      }
      // the conversation is free again after every refusal: a real rename follows
      const good = rename(started.id, "Kept");
      client.send(good);
      expect(await renamed(client, good.request)).toMatchObject({ outcome: "renamed" });
    });
  });

  it("ends a command that does not end at the time limit, says so, leaves the name as it was and frees the conversation", async () => {
    await withInstance(
      async (running) => {
        const { client } = running;
        const started = await conversation(running);
        await ended(running, started);
        writeFileSync(path.join(bench.bin, "rename-mode"), "hang");
        const message = rename(started.id, "Too slow");
        client.send(message);
        expect(await renamed(client, message.request)).toMatchObject({ outcome: "refused", reason: "timeout" });
        const pid = renameCalls().at(-1)?.pid as number;
        await waitUntil(() => !alive(pid), 5_000, "the command to be gone");
        expect(nameOf(client, started.id)).toBeUndefined();
        rmSync(path.join(bench.bin, "rename-mode"));
        const good = rename(started.id, "Fast enough");
        client.send(good);
        expect(await renamed(client, good.request)).toMatchObject({ outcome: "renamed" });
      },
      { commands: { renameLimitMs: 500, renameGraceMs: 200 } },
    );
  });

  it("allows one rename of a conversation at a time and no continuation meanwhile", async () => {
    await withInstance(
      async (running) => {
        const { client } = running;
        const started = await conversation(running);
        await ended(running, started);
        writeFileSync(path.join(bench.bin, "rename-mode"), "hang");
        const first = rename(started.id, "First");
        client.send(first);
        await waitUntil(() => renameCalls().length > 0, 10_000, "the first rename to start");
        const second = rename(started.id, "Second");
        client.send(second);
        expect(await renamed(client, second.request)).toMatchObject({ outcome: "refused", reason: "conversation-reserved" });
        const resume = planStory(STORY, { kind: "continue", conversation: started.id });
        client.send(resume);
        expect(await answer(client, resume.request)).toMatchObject({ outcome: "refused", reason: "conversation-reserved" });
        expect(await renamed(client, first.request)).toMatchObject({ outcome: "refused", reason: "timeout" });
      },
      { commands: { renameLimitMs: 1500, renameGraceMs: 200 } },
    );
  });
});

describe("the book's rename transitions (FR-009)", () => {
  const fake = () => {
    let listener: ((exit: { code: number }) => void) | undefined;
    const session = { label: "Terminal 1", endedByStudio: false, onEnded: (next: (exit: { code: number }) => void) => void (listener = next) } as unknown as TerminalSession;
    return { session, end: () => listener?.({ code: 0 }) };
  };

  it("begins a rename only for an ended, free conversation of that agent, once, and holds back a continuation meanwhile", async () => {
    const { ConversationBook } = await import("../src/server/conversations.js");
    const changes: number[] = [];
    const book = new ConversationBook(() => changes.push(1));
    const one = fake();
    book.add("agent", "identity", "rdd-plan", one.session);
    const id = book.items(["agent"])[0]?.id as string;
    expect(book.beginRename(id, "agent")).toEqual({ ok: false, reason: "conversation-running" });
    expect(book.beginRename("0".repeat(32), "agent")).toEqual({ ok: false, reason: "conversation-unknown" });
    one.end();
    expect(book.beginRename(id, "another")).toEqual({ ok: false, reason: "conversation-unknown" });
    const begun = book.beginRename(id, "agent");
    expect(begun.ok && begun.conversation.identity).toBe("identity");
    expect(book.beginRename(id, "agent")).toEqual({ ok: false, reason: "conversation-reserved" });
    expect(book.reserve(id, "agent")).toEqual({ ok: false, reason: "conversation-reserved" });
    // no name is shown before the agent confirmed it
    expect(book.items(["agent"])[0]).not.toHaveProperty("name");
    const before = changes.length;
    book.endRename(id);
    expect(changes.length, "ending a failed rename is no change of the list").toBe(before);
    expect(book.reserve(id, "agent").ok).toBe(true);
    book.unreserve(id);
    expect(book.beginRename(id, "agent").ok).toBe(true);
    book.renamed(id, "Kept");
    expect(book.items(["agent"])[0]).toMatchObject({ name: "Kept", state: "ended-normally" });
    // the reservation and its release each tell the pages, and so does the confirmed name: three changes since the failed rename ended
    expect(changes.length).toBe(before + 3);
    expect(book.reserve(id, "agent").ok).toBe(true);
  });
});
