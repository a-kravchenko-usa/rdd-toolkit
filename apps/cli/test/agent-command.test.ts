import { describe, expect, it } from "vitest";
import type { AgentSessionOptions, AgentSessionResult } from "@rdd-toolkit/agents";
import { CommandRegistry, createAgentCommand, run } from "../src/index.js";
import type { RunDependencies } from "../src/index.js";
import { renderCommandHelp, renderGlobalHelp } from "../src/help.js";
import { builtInCommands } from "../src/commands/index.js";
import { capture } from "./helpers.js";
import { tempDir } from "./init-helpers.js";

async function runAgent(args: string[], result: AgentSessionResult | Error = { status: "ended", displayName: "Claude Code", exitCode: 0, signal: null }, dependencies: Partial<RunDependencies> = {}) {
  const seen: AgentSessionOptions[] = [];
  const command = createAgentCommand({
    start: (options) => {
      seen.push(options);
      return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
    },
  });
  const io = capture();
  const cwd = tempDir();
  const code = await run(["--cwd", cwd, ...args], { commands: [command], ...io, getVersion: () => "0.0.0", ...dependencies });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text, seen, cwd };
}

describe("how every session result maps to output and exit code (FR-018, BR-8, AC-014)", () => {
  it("ended with exit 0: exit 0 and no output of its own", async () => {
    const result = await runAgent(["agent", "claude-code"]);
    expect([result.code, result.stdout, result.stderr]).toEqual([0, "", ""]);
  });

  it("ended with exit N: an operational failure stating the status, exit 1", async () => {
    const result = await runAgent(["agent", "claude-code"], { status: "ended", displayName: "Claude Code", exitCode: 3, signal: null });
    expect([result.code, result.stdout, result.stderr]).toEqual([1, "", "rdd: error: Claude Code exited with status 3\n"]);
  });

  it("ended by a signal: an operational failure stating the signal, exit 1", async () => {
    const result = await runAgent(["agent", "claude-code"], { status: "ended", displayName: "Claude Code", exitCode: null, signal: "SIGKILL" });
    expect([result.code, result.stdout, result.stderr]).toEqual([1, "", "rdd: error: Claude Code was ended by signal SIGKILL\n"]);
  });

  it("ended after an interruption: exit 130 naming the signal, reported to the process; but only when the agent did not exit 0", async () => {
    const named: string[] = [];
    const onInterruptedBy = (signal: string): void => void named.push(signal);
    const interrupted = await runAgent(["agent", "claude-code"], { status: "ended", displayName: "Claude Code", exitCode: 130, signal: null, interruptedBy: "SIGINT" }, { onInterruptedBy });
    expect([interrupted.code, interrupted.stdout, interrupted.stderr]).toEqual([130, "", "rdd: error: Claude Code ended after an interruption (SIGINT)\n"]);
    const bySignal = await runAgent(["agent", "claude-code"], { status: "ended", displayName: "Claude Code", exitCode: null, signal: "SIGTERM", interruptedBy: "SIGTERM" }, { onInterruptedBy });
    expect([bySignal.code, bySignal.stderr]).toEqual([130, "rdd: error: Claude Code ended after an interruption (SIGTERM)\n"]);
    expect(named).toEqual(["SIGINT", "SIGTERM"]);
    // An agent that exits 0 after an interrupt gives exit 0 (it ended by itself, as Claude Code does after a double Ctrl-C).
    const clean = await runAgent(["agent", "claude-code"], { status: "ended", displayName: "Claude Code", exitCode: 0, signal: null, interruptedBy: "SIGINT" }, { onInterruptedBy });
    expect([clean.code, clean.stdout, clean.stderr]).toEqual([0, "", ""]);
    expect(named).toHaveLength(2);
  });

  it("interrupted before the start: exit 130 naming the signal, and the process is told which", async () => {
    const named: string[] = [];
    const result = await runAgent(["agent", "claude-code"], { status: "interrupted", displayName: "Claude Code", signal: "SIGTERM" }, { onInterruptedBy: (s) => void named.push(s) });
    expect([result.code, result.stdout, result.stderr]).toEqual([130, "", "rdd: error: Claude Code was not started: the run was interrupted (SIGTERM)\n"]);
    expect(named).toEqual(["SIGTERM"]);
  });

  it("without a signal received, a non-zero exit or a signal ending stays an operational failure", async () => {
    const result = await runAgent(["agent", "claude-code"], { status: "ended", displayName: "Claude Code", exitCode: 130, signal: null });
    expect([result.code, result.stderr]).toEqual([1, "rdd: error: Claude Code exited with status 130\n"]);
  });

  it("refused and failed: an operational failure with the session's message, exit 1", async () => {
    for (const status of ["refused", "failed"] as const) {
      const result = await runAgent(["agent", "claude-code"], { status, message: "the cause" });
      expect([result.code, result.stdout, result.stderr]).toEqual([1, "", "rdd: error: the cause\n"]);
    }
  });

  it("usage: a usage failure with the session's message and the help hint, exit 2", async () => {
    const result = await runAgent(["agent", "nope"], { status: "usage", message: 'unknown integration id "nope"; supported: claude-code' });
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", 'rdd: error: unknown integration id "nope"; supported: claude-code\nRun "rdd agent --help" for usage.\n']);
  });

  it("an unexpected error from the session is an internal error, exit 1", async () => {
    const result = await runAgent(["agent", "claude-code"], new Error("boom"));
    expect(result.code).toBe(1);
    expect(result.stderr).toBe("rdd: error: unexpected internal error: boom\n");
  });
});

describe("what the command passes to the session", () => {
  it("passes the canonical working directory, the id and the shipped adapters, and no prompt when none is given", async () => {
    const result = await runAgent(["agent", "claude-code"]);
    expect(result.seen).toHaveLength(1);
    expect(result.seen[0]).toMatchObject({ root: result.cwd, id: "claude-code" });
    expect("prompt" in (result.seen[0] ?? {})).toBe(false);
    expect(result.seen[0]?.adapters?.map((a) => a.id)).toEqual(["claude-code", "codex"]);
  });

  it("passes the prompt unchanged, in the separate and in the = form, including a dash-leading prompt (C-6)", async () => {
    const forms: Array<[string[], string]> = [
      [["agent", "claude-code", "--prompt", "/rdd-specify Add a login page"], "/rdd-specify Add a login page"],
      [["agent", "claude-code", "--prompt=-p"], "-p"],
      [["agent", "claude-code", "--prompt=--dangerously-skip-permissions"], "--dangerously-skip-permissions"],
      [["agent", "--prompt=a=b c", "claude-code"], "a=b c"],
      [["agent", "claude-code", "--prompt=  spaced  "], "  spaced  "],
      [["agent", "claude-code", "--prompt", ""], ""],
    ];
    for (const [args, prompt] of forms) expect((await runAgent(args)).seen[0]?.prompt, args.join(" ")).toBe(prompt);
  });
});

describe("signals reach the session (FR-019)", () => {
  it("relays the process's signals to the session's source and declares that it relays them", async () => {
    expect(createAgentCommand().relaysSignals).toBe(true);
    expect(createAgentCommand().handlesInterruption).toBeUndefined();
    const received: string[] = [];
    let deliver: ((signal: "SIGINT" | "SIGTERM") => void) | undefined;
    let announced = 0;
    const command = createAgentCommand({
      start: (options) => {
        options.signals?.subscribe((signal) => void received.push(signal));
        deliver?.("SIGINT");
        deliver?.("SIGTERM");
        return Promise.resolve({ status: "ended", displayName: "Claude Code", exitCode: 0, signal: null });
      },
    });
    const io = capture();
    const code = await run(["--cwd", tempDir(), "agent", "claude-code"], {
      commands: [command],
      ...io,
      getVersion: () => "0.0.0",
      onRelaying: (d) => {
        announced++;
        deliver = d;
      },
    });
    expect([code, announced, received]).toEqual([0, 1, ["SIGINT", "SIGTERM"]]);
  });
});

describe("usage errors run nothing (FR-018, AC-014)", () => {
  const CASES: Array<[string[], string]> = [
    [["agent"], "missing required argument <id>"],
    [["agent", "claude-code", "extra"], 'unexpected argument "extra"'],
    [["agent", "claude-code", "--prompt"], 'option "--prompt" requires a value'],
    [["agent", "claude-code", "--prompt", "-p"], 'option "--prompt" requires a value'],
    [["agent", "claude-code", "--prompt", "a", "--prompt", "b"], 'option "--prompt" was specified more than once'],
    [["agent", "claude-code", "--unknown"], 'unknown option "--unknown"'],
  ];
  for (const [args, message] of CASES) {
    it(`${args.join(" ")} exits 2`, async () => {
      const result = await runAgent(args);
      expect([result.code, result.stdout, result.stderr]).toEqual([2, "", `rdd: error: ${message}\nRun "rdd agent --help" for usage.\n`]);
      expect(result.seen).toEqual([]);
    });
  }
});

describe("help (FR-025, AC-021)", () => {
  it("states what the command does, its credentials and permissions stance, the prompt rules and the exit codes", () => {
    const help = renderCommandHelp(createAgentCommand());
    expect(help).toContain("Usage: rdd agent [options] <id>");
    expect(help).toContain("the Toolkit manages no credentials and passes no permission flags");
    expect(help).toContain("its own login");
    expect(help).toContain("A prompt that begins with '-' is written --prompt=<text>.");
    expect(help).toContain("An agent's integration can refuse a prompt, for example one that the agent could read as one of its own subcommands.");
    expect(help).toContain("  --prompt <text>");
    expect(help).toContain("never ends it by force");
    expect(help).toContain("SIGINT sent to the Toolkit alone while it has a terminal");
    expect(help).toContain("a signal sent to the whole process group reaches it twice");
    expect(help).toContain("exit 130 when the agent");
    expect(help).toContain("Exit codes:\n  0    Success\n  1    Operational failure or unexpected internal error\n  2    Usage error\n  130  Interrupted (SIGINT)\n");
  });

  it("is listed in the global help with its summary, before agents and init", () => {
    const registry = new CommandRegistry();
    for (const command of builtInCommands) registry.register(command);
    const help = renderGlobalHelp(registry);
    expect(help).toContain("  agent     Start an AI agent in this RDD project\n");
    expect(help.indexOf("  agent ")).toBeLessThan(help.indexOf("  agents "));
    expect(help.indexOf("  agents ")).toBeLessThan(help.indexOf("  init "));
  });
});
