import { chmodSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AGENT_ADAPTERS, detectAgents } from "@rdd-toolkit/agents";
import type { AgentAdapter, AgentDetection } from "@rdd-toolkit/agents";
import { CommandRegistry, createAgentsCommand, run } from "../src/index.js";
import { renderAgents } from "../src/commands/agents.js";
import { renderCommandHelp, renderGlobalHelp } from "../src/help.js";
import { builtInCommands } from "../src/commands/index.js";
import { capture } from "./helpers.js";

const created: string[] = [];
afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});
const tempDir = (): string => {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-cli-agents-")));
  created.push(directory);
  return directory;
};

function mock(directory: string, name: string, body: string): void {
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, name), `#!/bin/sh\n${body}\n`);
  chmodSync(path.join(directory, name), 0o755);
}

const testAdapter = (id: string, displayName = `Test ${id}`): AgentAdapter => ({
  id,
  displayName,
  executable: id,
  contribute: () => ({ directories: [], files: [] }),
  invocation: { fixedArguments: [], promptPrefix: ["--"], commandPrompt: (c, t) => `${c} ${t}`, refusePrompt: () => undefined },
});

async function runAgents(args: string[], command = createAgentsCommand()) {
  const io = capture();
  const code = await run(args, { commands: [command], ...io, getVersion: () => "0.0.0" });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text };
}

const available = (id: string, displayName: string, version: string): AgentDetection => ({ id, displayName, state: "available", version, executable: `/secret/${id}` });

describe("the output (FR-007, AC-003)", () => {
  it("prints one line per agent, columns padded to the longest id and name, the state column fixed", () => {
    const results: AgentDetection[] = [
      available("claude-code", "Claude Code", "2.1.97 (Claude Code)"),
      { id: "zeta", displayName: "Z", state: "not-found", reason: "not found on the search path" },
      { id: "alpha-agent", displayName: "Alpha Agent", state: "not-usable", reason: "the version query did not answer in time" },
    ];
    expect(renderAgents(results)).toBe(
      [
        "claude-code  Claude Code  available    2.1.97 (Claude Code)",
        "zeta         Z            not found",
        "alpha-agent  Alpha Agent  not usable   the version query did not answer in time",
      ]
        .map((l) => `${l}\n`)
        .join(""),
    );
  });

  it("never prints the executable's location", () => {
    expect(renderAgents([available("claude-code", "Claude Code", "1.0")])).not.toContain("/secret");
  });

  it("is deterministic for identical results", () => {
    const results = [available("claude-code", "Claude Code", "1.0")];
    expect(renderAgents(results)).toBe(renderAgents(results));
  });
});

describe("the command with mock executables (AC-003)", () => {
  it("lists the shipped agent as available, with exit 0, nothing on stderr and the exact golden line", async () => {
    const bin = tempDir();
    mock(bin, "claude", `echo '9.9.9 (Claude Code)'`);
    const command = createAgentsCommand({ detect: (options) => detectAgents({ ...options, searchPath: bin }) });
    expect(await runAgents(["agents"], command)).toEqual({ code: 0, stdout: "claude-code  Claude Code   available    9.9.9 (Claude Code)\ncodex        OpenAI Codex  not found\n", stderr: "" });
  });

  it("exits 0 and says not found when nothing is available", async () => {
    const command = createAgentsCommand({ detect: (options) => detectAgents({ ...options, searchPath: tempDir() }) });
    expect(await runAgents(["agents"], command)).toEqual({ code: 0, stdout: "claude-code  Claude Code   not found\ncodex        OpenAI Codex  not found\n", stderr: "" });
  });

  it("shows every detection state, the test-only adapter included, sorted by id", async () => {
    const bin = tempDir();
    mock(bin, "claude", "echo '1.0'");
    mock(bin, "broken-agent", "exit 3");
    mock(bin, "slow-agent", "sleep 30");
    const adapters = [...AGENT_ADAPTERS, testAdapter("slow-agent", "Slow"), testAdapter("broken-agent", "Broken"), testAdapter("absent-agent", "Absent")];
    const command = createAgentsCommand({ adapters, detect: (options) => detectAgents({ ...options, searchPath: bin, timeLimitMs: 300, graceMs: 300 }) });
    const result = await runAgents(["agents"], command);
    expect(result.code).toBe(0);
    expect(result.stdout).toBe(
      [
        "absent-agent  Absent        not found",
        "broken-agent  Broken        not usable   the version query failed",
        "claude-code   Claude Code   available    1.0",
        "codex         OpenAI Codex  not found",
        "slow-agent    Slow          not usable   the version query did not answer in time",
      ]
        .map((l) => `${l}\n`)
        .join(""),
    );
    expect(result.stdout).not.toContain(bin);
  });

  it("writes nothing: the working directory stays empty and the executables' directory holds only the mock", async () => {
    const [bin, cwd] = [tempDir(), tempDir()];
    mock(bin, "claude", "echo '1.0'");
    const io = capture();
    const command = createAgentsCommand({ detect: (options) => detectAgents({ ...options, searchPath: bin }) });
    expect(await run(["--cwd", cwd, "agents"], { commands: [command], ...io, getVersion: () => "0.0.0" })).toBe(0);
    expect(readdirSync(cwd)).toEqual([]);
    expect(readdirSync(bin)).toEqual(["claude"]);
  });

  it("passes the adapters and the interruption signal to the detection", async () => {
    const seen: unknown[] = [];
    const command = createAgentsCommand({
      adapters: [testAdapter("only-agent")],
      detect: (options) => {
        seen.push(options.adapters?.map((a) => a.id), options.signal instanceof AbortSignal);
        return Promise.resolve({ results: [], interrupted: false });
      },
    });
    expect(await runAgents(["agents"], command)).toEqual({ code: 0, stdout: "", stderr: "" });
    expect(seen).toEqual([["only-agent"], true]);
  });
});

describe("usage and interruption", () => {
  it("rejects an extra argument and an unknown option as usage errors, running no detection", async () => {
    let detections = 0;
    const command = createAgentsCommand({
      detect: () => {
        detections++;
        return Promise.resolve({ results: [], interrupted: false });
      },
    });
    expect(await runAgents(["agents", "extra"], command)).toEqual({ code: 2, stdout: "", stderr: 'rdd: error: unexpected argument "extra"\nRun "rdd agents --help" for usage.\n' });
    expect((await runAgents(["agents", "--all"], command)).stderr).toBe('rdd: error: unknown option "--all"\nRun "rdd agents --help" for usage.\n');
    expect(detections).toBe(0);
  });

  it("ends as interrupted (exit 130) with a fixed message and no output when the detection was interrupted", async () => {
    const command = createAgentsCommand({ detect: () => Promise.resolve({ results: [{ id: "claude-code", displayName: "Claude Code", state: "interrupted" }], interrupted: true }) });
    expect(await runAgents(["agents"], command)).toEqual({ code: 130, stdout: "", stderr: "rdd: error: agent detection was interrupted\n" });
  });

  it("declares that it handles interruption, so the process aborts instead of ending at once", () => {
    expect(createAgentsCommand().handlesInterruption).toBe(true);
  });
});

describe("help (FR-025, AC-021)", () => {
  it("prints the golden command help", () => {
    expect(renderCommandHelp(createAgentsCommand())).toBe(`Usage: rdd agents [options]

Show which supported AI agents are available on this machine.
For each agent the Toolkit looks for its executable on the search path and runs
its own version query (--version) and nothing else.
'available' says only that the version query answered: it says nothing about whether you are logged in.
The Toolkit manages no credentials, and what the executable itself does while it answers is outside its control.
The command changes nothing and exits 0 whenever it ran, including when no agent is available.

Global options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
`);
  });

  it("is listed in the global help with its summary, beside init", () => {
    const registry = new CommandRegistry();
    for (const command of builtInCommands) registry.register(command);
    const help = renderGlobalHelp(registry);
    expect(help).toContain("  agents    Show which supported AI agents are available\n");
    expect(help).toContain("  init      Initialize an RDD project in the working directory\n");
    expect(help.indexOf("  agents ")).toBeLessThan(help.indexOf("  init "));
  });
});
