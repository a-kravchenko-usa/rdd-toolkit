import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RddFailure } from "@rdd-toolkit/core";
import { CommandInterrupted, run, type CommandContext, type CommandDefinition, type RunDependencies } from "../src/index.js";
import { capture, greetCommand, simple } from "./helpers.js";

let root: string;
beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-cli-run-")));
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

interface Result {
  code: number;
  stdout: string;
  stderr: string;
}

async function exec(argv: string[], commands: CommandDefinition[] = [greetCommand()], options: { getVersion?: () => string | Promise<string> } = {}): Promise<Result> {
  const io = capture();
  const code = await run(argv, { commands, ...io, getVersion: options.getVersion ?? (() => "1.2.3"), base: root });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text };
}

const GLOBAL_HINT = 'Run "rdd --help" for usage.\n';
const GREET_HINT = 'Run "rdd greet --help" for usage.\n';

describe("precedence and bare invocation", () => {
  it("prints help for a bare invocation and an empty-argument list", async () => {
    const result = await exec([]);
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("Usage: rdd [options] <command>");
    expect(result.stderr).toBe("");
  });

  it("prints the bare version and exits 0", async () => {
    expect(await exec(["--version"])).toEqual({ code: 0, stdout: "1.2.3\n", stderr: "" });
  });

  it("gives help precedence over version", async () => {
    const result = await exec(["--version", "--help"]);
    expect(result.stdout).toContain("Usage: rdd");
    expect(result.stdout).not.toContain("1.2.3");
  });

  it("lets informational options succeed despite invalid options or a bad directory", async () => {
    expect((await exec(["--version", "--cwd", path.join(root, "nonexistent")])).stdout).toBe("1.2.3\n");
    expect((await exec(["--version", "--bogus-option"])).code).toBe(0);
    expect((await exec(["--help", "--bogus-option"])).code).toBe(0);
    expect((await exec(["--help", "--cwd", path.join(root, "nonexistent")])).code).toBe(0);
  });

  it("calls getVersion only when --version is requested", async () => {
    const getVersion = vi.fn(() => "9.9.9");
    await exec(["--help"], [], { getVersion });
    await exec([], [], { getVersion });
    await exec(["nope"], [], { getVersion });
    expect(getVersion).not.toHaveBeenCalled();
    await exec(["--version"], [], { getVersion });
    expect(getVersion).toHaveBeenCalledTimes(1);
  });

  it("supports an asynchronous version source and reports a failing one with a fixed operational message", async () => {
    expect((await exec(["--version"], [], { getVersion: async () => "2.0.0" })).stdout).toBe("2.0.0\n");
    const failed = await exec(["--version"], [], { getVersion: () => { throw new Error("cannot read version"); } });
    expect(failed).toEqual({ code: 1, stdout: "", stderr: "rdd: error: the Toolkit version cannot be determined\n" });
  });

  it("never shows the failure's own message, which may name an internal path (Q-001)", async () => {
    const secret = "ENOENT: no such file or directory, open '/private/internal/cli/package.json'";
    for (const getVersion of [() => { throw new Error(secret); }, () => Promise.reject(new Error(secret))]) {
      const failed = await exec(["--version"], [], { getVersion });
      expect(failed).toEqual({ code: 1, stdout: "", stderr: "rdd: error: the Toolkit version cannot be determined\n" });
      expect(failed.stderr).not.toContain("/private/internal");
    }
  });
});

describe("usage errors", () => {
  it.each([
    ["unknown command", ["nope"], 'unknown command "nope"', GLOBAL_HINT],
    ["empty command", [""], 'unknown command ""', GLOBAL_HINT],
    ["unknown option without a command", ["--bogus"], 'unknown option "--bogus"', GLOBAL_HINT],
    ["unknown short option", ["-x"], 'unknown option "-x"', GLOBAL_HINT],
    ["a lone dash", ["-"], 'unknown option "-"', GLOBAL_HINT],
    ["unknown option before a command", ["--bogus", "greet", "a"], 'unknown option "--bogus"', GLOBAL_HINT],
    ["no command with a global option", ["--cwd", "x"], "no command specified", GLOBAL_HINT],
    ["only a separator", ["--"], "no command specified", GLOBAL_HINT],
    ["option value missing", ["--cwd"], 'option "--cwd" requires a value', GLOBAL_HINT],
    ["dash-leading token as a value", ["--cwd", "-x", "greet", "a"], 'option "--cwd" requires a value', GLOBAL_HINT],
    ["repeated global option", ["--cwd", "a", "--cwd", "b", "greet", "x"], 'option "--cwd" was specified more than once', GLOBAL_HINT],
    ["repeated across the command name", ["--cwd", "a", "greet", "x", "--cwd", "b"], 'option "--cwd" was specified more than once', GREET_HINT],
    ["unknown command option", ["greet", "a", "--nope"], 'unknown option "--nope"', GREET_HINT],
    ["unknown option with a value", ["greet", "a", "--nope=secret"], 'unknown option "--nope"', GREET_HINT],
    ["command option missing a value", ["greet", "a", "--times"], 'option "--times" requires a value', GREET_HINT],
    ["boolean option given a value", ["greet", "a", "--shout=yes"], 'option "--shout" does not take a value', GREET_HINT],
    ["repeated command option", ["greet", "a", "--shout", "--shout"], 'option "--shout" was specified more than once', GREET_HINT],
    ["missing required argument", ["greet"], "missing required argument <name>", GREET_HINT],
    ["unexpected argument", ["greet", "a", "b", "c"], 'unexpected argument "c"', GREET_HINT],
    ["unexpected argument after a separator", ["greet", "a", "b", "--", "c"], 'unexpected argument "c"', GREET_HINT],
  ])("%s: exit 2, empty stdout, message and hint on stderr, handler not invoked", async (_label, argv, message, hint) => {
    const calls: CommandContext[] = [];
    const result = await exec(argv, [greetCommand(calls)]);
    expect(result).toEqual({ code: 2, stdout: "", stderr: `rdd: error: ${message}\n${hint}` });
    expect(calls).toHaveLength(0);
  });

  it("quotes user-supplied values so control characters cannot forge output", async () => {
    const result = await exec(["bad\nrdd: error: forged"]);
    expect(result.stderr.split("\n")).toHaveLength(3);
    expect(result.stderr).toContain('"bad\\nrdd: error: forged"');
  });
});

describe("the handler contract", () => {
  it("passes parsed options and arguments, the resolved directory and both channels", async () => {
    mkdirSync(path.join(root, "sub dir"));
    const calls: CommandContext[] = [];
    const result = await exec(["--cwd", "sub dir", "greet", "Ada", "--shout", "--times", "3", "Dr"], [greetCommand(calls)]);
    expect(result).toEqual({ code: 0, stdout: "hello Ada\n", stderr: "note\n" });
    expect(calls).toHaveLength(1);
    const context = calls[0] as CommandContext;
    expect(context.cwd).toBe(path.join(root, "sub dir"));
    expect(path.isAbsolute(context.cwd)).toBe(true);
    expect(context.options).toEqual({ shout: true, times: "3" });
    expect(context.arguments).toEqual({ name: "Ada", title: "Dr" });
  });

  it("accepts options before or after the command and the --opt=value form", async () => {
    const calls: CommandContext[] = [];
    await exec(["greet", "--times=2", "x"], [greetCommand(calls)]);
    await exec(["greet", "--cwd", ".", "x"], [greetCommand(calls)]);
    expect(calls[0]?.options).toEqual({ times: "2" });
    expect(calls[1]?.cwd).toBe(root);
  });

  it("treats everything after -- as positional arguments", async () => {
    const calls: CommandContext[] = [];
    await exec(["greet", "--", "--weird"], [greetCommand(calls)]);
    expect(calls[0]?.arguments).toEqual({ name: "--weird" });
  });

  it("accepts a dash-leading value in the --opt=value form", async () => {
    const calls: CommandContext[] = [];
    await exec(["greet", "x", "--times=-1"], [greetCommand(calls)]);
    expect(calls[0]?.options).toEqual({ times: "-1" });
  });

  it("defaults to the base directory when --cwd is absent", async () => {
    const calls: CommandContext[] = [];
    await exec(["greet", "x"], [greetCommand(calls)]);
    expect(calls[0]?.cwd).toBe(root);
  });

  it("waits for asynchronous handlers", async () => {
    let finished = false;
    const slow: CommandDefinition = { ...simple("slow"), handler: async () => { await new Promise((r) => setTimeout(r, 20)); finished = true; } };
    expect((await exec(["slow"], [slow])).code).toBe(0);
    expect(finished).toBe(true);
  });

  it("supports a command declared with no options or arguments", async () => {
    expect(await exec(["zulu"], [simple("zulu")])).toEqual({ code: 0, stdout: "", stderr: "" });
  });
});

describe("failures and exit codes", () => {
  const failing = (error: () => unknown, asyncRejection = false): CommandDefinition => ({
    ...simple("boom"),
    handler: asyncRejection ? () => Promise.reject(error()) : () => { throw error(); },
  });

  it("maps a usage failure from a handler to exit 2 with the command hint", async () => {
    const result = await exec(["boom"], [failing(() => new RddFailure("usage", "bad value"))]);
    expect(result).toEqual({ code: 2, stdout: "", stderr: 'rdd: error: bad value\nRun "rdd boom --help" for usage.\n' });
  });

  it("maps an operational failure from a handler to exit 1 without a hint", async () => {
    const result = await exec(["boom"], [failing(() => new RddFailure("operational", "could not do it"))]);
    expect(result).toEqual({ code: 1, stdout: "", stderr: "rdd: error: could not do it\n" });
  });

  it("maps an asynchronous rejection the same way", async () => {
    const result = await exec(["boom"], [failing(() => new RddFailure("operational", "late"), true)]);
    expect(result).toEqual({ code: 1, stdout: "", stderr: "rdd: error: late\n" });
  });

  it.each([
    ["an Error", () => new Error("kaput"), "kaput"],
    ["a TypeError", () => new TypeError("wrong type"), "wrong type"],
    ["a multi-line Error", () => new Error("first line\nsecond line\n    at secret (/internal/path.ts:1:1)"), "first line"],
    ["a string", () => "just a string", "just a string"],
    ["a number", () => 42, "42"],
    ["null", () => null, "null"],
    ["an object", () => ({ a: 1 }), "[object Object]"],
    ["an unprintable value", () => ({ toString() { throw new Error("no"); } }), "unprintable error value"],
  ])("reports %s as an unexpected internal error, exit 1, with no stack trace", async (_label, thrown, text) => {
    for (const asyncRejection of [false, true]) {
      const result = await exec(["boom"], [failing(thrown, asyncRejection)]);
      expect(result).toEqual({ code: 1, stdout: "", stderr: `rdd: error: unexpected internal error: ${text}\n` });
      expect(result.stderr).not.toMatch(/^\s+at /m);
    }
  });

  it("reports an invalid command set as an internal error rather than crashing", async () => {
    const result = await exec(["x"], [simple("dup"), simple("dup")]);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("unexpected internal error: cannot register command");
  });

  it("surfaces a Core failure with the correct exit code and exact message", async () => {
    const missing = path.join(root, "missing");
    const result = await exec(["--cwd", missing, "greet", "x"]);
    expect(result).toEqual({ code: 1, stdout: "", stderr: `rdd: error: working directory does not exist: ${JSON.stringify(missing)}\n` });
  });

  it("surfaces a Core usage failure with the command hint and runs no handler", async () => {
    const calls: CommandContext[] = [];
    const result = await exec(["--cwd=", "greet", "x"], [greetCommand(calls)]);
    expect(result).toEqual({ code: 2, stdout: "", stderr: `rdd: error: working directory must not be empty\n${GREET_HINT}` });
    expect(calls).toHaveLength(0);
  });

  it("never writes to stdout on a failure", async () => {
    for (const argv of [["nope"], ["greet"], ["--cwd", path.join(root, "missing"), "greet", "x"]]) {
      expect((await exec(argv)).stdout).toBe("");
    }
  });
});

describe("interruption handling (contract)", () => {
  const spy = (handlesInterruption: boolean, signals: AbortSignal[] = []): CommandDefinition => ({
    name: "spy",
    summary: "Spy",
    description: "Spy.",
    ...(handlesInterruption ? { handlesInterruption: true } : {}),
    handler(context) {
      signals.push(context.signal);
    },
  });

  it("always supplies a signal that is not aborted", async () => {
    const signals: AbortSignal[] = [];
    await exec(["spy"], [spy(false, signals)]);
    expect(signals).toHaveLength(1);
    expect(signals[0]).toBeInstanceOf(AbortSignal);
    expect(signals[0]?.aborted).toBe(false);
  });

  it("passes the host's signal to the command", async () => {
    const signals: AbortSignal[] = [];
    const io = capture();
    const controller = new AbortController();
    await run(["spy"], { commands: [spy(true, signals)], ...io, getVersion: () => "1", base: root, signal: controller.signal });
    expect(signals[0]).toBe(controller.signal);
  });

  it("calls the interruption hook only for a command that handles interruption, and before its handler", async () => {
    const order: string[] = [];
    const io = capture();
    const hooked = (handles: boolean): CommandDefinition => ({ ...spy(handles), handler: () => void order.push("handler") });
    await run(["spy"], { commands: [hooked(false)], ...io, getVersion: () => "1", base: root, onInterruptible: () => void order.push("hook") });
    expect(order).toEqual(["handler"]);
    order.length = 0;
    await run(["spy"], { commands: [hooked(true)], ...io, getVersion: () => "1", base: root, onInterruptible: () => void order.push("hook") });
    expect(order).toEqual(["hook", "handler"]);
  });

  it("never calls the hook for help, version or a usage error", async () => {
    let called = false;
    for (const argv of [["--help"], ["spy", "--help"], ["--version"], ["spy", "extra"], ["nope"]]) {
      const io = capture();
      await run(argv, { commands: [spy(true)], ...io, getVersion: () => "1", base: root, onInterruptible: () => void (called = true) });
    }
    expect(called).toBe(false);
  });

  it("maps CommandInterrupted to stderr 'rdd: error: <message>' and exit code 130", async () => {
    const command: CommandDefinition = {
      name: "stop",
      summary: "Stop",
      description: "Stop.",
      handlesInterruption: true,
      handler() {
        throw new CommandInterrupted("stopped\nsecond line");
      },
    };
    expect(await exec(["stop"], [command])).toEqual({ code: 130, stdout: "", stderr: "rdd: error: stopped\nsecond line\n" });
  });
});

describe("relaying signals (contract)", () => {
  const relaying = (seen: Array<"SIGINT" | "SIGTERM">, relays: boolean, afterwards?: () => void): CommandDefinition => ({
    name: "relay",
    summary: "Relays",
    description: "Relays.",
    ...(relays ? { relaysSignals: true } : {}),
    handler(context) {
      context.onSignal((signal) => seen.push(signal));
      afterwards?.();
    },
  });

  async function runRelay(command: CommandDefinition, options: { onRelaying?: RunDependencies["onRelaying"]; onInterruptedBy?: RunDependencies["onInterruptedBy"] } = {}) {
    const io = capture();
    const code = await run(["relay"], { commands: [command], ...io, getVersion: () => "0.0.0", ...options });
    return { code, stdout: io.stdout.text, stderr: io.stderr.text };
  }

  it("announces a relaying command before its handler runs, and delivers every signal to its listeners", async () => {
    const seen: Array<"SIGINT" | "SIGTERM"> = [];
    const order: string[] = [];
    let deliver: ((signal: "SIGINT" | "SIGTERM") => void) | undefined;
    const result = await runRelay(relaying(seen, true, () => {
      order.push("handler");
      deliver?.("SIGINT");
      deliver?.("SIGTERM");
      deliver?.("SIGINT");
    }), { onRelaying: (d) => { order.push("relaying"); deliver = d; } });
    expect(result.code).toBe(0);
    expect(order).toEqual(["relaying", "handler"]);
    expect(seen).toEqual(["SIGINT", "SIGTERM", "SIGINT"]);
  });

  it("never announces, and never fires a listener of, a command that does not relay", async () => {
    const seen: Array<"SIGINT" | "SIGTERM"> = [];
    let announced = 0;
    let deliver: ((signal: "SIGINT" | "SIGTERM") => void) | undefined;
    await runRelay(relaying(seen, false, () => deliver?.("SIGINT")), { onRelaying: (d) => { announced++; deliver = d; } });
    expect(announced).toBe(0);
    expect(seen).toEqual([]);
  });

  it("reports the signal of a CommandInterrupted that names one, exits 130, and treats one without a signal as SIGINT", async () => {
    const named: Array<"SIGINT" | "SIGTERM"> = [];
    const throwing = (signal?: "SIGINT" | "SIGTERM"): CommandDefinition => ({
      name: "relay",
      summary: "Relays",
      description: "Relays.",
      relaysSignals: true,
      handler() {
        throw new CommandInterrupted("stopped", signal);
      },
    });
    for (const signal of ["SIGINT", "SIGTERM"] as const) {
      const result = await runRelay(throwing(signal), { onInterruptedBy: (s) => named.push(s) });
      expect(result).toEqual({ code: 130, stdout: "", stderr: "rdd: error: stopped\n" });
    }
    expect(named).toEqual(["SIGINT", "SIGTERM"]);
    const plain = await runRelay(throwing(), { onInterruptedBy: (s) => named.push(s) });
    expect(plain.code).toBe(130);
    expect(named).toHaveLength(2);
  });

  it("gives a non-relaying command's onSignal as a function that registers nothing", async () => {
    let registered = false;
    const command: CommandDefinition = {
      name: "relay",
      summary: "Relays",
      description: "Relays.",
      handler(context) {
        expect(typeof context.onSignal).toBe("function");
        context.onSignal(() => undefined);
        registered = true;
      },
    };
    expect((await runRelay(command)).code).toBe(0);
    expect(registered).toBe(true);
  });
});

describe("foreground service (contract, Story v2/002 PD-6)", () => {
  const service = (foreground: boolean, afterwards?: (context: CommandContext) => void): CommandDefinition => ({
    name: "service",
    summary: "Service",
    description: "Service.",
    handlesInterruption: true,
    ...(foreground ? { foregroundService: true } : {}),
    handler(context) {
      afterwards?.(context);
    },
  });

  async function runService(command: CommandDefinition, options: Partial<RunDependencies> = {}) {
    const io = capture();
    const code = await run(["service"], { commands: [command], ...io, getVersion: () => "0.0.0", base: root, ...options });
    return { code, stdout: io.stdout.text, stderr: io.stderr.text };
  }

  it("tells the host whether the interruptible command is a foreground service", async () => {
    const modes: Array<{ foregroundService: boolean }> = [];
    await runService(service(true), { onInterruptible: (mode) => void modes.push(mode) });
    await runService(service(false), { onInterruptible: (mode) => void modes.push(mode) });
    expect(modes).toEqual([{ foregroundService: true }, { foregroundService: false }]);
  });

  it("registers a forced-ending listener with the host for a foreground service, and returns the host's remover", async () => {
    const registered: Array<() => void> = [];
    const removed: Array<() => void> = [];
    let remover: (() => void) | undefined;
    const listener = (): void => undefined;
    await runService(
      service(true, (context) => {
        remover = context.onForcedEnding(listener);
      }),
      {
        onForcedEnding: (candidate) => {
          registered.push(candidate);
          return () => void removed.push(candidate);
        },
      },
    );
    expect(registered).toEqual([listener]);
    remover?.();
    expect(removed).toEqual([listener]);
  });

  it("never registers a forced-ending listener for a command that is not a foreground service, and gives it a remover that does nothing", async () => {
    let registered = 0;
    let remover: (() => void) | undefined;
    const result = await runService(
      service(false, (context) => {
        remover = context.onForcedEnding(() => undefined);
      }),
      { onForcedEnding: () => { registered++; return () => undefined; } },
    );
    expect(result.code).toBe(0);
    expect(registered).toBe(0);
    expect(() => remover?.()).not.toThrow();
  });

  it("gives a foreground service a working onForcedEnding even when the host registers none", async () => {
    let remover: (() => void) | undefined;
    const result = await runService(service(true, (context) => { remover = context.onForcedEnding(() => undefined); }));
    expect(result.code).toBe(0);
    expect(() => remover?.()).not.toThrow();
  });

  it("ends an interruption by SIGHUP with exit 130 and tells the host nothing (no termination by SIGHUP exists)", async () => {
    const named: string[] = [];
    const command: CommandDefinition = { ...service(true), handler: () => { throw new CommandInterrupted("hung up", "SIGHUP"); } };
    const result = await runService(command, { onInterruptedBy: (signal) => void named.push(signal) });
    expect(result).toEqual({ code: 130, stdout: "", stderr: "rdd: error: hung up\n" });
    expect(named).toEqual([]);
  });
});
