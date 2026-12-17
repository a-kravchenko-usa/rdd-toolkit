import { chmodSync, mkdirSync, readFileSync, symlinkSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_GRACE_MS, DEFAULT_TIME_LIMIT_MS, VERSION_TEXT_LIMIT, detectAgent, detectAgents, findAgentAdapter, versionText } from "../src/index.js";
import { findExecutable } from "../src/process.js";
import { alive, shellScript, tempDir, versionMock } from "./mocks.js";
import { testAdapter } from "./test-adapter.js";

const claude = findAgentAdapter("claude-code");
if (claude === undefined) throw new Error("claude-code is not registered");

const fast = { timeLimitMs: 5000, graceMs: 500 };

describe("the search-path lookup (FR-004, AC-002)", () => {
  it("finds a regular executable, a link to one, and takes the first absolute match in path order", async () => {
    const [a, b] = [tempDir(), tempDir()];
    const first = versionMock(a, "claude", "first");
    versionMock(b, "claude", "second");
    expect(await findExecutable("claude", `${a}:${b}`)).toBe(first);
    expect(await findExecutable("claude", `${b}:${a}`)).toBe(path.join(b, "claude"));

    const links = tempDir();
    symlinkSync(first, path.join(links, "claude"));
    expect(await findExecutable("claude", links)).toBe(path.join(links, "claude"));
  });

  it("finds nothing for: no executable, an unset, empty or only-empty search path, a relative entry, a directory, a non-executable file and a dangling link", async () => {
    const empty = tempDir();
    expect(await findExecutable("claude", empty)).toBeUndefined();
    expect(await findExecutable("claude", undefined)).toBeUndefined();
    expect(await findExecutable("claude", "")).toBeUndefined();
    expect(await findExecutable("claude", "::")).toBeUndefined();

    const withMock = tempDir();
    versionMock(withMock, "claude", "x");
    const relative = path.relative(process.cwd(), withMock);
    expect(path.isAbsolute(relative)).toBe(false);
    expect(await findExecutable("claude", relative)).toBeUndefined();
    expect(await findExecutable("claude", `.:${relative}:`)).toBeUndefined();

    const directory = tempDir();
    mkdirSync(path.join(directory, "claude"));
    expect(await findExecutable("claude", directory)).toBeUndefined();

    const plain = tempDir();
    writeFileSync(path.join(plain, "claude"), "#!/bin/sh\nexit 0\n");
    chmodSync(path.join(plain, "claude"), 0o644);
    expect(await findExecutable("claude", plain)).toBeUndefined();

    const dangling = tempDir();
    symlinkSync(path.join(dangling, "missing"), path.join(dangling, "claude"));
    expect(await findExecutable("claude", dangling)).toBeUndefined();
  });

  it("skips an entry without a match and continues to the next", async () => {
    const [skipped, found] = [tempDir(), tempDir()];
    mkdirSync(path.join(skipped, "claude"));
    versionMock(found, "claude", "x");
    expect(await findExecutable("claude", `${skipped}:${found}`)).toBe(path.join(found, "claude"));
  });
});

describe("versionText (FR-004)", () => {
  const text = (s: string | Uint8Array): string => versionText(typeof s === "string" ? new TextEncoder().encode(s) : s);

  it("is the first line, trimmed", () => {
    expect(text("2.1.97 (Claude Code)\nsecond line\n")).toBe("2.1.97 (Claude Code)");
    expect(text("  padded  \n")).toBe("padded");
    expect(text("no newline at all")).toBe("no newline at all");
  });

  it("drops a trailing CR and every control character: C0, DEL and C1", () => {
    expect(text("1.0\r\nnext")).toBe("1.0");
    expect(text("a\u0000b\u0007c\u001bd\u007fe\u0085f\u009fg\th")).toBe("abcdefgh");
    expect(text("\u001b[31mred\u001b[0m")).toBe("[31mred[0m");
  });

  it("is empty when the first line has no text, even if a later line has", () => {
    expect(text("")).toBe("");
    expect(text("\n1.2.3")).toBe("");
    expect(text("  \t \n1.2.3")).toBe("");
    expect(text("\u0000\u0001\n")).toBe("");
  });

  it("decodes invalid UTF-8 with replacement characters instead of failing", () => {
    expect(text(new Uint8Array([0x31, 0x2e, 0xff, 0x30]))).toBe("1.�0");
  });

  it("caps the text at 120 characters, counting a character outside the BMP once", () => {
    expect(VERSION_TEXT_LIMIT).toBe(120);
    expect(text("a".repeat(500))).toBe("a".repeat(120));
    expect(Array.from(text("\u{1f600}".repeat(200)))).toHaveLength(120);
    expect(text("é".repeat(10))).toBe("é".repeat(10));
  });
});

describe("detecting one agent (FR-004 to FR-006, AC-002)", () => {
  it("is available with the version line when the query exits 0 with a line, and does not show the path", async () => {
    const bin = tempDir();
    const mock = versionMock(bin, "claude", "9.9.9 (Claude Code)");
    const detection = await detectAgent(claude, { searchPath: bin, ...fast });
    expect(detection).toEqual({ id: "claude-code", displayName: "Claude Code", state: "available", version: "9.9.9 (Claude Code)", executable: mock });
  });

  it("is not-found for every lookup failure, with the fixed reason", async () => {
    const bin = tempDir();
    for (const searchPath of [bin, "", undefined]) {
      const saved = process.env.PATH;
      try {
        if (searchPath === undefined) delete process.env.PATH;
        const detection = await detectAgent(claude, { ...(searchPath === undefined ? {} : { searchPath }), ...fast });
        expect(detection).toEqual({ id: "claude-code", displayName: "Claude Code", state: "not-found", reason: "not found on the search path" });
      } finally {
        if (saved !== undefined) process.env.PATH = saved;
      }
    }
  });

  it("reads the search path from the environment's PATH when none is given, and from nowhere else", async () => {
    const bin = tempDir();
    versionMock(bin, "claude", "from PATH");
    const saved = process.env.PATH;
    try {
      process.env.PATH = bin;
      expect((await detectAgent(claude, fast)).state).toBe("available");
      process.env.PATH = "/nonexistent";
      expect((await detectAgent(claude, fast)).state).toBe("not-found");
    } finally {
      if (saved !== undefined) process.env.PATH = saved;
    }
  });

  it("is not-usable, with a fixed reason, for a non-zero exit, a crash, no output, an empty first line and a process that cannot start", async () => {
    const cases: Array<[string, (bin: string) => void, string]> = [
      ["a non-zero exit", (bin) => void shellScript(bin, "claude", "echo '1.0'; exit 1"), "the version query failed"],
      ["a crash by a signal", (bin) => void shellScript(bin, "claude", "echo '1.0'; kill -9 $$"), "the version query failed"],
      ["no output", (bin) => void shellScript(bin, "claude", "exit 0"), "the version query printed no version"],
      ["an empty first line", (bin) => void shellScript(bin, "claude", "echo; echo '1.0'"), "the version query printed no version"],
      ["only control characters", (bin) => void shellScript(bin, "claude", "printf '\\001\\002\\n'"), "the version query printed no version"],
      [
        "an interpreter that does not exist",
        (bin) => {
          writeFileSync(path.join(bin, "claude"), "#!/nonexistent/interpreter\n");
          chmodSync(path.join(bin, "claude"), 0o755);
        },
        "the version query could not be started",
      ],
      [
        "a file that is not a program",
        (bin) => {
          writeFileSync(path.join(bin, "claude"), "");
          chmodSync(path.join(bin, "claude"), 0o755);
        },
        "the version query could not be started",
      ],
    ];
    for (const [label, arrange, reason] of cases) {
      const bin = tempDir();
      arrange(bin);
      const detection = await detectAgent(claude, { searchPath: bin, ...fast });
      expect(detection, label).toEqual({ id: "claude-code", displayName: "Claude Code", state: "not-usable", reason });
    }
  });

  it("caps long output, removes control characters and still reports available", async () => {
    const bin = tempDir();
    shellScript(bin, "claude", `printf '\\033[1m'; head -c 20000 /dev/zero | tr '\\0' 'x'; printf '\\n'`);
    const detection = await detectAgent(claude, { searchPath: bin, ...fast });
    expect(detection.state).toBe("available");
    expect(detection.state === "available" && detection.version).toBe(`[1m${"x".repeat(117)}`);
    expect(detection.state === "available" && detection.version.length).toBe(120);
  });

  it("uses only the version query: a mock that records every invocation sees exactly `--version`", async () => {
    const bin = tempDir();
    const record = path.join(tempDir(), "calls");
    versionMock(bin, "claude", "1.0", record);
    await detectAgent(claude, { searchPath: bin, ...fast });
    expect(readFileSync(record, "utf8")).toBe("--version\n");
  });

  it("gives the query no input, no shell and the caller's environment unmodified, and never reads or prints the home directory", async () => {
    const [bin, home] = [tempDir(), tempDir("rdd-agents-home-")];
    writeFileSync(path.join(home, "credentials"), "CANARY-CREDENTIAL");
    const out = path.join(tempDir(), "seen");
    shellScript(bin, "claude", `{ printf 'canary=%s\\n' "$RDD_CANARY"; if read -r line; then echo "input=$line"; else echo "input=none"; fi; } > '${out}'; echo '1.0'`);
    process.env.RDD_CANARY = "CANARY-ENV";
    try {
      const detection = await detectAgent(claude, { searchPath: bin, ...fast });
      expect(detection.state).toBe("available");
      expect(JSON.stringify(detection)).not.toMatch(/CANARY/);
    } finally {
      delete process.env.RDD_CANARY;
    }
    expect(readFileSync(out, "utf8")).toBe("canary=CANARY-ENV\ninput=none\n");
    expect(readFileSync(path.join(home, "credentials"), "utf8")).toBe("CANARY-CREDENTIAL");
  });

  it("is not cached: the answer follows the executable as it is now, every time", async () => {
    const bin = tempDir();
    versionMock(bin, "claude", "one");
    expect((await detectAgent(claude, { searchPath: bin, ...fast })).state === "available" && "one").toBe("one");
    versionMock(bin, "claude", "two");
    const second = await detectAgent(claude, { searchPath: bin, ...fast });
    expect(second.state === "available" && second.version).toBe("two");
    const third = await detectAgent(claude, { searchPath: bin, ...fast });
    expect(third).toEqual(second);
  });

  it("ends a query that does not answer: asked at the limit, forced after the grace period, none left running", async () => {
    const bin = tempDir();
    const pidFile = path.join(tempDir(), "pid");
    shellScript(bin, "claude", `echo $$ > '${pidFile}'; trap '' TERM; sleep 30`);
    const started = Date.now();
    const detection = await detectAgent(claude, { searchPath: bin, timeLimitMs: 300, graceMs: 300 });
    const elapsed = Date.now() - started;
    expect(detection).toEqual({ id: "claude-code", displayName: "Claude Code", state: "not-usable", reason: "the version query did not answer in time" });
    expect(elapsed).toBeGreaterThanOrEqual(550);
    expect(elapsed).toBeLessThan(5000);
    expect(alive(Number(readFileSync(pidFile, "utf8")))).toBe(false);
  });

  it("ends a query that obeys the graceful request at the limit, without waiting for the grace period", async () => {
    const bin = tempDir();
    const pidFile = path.join(tempDir(), "pid");
    shellScript(bin, "claude", `echo $$ > '${pidFile}'; sleep 30`);
    const started = Date.now();
    const detection = await detectAgent(claude, { searchPath: bin, timeLimitMs: 300, graceMs: 20_000 });
    expect(detection.state).toBe("not-usable");
    expect(Date.now() - started).toBeLessThan(5000);
    expect(alive(Number(readFileSync(pidFile, "utf8")))).toBe(false);
  });

  it("ends a query that is interrupted, at once, and reports interrupted; a signal aborted beforehand starts nothing", async () => {
    const bin = tempDir();
    const dir = tempDir();
    const [pidFile, started] = [path.join(dir, "pid"), path.join(dir, "started")];
    shellScript(bin, "claude", `echo $$ > '${pidFile}'; echo run >> '${started}'; trap '' TERM; sleep 30`);
    const controller = new AbortController();
    const running = detectAgent(claude, { searchPath: bin, ...fast, signal: controller.signal });
    for (let i = 0; i < 200 && !existsSync(pidFile); i++) await new Promise((r) => setTimeout(r, 20));
    const begun = Date.now();
    controller.abort();
    expect(await running).toEqual({ id: "claude-code", displayName: "Claude Code", state: "interrupted" });
    expect(Date.now() - begun).toBeLessThan(3000);
    expect(alive(Number(readFileSync(pidFile, "utf8")))).toBe(false);

    const before = readFileSync(started, "utf8");
    expect((await detectAgent(claude, { searchPath: bin, ...fast, signal: controller.signal })).state).toBe("interrupted");
    expect(readFileSync(started, "utf8")).toBe(before);
  });

  for (const [how, interrupted] of [["interrupted", true], ["out of time", false]] as const) {
    it(`leaves nothing when the forced end misses a process being started (${how})`, async () => {
      const bin = tempDir();
      const pidFile = path.join(tempDir(), "pid");
      // The shell starts a process that keeps the query's output open, then waits for it
      shellScript(bin, "claude", `trap '' TERM; sleep 30 & echo $! > '${pidFile}'; wait`);
      const written = () => existsSync(pidFile) && readFileSync(pidFile, "utf8").endsWith("\n");
      // The first forced end of the group reaches the shell only, as when the other process joins the group at that instant
      const real = process.kill.bind(process);
      let missed = false;
      const spy = vi.spyOn(process, "kill").mockImplementation((pid, signal) => {
        if (missed || signal !== "SIGKILL" || pid >= 0) return real(pid, signal);
        missed = true;
        return real(-pid, signal);
      });
      try {
        const controller = new AbortController();
        const running = detectAgent(claude, { searchPath: bin, timeLimitMs: interrupted ? 20_000 : 2000, graceMs: 200, signal: controller.signal });
        for (let i = 0; i < 500 && !written(); i++) await new Promise((r) => setTimeout(r, 10));
        expect(written()).toBe(true);
        const begun = Date.now();
        if (interrupted) controller.abort();
        expect((await running).state).toBe(interrupted ? "interrupted" : "not-usable");
        expect(Date.now() - begun).toBeLessThan(5000);
        expect(missed).toBe(true);
        const left = Number(readFileSync(pidFile, "utf8"));
        for (let i = 0; i < 80 && alive(left); i++) await new Promise((r) => setTimeout(r, 25));
        expect(alive(left)).toBe(false);
      } finally {
        spy.mockRestore();
      }
    });
  }

  it("has the documented default limits", () => {
    expect([DEFAULT_TIME_LIMIT_MS, DEFAULT_GRACE_MS]).toEqual([5000, 1000]);
  });
});

describe("detecting every adapter (FR-006, FR-007)", () => {
  it("lists adapters sorted by id with one query each, a test-only adapter included", async () => {
    const bin = tempDir();
    const record = path.join(tempDir(), "calls");
    versionMock(bin, "claude", "9.9.9 (Claude Code)", record);
    versionMock(bin, "alpha-agent", "alpha 1.0", record);
    const { results, interrupted } = await detectAgents({ adapters: [claude, testAdapter("zeta-agent"), testAdapter("alpha-agent")], searchPath: bin, ...fast });
    expect(interrupted).toBe(false);
    expect(results.map((r) => [r.id, r.state])).toEqual([
      ["alpha-agent", "available"],
      ["claude-code", "available"],
      ["zeta-agent", "not-found"],
    ]);
    expect(readFileSync(record, "utf8")).toBe("--version\n--version\n");
  });

  it("stops at an interruption and examines no further adapter", async () => {
    const bin = tempDir();
    const controller = new AbortController();
    controller.abort();
    const { results, interrupted } = await detectAgents({ adapters: [claude, testAdapter()], searchPath: bin, signal: controller.signal });
    expect(interrupted).toBe(true);
    expect(results.map((r) => r.state)).toEqual(["interrupted"]);
  });

  it("detects the shipped registry by default", async () => {
    const { results } = await detectAgents({ searchPath: tempDir(), ...fast });
    expect(results.map((r) => [r.id, r.state])).toEqual([["claude-code", "not-found"], ["codex", "not-found"]]);
  });
});
