import { accessSync, constants, mkdirSync, openSync, closeSync, readFileSync, rmSync, statSync, symlinkSync } from "node:fs";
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
    expect(long.stdout).toContain("init  Initialize an RDD project in the working directory");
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

