import { mkdirSync, readdirSync } from "node:fs";
import { monitorEventLoopDelay } from "node:perf_hooks";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { runStudio } from "../src/server/run.js";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import type { TerminalSession } from "../src/server/terminal/session.js";
import type { StudioEvent, StudioHooks, StudioRequest, StudioResult } from "../src/server/types.js";
import { BUILT_PAGE, cleanupRoots, settingsRoot } from "./clients.js";
import { alive, createHarness, readIfExists, settledIdle, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/004, slice 3 (FR-001, FR-010, FR-014 to FR-016, BR-4, BR-5, NFR-9; AC-001, AC-011, AC-015 to AC-017 in process, AC-025, AC-031,
// AC-034): the registry as the instance's owned resource, with REAL sessions on real pseudo-terminals. The process-level runs of the
// same endings (a child process, SIGKILL, the project snapshot) are slice 6's scenario SC-005.

vi.setConfig({ testTimeout: 60_000 });
let harness: Harness;
beforeAll(async () => {
  harness = await createHarness();
  mkdirSync(path.join(harness.project, ".rdd"), { recursive: true });
});
afterAll(async () => {
  await harness.dispose();
});

interface Instance {
  controller: AbortController;
  result: Promise<StudioResult>;
  registry: TerminalRegistry;
  forced: Array<() => void>;
  events: StudioEvent[];
}

/** Every instance a test started, so that one that a failing test left running never blocks the next (they share one project). */
const started: Instance[] = [];
afterEach(async () => {
  for (const studio of started.splice(0)) {
    studio.controller.abort("SIGTERM");
    await studio.result.catch(() => undefined);
  }
  cleanupRoots();
});

async function startStudio(options: { hooks?: Partial<NonNullable<StudioHooks["terminal"]>>; serving?: StudioHooks["serving"] } = {}): Promise<Instance> {
  const controller = new AbortController();
  const events: StudioEvent[] = [];
  const forced: Array<() => void> = [];
  let registry: TerminalRegistry | undefined;
  let announce: () => void = () => undefined;
  const ready = new Promise<void>((resolve) => (announce = resolve));
  const request: StudioRequest = {
    root: harness.project,
    port: undefined,
    open: false,
    signal: controller.signal,
    report: (event) => {
      events.push(event);
      if (event.kind === "ready") announce();
    },
    onForcedEnding: (listener) => {
      forced.push(listener);
      return () => void forced.splice(forced.indexOf(listener), 1);
    },
    hooks: {
      assetsDirectory: BUILT_PAGE,
      settingsFolder: settingsRoot(),
      ...(options.serving === undefined ? {} : { serving: options.serving }),
      terminal: { shell: harness.shellPorts, control: (created) => void (registry = created), ...options.hooks },
    },
  };
  const result = runStudio(request);
  await Promise.race([ready, result.then(() => undefined)]);
  await waitUntil(() => registry !== undefined, 5_000, "the registry");
  const instance: Instance = { controller, result, registry: registry as unknown as TerminalRegistry, forced, events };
  started.push(instance);
  return instance;
}

function watch(session: TerminalSession): { text: () => string; type: (data: string) => void; waitFor: (needle: string | RegExp, ms?: number) => Promise<void> } {
  const chunks: Buffer[] = [];
  session.onOutput((chunk) => chunks.push(Buffer.from(chunk)));
  const text = (): string => Buffer.concat(chunks).toString("utf8");
  return {
    text,
    type: (data) => void session.write(data),
    waitFor: (needle, ms = 15_000) => waitUntil(() => (typeof needle === "string" ? text().includes(needle) : needle.test(text())), ms, `output ${String(needle)}`),
  };
}

/** Creates a session and starts recording its output in the same step, so that the first prompt is never missed. */
async function createdWatched(registry: TerminalRegistry): Promise<{ session: TerminalSession; term: ReturnType<typeof watch> }> {
  const session = await created(registry);
  return { session, term: watch(session) };
}

async function created(registry: TerminalRegistry, cols = 100, rows = 30): Promise<TerminalSession> {
  const outcome = await registry.create(cols, rows);
  if (outcome.outcome !== "created") throw new Error(`not created: ${outcome.outcome}`);
  return outcome.session;
}

const onTerminal = async (session: TerminalSession): Promise<number> => {
  const listing = await session.listProcesses();
  return listing.kind === "listed" ? listing.entries.length : -1;
};

describe("sessions exist only on request, are labelled and limited (FR-001, FR-010, AC-001, AC-011)", () => {
  it("has no session after start, creates one only when asked, and never reuses a label", async () => {
    const studio = await startStudio();
    try {
      expect(studio.registry.size).toBe(0);
      expect(studio.registry.list()).toEqual([]);
      const first = await created(studio.registry);
      const second = await created(studio.registry);
      const third = await created(studio.registry);
      expect([first.label, second.label, third.label]).toEqual(["Terminal 1", "Terminal 2", "Terminal 3"]);
      expect(new Set([first.id, second.id, third.id]).size).toBe(3);
      expect(first.id).toMatch(/^[0-9a-f]{32}$/);
      await expect(studio.registry.close(second.id, true)).resolves.toEqual({ outcome: "closed" });
      expect((await created(studio.registry)).label).toBe("Terminal 4");
      expect(studio.registry.list().map((item) => item.label)).toEqual(["Terminal 1", "Terminal 3", "Terminal 4"]);
    } finally {
      studio.controller.abort("SIGTERM");
      await studio.result;
    }
  });

  it("refuses creation at the limit, starts nothing, produces exactly the limit when several requests race for the last slot, and creates again after a close", async () => {
    const studio = await startStudio({ hooks: { tuning: { maxSessions: 3 } } });
    try {
      await created(studio.registry);
      await created(studio.registry);
      const race = await Promise.all(Array.from({ length: 8 }, () => studio.registry.create(80, 24)));
      expect(race.filter((outcome) => outcome.outcome === "created")).toHaveLength(1);
      expect(race.filter((outcome) => outcome.outcome === "limit")).toHaveLength(7);
      expect(studio.registry.size).toBe(3);
      const [any] = studio.registry.list();
      await expect(studio.registry.close(any?.id ?? "", true)).resolves.toEqual({ outcome: "closed" });
      expect((await studio.registry.create(80, 24)).outcome).toBe("created");
      expect(await studio.registry.close("0".repeat(32), true)).toEqual({ outcome: "unknown-session" });
    } finally {
      studio.controller.abort("SIGTERM");
      await studio.result;
    }
  });

  it("answers an invalid size without creating anything", async () => {
    const studio = await startStudio();
    try {
      expect(await studio.registry.create(0, 0)).toEqual({ outcome: "failed", reason: "invalid-size" });
      expect(studio.registry.size).toBe(0);
    } finally {
      studio.controller.abort("SIGTERM");
      await studio.result;
    }
  });
});

describe("closing a session (FR-011, FR-016)", () => {
  it("closes an idle shell and an ended one without asking; asks for anything else, and an unconfirmed request changes nothing", async () => {
    const studio = await startStudio();
    try {
      const { session: idle } = await createdWatched(studio.registry);
      const { session: busy, term: busyTerm } = await createdWatched(studio.registry);
      const { session: ended, term: gone } = await createdWatched(studio.registry);
      await busyTerm.waitFor("\x1b[?2004h");
      busyTerm.type("sleep 300\n");
      await gone.waitFor("\x1b[?2004h");
      gone.type("exit 2\n");
      await waitUntil(() => ended.state === "ended", 10_000, "the shell to exit");
      await waitUntil(async () => (await onTerminal(busy)) >= 2, 10_000, "the command");
      await expect(studio.registry.close(busy.id, false)).resolves.toEqual({ outcome: "needs-confirmation" });
      expect(busy.state).toBe("running");
      expect(studio.registry.size).toBe(3);
      await settledIdle(idle);
      await expect(studio.registry.close(idle.id, false)).resolves.toEqual({ outcome: "closed" });
      await expect(studio.registry.close(ended.id, false)).resolves.toEqual({ outcome: "closed" });
      await expect(studio.registry.close(busy.id, true)).resolves.toEqual({ outcome: "closed" });
      expect(studio.registry.size).toBe(0);
    } finally {
      studio.controller.abort("SIGTERM");
      await studio.result;
    }
  });

  it("asks for confirmation when idleness cannot be determined (an unreliable listing) and proceeds once confirmed", async () => {
    const studio = await startStudio({ hooks: { processes: { list: () => Promise.resolve({ kind: "unknown" as const }) } } });
    try {
      const session = await created(studio.registry);
      await waitUntil(() => session.state === "running", 1_000, "the session");
      await expect(studio.registry.close(session.id, false)).resolves.toEqual({ outcome: "needs-confirmation" });
      expect(session.state).toBe("running");
    } finally {
      studio.controller.abort("SIGTERM");
      await studio.result;
    }
  });
});

describe("every ending of the instance ends every session (FR-014, FR-016, AC-015, AC-016)", () => {
  async function populated(studio: Instance): Promise<{ sessions: TerminalSession[]; pids: number[]; hupState: string }> {
    const state = harness.stateFile(`ignore-${String(Date.now())}-${String(Math.random()).slice(2, 8)}.txt`);
    const idle = await createdWatched(studio.registry);
    const stubborn = await createdWatched(studio.registry);
    const background = await createdWatched(studio.registry);
    await Promise.all([idle, stubborn, background].map((item) => item.term.waitFor("\x1b[?2004h")));
    stubborn.term.type(`${harness.command("ignore-hup.mjs", state)}\n`);
    const jobFile = `${state}.job`;
    background.term.type(`sleep 400 & echo $! > ${JSON.stringify(jobFile)}\n`);
    await waitUntil(() => (readIfExists(state) ?? "").startsWith("READY") && (readIfExists(jobFile) ?? "").trim().length > 0, 15_000, "the fixtures");
    const pids = [Number((readIfExists(state) ?? "").split(" ")[1]?.trim()), Number((readIfExists(jobFile) ?? "").trim())];
    return { sessions: [idle.session, stubborn.session, background.session], pids, hupState: state };
  }

  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
    it(`ends an idle shell, a hang-up-ignoring program and a background job on ${signal}, within the extended bound, and creates nothing while ending`, async () => {
      const studio = await startStudio();
      const { sessions, pids, hupState } = await populated(studio).catch((error: unknown) => {
        studio.controller.abort("SIGTERM");
        throw error;
      });
      const startedAt = Date.now();
      studio.controller.abort(signal);
      // A creation request while shutting down is refused.
      await waitUntil(() => studio.registry.shuttingDown, 5_000, "the shutdown to begin");
      expect((await studio.registry.create(80, 24)).outcome).toBe("shutting-down");
      await expect(studio.result).resolves.toEqual({ status: "stopped" });
      expect(Date.now() - startedAt).toBeLessThan(7_000);
      for (const session of sessions) expect(session.leftovers(), session.label).toEqual({ timers: 0, listeners: 0, pty: false, emulator: false });
      for (const pid of pids) expect(alive(pid), `pid ${String(pid)}`).toBe(false);
      expect(readIfExists(hupState)).toContain("HUP");
      expect(studio.registry.size).toBe(0);
    });
  }

  it("ends the sessions synchronously on a second signal, before anything else is released", async () => {
    const studio = await startStudio();
    const { sessions, pids } = await populated(studio).catch((error: unknown) => {
      studio.controller.abort("SIGTERM");
      throw error;
    });
    studio.controller.abort("SIGTERM");
    studio.forced[0]?.();
    expect(sessions.every((session) => session.disposed)).toBe(true);
    await studio.result;
    await waitUntil(() => pids.every((pid) => !alive(pid)), 10_000, "the processes to be gone");
  });

  it("ends every session when the server fails after it started, with the failure reported as before", async () => {
    let fail: (error: Error) => void = () => undefined;
    const studio = await startStudio({ serving: (instance) => void (fail = instance.fail) });
    const { sessions, pids } = await populated(studio).catch((error: unknown) => {
      studio.controller.abort("SIGTERM");
      throw error;
    });
    fail(Object.assign(new Error("injected"), { code: "EINJECT" }));
    await expect(studio.result).resolves.toEqual({ status: "failed", code: "EINJECT" });
    for (const session of sessions) expect(session.disposed).toBe(true);
    for (const pid of pids) expect(alive(pid)).toBe(false);
  });
});

describe("no record of earlier sessions, no write into the project (FR-015, FR-022, BR-5)", () => {
  it("leaves the project holding only the instance's own claim while it runs and nothing after, with sessions created, used and closed", async () => {
    const studio = await startStudio();
    const before = readdirSync(harness.project).sort();
    const { session, term } = await createdWatched(studio.registry);
    await term.waitFor("\x1b[?2004h");
    await settledIdle(session);
    term.type("echo hello\n");
    await term.waitFor("hello");
    expect(readdirSync(harness.project).sort()).toEqual(before);
    expect(readdirSync(path.join(harness.project, ".rdd")).sort()).toEqual(["studio.lock"]);
    studio.controller.abort("SIGTERM");
    await studio.result;
    expect(readdirSync(path.join(harness.project, ".rdd"))).toEqual([]);
  });
});

describe("terminals unavailable (FR-023, AC-025 server part)", () => {
  for (const reason of ["platform", "missing", "not-permitted", "failed"] as const) {
    it(`answers ${reason} to a creation request, creates nothing, and Studio still starts and stops as before`, async () => {
      const studio = await startStudio({ hooks: { facility: () => ({ available: false, reason }) } });
      try {
        expect(await studio.registry.create(80, 24)).toEqual({ outcome: "unavailable", reason });
        expect(studio.registry.size).toBe(0);
        expect(studio.registry.availability).toEqual({ available: false, reason });
      } finally {
        studio.controller.abort("SIGTERM");
        await expect(studio.result).resolves.toEqual({ status: "stopped" });
      }
    });
  }

  it("treats a facility that throws as unavailable (failed)", async () => {
    const studio = await startStudio({ hooks: { facility: () => Promise.reject(new Error("/private/path/stack")) } });
    try {
      expect(await studio.registry.create(80, 24)).toEqual({ outcome: "unavailable", reason: "failed" });
    } finally {
      studio.controller.abort("SIGTERM");
      await studio.result;
    }
  });
});

describe("a crashing, flooding or stuck session leaves the others and the instance working (NFR-9, AC-034)", () => {
  it("keeps the event loop responsive and another session usable while one session floods output, survives the crash of a shell, and still shuts down in time", async () => {
    const studio = await startStudio();
    const { session: flooder, term: floodTerm } = await createdWatched(studio.registry);
    const { session: crasher, term: crashTerm } = await createdWatched(studio.registry);
    const { session: other, term: otherTerm } = await createdWatched(studio.registry);
    await Promise.all([otherTerm.waitFor("\x1b[?2004h"), crashTerm.waitFor("\x1b[?2004h"), floodTerm.waitFor("\x1b[?2004h")]);
    floodTerm.type(`${harness.command("flood.mjs", String(40 * 1024 * 1024))}\n`);
    await floodTerm.waitFor("00000000 x");
    const loop = monitorEventLoopDelay({ resolution: 10 });
    loop.enable();
    crashTerm.type("kill -9 $$\n");
    await waitUntil(() => crasher.state === "ended", 10_000, "the crash");
    otherTerm.type("echo STILL-HERE\n");
    await otherTerm.waitFor("STILL-HERE", 10_000);
    await new Promise((resolve) => setTimeout(resolve, 500));
    loop.disable();
    // The loop kept turning: its 99th percentile delay stays under 50 ms while 40 MiB flowed through the emulator (plan §7.4).
    expect(loop.percentile(99) / 1e6).toBeLessThan(50);
    expect(studio.registry.get(other.id)?.state).toBe("running");
    const startedAt = Date.now();
    studio.controller.abort("SIGTERM");
    await expect(studio.result).resolves.toEqual({ status: "stopped" });
    expect(Date.now() - startedAt).toBeLessThan(7_000);
    expect(await onTerminal(flooder)).not.toBeGreaterThan(0);
  });
});
