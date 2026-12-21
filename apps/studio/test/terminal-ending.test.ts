import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resolveLimits } from "../src/server/terminal/limits.js";
import type { Listing, ProcessEntry, ProcessesPort } from "../src/server/terminal/processes.js";
import type { PtyHandle } from "../src/server/terminal/pty.js";
import { TerminalRegistry } from "../src/server/terminal/registry.js";
import { TerminalSession } from "../src/server/terminal/session.js";
import type { TerminalPorts } from "../src/server/terminal/session.js";
import { alive, createHarness, readIfExists, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/004, slice 2 (FR-011, FR-016, BR-5, AC-012, AC-018, R-4, R-14): the ending of a session and the rule that decides whether it
// is idle. The steps of PD-8 are checked with scripted listings and a virtual clock; the effect on real processes is checked with
// real fixtures on a real pseudo-terminal. The guarantee is exactly what the listing by terminal establishes (PD-8's limits).

vi.setConfig({ testTimeout: 40_000 });

const entry = (pid: number, pgid = pid, stat = "S"): ProcessEntry => ({ pid, pgid, stat });
const listed = (...entries: ProcessEntry[]): Listing => ({ kind: "listed", entries });
const UNKNOWN: Listing = { kind: "unknown" };

/**
 * A session over a fake pseudo-terminal, scripted listings and a virtual clock: deterministic, no real process. The listing returned
 * is `phases[actions]`, where `actions` counts the signals and kills sent so far (the last phase repeats); the shell "exits" when the
 * count reaches `exitAtAction`, or while listing number `exitAtListing` is being made (its answer then arrives after the exit).
 */
function scripted(phases: Listing[], options: { exitAtAction?: number; exitAtListing?: number } = {}) {
  const calls: string[] = [];
  let now = 0;
  let actions = 0;
  let listings = 0;
  let exitListener: (event: { exitCode: number; signal: number | undefined }) => void = () => undefined;
  const handle: PtyHandle = {
    pid: 4000,
    tty: "ttys999",
    write: () => undefined,
    resize: () => undefined,
    pause: () => calls.push("pause"),
    resume: () => calls.push("resume"),
    onData: () => undefined,
    onExit: (listener) => void (exitListener = listener),
    destroy: () => calls.push("destroy"),
  };
  const phase = (): Listing => phases[Math.min(actions, phases.length - 1)] ?? listed();
  const acted = (): void => {
    actions += 1;
    if (options.exitAtAction === actions) exitListener({ exitCode: 0, signal: 1 });
  };
  const processes: ProcessesPort = {
    list: () => {
      calls.push("list");
      const answer = phase();
      listings += 1;
      if (options.exitAtListing === listings) exitListener({ exitCode: 0, signal: undefined });
      return Promise.resolve(answer);
    },
    listSync: () => {
      calls.push("listSync");
      return phase();
    },
    signalGroups: (groups, signals) => {
      if (groups.length === 0) return;
      calls.push(`signal ${groups.join(",")} ${signals.join("+")}`);
      acted();
    },
    signalPids: (pids, signals) => {
      if (pids.length === 0) return;
      calls.push(`signal-pids ${pids.join(",")} ${signals.join("+")}`);
      acted();
    },
    killPids: (pids) => {
      if (pids.length === 0) return;
      calls.push(`kill ${pids.join(",")}`);
      acted();
    },
  };
  const ports: TerminalPorts = {
    spawn: () => handle,
    processes,
    shell: { accountShell: () => "/bin/sh", environment: () => ({}), isExecutableFile: () => true, directoryIdentity: () => ({ dev: 1, ino: 1 }) },
    sleep: (ms) => {
      now += ms;
      return Promise.resolve();
    },
    now: () => now,
  };
  const started = TerminalSession.start({ id: "a", label: "Terminal 1", root: "/", cols: 80, rows: 24, ports, limits: resolveLimits() });
  if (!started.ok) throw new Error(started.reason);
  return { session: started.session, ports, calls, exit: (event: { exitCode: number; signal: number | undefined }) => exitListener(event) };
}
const acts = (calls: string[]): string[] => calls.filter((call) => call.startsWith("signal") || call.startsWith("kill") || call === "destroy");

describe("the steps of the ending (PD-8, scripted listings)", () => {
  it("hangs up the jobs first (SIGHUP then SIGCONT to each group), waits out the grace period, kills only the survivors, confirms, then hangs up the shell", async () => {
    const stubborn = entry(4200, 4200, "T");
    const { session, calls } = scripted(
      [
        listed(entry(4000), entry(4100, 4100), entry(4101, 4100), stubborn), // the shell, a job group and a stopped job
        listed(entry(4000), stubborn), // after the hang-up: the stopped job is still there
        listed(entry(4000)), // after the kill: only the shell
        listed(), // after the shell's hang-up
      ],
      { exitAtAction: 3 },
    );
    await expect(session.end()).resolves.toBe("closed");
    expect(acts(calls)).toEqual(["signal 4100,4200 SIGHUP+SIGCONT", "kill 4200", "signal 4000 SIGHUP+SIGCONT"]);
    expect(session.state).toBe("ended");
    expect(session.leftovers()).toEqual({ timers: 0, listeners: 0, pty: false, emulator: false });
  });

  it("does not kill what ended by itself during the grace period, and ends an idle shell with the one hang-up", async () => {
    const jobs = scripted([listed(entry(4000), entry(4100, 4100)), listed(entry(4000)), listed()], { exitAtAction: 2 });
    await expect(jobs.session.end()).resolves.toBe("closed");
    expect(acts(jobs.calls)).toEqual(["signal 4100 SIGHUP+SIGCONT", "signal 4000 SIGHUP+SIGCONT"]);
    const idle = scripted([listed(entry(4000)), listed()], { exitAtAction: 1 });
    await expect(idle.session.end()).resolves.toBe("closed");
    expect(acts(idle.calls)).toEqual(["signal 4000 SIGHUP+SIGCONT"]);
  });

  it("signals the processes of the shell's own group one by one, never by a group signal that would reach the shell first", async () => {
    const { session, calls } = scripted([listed(entry(4000), entry(4001, 4000)), listed(entry(4000)), listed()], { exitAtAction: 2 });
    await expect(session.end()).resolves.toBe("closed");
    expect(acts(calls)).toEqual(["signal-pids 4001 SIGHUP+SIGCONT", "signal 4000 SIGHUP+SIGCONT"]);
  });

  it("excepts zombies: a listed zombie is dead and neither signalled nor waited for", async () => {
    const { session, calls } = scripted([listed(entry(4000), entry(4100, 4100, "Z")), listed()], { exitAtAction: 1 });
    await expect(session.end()).resolves.toBe("closed");
    expect(acts(calls)).toEqual(["signal 4000 SIGHUP+SIGCONT"]);
  });

  it("reports failed, signals nothing and keeps the session running when the listing cannot be read (even after one retry)", async () => {
    const { session, calls } = scripted([UNKNOWN]);
    await expect(session.end()).resolves.toBe("failed");
    expect(acts(calls)).toEqual([]);
    expect(session.state).toBe("running");
    expect(session.disposed).toBe(false);
  });

  it("reports failed and leaves the session standing, shell included, when a job cannot be ended (an uninterruptible one): never a confirmation it cannot give", async () => {
    const stubborn = entry(4300, 4300, "U");
    const { session, calls } = scripted([listed(entry(4000), stubborn)]);
    await expect(session.end()).resolves.toBe("failed");
    expect(acts(calls)).toEqual(["signal 4300 SIGHUP+SIGCONT", "kill 4300"]);
    expect(session.state).toBe("running");
    expect(session.disposed).toBe(false);
    expect(session.leftovers().emulator).toBe(true);
  });
});

// RB-006 (Q-057): macOS hands a freed device name to the next terminal at once, and `ps -t` lists by name. The processes 7000 and 7100
// stand for such a newer terminal (of this instance, another one or another application): no ending of this session may reach them.
describe("the device name handed to another terminal (RB-006)", () => {
  const stranger = [entry(7000), entry(7100, 7100)];
  const EXITED = { exitCode: 0, signal: undefined };
  const listings = (calls: string[]): string[] => calls.filter((call) => call.startsWith("list"));

  it("neither lists nor signals by the name once its shell has exited, and releases the session", async () => {
    const { session, calls, exit } = scripted([listed(...stranger)]);
    exit(EXITED);
    await expect(session.end()).resolves.toBe("closed");
    expect(listings(calls)).toEqual([]);
    expect(acts(calls)).toEqual([]);
    expect(session.leftovers()).toEqual({ timers: 0, listeners: 0, pty: false, emulator: false });
  });

  it("neither lists nor signals in the forced ending once its shell has exited", () => {
    const { session, calls, exit } = scripted([listed(...stranger)]);
    exit(EXITED);
    session.endSync();
    expect(listings(calls)).toEqual([]);
    expect(acts(calls)).toEqual([]);
    expect(session.disposed).toBe(true);
  });

  it("does not act on a listing whose answer arrives after the shell exited", async () => {
    const { session, calls } = scripted([listed(entry(4000), ...stranger)], { exitAtListing: 1 });
    await expect(session.end()).resolves.toBe("closed");
    expect(acts(calls)).toEqual([]);
  });

  it.each([
    ["does not hold its shell", listed(...stranger)],
    ["holds its shell only as a dead, unreaped process", listed(entry(4000, 4000, "Z"), ...stranger)],
  ])("signals only its own shell's group when a listing %s, although the exit is not reported yet", async (_, listing) => {
    const { session, calls } = scripted([listing, listed(...stranger)], { exitAtAction: 1 });
    await expect(session.end()).resolves.toBe("closed");
    expect(acts(calls)).toEqual(["signal 4000 SIGHUP+SIGCONT"]);
  });

  it("kills nothing in the forced ending when the listing does not hold its shell, although the exit is not reported yet", () => {
    const { session, calls } = scripted([listed(...stranger)]);
    session.endSync();
    expect(calls).toEqual(["listSync", "destroy"]);
  });

  it.each([
    ["reported", 1, ["signal 4100 SIGHUP+SIGCONT"]],
    ["not yet reported", 2, ["signal 4100 SIGHUP+SIGCONT", "signal 4000 SIGHUP+SIGCONT"]],
  ])("stops following the name when the shell exits while its jobs are being ended, the exit %s", async (_, exitAtAction, expected) => {
    const { session, calls } = scripted([listed(entry(4000), entry(4100, 4100)), listed(...stranger)], { exitAtAction });
    await expect(session.end()).resolves.toBe("closed");
    expect(acts(calls)).toEqual(expected);
  });

  it.each([
    ["closing the exited terminal", async (registry: TerminalRegistry, id: string) => void (await registry.close(id, false))],
    ["shutting the instance down", (registry: TerminalRegistry) => registry.disposeAll()],
    ["the forced shutdown", (registry: TerminalRegistry) => Promise.resolve(registry.forceEndSync())],
  ])("leaves the other terminal running through %s", async (_, ending) => {
    const fake = scripted([listed(...stranger)]);
    const registry = new TerminalRegistry({ facility: Promise.resolve({ available: true, spawn: fake.ports.spawn }), ports: fake.ports, root: "/" });
    const created = await registry.create(80, 24);
    if (created.outcome !== "created") throw new Error(created.outcome);
    fake.exit(EXITED); // the last session started on the fake pseudo-terminal: the registry's
    expect(created.session.state).toBe("ended");
    await ending(registry, created.session.id);
    expect(listings(fake.calls)).toEqual([]);
    expect(acts(fake.calls)).toEqual([]);
    expect(registry.size).toBe(0);
  });
});

describe("whether a shell is idle (FR-011, D-8, R-7)", () => {
  it("is idle only when a successful listing holds exactly the shell's own process", async () => {
    expect(await scripted([listed(entry(4000))]).session.idle()).toBe("idle");
    expect(await scripted([listed(entry(4000), entry(4100, 4100))]).session.idle()).toBe("busy");
    expect(await scripted([listed(entry(4100, 4100))]).session.idle()).toBe("busy");
    expect(await scripted([listed()]).session.idle()).toBe("busy");
  });

  it("is unknown, which requires confirmation, when the listing fails or the session is not running", async () => {
    expect(await scripted([UNKNOWN]).session.idle()).toBe("unknown");
    const ended = scripted([listed(entry(4000))]);
    ended.exit({ exitCode: 0, signal: undefined });
    expect(await ended.session.idle()).toBe("unknown");
  });
});

describe("the forced ending (a second signal, PD-8)", () => {
  it("lists synchronously, kills what is listed and closes the descriptor, with no waiting", () => {
    const { session, calls } = scripted([listed(entry(4000), entry(4100, 4100))]);
    session.endSync();
    expect(calls).toEqual(["listSync", "kill 4000,4100", "destroy"]);
    expect(session.disposed).toBe(true);
  });

  it("falls back to the operating system's hang-up (the descriptor closing) when the synchronous listing fails, and kills nothing", () => {
    const { session, calls } = scripted([UNKNOWN]);
    session.endSync();
    expect(calls).toEqual(["listSync", "destroy"]);
  });
});

describe("real processes on a real pseudo-terminal (AC-012, AC-018)", () => {
  let harness: Harness;
  beforeAll(async () => {
    harness = await createHarness();
  });
  afterAll(async () => {
    await harness.dispose();
  });

  it("ends an idle shell: closed, nothing left on the terminal, nothing held", async () => {
    const term = harness.start();
    await term.ready();
    expect(await term.session.idle()).toBe("idle");
    await expect(term.session.end()).resolves.toBe("closed");
    expect(await harness.processes.list("ttys000-none")).toEqual({ kind: "unknown" });
    expect(term.session.leftovers()).toEqual({ timers: 0, listeners: 0, pty: false, emulator: false });
  });

  it("hangs up a foreground command, a stopped job and a background job, and ends the shell", async () => {
    const term = harness.start();
    await term.ready();
    const pidFile = harness.stateFile("jobs.txt");
    term.type(`sleep 300 & echo $! >> ${JSON.stringify(pidFile)}; sleep 301 & echo $! >> ${JSON.stringify(pidFile)}\n`);
    await waitUntil(() => (readIfExists(pidFile) ?? "").split("\n").filter(Boolean).length === 2, 10_000, "the two background jobs");
    const count = async (): Promise<number> => {
      const listing = await term.session.listProcesses();
      return listing.kind === "listed" ? listing.entries.length : 0;
    };
    term.type("sleep 302\n");
    await waitUntil(async () => (await count()) === 4, 5_000, "the foreground command");
    term.type("\x1a");
    await term.waitFor((process.platform === "darwin" ? /suspended/ : /Stopped/));
    term.type("sleep 303\n");
    await waitUntil(async () => (await count()) === 5, 5_000, "the second foreground command");
    const pids = (readIfExists(pidFile) ?? "").split("\n").filter(Boolean).map(Number);
    await expect(term.session.end()).resolves.toBe("closed");
    for (const pid of pids) expect(alive(pid), `pid ${String(pid)}`).toBe(false);
    expect(term.session.exit).toBeDefined();
  });

  it("force-kills a program that ignores the hang-up after the grace period, and reports closed only when it is gone", async () => {
    const state = harness.stateFile("ignore-hup.txt");
    const term = harness.start();
    await term.ready();
    term.type(`${harness.command("ignore-hup.mjs", state)}\n`);
    await waitUntil(() => (readIfExists(state) ?? "").startsWith("READY"), 10_000, "the fixture to start");
    const pid = Number((readIfExists(state) ?? "").split(" ")[1]?.trim());
    const startedAt = Date.now();
    await expect(term.session.end()).resolves.toBe("closed");
    const took = Date.now() - startedAt;
    expect(readFileSync(state, "utf8")).toContain("HUP");
    expect(took).toBeGreaterThanOrEqual(900);
    expect(took).toBeLessThan(4_000);
    expect(alive(pid)).toBe(false);
  });

  it("leaves a process that detached itself into a session of its own, as any terminal application does, and ends every other process", async () => {
    const pidFile = harness.stateFile("detached.pid");
    const term = harness.start();
    await term.ready();
    term.type(`${harness.command("detach.mjs", pidFile)}\n`);
    await waitUntil(() => (readIfExists(pidFile) ?? "").length > 0, 10_000, "the detached child");
    const detached = Number(readIfExists(pidFile));
    const shellPid = term.session.pid;
    await expect(term.session.end()).resolves.toBe("closed");
    expect(alive(shellPid)).toBe(false);
    expect(alive(detached)).toBe(true);
    process.kill(detached, "SIGKILL");
    await waitUntil(() => !alive(detached), 5_000, "the test's own cleanup of the detached process");
  });

  it("observes what the platform lists after a shell exits by itself with a background job (R-14): the outcome sets the wording of the guarantee", async () => {
    const pidFile = harness.stateFile("orphan.pid");
    const term = harness.start();
    await term.ready();
    term.type(`sleep 305 & echo $! > ${JSON.stringify(pidFile)}; disown; sleep 0.3; exit\n`);
    await waitUntil(() => term.session.state === "ended", 10_000, "the shell to exit");
    const orphan = Number(readIfExists(pidFile));
    const listing = await term.session.listProcesses();
    const stillListed = listing.kind === "listed" && listing.entries.some((item) => item.pid === orphan);
    await expect(term.session.end()).resolves.toBe("closed");
    if (stillListed) expect(alive(orphan), "listed after the shell exited, so it is ended").toBe(false);
    else {
      // Not listed by terminal once the session leader exited: it is disclosed as surviving, never claimed as cleaned up.
      expect(alive(orphan)).toBe(true);
      process.kill(orphan, "SIGKILL");
    }
    console.info(`R-14 observation: a background job after the shell exited by itself is ${stillListed ? "still listed by terminal and is ended" : "no longer listed by terminal and survives"}`);
  });
});
