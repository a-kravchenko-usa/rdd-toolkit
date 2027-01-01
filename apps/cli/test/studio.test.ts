import path from "node:path";
import { describe, expect, it } from "vitest";
import { RddFailure } from "@rdd-toolkit/core";
import type { ProjectManifestReading } from "@rdd-toolkit/core";
import { TERMINAL_NOTICE } from "@rdd-toolkit/studio";
import type { StudioRequest, StudioResult } from "@rdd-toolkit/studio";
import { builtInCommands } from "../src/commands/index.js";
import { CommandRegistry, createStudioCommand, run } from "../src/index.js";
import type { StudioDependencies } from "../src/index.js";
import { renderGlobalHelp } from "../src/help.js";
import { capture } from "./helpers.js";
import { tempDir } from "./init-helpers.js";

// Story v2/002, slice 1: the command in-process: help, usage errors, Phase A and the mapping of Studio's results (FR-001, FR-003, FR-004, FR-033; AC-001 to AC-003, AC-005, AC-042).

const STUDIO_HELP = `Usage: rdd studio [options]

Start Studio for the RDD project in the working directory: a local, browser-based environment that
shows the project. The working directory must be an initialized project (see rdd init and rdd adopt).
Studio runs in the foreground: it exists exactly as long as this command. Stop it with Ctrl-C
(SIGINT), with SIGTERM, by closing the terminal (SIGHUP) or with Stop Studio in its page; it then shuts down
and exits with status 0. This command has no background mode, and Studio never reads standard input. A
launcher that you make in Studio's page starts Studio with no terminal; that Studio runs until you stop it.

Studio listens only on the loopback address 127.0.0.1. Without --port the system chooses a free port for
each launch; with --port <number> (1 to 65535) Studio uses exactly that port or fails, and never
uses another one. A port that another program holds on loopback is refused. On macOS a port that
another program holds on all network interfaces cannot be detected: Studio then shares it on loopback.
On Linux a port held on all network interfaces is refused as well.

Unless --no-open is given, Studio asks the system to open your default browser at a launch address that
carries a single-use credential. With --no-open, or when the browser cannot be opened, the launch address
is printed instead: open it in your browser once. It works only once; the browser then keeps its
session, and the credential-free address printed at start works in it.

Only one Studio runs per project. A second "rdd studio" for the same project fails and names the running
address and process. Exclusivity is held by the running process on .rdd/studio.lock in the project;
apart from your choices of theme and of view, and a launcher you make and its record, in your per-user data
folder, nothing is recorded outside the project. After a crash or a kill the next launch starts normally and there is nothing to clean up.

Terminals: in Studio you can open terminals. Each runs your own login shell in the project folder, and
only when you ask for one.
Terminals run with your normal user permissions on this computer. Anything you or a program run here can read, change or delete anything your account can. Studio does not sandbox, restrict, monitor or approve what runs in a terminal, and shows no approval of its own for an agent's actions. It shows only whether something is running, waiting for you or finished. Stopping Studio ends its terminals and the programs running in them; programs that detach themselves from a terminal, or that a command starts outside it (for example background servers or applications it opens), can keep running. Images you drop on a terminal are copied to a private temporary folder outside the project, kept until that terminal's program ends, and readable from there by what runs in it.

Commands: when you send a command from Studio, it starts the project's recorded agent in a new terminal,
with your text as its first prompt, after asking it for its version. The prompt, the model and effort you
chose and the conversation's identity are arguments of that process: anyone who can list processes on this
computer can read them. Nothing is sent without your own press of Send.
Studio can continue a conversation it started, once its agent has ended, by starting the agent again to resume
it. If you resume the same conversation by hand while Studio continues it, both write to one transcript.

Launcher: on macOS on Apple silicon and on Linux (Debian and Ubuntu, x64 and arm64; Beta) you can make one
in the page. For it Studio runs only these programs, by their full paths and without a shell: /usr/bin/sips
and /usr/bin/iconutil to make its icon and /usr/bin/open to show it (macOS), /usr/bin/xdg-open to show it
(Linux). A launch runs the Node.js and the Toolkit the launcher recorded, with the executable search path
recorded then, so no shell startup file is read; it opens the browser with /usr/bin/open or
/usr/bin/xdg-open and reports a problem with /usr/bin/osascript (macOS) or notify-send, zenity or kdialog
(Linux). A macOS privacy prompt for a Studio a launcher started names node, not the launcher. Not covered:
on Linux a missing Node.js or Toolkit is not reported, and no launcher reports a folder that is gone from
its recorded search path.

Apart from the terminals you open and the agent you send a command to, Studio starts no program except your
system's browser opener, /bin/ps to find the programs running in its terminals, the system's tools for a
launcher you make, on Linux /usr/bin/flock for its locks and, when you review the working tree, the Git
installed on your computer. On Linux, Studio does not start without /usr/bin/flock (package util-linux).
Without /bin/ps (package procps on Linux) it cannot confirm that a terminal's programs have ended. Without
Git, only Working Tree Review is unavailable.
Studio makes no connection to any address other than loopback, and itself changes nothing in the project
except .rdd/studio.lock, the Knowledge documents you save in it and the files you confirm to discard in
Working Tree Review.
Exit 0 after a requested stop; exit 1 when Studio cannot start or stops because of a server failure;
exit 2 for a usage error; exit 130 (or termination by SIGTERM) when the run was interrupted before
Studio was serving.

Options:
  --port <number>  Listen on exactly this port (1 to 65535); by default the system chooses one
  --no-open        Do not open the browser; print the launch address instead

Global options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
`;

// Story v2/004 (FR-020, PD-13, AC-022): the sentences of the disclosure in the help are the page's own, word for word (one source constant).
describe("the disclosure in the help (Story v2/004)", () => {
  it("contains the page's notice exactly, once", () => {
    expect(STUDIO_HELP.split(TERMINAL_NOTICE)).toHaveLength(2);
  });
});

const VALID: ProjectManifestReading = { status: "valid", manifest: {} as never };

interface Recorder {
  requests: StudioRequest[];
  manifestReads: string[];
  dependencies: StudioDependencies;
}

function recorder(result: StudioResult = { status: "stopped" }, reading: ProjectManifestReading | Error = VALID): Recorder {
  const requests: StudioRequest[] = [];
  const manifestReads: string[] = [];
  return {
    requests,
    manifestReads,
    dependencies: {
      run: (request) => {
        requests.push(request);
        return Promise.resolve(result);
      },
      readManifest: (root) => {
        manifestReads.push(root);
        return reading instanceof Error ? Promise.reject(reading) : Promise.resolve(reading);
      },
    },
  };
}

async function runStudio(args: string[], dependencies: StudioDependencies, base = tempDir(), signal?: AbortSignal) {
  const io = capture();
  const code = await run(args, { commands: [createStudioCommand(dependencies)], ...io, getVersion: () => "0.0.0", base, ...(signal === undefined ? {} : { signal }) });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text, base };
}

describe("help and registration (FR-001, AC-001)", () => {
  it("prints the golden command help, with the unchanged exit-code table", async () => {
    const result = await runStudio(["studio", "--help"], recorder().dependencies);
    expect(result).toMatchObject({ code: 0, stdout: STUDIO_HELP, stderr: "" });
  });

  it("is listed in the global help and starts nothing for --help", async () => {
    const registry = new CommandRegistry();
    for (const command of builtInCommands) registry.register(command);
    expect(renderGlobalHelp(registry)).toContain("  studio    Start Studio, the local browser environment for this project\n");
    const recording = recorder();
    await runStudio(["studio", "--help"], recording.dependencies);
    expect(recording.requests).toHaveLength(0);
    expect(recording.manifestReads).toHaveLength(0);
  });

  it("is registered once, handles interruption as a foreground service, relays no signals and takes no argument", () => {
    expect(builtInCommands.filter((c) => c.name === "studio")).toHaveLength(1);
    const command = builtInCommands.find((c) => c.name === "studio");
    expect(command?.handlesInterruption).toBe(true);
    expect(command?.foregroundService).toBe(true);
    expect(command?.relaysSignals).toBeUndefined();
    expect(command?.arguments ?? []).toEqual([]);
    expect((command?.options ?? []).map((o) => [o.name, o.type])).toEqual([["port", "string"], ["no-open", "boolean"]]);
  });
});

describe("usage errors come before any filesystem access and before Studio (FR-001, FR-004, AC-002, AC-003)", () => {
  const CASES: Array<[string[], string]> = [
    [["studio", "extra"], 'unexpected argument "extra"'],
    [["studio", "--port", "80", "--port", "81"], 'option "--port" was specified more than once'],
    [["studio", "--no-open", "--no-open"], 'option "--no-open" was specified more than once'],
    [["studio", "--port"], 'option "--port" requires a value'],
    [["studio", "--no-open=yes"], 'option "--no-open" does not take a value'],
    [["studio", "--bogus"], 'unknown option "--bogus"'],
    [["studio", "--no-such-thing", "--port", "80"], 'unknown option "--no-such-thing"'],
  ];

  it.each(CASES.map((entry, index) => [index, entry[0].join(" ")] as const))("case %i (%s) is a usage error, exit 2, and nothing is read or run", async (index) => {
    const entry = CASES[index];
    if (entry === undefined) throw new Error("no such case");
    const recording = recorder();
    const result = await runStudio(entry[0], recording.dependencies);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain(entry[1]);
    expect(result.stderr).toContain('Run "rdd studio --help" for usage.');
    expect(recording.manifestReads).toEqual([]);
    expect(recording.requests).toEqual([]);
  });

  it.each(["0", "65536", "+80", "80a", "1.5", "1e3", "0x50", "080 ", "", "080", "00080", " 80", "８０", "99999", "100000", "-1"])(
    "--port %j is a usage error, exit 2, before anything is read",
    async (value) => {
      const recording = recorder();
      const result = await runStudio(["studio", `--port=${value}`], recording.dependencies);
      expect(result).toMatchObject({ code: 2, stdout: "" });
      expect(result.stderr).toBe('rdd: error: option "--port" must be a whole number from 1 to 65535\nRun "rdd studio --help" for usage.\n');
      expect(recording.manifestReads).toEqual([]);
      expect(recording.requests).toEqual([]);
    },
  );

  it("also refuses the separate-argument forms of an invalid value", async () => {
    for (const value of ["0", "65536", "80a", "080 ", ""]) {
      const recording = recorder();
      const result = await runStudio(["studio", "--port", value], recording.dependencies);
      expect(result.code, value).toBe(2);
      expect(recording.requests, value).toEqual([]);
    }
  });

  it.each(["1", "65535", "80", "8080", "49152"])("--port %s is accepted as syntax and handed to Studio unchanged", async (value) => {
    const recording = recorder();
    const result = await runStudio(["studio", "--port", value], recording.dependencies);
    expect(result.code).toBe(0);
    expect(recording.requests.map((r) => r.port)).toEqual([Number(value)]);
  });
});

describe("Phase A: the project, with no effect (FR-002, FR-003, AC-005)", () => {
  const NOT_INITIALIZED = 'rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.\n';

  it("fails with the shared not-initialized message, exit 1, and never starts Studio", async () => {
    const recording = recorder({ status: "stopped" }, { status: "absent" });
    const result = await runStudio(["studio"], recording.dependencies);
    expect(result).toMatchObject({ code: 1, stdout: "", stderr: NOT_INITIALIZED });
    expect(recording.manifestReads).toEqual([result.base]);
    expect(recording.requests).toEqual([]);
  });

  it("fails with Core's invalid-manifest failure, exit 1, and never starts Studio", async () => {
    const recording = recorder({ status: "stopped" }, new RddFailure("operational", "the project manifest is not valid"));
    const result = await runStudio(["studio"], recording.dependencies);
    expect(result).toMatchObject({ code: 1, stdout: "", stderr: "rdd: error: the project manifest is not valid\n" });
    expect(recording.requests).toEqual([]);
  });

  it("reads the manifest of the canonical working directory only, and hands that root to Studio", async () => {
    const recording = recorder();
    const result = await runStudio(["studio"], recording.dependencies);
    expect(result.code).toBe(0);
    expect(recording.manifestReads).toEqual([result.base]);
    expect(recording.requests.map((r) => r.root)).toEqual([result.base]);
  });

  it("starts nothing and ends as an interruption when a signal arrived during Phase A", async () => {
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
      const recording = recorder();
      const controller = new AbortController();
      controller.abort(signal);
      const result = await runStudio(["studio"], recording.dependencies, tempDir(), controller.signal);
      expect(result).toMatchObject({ code: 130, stdout: "", stderr: `rdd: error: Studio was not started: the run was interrupted (${signal})\n` });
      expect(recording.requests).toEqual([]);
    }
  });

  it("treats an abort without a signal name as SIGINT", async () => {
    const controller = new AbortController();
    controller.abort();
    const result = await runStudio(["studio"], recorder().dependencies, tempDir(), controller.signal);
    expect(result).toMatchObject({ code: 130, stderr: "rdd: error: Studio was not started: the run was interrupted (SIGINT)\n" });
  });

  it("is not blocked by a signal that arrives after Phase A when Studio itself stops cleanly", async () => {
    const result = await runStudio(["studio"], recorder({ status: "stopped" }).dependencies);
    expect(result).toMatchObject({ code: 0, stdout: "Studio stopped.\n", stderr: "" });
  });
});

describe("the request handed to Studio (FR-001, FR-013)", () => {
  it("opens the browser by default, and not with --no-open", async () => {
    const opening = recorder();
    await runStudio(["studio"], opening.dependencies);
    expect(opening.requests.map((r) => [r.port, r.open])).toEqual([[undefined, true]]);
    const quiet = recorder();
    await runStudio(["studio", "--no-open", "--port", "4321"], quiet.dependencies);
    expect(quiet.requests.map((r) => [r.port, r.open])).toEqual([[4321, false]]);
  });

  it("passes the opener only when one is supplied", async () => {
    const recording = recorder();
    await runStudio(["studio"], recording.dependencies);
    expect(recording.requests[0]?.opener).toBeUndefined();
    const opener = (): Promise<{ ok: true }> => Promise.resolve({ ok: true });
    const supplied = recorder();
    await runStudio(["studio"], { ...supplied.dependencies, opener });
    expect(supplied.requests[0]?.opener).toBe(opener);
  });

  it("passes the host's abort signal and the forced-ending registration through, and the test hooks only when supplied", async () => {
    const recording = recorder();
    const controller = new AbortController();
    await runStudio(["studio"], recording.dependencies, tempDir(), controller.signal);
    const request = recording.requests[0];
    expect(request?.signal).toBe(controller.signal);
    expect(typeof request?.onForcedEnding).toBe("function");
    expect(request?.hooks).toBeUndefined();
    const hooked = recorder();
    const hooks = { pause: () => undefined };
    await runStudio(["studio"], { ...hooked.dependencies, hooks });
    expect(hooked.requests[0]?.hooks).toBe(hooks);
  });

  it("prints what Studio reports while it serves, escaping the project root on one line (EC-8)", async () => {
    const base = tempDir();
    const io = capture();
    const command = createStudioCommand({
      readManifest: () => Promise.resolve(VALID),
      run: (request) => {
        request.report({ kind: "ready", address: "http://127.0.0.1:5000/", launchAddress: undefined });
        return Promise.resolve({ status: "stopped" });
      },
    });
    const code = await run(["studio", "--cwd", base], { commands: [command], ...io, getVersion: () => "0.0.0" });
    expect(code).toBe(0);
    expect(io.stdout.text).toBe(`Studio is running for the project at "${base}".\nAddress: http://127.0.0.1:5000/\nPress Ctrl-C to stop Studio.\nStudio stopped.\n`);
    expect(io.stdout.text).not.toContain("\u001b");
    expect(path.isAbsolute(base)).toBe(true);
  });
});

describe("every result of Studio maps to one outcome (FR-003, FR-007, FR-008, FR-027, FR-028, FR-033, AC-042)", () => {
  const CASES: Array<[string, StudioResult, number, string, string]> = [
    ["a requested stop", { status: "stopped" }, 0, "Studio stopped.\n", ""],
    ["an interruption before serving (SIGINT)", { status: "interrupted", signal: "SIGINT" }, 130, "", "rdd: error: Studio was not started: the run was interrupted (SIGINT)\n"],
    ["an interruption before serving (SIGHUP)", { status: "interrupted", signal: "SIGHUP" }, 130, "", "rdd: error: Studio was not started: the run was interrupted (SIGHUP)\n"],
    ["a running instance", { status: "already-running", pid: 4242, address: "http://127.0.0.1:5000/" }, 1, "", "rdd: error: Studio is already running for this project at http://127.0.0.1:5000/ (process 4242)\n"],
    ["an instance still starting", { status: "already-running", pid: 4242, address: undefined }, 1, "", "rdd: error: Studio is already starting for this project (process 4242)\n"],
    ["an unreadable record", { status: "already-running", pid: undefined, address: undefined }, 1, "", "rdd: error: Studio is already running or starting for this project\n"],
    ["a port that is unavailable", { status: "port-unavailable", port: 5000, code: "EADDRINUSE" }, 1, "", "rdd: error: port 5000 is not available; omit --port to let the system choose a port, or choose another one\n"],
    ["no port", { status: "no-port", code: "EMFILE" }, 1, "", "rdd: error: no port could be obtained (EMFILE)\n"],
    ["exclusivity not establishable", { status: "exclusivity-unavailable", reason: '".rdd/studio.lock" cannot be used (EACCES)' }, 1, "", 'rdd: error: Studio cannot ensure that it is the only instance for this project: ".rdd/studio.lock" cannot be used (EACCES)\n'],
    ["a failure after start", { status: "failed", code: "ECONNRESET" }, 1, "", "rdd: error: Studio stopped because of an unexpected server failure (ECONNRESET)\n"],
    ["an installation without its page", { status: "not-installed", reason: "ENOENT" }, 1, "", "rdd: error: Studio cannot start: its page is missing from this installation (ENOENT)\n"],
  ];

  it.each(CASES.map((entry) => [entry[0]] as const))("%s", async (label) => {
    const entry = CASES.find((c) => c[0] === label);
    if (entry === undefined) throw new Error("no such case");
    const result = await runStudio(["studio"], recorder(entry[1]).dependencies);
    expect(result).toMatchObject({ code: entry[2], stdout: entry[3], stderr: entry[4] });
    expect(result.stderr).not.toMatch(/\n\s+at /);
  });

  it("uses only the exit codes 0, 1, 2 and 130", () => {
    expect(new Set(CASES.map((c) => c[2]))).toEqual(new Set([0, 1, 130]));
  });
});
