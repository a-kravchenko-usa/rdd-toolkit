import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { findAgentAdapter } from "@rdd-toolkit/agents";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { DISPATCH_MESSAGE_BYTES, TEXT_BYTES } from "@rdd-toolkit/agents";
import { cleanupRoots, sleep } from "./clients.js";
import { STORIES, STORY, answer, createCommandsBench, dispatch, planStory, requestId, snapshot } from "./commands-harness.js";
import type { CommandsBench, Running } from "./commands-harness.js";
import { madeRoots, storyHub, superstoryHub, versionHub, write } from "./records-helpers.js";
import { TerminalClient, authenticated, frames } from "./terminal-client.js";
import { waitUntil } from "./terminal-harness.js";

// Story v2/010, slice 2 (VC-04, VC-10, VC-13, VC-14, VC-18): the dispatch to a NEW agent session over the channel, end to end with a real Studio
// instance and the FIXTURE agent. No real agent and no model is reached: every instance's agent search path is a temporary directory of the bench.

vi.setConfig({ testTimeout: 40_000 });
let bench: CommandsBench;
beforeAll(async () => {
  bench = await createCommandsBench();
});
afterEach(async () => {
  bench.assertIsolation(bench.bin);
});
afterAll(async () => {
  await bench.dispose();
  cleanupRoots();
  for (const root of madeRoots().splice(0)) rmSync(root, { recursive: true, force: true });
});

/** Ends the instance of one test (each starts its own). */
async function withInstance(run: (running: Running) => Promise<void>, options: Parameters<CommandsBench["start"]>[0] = {}): Promise<void> {
  const running = await bench.start(options);
  try {
    await run(running);
  } finally {
    await running.instance.stop("SIGINT");
  }
}

const text = (client: TerminalClient, session: string): string => {
  const snapshotMessage = client.of("snapshot").find((message) => message["session"] === session);
  return `${String(snapshotMessage?.["data"] ?? "")}${frames(client, session).toString("utf8")}`;
};

async function lastRun(before: number): Promise<{ arguments: string[]; cwd: string; pid: number }> {
  await waitUntil(() => bench.agentRuns().length > before, 10_000, "the fixture agent's start");
  return bench.agentRuns()[before] as { arguments: string[]; cwd: string; pid: number };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("the preview (PD-4)", () => {
  it("answers the adapter's own composition for exactly that text and revision, to the asking connection only", async () => {
    await withInstance(async ({ client, instance, cookie, capability }) => {
      const other = await authenticated(instance, cookie, capability);
      const request = requestId();
      client.send({ type: "preview", request, revision: 3, agent: "claude-code", command: "rdd-specify", text: "Export to CSV\n$(x)" });
      await client.waitFor((c) => c.of("preview-result").length > 0, "the preview");
      expect(client.of("preview-result")).toEqual([{ type: "preview-result", request, revision: 3, outcome: "composed", prompt: "/rdd-specify Export to CSV\n$(x)" }]);
      client.send({ type: "preview", request: requestId(), revision: 4, agent: "claude-code", command: "rdd-plan", text: "" });
      await client.waitFor((c) => c.of("preview-result").length > 1, "the second preview");
      expect(client.of("preview-result")[1]?.["prompt"]).toBe(findAgentAdapter("claude-code")?.invocation.commandPrompt?.("rdd-plan", ""));
      expect(other.of("preview-result")).toEqual([]);
      expect(bench.agentRuns()).toEqual([]);
    });
  });
});

describe("a new session (FR-016, AC-016, VC-10, VC-14)", () => {
  it("starts exactly the adapter's arguments in the project root, answers before the new list, and shows the terminal to every page", async () => {
    await withInstance(async ({ client, instance, cookie, capability, registry }) => {
      const other = await authenticated(instance, cookie, capability);
      const before = bench.agentRuns().length;
      const message = planStory(`${STORY} focus on tests`, { kind: "new", model: "opus", effort: "high" });
      client.send(message);
      const result = await answer(client, message.request);
      expect(result).toMatchObject({ outcome: "started", label: "Terminal 1", command: "rdd-plan", model: "opus", effort: "high", continued: false });
      const session = result["session"] as string;

      const run = await lastRun(before);
      expect(run.cwd).toBe(bench.root);
      const [flag, identity, ...rest] = run.arguments;
      expect(flag).toBe("--session-id");
      expect(identity).toMatch(UUID);
      expect(rest).toEqual(["--model", "opus", "--effort", "high", "--", `/rdd-plan ${STORY} focus on tests`]);
      // The identity is the agent's and the server's: no page is told it.
      expect(client.raw.join("\n") + other.raw.join("\n")).not.toContain(identity);
      expect(bench.spawned.at(-1)).toMatchObject({ shell: path.join(bench.bin, "claude"), cwd: bench.root });

      await client.waitFor((c) => c.of("terminals").some((m) => (m["items"] as unknown[]).length === 1), "the list");
      const order = client.texts.map((m) => (m["type"] === "terminals" && (m["items"] as unknown[]).length === 1 ? "listed" : m["type"]));
      expect(order.indexOf("dispatch-result")).toBeLessThan(order.indexOf("listed"));
      await other.waitFor((c) => c.of("terminals").some((m) => (m["items"] as unknown[]).length === 1), "the other page's list");
      expect(other.of("terminals").at(-1)?.["items"]).toEqual([{ id: session, label: "Terminal 1", state: "running", started: "rdd-plan", agent: "claude-code", target: STORY, effort: "high", images: true }]);
      expect(other.of("dispatch-result")).toEqual([]);

      // The dispatching page is the session's active one: what it types reaches the agent.
      client.send({ type: "attach", session });
      await waitUntil(() => text(client, session).includes("FIXTURE AGENT"), 10_000, "the agent's first line");
      client.send({ type: "input", session, data: "say Done\r" });
      await waitUntil(() => text(client, session).includes("\nDone"), 10_000, "the typed word's answer");
      // A running agent is never idle: closing it asks first (AC-016).
      expect(await registry.close(session, false)).toEqual({ outcome: "needs-confirmation" });
      client.send({ type: "input", session, data: "/exit 1\r" });
      await waitUntil(() => registry.get(session)?.state === "ended", 10_000, "the exit");
      expect(registry.get(session)?.exit).toEqual({ code: 1 });
      expect(registry.get(session)?.endedByStudio).toBe(false);
      expect(await registry.close(session, false)).toEqual({ outcome: "closed" });
    });
  });

  it("passes no model or effort argument for the agent's default, and passes a hostile text whole, executing none of it (AC-003)", async () => {
    await withInstance(async ({ client }) => {
      const before = bench.agentRuns().length;
      const hostile = `$(touch pwned); y\n--dangerously-skip-permissions "q" 'q' \`id\` été`;
      const message = dispatch("rdd-fix", { kind: "version", path: "knowledge/ongoing/v2" }, hostile);
      client.send(message);
      expect((await answer(client, message.request))["outcome"]).toBe("started");
      const run = await lastRun(before);
      expect(run.arguments).toEqual(["--session-id", expect.stringMatching(UUID), "--", `/rdd-fix ${hostile}`]);
      expect(existsSync(path.join(bench.root, "pwned"))).toBe(false);
    });
  });

  it("starts a New Story in a version recorded In Development, and takes each command of the set with its own kind of target", async () => {
    await withInstance(async ({ client }) => {
      const cases = [
        dispatch("rdd-specify", { kind: "stories", path: STORIES }, "Export to CSV"),
        dispatch("rdd-specify", { kind: "story", path: STORY }, ""),
        dispatch("rdd-register-version", { kind: "none", path: null }, "v3 from v2"),
      ];
      for (const message of cases) {
        const before = bench.agentRuns().length;
        client.send(message);
        expect((await answer(client, message.request))["outcome"], String(message["command"])).toBe("started");
        const run = await lastRun(before);
        const sent = message["text"] as string;
        expect(run.arguments.at(-1)).toBe(sent === "" ? `/${String(message["command"])}` : `/${String(message["command"])} ${sent}`);
      }
    });
  });

  it("starts a New Story, and a new Superstory, with the version's path and the description (Story v3.1.1/004, FR-006)", async () => {
    await withInstance(async ({ client }) => {
      const text = "knowledge/ongoing/v2\nExport to CSV";
      const before = bench.agentRuns().length;
      const message = dispatch("rdd-specify", { kind: "stories", path: STORIES }, text);
      client.send(message);
      expect((await answer(client, message.request))["outcome"]).toBe("started");
      expect((await lastRun(before)).arguments.at(-1)).toBe(`/rdd-specify ${text}`);
    });
  });

  it("starts the first Story of a new version, whose stories folder is empty", async () => {
    const version = path.join(bench.root, "knowledge", "ongoing", "v3");
    write(bench.root, "knowledge/ongoing/v3/v3.md", versionHub("In Development"));
    mkdirSync(path.join(version, "stories"));
    try {
      await withInstance(async ({ client }) => {
        const before = bench.agentRuns().length;
        const message = dispatch("rdd-specify", { kind: "stories", path: "knowledge/ongoing/v3/stories" }, "The first one");
        client.send(message);
        expect((await answer(client, message.request))["outcome"]).toBe("started");
        expect((await lastRun(before)).arguments.at(-1)).toBe("/rdd-specify The first one");
      });
    } finally {
      rmSync(version, { recursive: true, force: true });
    }
  });
});

async function refused(running: Running, message: Record<string, unknown> & { request: string }, reason: string): Promise<void> {
  const runs = bench.agentRuns().length;
  const before = snapshot(bench.root);
  const sessions = running.registry.size;
  const spawns = bench.spawned.length;
  running.client.send(message);
  expect(await answer(running.client, message.request), reason).toEqual({ type: "dispatch-result", request: message.request, outcome: "refused", reason });
  await sleep(50);
  expect(running.registry.size).toBe(sessions);
  expect(bench.spawned.length).toBe(spawns);
  expect(bench.agentRuns().length).toBe(runs);
  expect(snapshot(bench.root)).toEqual(before);
  expect(running.client.isClosed).toBe(false);
}

describe("a refusal starts nothing (FR-018, AC-018, VC-04)", () => {
  it("for a target that is gone, a text that breaks the rules, a blank one, an undeclared choice and an unknown conversation", async () => {
    await withInstance(async (running) => {
      const gone = "knowledge/ongoing/v2/stories/009-gone";
      await refused(running, dispatch("rdd-plan", { kind: "story", path: gone }, gone), "target-gone");
      await refused(running, dispatch("rdd-specify", { kind: "stories", path: "knowledge/ongoing/v9/stories" }, "x"), "target-gone");
      for (const bad of ["a\u0007b", "a\rb", "a\u009bb", "a\ud800b"]) await refused(running, planStory(bad), "text");
      // the version's path its letter carries describes nothing (Story v3.1.1/004, FR-007)
      for (const text of [" \n\t ", "knowledge/ongoing/v2", " knowledge/ongoing/v2\n"]) await refused(running, dispatch("rdd-specify", { kind: "stories", path: STORIES }, text), "blank");
      await refused(running, dispatch("rdd-register-version", { kind: "none", path: null }, ""), "blank");
      await refused(running, planStory(STORY, { kind: "new", model: "fable", effort: null }), "choice");
      await refused(running, planStory(STORY, { kind: "new", model: null, effort: "xhigh" }), "choice");
      await refused(running, planStory(STORY, { kind: "continue", conversation: "a".repeat(32) }), "conversation-unknown");
    });
  });

  it("for a version whose status, read from disk at dispatch, is not In Development or cannot be read, whatever was delivered before (VC-04)", async () => {
    // The delivery reads once and never again here: its cached message still says In Development.
    await withInstance(
      async (running) => {
        await running.client.waitFor((c) => c.of("records").length > 0, "the first records");
        const hub = "knowledge/ongoing/v2/v2.md";
        const original = readFileSync(path.join(bench.root, hub), "utf8");
        try {
          const story = () => dispatch("rdd-specify", { kind: "stories", path: STORIES }, "x");
          write(bench.root, hub, versionHub("Released"));
          await refused(running, story(), "version-not-in-development");
          write(bench.root, hub, versionHub("Paused"));
          await refused(running, story(), "version-unreadable");
          // The field recorded twice among the hub's own fields.
          write(bench.root, hub, original.replace("- **Status:** In Development", "- **Status:** In Development\n- **Status:** In Development"));
          await refused(running, story(), "version-unreadable");
        } finally {
          write(bench.root, hub, original);
        }
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });

  it("for a command that is no longer installed, re-checked at dispatch before any reading told the page", async () => {
    await withInstance(
      async (running) => {
        const skill = path.join(bench.root, ".claude", "skills", "rdd-plan", "SKILL.md");
        const kept = readFileSync(skill, "utf8");
        rmSync(skill);
        try {
          await refused(running, planStory(), "command-unavailable");
        } finally {
          writeFileSync(skill, kept);
        }
      },
      { commands: { periodMs: 3_600_000 } },
    );
  });

  it("for an adapter that refuses the prompt", async () => {
    const claude = findAgentAdapter("claude-code") as AgentAdapter;
    const refusing: AgentAdapter = { ...claude, invocation: { ...claude.invocation, refusePrompt: () => "refused by this adapter" } };
    await withInstance(
      async (running) => {
        await refused(running, planStory(), "prompt-refused");
        running.client.send({ type: "preview", request: requestId(), revision: 1, agent: "claude-code", command: "rdd-plan", text: "x" });
        await running.client.waitFor((c) => c.of("preview-result").length > 0, "the preview");
        expect(running.client.of("preview-result")[0]).toMatchObject({ outcome: "refused", reason: "refused by this adapter" });
      },
      { commands: { adapters: [refusing] } },
    );
  });

  it("for an agent that is not found, or does not answer its version query (AC-002)", async () => {
    await withInstance(async (running) => refused(running, planStory(), "agent-not-found"), { commands: { searchPath: bench.empty } });
    const broken = path.join(bench.work, "broken");
    write(broken, "claude", "#!/bin/sh\nexit 3\n");
    chmodSync(path.join(broken, "claude"), 0o755);
    await withInstance(async (running) => refused(running, planStory(), "agent-not-usable"), { commands: { searchPath: broken } });
  });

  it("where terminals are unavailable, and at the session limit, which racing dispatches never exceed", async () => {
    await withInstance(async (running) => refused(running, planStory(), "terminals-unavailable"), { facility: "platform" });
    await withInstance(
      async (running) => {
        const before = bench.agentRuns().length;
        const messages = [planStory(), planStory(), planStory()];
        for (const message of messages) running.client.send(message);
        const outcomes = await Promise.all(messages.map((message) => answer(running.client, message.request)));
        expect(outcomes.map((o) => o["outcome"]).sort()).toEqual(["refused", "refused", "started"]);
        expect(outcomes.filter((o) => o["outcome"] === "refused").map((o) => o["reason"])).toEqual(["limit", "limit"]);
        await lastRun(before);
        await sleep(100);
        expect(bench.agentRuns().length).toBe(before + 1);
        expect(running.registry.size).toBe(1);
      },
      { tuning: { maxSessions: 1 } },
    );
  });

  it("closes the connection, starting nothing, for every message that is not exactly of its shape", async () => {
    await withInstance(async ({ instance, cookie, capability, registry }) => {
      const good = planStory();
      const bad: Array<Record<string, unknown> | string> = [
        { ...good, extra: 1 },
        { ...good, request: "abc" },
        { ...good, command: "rdd-release-version" },
        { ...good, target: { kind: "stories", path: STORIES } },
        { ...good, target: { kind: "none", path: null } },
        { ...good, target: { kind: "story", path: "knowledge/ongoing/v2/stories/../../../../etc" } },
        { ...good, target: { kind: "story", path: "/etc/passwd" } },
        { ...good, target: { kind: "story", path: "knowledge/fundamental/v2/stories/003-x" } },
        { ...good, target: { kind: "story", path: "knowledge/ongoing/v2/stories/000-migration" } },
        { ...good, destination: { kind: "new", model: "--dangerously-skip-permissions", effort: null } },
        { ...good, destination: { kind: "new", model: null, effort: null, executable: "/bin/sh" } },
        { ...good, destination: { kind: "continue", conversation: "not-hex" } },
        { ...good, text: "a".repeat(TEXT_BYTES + 1) },
        { ...good, text: "\n".repeat(TEXT_BYTES) },
        { ...good, cols: 0 },
        { type: "preview", request: requestId(), revision: -1, agent: "claude-code", command: "rdd-plan", text: "" },
        { type: "preview", request: requestId(), revision: 1, agent: "claude-code", command: "rm", text: "" },
      ];
      expect(JSON.stringify(bad[13]).length).toBeGreaterThan(DISPATCH_MESSAGE_BYTES);
      const runs = bench.agentRuns().length;
      for (const message of bad) {
        const client = await authenticated(instance, cookie, capability);
        client.send(message);
        expect((await client.closed).code, JSON.stringify(message).slice(0, 120)).toBe(1008);
        expect(client.of("dispatch-result")).toEqual([]);
      }
      expect(registry.size).toBe(0);
      expect(bench.agentRuns().length).toBe(runs);
    });
  });

  it("closes a connection that asks before it has proved the capability", async () => {
    await withInstance(async ({ instance, cookie, registry }) => {
      // The session cookie alone: the gate's session without the terminal capability.
      for (const message of [planStory(), { type: "preview", request: requestId(), revision: 1, agent: "claude-code", command: "rdd-plan", text: "" }]) {
        const client = new TerminalClient(instance, cookie);
        await client.opened;
        client.send(message);
        expect((await client.closed).code).toBe(1008);
        expect(client.of("commands")).toEqual([]);
      }
      expect(registry.size).toBe(0);
    });
  });
});

describe("the outcome does not depend on the connection (T-2, VC-14)", () => {
  it("starts the session although the page left before the answer, lists it with its command, and restores its output", async () => {
    writeFileSync(path.join(bench.bin, "version-delay"), "600");
    try {
      await withInstance(async ({ client, instance, cookie, capability, registry }) => {
        const before = bench.agentRuns().length;
        client.send(planStory());
        await sleep(200);
        client.socket.terminate();
        await lastRun(before);
        await sleep(300);
        expect(bench.agentRuns().length).toBe(before + 1);
        expect(registry.size).toBe(1);
        const next = await authenticated(instance, cookie, capability);
        const items = next.of("terminals").at(-1)?.["items"] as Array<Record<string, unknown>>;
        expect(items).toMatchObject([{ state: "running", started: "rdd-plan" }]);
        const session = items[0]?.["id"] as string;
        next.send({ type: "attach", session });
        await waitUntil(() => text(next, session).includes("FIXTURE AGENT"), 10_000, "the restored output");
        expect(next.of("dispatch-result")).toEqual([]);
      });
    } finally {
      rmSync(path.join(bench.bin, "version-delay"));
    }
  });

  it("leaves nothing when the dispatch it left is refused", async () => {
    await withInstance(async ({ client, registry }) => {
      const before = bench.agentRuns().length;
      client.send(dispatch("rdd-plan", { kind: "story", path: "knowledge/ongoing/v2/stories/009-gone" }, ""));
      client.socket.close();
      await sleep(400);
      expect(registry.size).toBe(0);
      expect(bench.agentRuns().length).toBe(before);
    });
  });
});

describe("what a command achieves reaches the page only through the disk (FR-021, VC-10)", () => {
  it("changes no message for the agent's words or exit, and delivers each thing the fixture writes by the existing messages", async () => {
    await withInstance(
      async ({ client, registry }) => {
        await client.waitFor((c) => c.of("records").length > 0 && c.of("state").length > 0, "the first state");
        const message = planStory();
        client.send(message);
        const session = (await answer(client, message.request))["session"] as string;
        client.send({ type: "attach", session });
        await waitUntil(() => text(client, session).includes("FIXTURE AGENT"), 10_000, "the agent");
        await sleep(400);
        const project = () => client.texts.filter((m) => ["records", "changes", "state", "commands"].includes(m["type"] as string)).length;
        const quiet = project();
        for (const word of ["Done", "Success", "Error"]) client.send({ type: "input", session, data: `say ${word}\r` });
        await waitUntil(() => text(client, session).includes("Error"), 10_000, "the words");
        await sleep(400);
        expect(project()).toBe(quiet);

        const records = () => JSON.stringify(client.of("records").at(-1));
        client.send({ type: "input", session, data: "plan\r" });
        await client.waitFor(() => records().includes('"In Progress"'), "the stage", 20_000);
        client.send({ type: "input", session, data: "story 004-export-csv\r" });
        await client.waitFor(() => records().includes("004-export-csv"), "the new Story", 20_000);
        client.send({ type: "input", session, data: "version v3\r" });
        await client.waitFor(() => records().includes("knowledge/ongoing/v3"), "the new version", 20_000);
        client.send({ type: "input", session, data: "fixes Q-010-x\r" });
        await client.waitFor((c) => c.of("changes").some((m) => JSON.stringify(m).includes("Q-010-x")), "the fix workspace", 20_000);
        client.send({ type: "input", session, data: "/exit\r" });
        await waitUntil(() => registry.get(session)?.state === "ended", 10_000, "the exit");
        expect(registry.get(session)?.exit).toEqual({ code: 0 });
      },
      { hooks: { records: { periodMs: 200 } } },
    );
    write(bench.root, `${STORY}/003-export-reports.md`, storyHub(["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]));
  });
});

describe("no dispatch is refused on the Story's stages (UD-1, VC-15)", () => {
  it("starts a Plan whose Story was edited to an unapproved specification after the last delivered records", async () => {
    await withInstance(
      async ({ client }) => {
        await client.waitFor((c) => c.of("records").length > 0, "the records");
        write(bench.root, `${STORY}/003-export-reports.md`, storyHub(["Awaiting Approval", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]));
        try {
          const before = bench.agentRuns().length;
          const message = planStory();
          client.send(message);
          expect((await answer(client, message.request))["outcome"]).toBe("started");
          expect((await lastRun(before)).arguments.at(-1)).toBe(`/rdd-plan ${STORY}`);
        } finally {
          write(bench.root, `${STORY}/003-export-reports.md`, storyHub(["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]));
        }
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });
});

describe("the text and the choices are kept nowhere (FR-026, VC-11)", () => {
  it("appear in no project file, Studio event or message to a page", async () => {
    await withInstance(async ({ client, instance }) => {
      const SENTINEL = "zz-sentinel-7731";
      const before = bench.agentRuns().length;
      const message = planStory(SENTINEL, { kind: "new", model: "haiku", effort: "low" });
      client.send(message);
      await answer(client, message.request);
      await lastRun(before);
      expect(JSON.stringify(snapshot(bench.root))).not.toContain(SENTINEL);
      expect(JSON.stringify(instance.events)).not.toContain(SENTINEL);
      expect(client.raw.join("\n")).not.toContain(SENTINEL);
    });
  });
});

describe("Send to terminal listed (VC-13, NFR-3)", () => {
  it("is measured with the fixture agent and stays far below a freeze", async () => {
    await withInstance(async ({ client }) => {
      const samples: number[] = [];
      for (let i = 0; i < 3; i++) {
        const message = dispatch("rdd-specify", { kind: "stories", path: STORIES }, "measure");
        const from = performance.now();
        client.send(message);
        const session = (await answer(client, message.request))["session"] as string;
        await client.waitFor((c) => c.of("terminals").some((m) => (m["items"] as Array<{ id: string }>).some((item) => item.id === session)), "the list");
        samples.push(Math.round(performance.now() - from));
      }
      process.stdout.write(`DISPATCH-MEASUREMENT ${JSON.stringify({ newStoryMs: samples })}\n`);
      expect(Math.max(...samples)).toBeLessThan(10_000);
    });
  });
});

// Story v2/011, slice 3 (VC-06; FR-004 to FR-006, PD-1, PD-2): the ninth command records a release, for a version that the disk says is In Development.
describe("recording a release (rdd-release-version)", () => {
  const V2 = "knowledge/ongoing/v2";
  const release = (path = V2, text = "v2") => dispatch("rdd-release-version", { kind: "version", path }, text);

  it("starts the adapter's own /rdd-release-version with the letter's text, and writes nothing itself", async () => {
    await withInstance(async ({ client }) => {
      const before = bench.agentRuns().length;
      const files = snapshot(bench.root);
      const message = release();
      client.send(message);
      expect(await answer(client, message.request)).toMatchObject({ outcome: "started", command: "rdd-release-version", continued: false });
      expect((await lastRun(before)).arguments.at(-1)).toBe(findAgentAdapter("claude-code")?.invocation.commandPrompt?.("rdd-release-version", "v2"));
      expect(snapshot(bench.root)).toEqual(files);
    });
  });

  it("starts nothing for a version the disk says is Released or cannot be read, for a blank text, or for a version that is gone, whatever was delivered before", async () => {
    await withInstance(
      async (running) => {
        await running.client.waitFor((c) => c.of("records").length > 0, "the first records");
        const hub = `${V2}/v2.md`;
        const original = readFileSync(path.join(bench.root, hub), "utf8");
        const refused = async (message: Record<string, unknown> & { request: string }, reason: string): Promise<void> => {
          const runs = bench.agentRuns().length;
          const sessions = running.registry.size;
          running.client.send(message);
          expect(await answer(running.client, message.request), reason).toEqual({ type: "dispatch-result", request: message.request, outcome: "refused", reason });
          await sleep(50);
          expect(running.registry.size).toBe(sessions);
          expect(bench.agentRuns().length).toBe(runs);
        };
        try {
          await refused(release(V2, "  "), "blank");
          await refused(release("knowledge/ongoing/v9", "v9"), "target-gone");
          write(bench.root, hub, versionHub("Released"));
          await refused(release(), "version-not-in-development");
          write(bench.root, hub, versionHub("Paused"));
          await refused(release(), "version-unreadable");
        } finally {
          write(bench.root, hub, original);
        }
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });

  it("closes the connection for a target of another shape, or a target kind the command does not take", async () => {
    for (const target of [{ kind: "version", path: "knowledge/ongoing/v2/v2.md" }, { kind: "version", path: "knowledge/fundamental/product" }, { kind: "version", path: null }, { kind: "none", path: null }, { kind: "stories", path: STORIES }]) {
      await withInstance(async ({ client }) => {
        const runs = bench.agentRuns().length;
        client.send(dispatch("rdd-release-version", target, "v2"));
        await waitUntil(() => client.isClosed, 10_000, "the refusal of a malformed message");
        expect(bench.agentRuns().length).toBe(runs);
      });
    }
  });
});

// Story v3.1.1/004 (VC-5; FR-005, FR-007, FR-008; AC-005, AC-007, AC-008): a defect is reported for a version that the disk says is In Development.
describe("reporting a defect (rdd-fix)", () => {
  const V2 = "knowledge/ongoing/v2";
  const defect = (text = `${V2}\nThe title overlaps`, path = V2) => dispatch("rdd-fix", { kind: "version", path }, text);

  it("starts the agent once with the version's path and the description, for that version's terminal, and writes nothing itself", async () => {
    await withInstance(async ({ client }) => {
      const before = bench.agentRuns().length;
      const files = snapshot(bench.root);
      const message = defect();
      client.send(message);
      expect(await answer(client, message.request)).toMatchObject({ outcome: "started", command: "rdd-fix", continued: false });
      expect((await lastRun(before)).arguments.at(-1)).toBe(`/rdd-fix ${V2}\nThe title overlaps`);
      expect(bench.agentRuns().length).toBe(before + 1);
      expect(snapshot(bench.root)).toEqual(files);
    });
  });

  it("starts nothing without a description, the version's path alone included, for a version that is gone, or for one the disk says is Released or cannot be read, whatever was delivered before", async () => {
    await withInstance(
      async (running) => {
        await running.client.waitFor((c) => c.of("records").length > 0, "the first records");
        const hub = `${V2}/v2.md`;
        const original = readFileSync(path.join(bench.root, hub), "utf8");
        try {
          for (const text of ["", " \n\t ", V2, ` ${V2}\n`]) await refused(running, defect(text), "blank");
          await refused(running, defect("x", "knowledge/ongoing/v9"), "target-gone");
          write(bench.root, hub, versionHub("Released"));
          await refused(running, defect(), "version-not-in-development");
          write(bench.root, hub, versionHub("Paused"));
          await refused(running, defect(), "version-unreadable");
        } finally {
          write(bench.root, hub, original);
        }
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });

  it("closes the connection for a report that names no version, or another kind of target", async () => {
    for (const target of [{ kind: "none", path: null }, { kind: "version", path: null }, { kind: "version", path: `${V2}/fixes` }, { kind: "stories", path: STORIES }]) {
      await withInstance(async ({ client }) => {
        const runs = bench.agentRuns().length;
        client.send(dispatch("rdd-fix", target, "x"));
        await waitUntil(() => client.isClosed, 10_000, "the refusal of a malformed message");
        expect(bench.agentRuns().length).toBe(runs);
      });
    }
  });
});

// Story v3/010, slice 3 (FR-024, FR-020; AC-027, AC-031; SC-001 and SC-004's server half): the tenth command renames a version that the disk says is In Development. The server starts the
// adapter's own `/rdd-rename-version <source> to <name>` for a new session, re-reads the status, and writes nothing itself.
describe("renaming a version (rdd-rename-version)", () => {
  const V2 = "knowledge/ongoing/v2";
  const rename = (path = V2, text = "v2 to v2.1") => dispatch("rdd-rename-version", { kind: "version", path }, text);

  it("starts the adapter's own /rdd-rename-version with the form's text as a new session, with no model and no effort, and writes nothing itself", async () => {
    await withInstance(async ({ client }) => {
      const before = bench.agentRuns().length;
      const files = snapshot(bench.root);
      const message = rename();
      client.send(message);
      expect(await answer(client, message.request)).toMatchObject({ outcome: "started", command: "rdd-rename-version", continued: false });
      const run = await lastRun(before);
      expect(run.arguments.at(-1)).toBe(findAgentAdapter("claude-code")?.invocation.commandPrompt?.("rdd-rename-version", "v2 to v2.1"));
      expect(run.arguments.at(-1)).toBe("/rdd-rename-version v2 to v2.1");
      expect(snapshot(bench.root)).toEqual(files);
    });
  });

  it("starts nothing for a version the disk says is Released, cannot be read or is gone, whatever was delivered before; the page's blank rule is not the server's", async () => {
    await withInstance(
      async (running) => {
        await running.client.waitFor((c) => c.of("records").length > 0, "the first records");
        const hub = `${V2}/v2.md`;
        const original = readFileSync(path.join(bench.root, hub), "utf8");
        const refused = async (message: Record<string, unknown> & { request: string }, reason: string): Promise<void> => {
          const runs = bench.agentRuns().length;
          const sessions = running.registry.size;
          running.client.send(message);
          expect(await answer(running.client, message.request), reason).toEqual({ type: "dispatch-result", request: message.request, outcome: "refused", reason });
          await sleep(50);
          expect(running.registry.size).toBe(sessions);
          expect(bench.agentRuns().length).toBe(runs);
        };
        try {
          await refused(rename("knowledge/ongoing/v9", "v9 to v9.1"), "target-gone");
          write(bench.root, hub, versionHub("Released"));
          await refused(rename(), "version-not-in-development");
          write(bench.root, hub, versionHub("Paused"));
          await refused(rename(), "version-unreadable");
        } finally {
          write(bench.root, hub, original);
        }
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });

  it("closes the connection for a target of another shape, or a target kind the command does not take", async () => {
    for (const target of [{ kind: "version", path: "knowledge/ongoing/v2/v2.md" }, { kind: "version", path: null }, { kind: "none", path: null }, { kind: "stories", path: STORIES }, { kind: "story", path: STORY }]) {
      await withInstance(async ({ client }) => {
        const runs = bench.agentRuns().length;
        client.send(dispatch("rdd-rename-version", target, "v2 to v2.1"));
        await waitUntil(() => client.isClosed, 10_000, "the refusal of a malformed message");
        expect(bench.agentRuns().length).toBe(runs);
      });
    }
  });
});

describe("a nested Story, and what a folder is now (Story v3.1/005, FR-026, FR-027; AC-005; IT-1)", () => {
  const GAME = `${STORIES}/004-game`;
  const PART = `${GAME}/001-moves`;
  const HUB = `${GAME}/004-game.md`;
  const hub = (section = "Parts") => superstoryHub(["| 001-moves | — | In Progress |"], { section });
  beforeAll(() => {
    write(bench.root, HUB, hub());
    write(bench.root, `${PART}/001-moves.md`, storyHub(["Completed", "Not Started"]));
  });
  afterAll(() => rmSync(path.join(bench.root, GAME), { recursive: true, force: true }));

  it("takes each of a nested Story's six commands with its full path", async () => {
    await withInstance(async ({ client }) => {
      for (const command of ["rdd-specify", "rdd-plan", "rdd-sandbox", "rdd-tasks", "rdd-implement", "rdd-reconcile"]) {
        const before = bench.agentRuns().length;
        const text = command === "rdd-specify" ? `--story ${PART}` : PART;
        const message = dispatch(command, { kind: "story", path: PART }, text);
        client.send(message);
        expect((await answer(client, message.request))["outcome"], command).toBe("started");
        expect((await lastRun(before)).arguments.at(-1)).toBe(`/${command} ${text}`);
      }
      await client.waitFor((c) => ((c.of("terminals").at(-1)?.["items"] as unknown[] | undefined) ?? []).length === 6, "the list");
      expect((client.of("terminals").at(-1)?.["items"] as { target?: string }[]).every((item) => item.target === PART)).toBe(true);
    });
  });

  it("starts nothing for a folder that is no longer what the letter says, read from disk at Send", async () => {
    await withInstance(
      async (running) => {
        await running.client.waitFor((c) => c.of("records").length > 0, "the first records");
        const nested = () => dispatch("rdd-plan", { kind: "story", path: PART }, PART);
        const ordinary = () => dispatch("rdd-plan", { kind: "story", path: GAME }, GAME);
        // a Story's command for a folder that reads as a Superstory
        await refused(running, ordinary(), "target-changed");
        try {
          // the hub is not a Superstory's any more, or cannot be read, or is gone: what is inside is no Story
          write(bench.root, HUB, hub("Pieces"));
          await refused(running, nested(), "target-changed");
          write(bench.root, HUB, "\u0000".repeat(2 * 1024 * 1024));
          await refused(running, nested(), "target-changed");
          rmSync(path.join(bench.root, HUB));
          await refused(running, nested(), "target-changed");
          // a numbered folder in an ordinary Story is none either
          write(bench.root, `${STORY}/001-inner/001-inner.md`, storyHub(["Completed"]));
          await refused(running, dispatch("rdd-plan", { kind: "story", path: `${STORY}/001-inner` }, "x"), "target-changed");
        } finally {
          rmSync(path.join(bench.root, STORY, "001-inner"), { recursive: true, force: true });
          write(bench.root, HUB, hub());
        }
        await refused(running, dispatch("rdd-plan", { kind: "story", path: `${GAME}/009-gone` }, "x"), "target-gone");
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });

  it("takes a Superstory's two commands with its path, optional text, and a terminal that knows it is a Superstory's (FR-021, FR-022, FR-028)", async () => {
    await withInstance(async ({ client }) => {
      for (const [command, text] of [["rdd-superstory", `${GAME} pause 001`], ["rdd-sync-superstory", GAME], ["rdd-sync-superstory", ""]] as const) {
        const before = bench.agentRuns().length;
        const message = dispatch(command, { kind: "superstory", path: GAME }, text);
        client.send(message);
        expect((await answer(client, message.request))["outcome"], command).toBe("started");
        expect((await lastRun(before)).arguments.at(-1)).toBe(text === "" ? `/${command}` : `/${command} ${text}`);
      }
      await client.waitFor((c) => ((c.of("terminals").at(-1)?.["items"] as unknown[] | undefined) ?? []).length === 3, "the list");
      expect((client.of("terminals").at(-1)?.["items"] as Record<string, unknown>[]).every((item) => item["target"] === GAME && item["targetKind"] === "superstory")).toBe(true);
    });
  });

  it("starts neither for a folder that is no Superstory now, nor in a version recorded Released; a status that cannot be read withholds nothing", async () => {
    const version = "knowledge/ongoing/v2/v2.md";
    const original = readFileSync(path.join(bench.root, version), "utf8");
    await withInstance(
      async (running) => {
        const both = (target: string) => ["rdd-superstory", "rdd-sync-superstory"].map((command) => dispatch(command, { kind: "superstory", path: target }, target));
        for (const message of both(STORY)) await refused(running, message, "target-changed");
        try {
          write(bench.root, HUB, hub("Pieces"));
          for (const message of both(GAME)) await refused(running, message, "target-changed");
          write(bench.root, HUB, hub());
          write(bench.root, version, versionHub("Released"));
          for (const message of both(GAME)) await refused(running, message, "version-not-in-development");
          write(bench.root, version, versionHub("Paused"));
          const unknown = dispatch("rdd-sync-superstory", { kind: "superstory", path: GAME }, GAME);
          const before = bench.agentRuns().length;
          running.client.send(unknown);
          expect((await answer(running.client, unknown.request))["outcome"]).toBe("started");
          await lastRun(before);
        } finally {
          write(bench.root, HUB, hub());
          write(bench.root, version, original);
        }
        for (const message of both(`${STORIES}/009-gone`)) await refused(running, message, "target-gone");
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });

  it("starts a new Story in a Superstory, and a new Superstory, only in a version recorded In Development and never without saying which (FR-023 to FR-025)", async () => {
    const version = "knowledge/ongoing/v2/v2.md";
    const original = readFileSync(path.join(bench.root, version), "utf8");
    const part = (text: string) => dispatch("rdd-specify", { kind: "superstory", path: GAME }, text);
    const superstory = (text: string) => dispatch("rdd-superstory", { kind: "stories", path: STORIES }, text);
    await withInstance(
      async (running) => {
        for (const message of [part(`--superstory ${GAME} 005-menu`), part(`--superstory ${GAME} A page\nwith scores`), superstory("A snake game")]) {
          const before = bench.agentRuns().length;
          running.client.send(message);
          expect((await answer(running.client, message.request))["outcome"], String(message["text"])).toBe("started");
          expect((await lastRun(before)).arguments.at(-1)).toBe(`/${String(message["command"])} ${String(message["text"])}`);
        }
        for (const text of ["", `--superstory ${GAME}`, `--superstory ${GAME} \n`, `--superstory ${GAME}005-menu`, "005-menu", `--superstory ${STORY} 005-menu`]) await refused(running, part(text), "blank");
        await refused(running, superstory(" \n"), "blank");
        await refused(running, dispatch("rdd-specify", { kind: "superstory", path: STORY }, `--superstory ${STORY} x`), "target-changed");
        try {
          for (const [status, reason] of [["Released", "version-not-in-development"], ["Paused", "version-unreadable"]] as const) {
            write(bench.root, version, versionHub(status));
            await refused(running, part(`--superstory ${GAME} 005-menu`), reason);
            await refused(running, superstory("A snake game"), reason);
          }
        } finally {
          write(bench.root, version, original);
        }
      },
      { hooks: { records: { periodMs: 3_600_000 } } },
    );
  });

  it("closes the connection for a Superstory given to a stage command, or a path of another shape", async () => {
    await withInstance(async ({ instance, cookie, capability, registry }) => {
      for (const message of [dispatch("rdd-plan", { kind: "superstory", path: GAME }, "x"), dispatch("rdd-superstory", { kind: "superstory", path: STORIES }, "x"), dispatch("rdd-superstory", { kind: "story", path: GAME }, "x"), dispatch("rdd-sync-superstory", { kind: "stories", path: STORIES }, "x")]) {
        const client = await authenticated(instance, cookie, capability);
        client.send(message);
        expect((await client.closed).code, JSON.stringify(message["target"])).toBe(1008);
      }
      expect(registry.size).toBe(0);
    });
  });

  it("follows no link to a nested folder", async () => {
    symlinkSync(path.join(bench.root, STORY), path.join(bench.root, GAME, "002-link"));
    try {
      await withInstance(async (running) => refused(running, dispatch("rdd-plan", { kind: "story", path: `${GAME}/002-link` }, "x"), "target-gone"));
    } finally {
      rmSync(path.join(bench.root, GAME, "002-link"));
    }
  });

  it("an ordinary Story whose records cannot be read is still started: they refuse nothing, as before", async () => {
    const story = `${STORIES}/005-broken`;
    write(bench.root, `${story}/005-broken.md`, "no hub at all\n");
    try {
      await withInstance(async ({ client }) => {
        const message = dispatch("rdd-plan", { kind: "story", path: story }, story);
        client.send(message);
        expect((await answer(client, message.request))["outcome"]).toBe("started");
      });
    } finally {
      rmSync(path.join(bench.root, story), { recursive: true, force: true });
    }
  });
});
