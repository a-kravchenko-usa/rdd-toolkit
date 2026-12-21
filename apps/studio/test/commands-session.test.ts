import os from "node:os";
import { describe, expect, it } from "vitest";
import type { PtyHandle, PtySpawn, SpawnRequest } from "../src/server/terminal/pty.js";
import { TerminalRegistry } from "../src/server/terminal/registry.js";
import { resolveLimits } from "../src/server/terminal/limits.js";
import type { ShellPorts } from "../src/server/terminal/shell.js";
import type { SessionProgram } from "../src/server/terminal/session.js";

// Story v2/010 (VC-03, FR-016, OQ-7): a session whose process is a program, with a fake pseudo-terminal: nothing is executed. The same session
// with a real process is covered by the dispatch suite.

const ROOT = "/synthetic/project";
const PROGRAM: SessionProgram = { executable: "/synthetic/bin/agent", arguments: ["--", "/rdd-plan a; b $(x)"], started: "rdd-plan" };

function bench(options: { maxSessions?: number; identity?: { dev: number; ino: number }; fail?: boolean; listing?: number[] } = {}) {
  const spawned: SpawnRequest[] = [];
  const exits: Array<(event: { exitCode: number; signal: number | undefined }) => void> = [];
  const spawn: PtySpawn = (request) => {
    if (options.fail === true) throw new Error("the program could not be run");
    spawned.push(request);
    const handle: PtyHandle = {
      pid: 4000 + spawned.length,
      tty: "ttys999",
      write: () => undefined,
      resize: () => undefined,
      pause: () => undefined,
      resume: () => undefined,
      onData: () => undefined,
      onExit: (listener) => void exits.push(listener),
      destroy: () => undefined,
    };
    return handle;
  };
  const shell: ShellPorts = {
    accountShell: () => "/bin/zsh",
    environment: () => ({ PATH: "/usr/bin", SENTINEL: "1" }),
    isExecutableFile: () => true,
    directoryIdentity: () => options.identity ?? { dev: 1, ino: 2 },
  };
  // The clock advances on every reading: the ending's grace and confirmation loops are bounded by it, and a frozen one never leaves them.
  let clock = 0;
  const registry = new TerminalRegistry({
    facility: Promise.resolve({ available: true, spawn }),
    ports: {
      shell,
      processes: {
        // No process besides the session's own: there is nothing for an ending to clear first.
        list: () => Promise.resolve({ kind: "listed" as const, entries: [] }),
        listSync: () => ({ kind: "listed" as const, entries: [] }),
        signalGroups: () => undefined,
        signalPids: () => undefined,
        killPids: () => undefined,
      },
      sleep: () => Promise.resolve(),
      now: () => (clock += 1),
    },
    limits: resolveLimits({ maxSessions: options.maxSessions ?? 16, graceMs: 1, exitWaitMs: 1 }),
    root: ROOT,
    expectedRoot: { dev: 1, ino: 2 },
  });
  return { registry, spawned, exit: (index: number, code: number, signal?: number) => exits[index]?.({ exitCode: code, signal }) };
}

describe("a program session (VC-03)", () => {
  it("runs the executable directly with its arguments, in the project root, with the terminal's environment and no shell", async () => {
    const { registry, spawned } = bench();
    const order: string[] = [];
    registry.subscribe(() => order.push("listed"));
    const outcome = await registry.create(80, 24, PROGRAM, () => order.push("created"));
    expect(outcome.outcome).toBe("created");
    expect(order).toEqual(["created", "listed"]);
    expect(spawned).toEqual([
      { shell: PROGRAM.executable, args: PROGRAM.arguments, cwd: ROOT, cols: 80, rows: 24, env: { PATH: "/usr/bin", SENTINEL: "1", TERM: "xterm-256color", COLORTERM: "truecolor", LC_CTYPE: process.platform === "darwin" ? "UTF-8" : "C.UTF-8" } },
    ]);
    expect(registry.list()).toMatchObject([{ state: "running", started: "rdd-plan" }]);
  });

  it("is never idle while it runs, ends with the program's own exit, and then closes without asking", async () => {
    const { registry, exit } = bench();
    const outcome = await registry.create(80, 24, PROGRAM);
    if (outcome.outcome !== "created") throw new Error("not created");
    const { session } = outcome;
    expect(await session.idle()).toBe("busy");
    expect(await registry.close(session.id, false)).toEqual({ outcome: "needs-confirmation" });
    exit(0, 3);
    expect(session.state).toBe("ended");
    expect(session.exit).toEqual({ code: 3 });
    expect(session.endedByStudio).toBe(false);
    expect(await registry.close(session.id, false)).toEqual({ outcome: "closed" });
    expect(session.endedByStudio).toBe(false);
  });

  it("records a signal's ending, and an ending that Studio brought about", async () => {
    const { registry, exit } = bench();
    const first = await registry.create(80, 24, PROGRAM);
    const second = await registry.create(80, 24, PROGRAM);
    if (first.outcome !== "created" || second.outcome !== "created") throw new Error("not created");
    exit(0, 0, os.constants.signals.SIGKILL);
    expect(first.session.exit).toEqual({ signal: "SIGKILL" });
    expect(first.session.endedByStudio).toBe(false);
    const closing = registry.close(second.session.id, true);
    await Promise.resolve();
    exit(1, 0);
    await closing;
    expect(second.session.endedByStudio).toBe(true);
  });

  it("starts nothing when the root is no longer the launch directory or the program cannot be run, and holds the session limit", async () => {
    const replaced = bench({ identity: { dev: 1, ino: 3 } });
    expect(await replaced.registry.create(80, 24, PROGRAM)).toEqual({ outcome: "failed", reason: "project-unavailable" });
    expect(replaced.spawned).toEqual([]);
    const failing = bench({ fail: true });
    expect(await failing.registry.create(80, 24, PROGRAM)).toEqual({ outcome: "failed", reason: "program-not-started" });
    expect(failing.registry.size).toBe(0);
    const { registry, spawned } = bench({ maxSessions: 16 });
    const outcomes = await Promise.all(Array.from({ length: 20 }, () => registry.create(80, 24, PROGRAM)));
    expect(outcomes.filter((o) => o.outcome === "created")).toHaveLength(16);
    expect(outcomes.filter((o) => o.outcome === "limit")).toHaveLength(4);
    expect(spawned).toHaveLength(16);
  });

  it("leaves a shell session as it was: the login shell, and nothing said to have been started", async () => {
    const { registry, spawned } = bench();
    await registry.create(80, 24);
    expect(spawned[0]).toMatchObject({ shell: "/bin/zsh", args: ["-l"] });
    // Issue Q-069: a shell takes a dropped image, so it is listed with `images`.
    expect(Object.keys(registry.list()[0] ?? {})).toEqual(["id", "label", "state", "images"]);
  });
});
