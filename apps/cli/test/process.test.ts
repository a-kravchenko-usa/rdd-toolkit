import { accessSync, constants, existsSync, mkdirSync, openSync, closeSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bash, binPath, cleanEnv, exec, finish, fixturePath, packageRoot, start, tempDir, type Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 30_000 });

const packageVersion = (JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { version: string }).version;
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b/;

let tmp: string;
beforeEach(() => {
  tmp = tempDir();
});
afterEach(() => rmSync(tmp, { recursive: true, force: true }));

const cli = (args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): Promise<Finished> => exec(binPath, args, { cwd: tmp, ...options });
const fixture = (args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): Promise<Finished> => exec(fixturePath, args, { cwd: tmp, ...options });

describe("shipped executable (bin/rdd.js): built-in behavior", () => {
  it("prints help to stdout only, for --help, -h and a bare invocation", async () => {
    const long = await cli(["--help"]);
    expect(long.code).toBe(0);
    expect(long.stderr).toBe("");
    expect(long.stdout).toContain("Usage: rdd [options] <command> [command options]");
    expect(long.stdout).toContain("agents    Show which supported AI agents are available\n  init      Initialize an RDD project in the working directory\n  studio    Start Studio, the local browser environment for this project\n  update    Update the project's methodology files to the bundled methodology\n  validate  Validate the structure of the RDD project in the working directory");
    expect(long.stdout).toContain("130  Interrupted (SIGINT)");
    expect(await cli(["-h"])).toEqual(long);
    expect(await cli([])).toEqual(long);
  });

  it("prints exactly the package version, to stdout only", async () => {
    expect(await cli(["--version"])).toEqual({ code: 0, signal: null, stdout: `${packageVersion}\n`, stderr: "" });
  });

  it("reports a usage error on stderr only, with exit 2", async () => {
    expect(await cli(["nope"])).toEqual({
      code: 2,
      signal: null,
      stdout: "",
      stderr: 'rdd: error: unknown command "nope"\nRun "rdd --help" for usage.\n',
    });
  });

  it("lets informational options succeed with an invalid working directory", async () => {
    const missing = path.join(tmp, "missing");
    expect((await cli(["--version", "--cwd", missing])).code).toBe(0);
    expect((await cli(["--help", "--cwd", missing])).code).toBe(0);
  });

  it("produces no ANSI escape sequences", async () => {
    for (const args of [["--help"], ["--version"], ["nope"]]) {
      const result = await cli(args);
      expect(result.stdout + result.stderr).not.toMatch(ANSI);
    }
  });

  it("writes identical bytes to a pipe and to a redirected file", async () => {
    const file = path.join(tmp, "out.txt");
    const fd = openSync(file, "w");
    const child = (await import("node:child_process")).spawn(process.execPath, [binPath, "--help"], { cwd: tmp, env: cleanEnv(), stdio: ["ignore", fd, "ignore"] });
    await new Promise((resolve) => child.on("close", resolve));
    closeSync(fd);
    expect(readFileSync(file, "utf8")).toBe((await cli(["--help"])).stdout);
  });

  it("is an executable file with a shebang and runs when invoked directly", () => {
    expect(() => accessSync(binPath, constants.X_OK)).not.toThrow();
    expect(readFileSync(binPath, "utf8").startsWith("#!/usr/bin/env node\n")).toBe(true);
    expect(statSync(binPath).mode & 0o111).not.toBe(0);
  });

  it("runs when invoked directly as an executable", async () => {
    const result = await finish(start(binPath, ["--version"], { cwd: tmp, viaNode: false }));
    expect(result).toEqual({ code: 0, signal: null, stdout: `${packageVersion}\n`, stderr: "" });
  });

  it("runs through a symbolic link located in a directory whose name contains spaces", async () => {
    const dir = path.join(tmp, "dir with spaces");
    mkdirSync(dir);
    const link = path.join(dir, "rdd");
    symlinkSync(binPath, link);
    expect(await finish(start(link, ["--version"], { cwd: tmp, viaNode: false }))).toEqual({ code: 0, signal: null, stdout: `${packageVersion}\n`, stderr: "" });
  });
});

describe("fixture CLI (test-only commands through the public runMain)", () => {
  it("passes the resolved working directory to the handler", async () => {
    mkdirSync(path.join(tmp, "sub dir"));
    expect(await fixture(["ok"])).toEqual({ code: 0, signal: null, stdout: `cwd=${tmp}\n`, stderr: "" });
    expect((await fixture(["--cwd", "sub dir", "ok"])).stdout).toBe(`cwd=${path.join(tmp, "sub dir")}\n`);
  });

  it.each([
    ["fail-usage", 2, 'rdd: error: fixture usage failure\nRun "rdd fail-usage --help" for usage.\n'],
    ["fail-operational", 1, "rdd: error: fixture operational failure\n"],
    ["fail-internal", 1, "rdd: error: unexpected internal error: fixture internal failure\n"],
  ])("maps %s to exit %i with the message on stderr only", async (command, code, stderr) => {
    expect(await fixture([command])).toEqual({ code, signal: null, stdout: "", stderr });
  });

  it("reports a missing working directory with exit 1 and no stdout", async () => {
    const missing = path.join(tmp, "missing");
    expect(await fixture(["--cwd", missing, "ok"])).toEqual({
      code: 1,
      signal: null,
      stdout: "",
      stderr: `rdd: error: working directory does not exist: ${JSON.stringify(missing)}\n`,
    });
  });

  it("drains large piped output completely", async () => {
    const result = await fixture(["big"]);
    expect(result.code).toBe(0);
    expect(result.stdout.length).toBe(1100 * 1024);
    expect(result.stderr).toBe("");
  });

  it("exits 130 on SIGINT without printing anything on stderr", async () => {
    const child = start(fixturePath, ["wait"], { cwd: tmp });
    const done = finish(child);
    await new Promise<void>((resolve) => {
      child.stdout?.on("data", (chunk: Buffer) => {
        if (chunk.toString().includes("ready")) resolve();
      });
    });
    child.kill("SIGINT");
    const result = await done;
    expect(result.code).toBe(130);
    expect(result.stderr).toBe("");
  });

  it("ends quietly when the reader of stdout closes early after help", async () => {
    const result = await bash('"$NODE" "$0" "$@" | head -n 1; exit ${PIPESTATUS[0]}', binPath, ["--help"], { cwd: tmp });
    expect(result.stderr).toBe("");
    expect(result.stdout).toBe("Usage: rdd [options] <command> [command options]\n");
    expect(result.code).toBe(0);
  });

  it("ends quietly when the reader closes early after large output", async () => {
    const result = await bash('"$NODE" "$0" "$@" | head -c 10 >/dev/null; exit ${PIPESTATUS[0]}', fixturePath, ["big"], { cwd: tmp });
    expect(result.stderr).toBe("");
    expect(result.code).toBe(0);
  });
});

describe("a deleted working directory", () => {
  const deleted = { RDD_FIXTURE_DELETE_CWD: "1" };

  it("fails commands with exit 1", async () => {
    const dir = path.join(tmp, "doomed");
    mkdirSync(dir);
    const result = await fixture(["ok"], { cwd: dir, env: cleanEnv(deleted) });
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toMatch(/^rdd: error: (working directory does not exist: ".*"|current working directory is not accessible)\n$/);
  });

  it("still serves --help and --version", async () => {
    for (const args of [["--help"], ["--version"]]) {
      const dir = path.join(tmp, `doomed-${args[0]?.slice(2)}`);
      mkdirSync(dir);
      const result = await fixture(args, { cwd: dir, env: cleanEnv(deleted) });
      expect(result.code).toBe(0);
      expect(result.stderr).toBe("");
      expect(result.stdout.length).toBeGreaterThan(0);
    }
  });
});

describe("interruption handling through the process (fixture commands)", () => {
  async function launch(args: string[]): Promise<{ child: ReturnType<typeof start>; done: Promise<Finished>; output: () => string; ready: () => Promise<void> }> {
    const child = start(fixturePath, args, { cwd: tmp });
    // Collect the complete output from the start, so nothing read while waiting is lost.
    const done = finish(child);
    let seen = "";
    child.stdout?.on("data", (d: Buffer | string) => (seen += d.toString()));
    const ready = async (): Promise<void> => {
      for (let i = 0; i < 500 && !seen.includes("ready\n"); i++) await new Promise((r) => setTimeout(r, 20));
      expect(seen).toContain("ready\n");
    };
    return { child, done, output: () => seen, ready };
  }

  it("a command that does not handle interruption is still ended at once: SIGINT gives 130, SIGTERM ends by SIGTERM", async () => {
    for (const [signal, expected] of [["SIGINT", { code: 130, signal: null }], ["SIGTERM", { code: null, signal: "SIGTERM" }]] as const) {
      const { child, done, ready } = await launch(["wait"]);
      await ready();
      child.kill(signal);
      expect(await done).toMatchObject(expected);
    }
  });

  it("a command that stops because of the signal reports it: SIGINT gives 130, SIGTERM ends by SIGTERM after the report", async () => {
    const sigint = await launch(["coop-stop"]);
    await sigint.ready();
    sigint.child.kill("SIGINT");
    expect(await sigint.done).toEqual({ code: 130, signal: null, stdout: "ready\n", stderr: "rdd: error: stopped by the signal\n" });

    const sigterm = await launch(["coop-stop"]);
    await sigterm.ready();
    sigterm.child.kill("SIGTERM");
    expect(await sigterm.done).toEqual({ code: null, signal: "SIGTERM", stdout: "ready\n", stderr: "rdd: error: stopped by the signal\n" });
  });

  it("a command that completes despite the signal keeps its own outcome: exit 0, for both signals", async () => {
    for (const signal of ["SIGINT", "SIGTERM"] as const) {
      const { child, done, ready } = await launch(["coop-finish"]);
      await ready();
      child.kill(signal);
      expect(await done).toEqual({ code: 0, signal: null, stdout: "ready\ndone\n", stderr: "" });
    }
  });

  it("a second SIGINT while the command is finishing ends the process at once with 130", async () => {
    const { child, done, output, ready } = await launch(["coop-slow"]);
    await ready();
    child.kill("SIGINT");
    for (let i = 0; i < 500 && !output().includes("cleaning"); i++) await new Promise((r) => setTimeout(r, 20));
    expect(output()).toContain("cleaning");
    child.kill("SIGINT");
    expect(await done).toMatchObject({ code: 130, signal: null });
  });

  it("a command that handles interruption but is never signalled runs normally", async () => {
    expect(await fixture(["coop-ready"])).toEqual({ code: 0, signal: null, stdout: "aborted=false\n", stderr: "" });
  });
});


describe("a command that relays signals (relaysSignals)", () => {
  async function launchRelay(extra: Record<string, string> = {}): Promise<{ child: ReturnType<typeof start>; release: () => void; output: () => string }> {
    const marker = path.join(tmp, "release");
    const child = start(fixturePath, ["relay"], { env: cleanEnv({ RDD_FIXTURE_RELEASE: marker, ...extra }) });
    let out = "";
    child.stdout?.setEncoding("utf8").on("data", (d: string) => (out += d));
    for (let i = 0; i < 500 && !out.includes("ready\n"); i++) await new Promise((resolve) => setTimeout(resolve, 20));
    expect(out).toContain("ready\n");
    return { child, release: () => void writeFileSync(marker, ""), output: () => out };
  }

  const settle = (ms = 250): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

  it("hands every SIGINT and SIGTERM to the command and never ends on one by itself, not even on a second signal", async () => {
    const { child, release, output } = await launchRelay();
    child.kill("SIGINT");
    await settle();
    child.kill("SIGINT");
    await settle();
    child.kill("SIGTERM");
    await settle();
    expect(child.exitCode).toBeNull();
    expect(child.signalCode).toBeNull();
    expect(output()).toContain("got:SIGINT\ngot:SIGINT\ngot:SIGTERM\n");
    release();
    const result = await finish(child);
    // The command reported the first signal it received.
    expect(result).toMatchObject({ code: 130, signal: null });
    expect(result.stderr).toBe("rdd: error: relayed interruption\n");
  });

  it("ends terminated by SIGTERM, after stderr has drained, when the command reports SIGTERM", async () => {
    const { child, release, output } = await launchRelay();
    child.kill("SIGTERM");
    await settle();
    expect(child.exitCode).toBeNull();
    expect(output()).toContain("got:SIGTERM\n");
    release();
    const result = await finish(child);
    expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
    expect(result.stderr).toBe("rdd: error: relayed interruption\n");
  });

  it("exits with the command's own outcome when it finishes although a signal arrived", async () => {
    const { child, release } = await launchRelay({ RDD_FIXTURE_RELAY_OUTCOME: "finish" });
    child.kill("SIGINT");
    await settle();
    release();
    expect(await finish(child)).toMatchObject({ code: 0, signal: null, stderr: "" });
  });

  it("exits 0 when released without any signal", async () => {
    const { child, release } = await launchRelay();
    release();
    expect(await finish(child)).toMatchObject({ code: 0, signal: null, stderr: "" });
  });

  it("leaves every other command's behavior as it was: a command that does not relay is still ended at once by SIGINT", async () => {
    const child = start(fixturePath, ["wait"], { env: cleanEnv() });
    let out = "";
    child.stdout?.setEncoding("utf8").on("data", (d: string) => (out += d));
    for (let i = 0; i < 500 && !out.includes("ready\n"); i++) await new Promise((resolve) => setTimeout(resolve, 20));
    child.kill("SIGINT");
    expect(await finish(child)).toMatchObject({ code: 130, signal: null });
  });
});

describe("a foreground service command (foregroundService, Story v2/002 PD-6)", () => {
  async function launch(name: string, env: Record<string, string> = {}): Promise<{ child: ReturnType<typeof start>; done: Promise<Finished>; output: () => string; ready: () => Promise<void> }> {
    const child = start(fixturePath, [name], { cwd: tmp, env: cleanEnv(env) });
    const done = finish(child);
    let seen = "";
    child.stdout?.on("data", (d: Buffer | string) => (seen += d.toString()));
    const ready = async (): Promise<void> => {
      for (let i = 0; i < 500 && !seen.includes("ready\n"); i++) await new Promise((r) => setTimeout(r, 20));
      expect(seen).toContain("ready\n");
    };
    return { child, done, output: () => seen, ready };
  }

  it("routes SIGINT, SIGTERM and SIGHUP to the abort signal with the signal name as the reason, and keeps the command's own exit 0", async () => {
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
      const { child, done, ready } = await launch("fg-wait");
      await ready();
      child.kill(signal);
      expect(await done).toEqual({ code: 0, signal: null, stdout: `ready\nreason=${signal}\n`, stderr: "" });
    }
  });

  it("does not route SIGHUP for any other command: a command that handles interruption keeps Node's default and is ended by SIGHUP", async () => {
    for (const name of ["coop-stop", "wait"]) {
      const { child, done, ready } = await launch(name);
      await ready();
      child.kill("SIGHUP");
      expect(await done).toMatchObject({ code: null, signal: "SIGHUP" });
    }
  });

  it("a second signal runs the registered listeners synchronously, then ends the process at once: 130 for SIGINT and SIGHUP, termination for SIGTERM", async () => {
    for (const [first, second, expected] of [
      ["SIGINT", "SIGINT", { code: 130, signal: null }],
      ["SIGHUP", "SIGHUP", { code: 130, signal: null }],
      ["SIGINT", "SIGHUP", { code: 130, signal: null }],
      ["SIGTERM", "SIGTERM", { code: null, signal: "SIGTERM" }],
    ] as const) {
      const mark = path.join(tmp, `mark-${first}-${second}`);
      const { child, done, output, ready } = await launch("fg-wait", { RDD_FIXTURE_SLOW: "1", RDD_FIXTURE_MARK: mark });
      await ready();
      child.kill(first);
      for (let i = 0; i < 500 && !output().includes("cleaning"); i++) await new Promise((r) => setTimeout(r, 20));
      expect(output()).toContain("cleaning");
      child.kill(second);
      expect(await done).toMatchObject(expected);
      expect(readFileSync(mark, "utf8")).toBe("forced-ending");
    }
  });

  it("does not run a listener that was removed", async () => {
    const mark = path.join(tmp, "mark-removed");
    const { child, done, output, ready } = await launch("fg-removed-listener", { RDD_FIXTURE_MARK: mark });
    await ready();
    child.kill("SIGINT");
    for (let i = 0; i < 500 && !output().includes("cleaning"); i++) await new Promise((r) => setTimeout(r, 20));
    child.kill("SIGINT");
    expect(await done).toMatchObject({ code: 130 });
    expect(existsSync(mark)).toBe(false);
  });

  it("keeps running when standard output and standard error close early, while any other command still ends quietly (EC-7)", async () => {
    const mark = path.join(tmp, "mark-finished");
    const release = path.join(tmp, "release-output");
    const script = 'RDD_FIXTURE_MARK="$1" RDD_FIXTURE_RELEASE="$2" "$NODE" "$0" fg-output 2>&1 | head -c 20 >/dev/null; echo "status=${PIPESTATUS[0]}"';
    const running = bash(`(sleep 0.5; : > "$2") & ${script}`, fixturePath, [mark, release], { cwd: tmp });
    const result = await running;
    expect(result.stdout).toBe("status=0\n");
    expect(result.stderr).toBe("");
    expect(readFileSync(mark, "utf8")).toBe("finished");
  });
});
