import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 60_000 });
import { initializeProject } from "@rdd-toolkit/core";
import { AGENT_ADAPTERS, agentIntegrationSources, startAgentSession } from "../src/index.js";
import type { AgentAdapter, AgentSessionResult } from "../src/index.js";
import { startAgentProcess } from "../src/process.js";
import { agentMock, recordsOf, shellScript, tempDir } from "./mocks.js";
import { testAdapter } from "./test-adapter.js";

const fast = { timeLimitMs: 5000, graceMs: 500 };

async function project(adapters: readonly AgentAdapter[] = AGENT_ADAPTERS, ids = ["claude-code"]): Promise<string> {
  const root = tempDir("rdd agents ñ ✓ ");
  const result = await initializeProject({ root, toolkitVersion: "0.0.0", integrationSources: agentIntegrationSources(ids, adapters) });
  expect(result.status).toBe("initialized");
  return root;
}

function setup(options: { exit?: number; killSelf?: string; readInput?: boolean } = {}): { bin: string; record: string } {
  const [bin, dir] = [tempDir(), tempDir()];
  const record = path.join(dir, "record.jsonl");
  agentMock(bin, "claude", { record, version: "9.9.9 (Claude Code)", ...options });
  return { bin, record };
}

const message = (result: AgentSessionResult): string => ("message" in result ? result.message : "");

describe("the refusal order and messages (FR-018, BR-8)", () => {
  it("checks the id, the empty prompt and the refused prompt first, as usage, before reading anything", async () => {
    const { bin, record } = setup();
    const root = tempDir(); // not initialized: a usage error must come first
    const common = { root, searchPath: bin, ...fast };
    expect(await startAgentSession({ ...common, id: "nope" })).toEqual({ status: "usage", message: 'unknown integration id "nope"; supported: claude-code, codex' });
    expect(await startAgentSession({ ...common, id: "nope", adapters: [...AGENT_ADAPTERS, testAdapter()] })).toEqual({
      status: "usage",
      message: 'unknown integration id "nope"; supported: claude-code, codex, test-agent',
    });
    expect(await startAgentSession({ ...common, id: "claude-code", prompt: "" })).toEqual({ status: "usage", message: 'option "--prompt" requires a non-empty prompt' });
    for (const prompt of ["update", "help", "hello"]) {
      const result = await startAgentSession({ ...common, id: "claude-code", prompt });
      expect(result.status).toBe("usage");
      expect(message(result)).toBe(
        "the prompt cannot be passed to Claude Code: a prompt that is a single lowercase word is refused to protect against Claude Code subcommand dispatch",
      );
      expect(message(result)).not.toContain(prompt === "hello" ? "hello\n" : ` ${prompt}`);
    }
    expect(recordsOf(record)).toEqual([]);
  });

  it("refuses, naming the cause and starting nothing, for an uninitialized directory, an invalid manifest, a manifest without the integration, and an agent that is not available", async () => {
    const { bin, record } = setup();
    const common = { id: "claude-code", searchPath: bin, ...fast };

    expect(await startAgentSession({ ...common, root: tempDir() })).toEqual({ status: "refused", message: "the working directory is not an initialized RDD project" });

    const invalid = tempDir();
    mkdirSync(path.join(invalid, ".rdd"));
    writeFileSync(path.join(invalid, ".rdd", "manifest.json"), "{ nope");
    const refusedInvalid = await startAgentSession({ ...common, root: invalid });
    expect(refusedInvalid.status).toBe("refused");
    expect(message(refusedInvalid)).toMatch(/^existing project manifest ".rdd\/manifest.json" is invalid: /);

    const plain = tempDir();
    await initializeProject({ root: plain, toolkitVersion: "0.0.0" });
    expect(await startAgentSession({ ...common, root: plain })).toEqual({ status: "refused", message: "the project was initialized without the claude-code integration" });

    const root = await project();
    expect(await startAgentSession({ ...common, root, searchPath: tempDir() })).toEqual({ status: "refused", message: "Claude Code is not available: not found on the search path" });
    const failing = tempDir();
    shellScript(failing, "claude", "exit 1");
    expect(await startAgentSession({ ...common, root, searchPath: failing })).toEqual({ status: "refused", message: "Claude Code is not available: the version query failed" });
    expect(recordsOf(record)).toEqual([]);
  });

  it("does not check that the installed files still exist, and repairs nothing", async () => {
    const { bin, record } = setup();
    const root = await project();
    const { rmSync } = await import("node:fs");
    rmSync(path.join(root, "CLAUDE.md"));
    const result = await startAgentSession({ root, id: "claude-code", searchPath: bin, ...fast });
    expect(result).toMatchObject({ status: "ended", exitCode: 0 });
    expect(existsSync(path.join(root, "CLAUDE.md"))).toBe(false);
    expect(recordsOf(record)).toHaveLength(1);
  });
});

describe("starting the agent (FR-018, FR-020, FR-021, AC-014, AC-016)", () => {
  it("runs in the project root with the caller's environment, arguments exactly the description, and the streams inherited", async () => {
    const { bin, record } = setup({ readInput: false });
    const root = await project();
    process.env.RDD_CANARY = "CANARY-ENV";
    try {
      const without = await startAgentSession({ root, id: "claude-code", searchPath: bin, ...fast });
      const withPrompt = await startAgentSession({ root, id: "claude-code", prompt: "/rdd-specify Add a login page", searchPath: bin, ...fast });
      expect(without).toEqual({ status: "ended", displayName: "Claude Code", exitCode: 0, signal: null });
      expect(withPrompt).toMatchObject({ status: "ended", exitCode: 0 });
    } finally {
      delete process.env.RDD_CANARY;
    }
    const [a, b] = recordsOf(record);
    expect(a?.argv).toEqual([]);
    expect(b?.argv).toEqual(["--", "/rdd-specify Add a login page"]);
    for (const seen of [a, b]) {
      expect(seen?.cwd).toBe(root);
      expect(seen?.env["RDD_CANARY"]).toBe("CANARY-ENV");
    }
    const env = { ...process.env, RDD_CANARY: "CANARY-ENV" };
    expect(Object.keys(a?.env ?? {}).sort()).toEqual(Object.keys(env).sort());
  });

  it("delivers every hostile prompt as exactly one argument with unchanged bytes after `--`, and never creates a file", async () => {
    const { bin, record } = setup();
    const root = await project();
    const prompts = [
      "--dangerously-skip-permissions",
      "-p",
      "-- x",
      '"; touch pwned',
      "$(touch pwned)",
      "`touch pwned`",
      "line one\nline two\r\nline three",
      "it's \"quoted\" and 'single'",
      "  leading and trailing  ",
      "café ✓ \u{1f600}",
      "a;b|c&d>e<f*g?h",
      "/rdd-plan",
      "Hello",
    ];
    for (const prompt of prompts) {
      const result = await startAgentSession({ root, id: "claude-code", prompt, searchPath: bin, ...fast });
      expect(result, JSON.stringify(prompt)).toMatchObject({ status: "ended", exitCode: 0 });
    }
    expect(recordsOf(record).map((r) => r.argv)).toEqual(prompts.map((p) => ["--", p]));
    expect(existsSync(path.join(root, "pwned"))).toBe(false);
    expect(existsSync(path.join(process.cwd(), "pwned"))).toBe(false);
  });

  it("starts any conforming adapter through its own description (the seam)", async () => {
    const adapters = [testAdapter("test-agent")];
    const [bin, dir] = [tempDir(), tempDir()];
    const record = path.join(dir, "r.jsonl");
    agentMock(bin, "test-agent", { record });
    const root = await project(adapters, ["test-agent"]);
    const result = await startAgentSession({ root, id: "test-agent", prompt: "do it", adapters, searchPath: bin, ...fast });
    expect(result).toMatchObject({ status: "ended", exitCode: 0, displayName: "Test test-agent" });
    expect(recordsOf(record)[0]?.argv).toEqual(["--interactive", "--prompt", "do it"]);
  });

  it("reports the exit status and the signal that ended the agent, and nothing else", async () => {
    const root = await project();
    const a = setup({ exit: 3 });
    expect(await startAgentSession({ root, id: "claude-code", searchPath: a.bin, ...fast })).toEqual({ status: "ended", displayName: "Claude Code", exitCode: 3, signal: null });
    const b = setup({ killSelf: "SIGKILL" });
    expect(await startAgentSession({ root, id: "claude-code", searchPath: b.bin, ...fast })).toEqual({ status: "ended", displayName: "Claude Code", exitCode: null, signal: "SIGKILL" });
  });

  it("reports a process that cannot be started, without a shell, as the start failure", async () => {
    const root = tempDir();
    const missing = await startAgentProcess(path.join(root, "nope"), [], { cwd: root, argv0: "nope" }).result;
    expect(missing).toEqual({ kind: "spawn-error", code: "ENOENT" });
    const notAProgram = path.join(root, "empty");
    writeFileSync(notAProgram, "");
    const { chmodSync } = await import("node:fs");
    chmodSync(notAProgram, 0o755);
    expect((await startAgentProcess(notAProgram, [], { cwd: root, argv0: "empty" }).result).kind).toBe("spawn-error");
  });
});

describe("signals while the agent runs (FR-019, D-5, C-7)", () => {
  /** A signal source the test drives by hand. */
  function source(): { signals: { subscribe(listener: (signal: "SIGINT" | "SIGTERM") => void): void }; send(signal: "SIGINT" | "SIGTERM"): void } {
    const listeners: Array<(signal: "SIGINT" | "SIGTERM") => void> = [];
    return { signals: { subscribe: (l) => void listeners.push(l) }, send: (signal) => listeners.forEach((l) => l(signal)) };
  }

  async function run(mode: "die" | "keep", controllingTerminal: boolean, deliver: Array<"SIGINT" | "SIGTERM">): Promise<{ result: AgentSessionResult; received: string[]; pid: number }> {
    const [bin, state] = [tempDir(), tempDir()];
    shellScript(bin, "unused", "exit 0");
    const mock = path.join(bin, "claude");
    const { signalAgent } = await import("./mocks.js");
    signalAgent(bin, "claude", { state, mode });
    expect(mock).toContain(bin);
    const root = await project();
    const driver = source();
    const { waitForFile, signalsReceived } = await import("./mocks.js");
    const running = startAgentSession({ root, id: "claude-code", searchPath: bin, ...fast, signals: driver.signals, controllingTerminal: () => controllingTerminal });
    await waitForFile(path.join(state, "ready.json"));
    const pid = (JSON.parse((await import("node:fs")).readFileSync(path.join(state, "ready.json"), "utf8")) as { pid: number }).pid;
    // Standard signals are not queued by the operating system, so each is given time to be delivered on its own.
    for (const signal of deliver) {
      driver.send(signal);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
    const received = signalsReceived(state);
    if (mode === "keep") writeFileSync(path.join(state, "release"), "");
    return { result: await running, received, pid };
  }

  it("relays SIGTERM exactly once whatever the terminal, and SIGINT exactly once only without a controlling terminal", async () => {
    const table: Array<[boolean, "SIGINT" | "SIGTERM", number]> = [
      [true, "SIGINT", 0],
      [true, "SIGTERM", 1],
      [false, "SIGINT", 1],
      [false, "SIGTERM", 1],
    ];
    for (const [terminal, signal, expected] of table) {
      const { received, result } = await run("keep", terminal, [signal]);
      expect(received, `terminal=${terminal} ${signal}`).toEqual(Array(expected).fill(signal));
      // The agent ended by itself (released), exit 0; the signal still counts as received while it ran (C-7).
      expect(result, `terminal=${terminal} ${signal}`).toMatchObject({ status: "ended", exitCode: 0, interruptedBy: signal });
    }
  });

  it("evaluates every signal on its own and never ends before the agent: two signals, two relays, the first is the one recorded", async () => {
    const { received, result } = await run("keep", false, ["SIGINT", "SIGTERM", "SIGINT"]);
    expect(received).toEqual(["SIGINT", "SIGTERM", "SIGINT"]);
    expect(result).toMatchObject({ status: "ended", exitCode: 0, interruptedBy: "SIGINT" });
  });

  it("reports the agent that died of the relayed signal, with the signal that was received", async () => {
    const { result, received } = await run("die", false, ["SIGTERM"]);
    expect(received).toEqual(["SIGTERM"]);
    expect(result).toEqual({ status: "ended", displayName: "Claude Code", exitCode: null, signal: "SIGTERM", interruptedBy: "SIGTERM" });
  });

  it("does not forcibly end a stubborn agent: it stays until it ends itself", async () => {
    const { result, pid } = await run("keep", false, ["SIGTERM", "SIGTERM"]);
    expect(result).toMatchObject({ status: "ended", exitCode: 0 });
    expect(pid).toBeGreaterThan(0);
  });

  it("an agent that is not interrupted reports no interruptedBy", async () => {
    const { result } = await run("keep", false, []);
    expect(result.status === "ended" && "interruptedBy" in result).toBe(false);
  });
});

describe("a signal before the agent starts is never lost (C-11, AC-015)", () => {
  function source(): { signals: { subscribe(listener: (signal: "SIGINT" | "SIGTERM") => void): void }; send(signal: "SIGINT" | "SIGTERM"): void } {
    const listeners: Array<(signal: "SIGINT" | "SIGTERM") => void> = [];
    return { signals: { subscribe: (l) => void listeners.push(l) }, send: (signal) => listeners.forEach((l) => l(signal)) };
  }

  async function mocks(options: { blockVersion?: boolean } = {}): Promise<{ bin: string; state: string }> {
    const { signalAgent } = await import("./mocks.js");
    const [bin, state] = [tempDir(), tempDir()];
    signalAgent(bin, "claude", { state, mode: "keep", ...options });
    return { bin, state };
  }

  it("during the manifest read: nothing is started and the run ends interrupted", async () => {
    const { bin, state } = await mocks();
    const root = await project();
    const driver = source();
    const running = startAgentSession({ root, id: "claude-code", searchPath: bin, ...fast, signals: driver.signals });
    queueMicrotask(() => driver.send("SIGINT"));
    expect(await running).toEqual({ status: "interrupted", displayName: "Claude Code", signal: "SIGINT" });
    expect(existsSync(path.join(state, "ready.json"))).toBe(false);
  });

  it("during the detection: the query is ended, nothing is started, and the first signal is the one reported", async () => {
    const { bin, state } = await mocks({ blockVersion: true });
    const { waitForFile, alive } = await import("./mocks.js");
    const root = await project();
    const driver = source();
    const running = startAgentSession({ root, id: "claude-code", searchPath: bin, ...fast, signals: driver.signals });
    await waitForFile(path.join(state, "version-started"));
    const queryPid = Number((await import("node:fs")).readFileSync(path.join(state, "version-started"), "utf8"));
    driver.send("SIGTERM");
    driver.send("SIGINT");
    expect(await running).toEqual({ status: "interrupted", displayName: "Claude Code", signal: "SIGTERM" });
    expect(alive(queryPid)).toBe(false);
    expect(existsSync(path.join(state, "ready.json"))).toBe(false);
  });

  it("at the last check before the start: nothing is started", async () => {
    const { bin, state } = await mocks();
    const root = await project();
    const driver = source();
    const result = await startAgentSession({ root, id: "claude-code", searchPath: bin, ...fast, signals: driver.signals, hooks: { beforeStartCheck: () => driver.send("SIGINT") } });
    expect(result).toEqual({ status: "interrupted", displayName: "Claude Code", signal: "SIGINT" });
    expect(existsSync(path.join(state, "ready.json"))).toBe(false);
  });

  it("while the start is in progress: applied to the agent once it exists, under the relay policy", async () => {
    // A relayed signal may reach the agent before it has installed its own handlers, so the agent
    // that is meant to be ended uses `die` and the run is judged by how it ended.
    for (const [signal, terminal] of [["SIGTERM", true], ["SIGINT", false]] as const) {
      const { signalAgent } = await import("./mocks.js");
      const [bin, state] = [tempDir(), tempDir()];
      signalAgent(bin, "claude", { state, mode: "die" });
      const root = await project();
      const driver = source();
      const result = await startAgentSession({
        root,
        id: "claude-code",
        searchPath: bin,
        ...fast,
        signals: driver.signals,
        controllingTerminal: () => terminal,
        hooks: { beforeStart: () => void setImmediate(() => driver.send(signal)) },
      });
      expect(result, `${signal} terminal=${terminal}`).toMatchObject({ status: "ended", exitCode: null, signal, interruptedBy: signal });
    }
    // A SIGINT with a controlling terminal is presumed delivered by the terminal: it is not relayed.
    const { signalAgent, signalsReceived, waitForFile } = await import("./mocks.js");
    const [bin, state] = [tempDir(), tempDir()];
    signalAgent(bin, "claude", { state, mode: "keep" });
    const root = await project();
    const driver = source();
    const running = startAgentSession({
      root,
      id: "claude-code",
      searchPath: bin,
      ...fast,
      signals: driver.signals,
      controllingTerminal: () => true,
      hooks: { beforeStart: () => void setImmediate(() => driver.send("SIGINT")) },
    });
    await waitForFile(path.join(state, "ready.json"));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(signalsReceived(state)).toEqual([]);
    writeFileSync(path.join(state, "release"), "");
    expect(await running).toMatchObject({ status: "ended", exitCode: 0, interruptedBy: "SIGINT" });
  });

  it("a session without a signal source observes no signal and still runs", async () => {
    const { bin, state } = await mocks();
    const root = await project();
    const running = startAgentSession({ root, id: "claude-code", searchPath: bin, ...fast });
    const { waitForFile } = await import("./mocks.js");
    await waitForFile(path.join(state, "ready.json"));
    writeFileSync(path.join(state, "release"), "");
    expect(await running).toMatchObject({ status: "ended", exitCode: 0 });
  });
});
