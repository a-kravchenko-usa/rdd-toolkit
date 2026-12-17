import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { agentExecutable, agentRecords, binPath, cleanEnv, exec, execWithInput, finish, fsTracePath, mockExecutable, start } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";
import { chmodSync } from "node:fs";

vi.setConfig({ testTimeout: 60_000 });

const canaryHome = (): string => {
  const home = tempDir("rdd-cli-ap-home-");
  write(home, ".claude/.credentials.json", '{"canary":"CANARY-CREDENTIAL-VALUE"}\n');
  write(home, ".claude.json", '{"canary":"CANARY-CONFIG-VALUE"}\n');
  return home;
};

function rdd(args: string[], options: { home: string; cwd?: string; path: string; trace?: string }): Promise<Finished> {
  const env = cleanEnv({ HOME: options.home, USERPROFILE: options.home, PATH: options.path, CANARY_ENV: "CANARY-ENV-VALUE", ...(options.trace === undefined ? {} : { RDD_FS_TRACE: options.trace }) });
  const nodeArguments = options.trace === undefined ? [binPath, ...args] : ["--import", fsTracePath, binPath, ...args];
  return exec(process.execPath, nodeArguments, { cwd: options.cwd, env, viaNode: false });
}

const SYSTEM_PATH = "/usr/bin:/bin";

describe("the tripwire matrix: what runs the executable and what never does (FR-009, FR-023, AC-005, AC-019)", () => {
  it("never runs `claude` for --help, --version, usage errors, init in any form or an init refusal, and runs it only for `agents`", async () => {
    const home = canaryHome();
    const record = path.join(tempDir("rdd-cli-ap-record-"), "tripwire.log");
    const bin = mockExecutable("claude", record, { version: "9.9.9 (Claude Code)" });
    const searchPath = `${bin}:${SYSTEM_PATH}`;
    const [clean, conflicting, initialized] = [tempDir(), tempDir(), tempDir()];
    write(conflicting, "CLAUDE.md", "the user's own\n");
    await rdd(["--cwd", initialized, "init"], { home, path: SYSTEM_PATH });

    const runs: Array<[string[], number]> = [
      [["--help"], 0],
      [["-h"], 0],
      [["--version"], 0],
      [["agents", "--help"], 0],
      [["init", "--help"], 0],
      [["nope"], 2],
      [["--bogus"], 2],
      [["agents", "extra"], 2],
      [["init", "--agent"], 2],
      [["init", "--agent", "unknown"], 2],
      [["--cwd", clean, "init", "--dry-run"], 0],
      [["--cwd", clean, "init", "--agent", "claude-code", "--dry-run"], 0],
      [["--cwd", clean, "init", "--agent", "claude-code"], 0],
      [["--cwd", conflicting, "init", "--agent", "claude-code"], 1],
      [["--cwd", conflicting, "init", "--agent", "claude-code", "--dry-run"], 1],
      [["--cwd", initialized, "init", "--agent", "claude-code"], 0],
      [["--cwd", initialized, "init"], 0],
    ];
    for (const [args, code] of runs) {
      const result = await rdd(args, { home, path: searchPath });
      expect(result.code, args.join(" ")).toBe(code);
      expect(existsSync(record), `${args.join(" ")} ran the executable`).toBe(false);
    }

    const agents = await rdd(["agents"], { home, path: searchPath });
    expect(agents).toMatchObject({ code: 0, stdout: "claude-code  Claude Code   available    9.9.9 (Claude Code)\ncodex        OpenAI Codex  not found\n", stderr: "" });
    expect(readFileSync(record, "utf8")).toBe("--version\n");
  });
});

describe("`rdd agents` as a process (FR-007, AC-003)", () => {
  it("reports every state with exit 0 and never creates anything in the project or the home directory", async () => {
    const [home, cwd] = [canaryHome(), tempDir()];
    const homeBefore = snapshot(home);
    const cwdBefore = snapshot(cwd);
    const record = path.join(tempDir("rdd-cli-ap-record-"), "log");

    const available = await rdd(["agents"], { home, cwd, path: `${mockExecutable("claude", record, { version: "1.2.3 (Claude Code)" })}:${SYSTEM_PATH}` });
    expect(available).toMatchObject({ code: 0, stdout: "claude-code  Claude Code   available    1.2.3 (Claude Code)\ncodex        OpenAI Codex  not found\n", stderr: "" });

    const missing = await rdd(["agents"], { home, cwd, path: tempDir("rdd-cli-ap-empty-") });
    expect(missing).toMatchObject({ code: 0, stdout: "claude-code  Claude Code   not found\ncodex        OpenAI Codex  not found\n", stderr: "" });

    const unset = await exec(process.execPath, [binPath, "agents"], { cwd, env: (() => { const e = cleanEnv({ HOME: home }); delete e.PATH; return e; })(), viaNode: false });
    expect(unset).toMatchObject({ code: 0, stdout: "claude-code  Claude Code   not found\ncodex        OpenAI Codex  not found\n" });

    const failing = await rdd(["agents"], { home, cwd, path: `${mockExecutable("claude", path.join(tempDir("rdd-cli-ap-record-"), "log"), { status: 4 })}:${SYSTEM_PATH}` });
    expect(failing).toMatchObject({ code: 0, stdout: "claude-code  Claude Code   not usable   the version query failed\ncodex        OpenAI Codex  not found\n" });

    expect(snapshot(cwd)).toEqual(cwdBefore);
    expect(snapshot(home)).toEqual(homeBefore);
    for (const result of [available, missing, failing]) expect(`${result.stdout}${result.stderr}`).not.toMatch(/CANARY|rdd-cli-ap-/);
  });

  it("opens no canary file of the home directory and prints no canary value or executable path (fs-trace)", async () => {
    const [home, traceDir] = [canaryHome(), tempDir("rdd-cli-ap-trace-")];
    const bin = mockExecutable("claude", path.join(tempDir("rdd-cli-ap-record-"), "log"), { version: "1.0" });
    const trace = path.join(traceDir, "trace.jsonl");
    const result = await rdd(["agents"], { home, path: `${bin}:${SYSTEM_PATH}`, trace });
    expect(result.code).toBe(0);
    const touched = readFileSync(trace, "utf8").trim().split("\n").map((l) => (JSON.parse(l) as { path: string }).path);
    expect(touched.filter((p) => p.startsWith(home))).toEqual([]);
    expect(`${result.stdout}${result.stderr}`).not.toMatch(/CANARY/);
    expect(result.stdout).not.toContain(bin);
  });
});

describe("interrupting `rdd agents` (FR-019, AC-015)", () => {
  /** A `claude` that records its pid, ignores SIGTERM and never answers. */
  function stubborn(): { path: string; pidFile: string } {
    const directory = tempDir("rdd-cli-ap-bin-");
    const pidFile = path.join(directory, "pid");
    writeFileSync(path.join(directory, "claude"), `#!/bin/sh\ntrap '' TERM\necho $$ > '${pidFile}'\nsleep 30\n`);
    chmodSync(path.join(directory, "claude"), 0o755);
    return { path: `${directory}:${SYSTEM_PATH}`, pidFile };
  }

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    it(`${signal} while the query ignores SIGTERM: the query is ended at once, nothing remains, and the exit follows the CLI contract`, async () => {
      const [home, bin] = [canaryHome(), stubborn()];
      const child = start(binPath, ["agents"], { env: cleanEnv({ HOME: home, PATH: bin.path }) });
      // Ready once the pid is written whole: the shell creates the file, empty, before it writes it
      const written = (): boolean => existsSync(bin.pidFile) && readFileSync(bin.pidFile, "utf8").endsWith("\n");
      for (let i = 0; i < 400 && !written(); i++) await new Promise((r) => setTimeout(r, 25));
      expect(written()).toBe(true);
      const pid = Number(readFileSync(bin.pidFile, "utf8"));
      expect(pid).toBeGreaterThan(1);
      child.kill(signal);
      const result = await finish(child);
      if (signal === "SIGINT") expect(result).toMatchObject({ code: 130, signal: null, stdout: "" });
      else expect(result).toMatchObject({ code: null, signal: "SIGTERM", stdout: "" });
      expect(result.stderr).toBe("rdd: error: agent detection was interrupted\n");
      let alive = true;
      try {
        process.kill(pid, 0);
      } catch {
        alive = false;
      }
      expect(alive, "the version query is gone").toBe(false);
      // Nothing of its process group remains either (a killed process may take a moment to be reaped)
      const group = (): boolean => {
        try {
          return process.kill(-pid, 0);
        } catch {
          return false;
        }
      };
      for (let i = 0; i < 80 && group(); i++) await new Promise((r) => setTimeout(r, 25));
      expect(group(), "nothing the query started remains").toBe(false);
    });
  }
});

/** An initialized project at a path with a space and non-ASCII characters, with the Claude Code integration. */
async function project(home: string): Promise<string> {
  const root = path.join(tempDir("rdd-cli-ap-base-"), "proyecto \u00f1and\u00fa \u2713");
  mkdirSync(root);
  const result = await rdd(["--cwd", root, "init", "--agent", "claude-code"], { home, path: SYSTEM_PATH });
  expect(result.code).toBe(0);
  return root;
}

describe("`rdd agent` as a process (FR-018, FR-020, FR-021, AC-014, AC-016, AC-017)", () => {
  function mockAgent(options: { exit?: number; readInput?: boolean } = {}): { path: string; record: string } {
    const record = path.join(tempDir("rdd-cli-ap-record-"), "record.jsonl");
    return { path: `${agentExecutable({ record, version: "9.9.9 (Claude Code)", ...options })}:${SYSTEM_PATH}`, record };
  }

  it("starts the agent in the project root with the caller's environment and the Toolkit's streams, adding no output of its own", async () => {
    const home = canaryHome();
    const root = await project(home);
    const { path: searchPath, record } = mockAgent({ readInput: true });
    const homeBefore = snapshot(home);
    const env = cleanEnv({ HOME: home, USERPROFILE: home, PATH: searchPath, CANARY_ENV: "CANARY-ENV-VALUE", RDD_OTHER: "other" });

    const plain = await execWithInput(process.execPath, [binPath, "--cwd", root, "agent", "claude-code"], { env, input: "typed\n", viaNode: false });
    expect(plain).toMatchObject({ code: 0, signal: null, stdout: "MARK-OUT\n", stderr: "MARK-ERR\n" });
    const withPrompt = await execWithInput(process.execPath, [binPath, "--cwd", root, "agent", "claude-code", "--prompt", "/rdd-specify Add a login page"], { env, input: "hello\n", viaNode: false });
    expect(withPrompt).toMatchObject({ code: 0, stdout: "MARK-OUT\n", stderr: "MARK-ERR\n" });

    const [a, b] = agentRecords(record);
    expect(a?.argv).toEqual([]);
    expect(b?.argv).toEqual(["--", "/rdd-specify Add a login page"]);
    expect([a?.input, b?.input]).toEqual(["typed\n", "hello\n"]);
    for (const seen of [a, b]) {
      expect(seen?.cwd).toBe(root);
      expect(seen?.env["CANARY_ENV"]).toBe("CANARY-ENV-VALUE");
      expect(seen?.env["RDD_OTHER"]).toBe("other");
      expect(seen?.stdinIsTTY).toBe(false);
      expect(seen?.stdoutIsTTY).toBe(false);
    }
    expect(Object.keys(a?.env ?? {}).sort()).toEqual(Object.keys(env).filter((k) => env[k] !== undefined).sort());
    expect(snapshot(home)).toEqual(homeBefore);
  });

  it("maps the agent's ending: exit 3 gives exit 1 stating the status; an ending by signal gives exit 1 stating the signal", async () => {
    const home = canaryHome();
    const root = await project(home);
    const failing = mockAgent({ exit: 3 });
    const result = await rdd(["--cwd", root, "agent", "claude-code"], { home, path: failing.path });
    expect(result).toMatchObject({ code: 1, stdout: "MARK-OUT\n", stderr: "MARK-ERR\nrdd: error: Claude Code exited with status 3\n" });

    const bin = tempDir("rdd-cli-ap-bin-");
    writeFileSync(path.join(bin, "claude"), `#!/bin/sh\nif [ "$1" = "--version" ]; then echo 1.0; exit 0; fi\nkill -9 $$\n`);
    chmodSync(path.join(bin, "claude"), 0o755);
    const killed = await rdd(["--cwd", root, "agent", "claude-code"], { home, path: `${bin}:${SYSTEM_PATH}` });
    expect(killed).toMatchObject({ code: 1, stdout: "", stderr: "rdd: error: Claude Code was ended by signal SIGKILL\n" });
  });

  it("delivers every hostile prompt as exactly one argument after `--` with unchanged bytes, and creates no file", async () => {
    const home = canaryHome();
    const root = await project(home);
    const cwd = tempDir("rdd-cli-ap-cwd-");
    const { path: searchPath, record } = mockAgent();
    const prompts = [
      "--dangerously-skip-permissions",
      "-p",
      "-- x",
      '"; touch pwned',
      "$(touch pwned)",
      "line one\nline two",
      "it's \"quoted\"",
      "  leading and trailing  ",
      "caf\u00e9 \u2713 \u{1f600}",
      "Hello",
      "/rdd-plan",
    ];
    for (const prompt of prompts) {
      const result = await rdd(["--cwd", root, "agent", "claude-code", `--prompt=${prompt}`], { home, path: searchPath, cwd });
      expect(result.code, JSON.stringify(prompt)).toBe(0);
    }
    expect(agentRecords(record).map((r) => r.argv)).toEqual(prompts.map((p) => ["--", p]));
    expect(existsSync(path.join(root, "pwned"))).toBe(false);
    expect(existsSync(path.join(cwd, "pwned"))).toBe(false);
  });

  it("refuses a prompt that is a single lowercase word as a usage error, starting nothing, without repeating it", async () => {
    const home = canaryHome();
    const root = await project(home);
    const { path: searchPath, record } = mockAgent();
    for (const prompt of ["update", "help", "hello", "mcp"]) {
      const result = await rdd(["--cwd", root, "agent", "claude-code", "--prompt", prompt], { home, path: searchPath });
      expect(result.code, prompt).toBe(2);
      expect(result.stdout).toBe("");
      expect(result.stderr).toBe(
        'rdd: error: the prompt cannot be passed to Claude Code: a prompt that is a single lowercase word is refused to protect against Claude Code subcommand dispatch\nRun "rdd agent --help" for usage.\n',
      );
      // The message is fixed. (The usage hint itself contains the word "help".)
      if (prompt !== "help") expect(result.stderr, `${prompt} is not repeated`).not.toContain(prompt);
    }
    expect(agentRecords(record)).toEqual([]);
  });

  it("refuses with exit 1 and starts nothing for an uninitialized directory, an invalid manifest, a missing integration and an agent that is not available", async () => {
    const home = canaryHome();
    const { path: searchPath, record } = mockAgent();
    const uninitialized = tempDir();
    const invalid = tempDir();
    write(invalid, ".rdd/manifest.json", "{ nope");
    const plain = tempDir();
    await rdd(["--cwd", plain, "init"], { home, path: SYSTEM_PATH });
    const root = await project(home);

    const cases: Array<[string, string, string, string]> = [
      ["an uninitialized directory", uninitialized, searchPath, "the working directory is not an initialized RDD project"],
      ["an invalid manifest", invalid, searchPath, 'existing project manifest ".rdd/manifest.json" is invalid: '],
      ["a manifest without the integration", plain, searchPath, "the project was initialized without the claude-code integration"],
      ["an agent that is not found", root, tempDir("rdd-cli-ap-empty-"), "Claude Code is not available: not found on the search path"],
    ];
    for (const [label, cwd, pathValue, expected] of cases) {
      const result = await rdd(["--cwd", cwd, "agent", "claude-code"], { home, path: pathValue });
      expect(result.code, label).toBe(1);
      expect(result.stdout, label).toBe("");
      expect(result.stderr, label).toContain(`rdd: error: ${expected}`);
    }
    const failing = mockExecutable("claude", path.join(tempDir("rdd-cli-ap-record-"), "log"), { status: 1 });
    const notUsable = await rdd(["--cwd", root, "agent", "claude-code"], { home, path: `${failing}:${SYSTEM_PATH}` });
    expect(notUsable).toMatchObject({ code: 1, stdout: "", stderr: "rdd: error: Claude Code is not available: the version query failed\n" });
    expect(agentRecords(record)).toEqual([]);
  });

  it("opens no canary file of the home directory (fs-trace), prints and stores no canary value, writes nothing outside the project", async () => {
    const [home, traceDir] = [canaryHome(), tempDir("rdd-cli-ap-trace-")];
    const root = await project(home);
    const { path: searchPath } = mockAgent();
    const before = snapshot(root);
    const homeBefore = snapshot(home);
    const trace = path.join(traceDir, "trace.jsonl");
    const result = await rdd(["--cwd", root, "agent", "claude-code"], { home, path: searchPath, trace });
    expect(result.code).toBe(0);
    expect(`${result.stdout}${result.stderr}`).not.toMatch(/CANARY/);
    const touched = readFileSync(trace, "utf8").trim().split("\n").map((l) => (JSON.parse(l) as { path: string }).path);
    expect(touched.filter((p) => p.startsWith(home))).toEqual([]);
    expect(snapshot(root)).toEqual(before);
    expect(snapshot(home)).toEqual(homeBefore);
  });
});
