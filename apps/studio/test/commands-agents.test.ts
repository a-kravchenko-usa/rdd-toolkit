import { chmodSync, copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENT_ADAPTERS, agentIntegrationSources, findAgentAdapter } from "@rdd-toolkit/agents";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { initializeProject } from "@rdd-toolkit/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TerminalSession } from "../src/server/terminal/session.js";
import { STORY, answer, createCommandsBench, dispatch, requestId } from "./commands-harness.js";
import type { CommandsBench, Running, StartOptions } from "./commands-harness.js";
import { waitUntil } from "./terminal-harness.js";

// Story v3/002, Slice 4 and the agent-neutral parts of 5.2 to 5.5: command dispatch in a project that records more than one
// integration. What is agent-neutral is tested with a TEST adapter; what Codex is sent, and where it is refused, with the shipped
// adapter. Every executable is a fixture: no real agent is involved, and nothing here is evidence of Codex compatibility.

let bench: CommandsBench;
beforeEach(async () => {
  bench = await createCommandsBench();
});
afterEach(async () => {
  await bench.dispose();
});

type Invocation = AgentAdapter["invocation"];

/** A test-only agent that keeps its Skills under `.second/`, and declares exactly what `extra` says beyond being sendable. */
function second(extra: Partial<Invocation> = {}): AgentAdapter {
  return {
    id: "second-agent",
    displayName: "Second Agent",
    executable: "second",
    contribute(resources) {
      const skills = resources.filter((r) => r.kind === "skill").map((r) => ({ name: r.path.split("/").at(-2) ?? "", bytes: r.bytes }));
      return {
        directories: [".second", ".second/skills", ...skills.map((s) => `.second/skills/${s.name}`)],
        files: skills.map((s) => ({ path: `.second/skills/${s.name}/SKILL.md`, kind: "skill" as const, content: new Uint8Array(s.bytes) })),
      };
    },
    invocation: {
      fixedArguments: [],
      promptPrefix: ["--"],
      commandPrompt: (command, text) => `run ${command}: ${text}`,
      refusePrompt: () => undefined,
      ...extra,
    },
  };
}

const DECLARING: Partial<Invocation> = {
  modelInput: { arguments: (id) => (/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id) ? [`--model=${id}`] : undefined) },
  continuationHint: "Carry it on in Second Agent itself.",
  commandNotice: (_command, text) => (text.includes("@@") ? "Second Agent reads @@ specially." : undefined),
};

async function add(adapter: AgentAdapter): Promise<void> {
  const result = await initializeProject({ root: bench.root, toolkitVersion: "0.0.0", integrationSources: [{ id: adapter.id, contribute: (resources) => adapter.contribute(resources) }] });
  expect(result.status).toBe("completed");
  const executable = path.join(bench.bin, adapter.executable);
  if (!existsSync(executable)) {
    copyFileSync(path.join(bench.bin, "claude"), executable);
    chmodSync(executable, 0o755);
  }
}

async function start(adapter: AgentAdapter = second(DECLARING), options: StartOptions = {}): Promise<Running> {
  await add(adapter);
  return bench.start({ ...options, commands: { adapters: [...AGENT_ADAPTERS.filter((a) => a.id === "claude-code"), adapter], ...options.commands } });
}

type Json = Record<string, unknown>;
const latest = (running: Running): Json => running.client.of("commands").at(-1) as Json;
const agents = (running: Running): Json[] => latest(running)["agents"] as Json[];

async function preview(running: Running, agent: string, text: string): Promise<Json> {
  const request = requestId();
  running.client.send({ type: "preview", request, revision: 1, agent, command: "rdd-plan", text });
  const found = (): Json | undefined => running.client.of("preview-result").find((message) => message["request"] === request);
  await running.client.waitFor(() => found() !== undefined, `the preview ${request}`, 10_000);
  return found() as Json;
}

async function send(running: Running, agent: string, text: string, destination: Json = { kind: "new", model: null, effort: null }): Promise<Json> {
  const message = { ...dispatch("rdd-plan", { kind: "story", path: STORY }, text, destination), agent };
  running.client.send(message);
  return answer(running.client, message.request);
}

/** The argument lists of the runs after the first `count`, once there are `expected` of them. */
async function runsAfter(count: number, expected: number): Promise<string[][]> {
  await waitUntil(() => bench.agentRuns().length >= count + expected, 15_000, "the agent run");
  return bench.agentRuns().slice(count).map((run) => run.arguments);
}

describe("what is offered (FR-013, FR-020)", () => {
  it("lists every recorded integration that has an adapter, each with its own declarations, and nobody as the last agent", async () => {
    const running = await start();
    expect(agents(running).map((agent) => agent["id"])).toEqual(["claude-code", "second-agent"]);
    const [claude, other] = agents(running) as [Json, Json];
    expect(claude).toMatchObject({ displayName: "Claude Code", effortChange: { prompt: "/effort" } });
    expect(claude).not.toHaveProperty("modelInput");
    expect(claude).not.toHaveProperty("continuationHint");
    expect(other).toMatchObject({ displayName: "Second Agent", modelInput: true, continuationHint: "Carry it on in Second Agent itself.", choices: { models: [], efforts: [] } });
    expect(other).not.toHaveProperty("effortChange");
    expect(latest(running)["lastAgent"]).toBeNull();
  });

  it("tells nothing but what can be rendered for an agent that declares no optional capability", async () => {
    const running = await start(second());
    const [, bare] = agents(running) as [Json, Json];
    expect(Object.keys(bare).sort()).toEqual(["choices", "commands", "displayName", "id"]);
    expect(bare["choices"]).toEqual({ models: [], efforts: [] });
    // And a command is still sent to it, with no argument but its own prompt (AC-021).
    const before = bench.agentRuns().length;
    expect(await send(running, "second-agent", "x")).toMatchObject({ outcome: "started", agent: "second-agent" });
    expect(await runsAfter(before, 1)).toEqual([["--", "run rdd-plan: x"]]);
  });

  it("decides a command's availability per agent, from that agent's own Skill file (AC-015)", async () => {
    const running = await start();
    rmSync(path.join(bench.root, ".second", "skills", "rdd-plan", "SKILL.md"));
    const plan = (index: number): unknown => (agents(running)[index]?.["commands"] as Json[]).find((item) => item["id"] === "rdd-plan");
    await running.client.waitFor(() => (plan(1) as Json)["available"] === false, "the removal", 10_000);
    expect(plan(1)).toEqual({ id: "rdd-plan", available: false, reason: "not-installed" });
    expect(plan(0)).toEqual({ id: "rdd-plan", available: true });
  });

  it("offers an integration that is added while Studio is running", async () => {
    const adapter = second(DECLARING);
    const running = await bench.start({ commands: { adapters: [...AGENT_ADAPTERS.filter((a) => a.id === "claude-code"), adapter] } });
    expect(agents(running).map((agent) => agent["id"])).toEqual(["claude-code"]);
    await add(adapter);
    await running.client.waitFor(() => agents(running).length === 2, "the added integration", 10_000);
    expect(agents(running).map((agent) => agent["id"])).toEqual(["claude-code", "second-agent"]);
  });
});

describe("previewing and sending to the named agent (FR-014, FR-016)", () => {
  it("composes the command with the named agent's adapter", async () => {
    const running = await start();
    expect(await preview(running, "claude-code", "focus")).toMatchObject({ outcome: "composed", prompt: "/rdd-plan focus" });
    expect(await preview(running, "second-agent", "focus")).toMatchObject({ outcome: "composed", prompt: "run rdd-plan: focus" });
  });

  it("refuses a preview for an agent that is not offered", async () => {
    const running = await start();
    expect(await preview(running, "nobody", "focus")).toMatchObject({ outcome: "refused", reason: "command-unavailable" });
  });

  it("starts the named agent's executable, in the project root, and tells the result and the terminal which agent it was", async () => {
    const running = await start();
    const before = bench.agentRuns().length;
    const result = await send(running, "second-agent", "keep  two spaces");
    expect(result).toMatchObject({ outcome: "started", agent: "second-agent", command: "rdd-plan" });
    expect(await runsAfter(before, 1)).toEqual([["--", "run rdd-plan: keep  two spaces"]]);
    expect(path.basename(bench.spawned.at(-1)?.shell ?? "")).toBe("second");
    expect(bench.agentRuns().at(-1)?.cwd).toBe(bench.root);
    await running.client.waitFor((client) => (client.of("terminals").at(-1)?.["items"] as Json[] | undefined)?.some((item) => item["agent"] === "second-agent") === true, "the terminal's agent", 10_000);
  });

  it("remembers the agent last sent to, for this instance", async () => {
    const running = await start();
    expect(await send(running, "second-agent", "x")).toMatchObject({ outcome: "started" });
    await running.client.waitFor(() => latest(running)["lastAgent"] === "second-agent", "the last agent", 10_000);
    expect(await send(running, "claude-code", "y")).toMatchObject({ outcome: "started", agent: "claude-code" });
    await running.client.waitFor(() => latest(running)["lastAgent"] === "claude-code", "the next last agent", 10_000);
  });

  it("starts nothing, and substitutes nobody, when the named agent is not offered", async () => {
    const running = await start();
    const before = bench.spawned.length;
    expect(await send(running, "nobody", "x")).toMatchObject({ outcome: "refused", reason: "command-unavailable" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("starts nothing, and substitutes nobody, when the named agent's integration has left the manifest", async () => {
    const running = await start();
    const file = path.join(bench.root, ".rdd", "manifest.json");
    const manifest = JSON.parse(readFileSync(file, "utf8")) as { integrations: Array<{ id: string }> };
    manifest.integrations = manifest.integrations.filter((integration) => integration.id !== "second-agent");
    writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    const before = bench.spawned.length;
    expect(await send(running, "second-agent", "x")).toMatchObject({ outcome: "refused", reason: "command-unavailable" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("never offers one agent's conversation to the other", async () => {
    const running = await start();
    expect(await send(running, "claude-code", "x")).toMatchObject({ outcome: "started" });
    const conversations = (): Json[] => latest(running)["conversations"] as Json[];
    // The fixture agent keeps running, which changes nothing here: a conversation is refused for the other agent before its state is looked at.
    await running.client.waitFor(() => conversations().length === 1, "the recorded conversation", 10_000);
    expect(conversations().map((item) => item["agent"])).toEqual(["claude-code"]);
    const before = bench.spawned.length;
    expect(await send(running, "second-agent", "x", { kind: "continue", conversation: conversations()[0]?.["id"] })).toMatchObject({ outcome: "refused", reason: "conversation-unknown" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("lists a conversation of an agent that declares no conversation identity only while its terminal runs, never as one to resume (FR-019)", async () => {
    const running = await start();
    const before = bench.agentRuns().length;
    expect(await send(running, "second-agent", "x")).toMatchObject({ outcome: "started" });
    const [argumentsSeen] = await runsAfter(before, 1);
    expect(argumentsSeen).toEqual(["--", "run rdd-plan: x"]);
    await running.client.waitFor(() => latest(running)["lastAgent"] === "second-agent", "the start to be published", 10_000);
    expect(latest(running)["conversations"]).toMatchObject([{ agent: "second-agent", state: "running" }]);
    const session = running.registry.get(running.client.of("dispatch-result").at(-1)?.["session"] as string) as TerminalSession;
    expect(await session.end()).toBe("closed");
    await running.client.waitFor(() => (latest(running)["conversations"] as Json[]).length === 0, "the ended terminal leaving the list", 10_000);
  });
});

describe("a typed model id (FR-017, agent-neutral part)", () => {
  it("is passed as one argument value built by the adapter", async () => {
    const running = await start();
    const before = bench.agentRuns().length;
    expect(await send(running, "second-agent", "x", { kind: "new", model: null, effort: null, modelId: "some-model-1.2" })).toMatchObject({ outcome: "started", modelId: "some-model-1.2" });
    expect(await runsAfter(before, 1)).toEqual([["--model=some-model-1.2", "--", "run rdd-plan: x"]]);
  });

  it("is absent altogether for the agent's default", async () => {
    const running = await start();
    const before = bench.agentRuns().length;
    const result = await send(running, "second-agent", "x");
    expect(result).not.toHaveProperty("modelId");
    expect((await runsAfter(before, 1))[0]?.some((argument) => argument.includes("model"))).toBe(false);
  });

  it.each(["--yolo", "-m", "a;b", "$(x)"])("starts nothing for an id the adapter refuses: %s", async (modelId) => {
    const running = await start();
    const before = bench.spawned.length;
    expect(await send(running, "second-agent", "x", { kind: "new", model: null, effort: null, modelId })).toMatchObject({ outcome: "refused", reason: "choice" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("starts nothing for an agent whose adapter takes no typed id", async () => {
    const running = await start();
    const before = bench.spawned.length;
    expect(await send(running, "claude-code", "x", { kind: "new", model: null, effort: null, modelId: "anything" })).toMatchObject({ outcome: "refused", reason: "choice" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("starts nothing when a declared model and a typed id are both given", async () => {
    const both = second({ ...DECLARING, sessionChoices: { models: [{ id: "one", label: "One", arguments: ["--model", "one"] }], efforts: [] } });
    const running = await start(both);
    const before = bench.spawned.length;
    expect(await send(running, "second-agent", "x", { kind: "new", model: "one", effort: null, modelId: "two" })).toMatchObject({ outcome: "refused", reason: "choice" });
    expect(bench.spawned).toHaveLength(before);
  });
});

describe("a notice before sending (FR-012, agent-neutral part)", () => {
  it("is told with the preview when the adapter has one for this text, and not otherwise", async () => {
    const running = await start();
    expect(await preview(running, "second-agent", "mind @@ this")).toEqual(expect.objectContaining({ outcome: "composed", notice: "Second Agent reads @@ specially." }));
    expect(await preview(running, "second-agent", "plain")).not.toHaveProperty("notice");
    expect(await preview(running, "claude-code", "mind @@ this")).not.toHaveProperty("notice");
  });

  it("blocks nothing and changes nothing: the text reaches the agent byte for byte", async () => {
    const running = await start();
    const before = bench.agentRuns().length;
    const text = "mind @@ this,  and $rdd-implement\nand `this`";
    expect(await send(running, "second-agent", text)).toMatchObject({ outcome: "started" });
    expect(await runsAfter(before, 1)).toEqual([["--", `run rdd-plan: ${text}`]]);
  });
});

describe("the shipped Codex adapter", () => {
  /** Adds the real Codex integration to the bench's project, with the fixture agent standing in for the executable. */
  async function withCodex(options: { executable?: "fixture" | "none" | "broken" } = {}): Promise<Running> {
    const result = await initializeProject({ root: bench.root, toolkitVersion: "0.0.0", integrationSources: agentIntegrationSources(["codex"]) });
    expect(result.status).toBe("completed");
    const executable = path.join(bench.bin, "codex");
    const kind = options.executable ?? "fixture";
    if (kind === "fixture") copyFileSync(path.join(bench.bin, "claude"), executable);
    if (kind === "broken") writeFileSync(executable, "#!/bin/sh\nexit 3\n");
    if (kind !== "none") chmodSync(executable, 0o755);
    return bench.start();
  }

  const skillFile = (command: string): string => `${bench.root}/.agents/skills/${command}/SKILL.md`;
  const commandsOf = (running: Running, index: number): Json[] => agents(running)[index]?.["commands"] as Json[];

  it("is offered beside Claude Code, with every command available and what its adapter declares", async () => {
    const running = await withCodex();
    const [claude, codex] = agents(running) as [Json, Json];
    expect([claude["id"], codex["id"]]).toEqual(["claude-code", "codex"]);
    expect(commandsOf(running, 1).every((item) => item["available"] === true)).toBe(true);
    expect(codex["notice"]).toBe(findAgentAdapter("codex")?.invocation.sendNotice);
    expect(claude).not.toHaveProperty("notice");
    expect(codex["continuationHint"]).toBe("Continuing an OpenAI Codex conversation from Studio is not available. To carry one on, run codex resume in a terminal.");
    expect(codex["modelInput"]).toBe(true);
    expect(codex["choices"]).toEqual({ models: [], efforts: [{ id: "low", label: "low" }, { id: "medium", label: "medium" }, { id: "high", label: "high" }, { id: "xhigh", label: "extra high" }, { id: "max", label: "max" }] });
    expect(codex["effortChange"]).toEqual(findAgentAdapter("codex")?.invocation.effortChange);
  });

  const TARGETS: Readonly<Record<string, { kind: string; path: string | null }>> = {
    "rdd-specify": { kind: "stories", path: "knowledge/ongoing/v2/stories" },
    "rdd-plan": { kind: "story", path: STORY },
    "rdd-sandbox": { kind: "story", path: STORY },
    "rdd-tasks": { kind: "story", path: STORY },
    "rdd-implement": { kind: "story", path: STORY },
    "rdd-reconcile": { kind: "story", path: STORY },
    "rdd-fix": { kind: "version", path: "knowledge/ongoing/v2" },
    "rdd-register-version": { kind: "none", path: null },
    "rdd-release-version": { kind: "version", path: "knowledge/ongoing/v2" },
  };

  it.each(Object.keys(TARGETS))("is sent %s with exactly the prompt the preview shows, naming the project's Skill file (AC-016)", async (command) => {
    const running = await withCodex();
    const text = "keep  two spaces";
    const request = requestId();
    running.client.send({ type: "preview", request, revision: 1, agent: "codex", command, text });
    const found = (): Json | undefined => running.client.of("preview-result").find((message) => message["request"] === request);
    await running.client.waitFor(() => found() !== undefined, "the preview", 10_000);
    const prompt = `[$${command}](${skillFile(command)}) ${text}`;
    expect(found()).toMatchObject({ outcome: "composed", prompt });
    const before = bench.agentRuns().length;
    const message = { ...dispatch(command, TARGETS[command] as { kind: string; path: string | null }, text), agent: "codex" };
    running.client.send(message);
    expect(await answer(running.client, message.request)).toMatchObject({ outcome: "started", agent: "codex", command });
    expect(await runsAfter(before, 1)).toEqual([["--no-daemon", "--", prompt]]);
    expect(path.basename(bench.spawned.at(-1)?.shell ?? "")).toBe("codex");
    expect(bench.agentRuns().at(-1)?.cwd).toBe(bench.root);
  });

  it("names a mention in the user's text before the send, and passes that text byte for byte (AC-038)", async () => {
    const running = await withCodex();
    const text = "keep $rdd-implement easy later,  and `this`\nas it is";
    expect(await preview(running, "codex", text)).toMatchObject({ outcome: "composed", notice: "Your text mentions $rdd-implement. Codex may load that Skill as well. Your text is sent as it is." });
    expect(await preview(running, "codex", "nothing special")).not.toHaveProperty("notice");
    expect(await preview(running, "claude-code", text)).not.toHaveProperty("notice");
    const before = bench.agentRuns().length;
    expect(await send(running, "codex", text)).toMatchObject({ outcome: "started" });
    expect(await runsAfter(before, 1)).toEqual([["--no-daemon", "--", `[$rdd-plan](${skillFile("rdd-plan")}) ${text}`]]);
  });

  it("is remembered as the agent last sent to, and leaves no conversation to continue once its terminal ended (FR-019)", async () => {
    const running = await withCodex();
    expect(await send(running, "codex", "x")).toMatchObject({ outcome: "started" });
    await running.client.waitFor(() => latest(running)["lastAgent"] === "codex", "the last agent", 10_000);
    // while its terminal runs it is listed, to be typed into; with no identity it is never one to resume
    const [listed] = latest(running)["conversations"] as Json[];
    expect(listed).toMatchObject({ agent: "codex", state: "running" });
    const session = running.registry.get(running.client.of("dispatch-result").at(-1)?.["session"] as string) as TerminalSession;
    expect(await session.end()).toBe("closed");
    await running.client.waitFor(() => (latest(running)["conversations"] as Json[]).length === 0, "the ended Codex terminal leaving the list", 10_000);
  });

  it("types a command into a running Codex terminal with the adapter's own prompt, and starts nothing", async () => {
    const running = await withCodex();
    expect(await send(running, "codex", "x")).toMatchObject({ outcome: "started" });
    await running.client.waitFor(() => (latest(running)["conversations"] as Json[]).length === 1, "the running Codex terminal", 10_000);
    const [listed] = latest(running)["conversations"] as Json[];
    const session = running.registry.get(running.client.of("dispatch-result").at(-1)?.["session"] as string) as TerminalSession;
    const write = vi.spyOn(session, "write");
    // "Starts nothing" is about the agent's own runs. The Toolkit's version query is a run of the same program, repeated whenever the observation reports a change: on Linux the
    // watch reports one a moment after its start, which can fall in this window, so the queries are not counted (Story v2.2/004).
    const started = (): number => bench.agentRuns().filter((run) => !(run.arguments.length === 1 && run.arguments[0] === "--version")).length;
    // The terminal is listed as running as soon as it is created; the fixture agent writes its own record a moment later (on Linux the shell and the program start faster than the
    // page's list changes), so the first run is waited for before the runs are counted.
    await waitUntil(() => started() >= 1, 10_000, "the agent's own first run");
    const runs = started();
    const spawns = bench.spawned.length;
    const message = { ...dispatch("rdd-plan", { kind: "story", path: STORY }, "go on", { kind: "running", conversation: listed?.["id"] }), agent: "codex" };
    running.client.send(message);
    expect(await answer(running.client, message.request)).toMatchObject({ outcome: "delivered", agent: "codex", session: session.id });
    expect(write).toHaveBeenCalledWith(`[$rdd-plan](${skillFile("rdd-plan")}) go on\r`);
    expect(bench.spawned.length).toBe(spawns);
    expect(started()).toBe(runs);
    // continuing it, as a resumed conversation, is still not offered for an agent with no identity
    const resume = { ...dispatch("rdd-plan", { kind: "story", path: STORY }, "go on", { kind: "continue", conversation: listed?.["id"] }), agent: "codex" };
    running.client.send(resume);
    expect(await answer(running.client, resume.request)).toMatchObject({ outcome: "refused", reason: "conversation-running" });
  });

  it("starts nothing when Codex is not installed, and does not fall back to the other agent (AC-017)", async () => {
    const running = await withCodex({ executable: "none" });
    const before = bench.spawned.length;
    expect(await send(running, "codex", "x")).toMatchObject({ outcome: "refused", reason: "agent-not-found" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("starts nothing when Codex does not answer its version query (AC-017)", async () => {
    const running = await withCodex({ executable: "broken" });
    const before = bench.spawned.length;
    expect(await send(running, "codex", "x")).toMatchObject({ outcome: "refused", reason: "agent-not-usable" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("loses a command whose Skill file is deleted, while Claude Code keeps it (AC-015)", async () => {
    const running = await withCodex();
    rmSync(skillFile("rdd-plan"));
    const plan = (index: number): Json => commandsOf(running, index).find((item) => item["id"] === "rdd-plan") as Json;
    await running.client.waitFor(() => plan(1)["available"] === false, "the removal", 10_000);
    expect(plan(1)).toEqual({ id: "rdd-plan", available: false, reason: "not-installed" });
    expect(plan(0)).toEqual({ id: "rdd-plan", available: true });
    const before = bench.spawned.length;
    expect(await send(running, "codex", "x")).toMatchObject({ outcome: "refused", reason: "command-unavailable" });
    expect(bench.spawned).toHaveLength(before);
  });

  it("is not run by an idle Studio with a page connected, however often the project is read (FR-015)", async () => {
    const running = await withCodex();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(agents(running)).toHaveLength(2);
    expect(bench.agentRuns()).toEqual([]);
  });

  // Story v3/002, plan section 10: SC-001 (from its second step), SC-002 and SC-006 (steps 2 to 4). Their CLI steps are in apps/cli.
  describe("SC-001: a first command, then one with an effort and a typed model", () => {
    it("starts Codex with the Skill and the text and no choice, then with exactly the chosen effort and model", async () => {
      const running = await withCodex();
      const text = "Add a  login page";
      const prompt = `[$rdd-plan](${skillFile("rdd-plan")}) ${text}`;
      let before = bench.agentRuns().length;
      expect(await send(running, "codex", text)).toMatchObject({ outcome: "started", agent: "codex" });
      expect(await runsAfter(before, 1)).toEqual([["--no-daemon", "--", prompt]]);
      expect(bench.agentRuns().at(-1)?.cwd).toBe(bench.root);
      before = bench.agentRuns().length;
      expect(await send(running, "codex", text, { kind: "new", model: null, effort: "high", modelId: "some-model-1.2" })).toMatchObject({ outcome: "started", effort: "high", modelId: "some-model-1.2" });
      expect(await runsAfter(before, 1)).toEqual([["--no-daemon", "-c", "model_reasoning_effort=high", "--model=some-model-1.2", "--", prompt]]);
    });
  });

  describe("SC-002: two agents in one project", () => {
    it("warns about the mention, sends the text byte for byte, remembers Codex, and then sends Claude Code what it always got", async () => {
      const running = await withCodex();
      expect(latest(running)["lastAgent"]).toBeNull();
      const text = "keep $rdd-implement easy later";
      expect(await preview(running, "codex", text)).toMatchObject({ outcome: "composed", notice: expect.stringContaining("$rdd-implement") as unknown });
      let before = bench.agentRuns().length;
      expect(await send(running, "codex", text)).toMatchObject({ outcome: "started", agent: "codex" });
      expect(await runsAfter(before, 1)).toEqual([["--no-daemon", "--", `[$rdd-plan](${skillFile("rdd-plan")}) ${text}`]]);
      await running.client.waitFor(() => latest(running)["lastAgent"] === "codex", "Codex as the last agent", 10_000);
      expect(agents(running)[1]?.["continuationHint"]).toContain("codex resume");
      await running.client.waitFor((client) => (client.of("terminals").at(-1)?.["items"] as Json[] | undefined)?.some((item) => item["agent"] === "codex") === true, "the Codex terminal", 10_000);

      before = bench.agentRuns().length;
      expect(await preview(running, "claude-code", text)).not.toHaveProperty("notice");
      expect(await send(running, "claude-code", "x", { kind: "new", model: "opus", effort: null })).toMatchObject({ outcome: "started", agent: "claude-code", model: "opus" });
      const [claudeArguments] = await runsAfter(before, 1);
      expect(claudeArguments).toEqual(["--session-id", expect.stringMatching(/^[0-9a-f-]{36}$/), "--model", "opus", "--", "/rdd-plan x"]);
      await running.client.waitFor((client) => (client.of("terminals").at(-1)?.["items"] as Json[] | undefined)?.some((item) => item["agent"] === "claude-code") === true, "the Claude Code terminal", 10_000);
    });
  });

  describe("SC-006: refusals start nothing and change nothing", () => {
    it.each<[string, Json]>([
      ["a typed model that is an option", { kind: "new", model: null, effort: null, modelId: "--yolo" }],
      ["an effort outside the declared set", { kind: "new", model: null, effort: "ludicrous" }],
    ])("%s", async (_label, destination) => {
      const running = await withCodex();
      const before = bench.spawned.length;
      expect(await send(running, "codex", "x", destination)).toMatchObject({ outcome: "refused", reason: "choice" });
      expect(bench.spawned).toHaveLength(before);
      expect(bench.agentRuns()).toEqual([]);
    });

    it("a Codex that fails its version query is asked once and never started", async () => {
      const running = await withCodex({ executable: "none" });
      const log = path.join(bench.work, "codex-calls.log");
      writeFileSync(path.join(bench.bin, "codex"), `#!/bin/sh\necho "$@" >> '${log}'\nexit 3\n`, { mode: 0o755 });
      expect(await send(running, "codex", "x")).toMatchObject({ outcome: "refused", reason: "agent-not-usable" });
      expect(readFileSync(log, "utf8")).toBe("--version\n");
    });

    it("a Codex that rejects the model is started exactly once, with that model, and never again with another", async () => {
      const running = await withCodex({ executable: "none" });
      const log = path.join(bench.work, "codex-calls.log");
      writeFileSync(path.join(bench.bin, "codex"), `#!/bin/sh\nif [ "$1" = "--version" ]; then echo codex-cli 0.0.0-fixture; exit 0; fi\necho "$@" >> '${log}'\nexit 1\n`, { mode: 0o755 });
      expect(await send(running, "codex", "x", { kind: "new", model: null, effort: null, modelId: "no-such-model" })).toMatchObject({ outcome: "started", modelId: "no-such-model" });
      await waitUntil(() => existsSync(log), 10_000, "the one start");
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const calls = readFileSync(log, "utf8").split("\n").filter(Boolean);
      expect(calls).toHaveLength(1);
      expect(calls[0]).toContain("--no-daemon --model=no-such-model -- [$rdd-plan](");
    });
  });

  describe.each(["My App (copy)", "project (1)", "a)b"])("in a project folder named %j, whose path it cannot name (D14)", (folder) => {
    beforeEach(async () => {
      await bench.dispose();
      bench = await createCommandsBench(folder);
    });

    it("marks every command as limited for it, with the explanation, and leaves every command available for Claude Code", async () => {
      const running = await withCodex();
      for (const item of commandsOf(running, 1)) {
        expect(item).toMatchObject({ available: false, reason: "limited" });
        expect(item["explanation"]).toContain('the project\'s path contains a closing parenthesis ")"');
        expect(item["explanation"]).toContain("One possible workaround is renaming the folder");
      }
      expect(commandsOf(running, 0).every((item) => item["available"] === true)).toBe(true);
    });

    it("refuses the preview and the send, and starts nothing, not even a version query", async () => {
      const running = await withCodex();
      expect(await preview(running, "codex", "focus")).toMatchObject({ outcome: "refused", reason: expect.stringContaining("Studio can't send commands to OpenAI Codex in this project") as unknown });
      const before = bench.spawned.length;
      expect(await send(running, "codex", "focus")).toMatchObject({ outcome: "refused", reason: "command-unavailable" });
      expect(bench.spawned).toHaveLength(before);
      expect(bench.agentRuns()).toEqual([]);
    });

    it("still sends to Claude Code, and renames nothing", async () => {
      const running = await withCodex();
      expect(await preview(running, "claude-code", "focus")).toMatchObject({ outcome: "composed", prompt: "/rdd-plan focus" });
      expect(await send(running, "claude-code", "focus")).toMatchObject({ outcome: "started", agent: "claude-code" });
      expect(path.basename(bench.root)).toBe(folder);
      expect(existsSync(bench.root)).toBe(true);
    });
  });

  describe.each(["My App", "R&D [v2] #1 100%", "it's (unclosed", "café проект 🚀"])("in a project folder named %j", (folder) => {
    beforeEach(async () => {
      await bench.dispose();
      bench = await createCommandsBench(folder);
    });

    it("is sent a command that names the Skill file by that path", async () => {
      const running = await withCodex();
      const before = bench.agentRuns().length;
      expect(await send(running, "codex", "focus")).toMatchObject({ outcome: "started", agent: "codex" });
      expect(await runsAfter(before, 1)).toEqual([["--no-daemon", "--", `[$rdd-plan](${skillFile("rdd-plan")}) focus`]]);
    });
  });
});

// Story v2.1/011, slice 1 (FR-001, FR-021, AC-001): which terminals the page may offer a drop to is the server's statement, `images: true`,
// made for a terminal that a command started with an agent whose adapter declares it. The declaration's value is never listed.
describe("image attachments are listed per terminal (Story v2.1/011)", () => {
  const items = (running: Running): Json[] => (running.client.of("terminals").at(-1)?.["items"] as Json[] | undefined) ?? [];

  it("lists `images: true` for a command-started terminal of a declaring agent, and never the declaration itself", async () => {
    const running = await start(second({ ...DECLARING, imageAttachment: { delivery: "path-per-paste" } }));
    expect(await send(running, "second-agent", "x")).toMatchObject({ outcome: "started", agent: "second-agent" });
    await running.client.waitFor(() => items(running).some((item) => item["agent"] === "second-agent"), "the declaring terminal", 10_000);
    const listed = items(running).find((item) => item["agent"] === "second-agent") as Json;
    expect(listed["images"]).toBe(true);
    expect(JSON.stringify(running.client.of("terminals"))).not.toMatch(/path-per-paste|imageDelivery|imageAttachment/);
  });

  it("lists nothing for an agent that declares nothing, and lists a shell terminal as taking images (Issue Q-069)", async () => {
    const running = await start(second(DECLARING));
    expect(await send(running, "second-agent", "x")).toMatchObject({ outcome: "started" });
    await running.client.waitFor(() => items(running).some((item) => item["agent"] === "second-agent"), "the terminal", 10_000);
    running.client.send({ type: "create", cols: 80, rows: 24 });
    await running.client.waitFor(() => items(running).length >= 2, "the shell terminal", 10_000);
    for (const item of items(running)) {
      if (item["agent"] === "second-agent") expect(item).not.toHaveProperty("images");
      else expect(item["images"]).toBe(true);
    }
  });
});
