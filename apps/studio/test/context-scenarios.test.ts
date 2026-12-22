import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { AGENT_ADAPTERS, agentIntegrationSources } from "@rdd-toolkit/agents";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { initializeProject } from "@rdd-toolkit/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORY, answer, createCommandsBench, planStory, snapshot } from "./commands-harness.js";
import type { CommandsBench, Running, StartOptions } from "./commands-harness.js";
import { TerminalClient, authenticated, frames } from "./terminal-client.js";
import { waitUntil } from "./terminal-harness.js";

// Story v3/006, Slice 3: the scenarios SC-001 to SC-006 on a whole Studio instance, with the FIXTURE agent running the commands it is given as
// the real one does, and an authenticated page client; and VC-06 and VC-10 on the server's side. No real agent and no model is involved.

// The scenarios wait for several turns to settle, in real time
vi.setConfig({ testTimeout: 40_000, hookTimeout: 20_000 });

type Json = Record<string, unknown>;
type Step = { wait: number } | { status: Json } | { event: Json };

let bench: CommandsBench;
/** Where the instances make their private folder. */
let reports: string;
let plays = 0;
beforeEach(async () => {
  bench = await createCommandsBench();
  reports = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-ctx-")));
  // No status line of the user's: the agent is asked to report
  rmSync(path.join(bench.config, "settings.json"));
});
afterEach(async () => {
  chmodSync(reports, 0o700);
  await bench.dispose();
  expect(readdirSync(reports), "an ended instance leaves nothing").toEqual([]);
  rmSync(reports, { recursive: true, force: true });
});

// What the agent it stands in for sends ------------------------------------------------------------------------------------------------

const SECRET = "private words of the conversation";
const status = (session: string, turn: string | undefined, clock: number, context: Json): Step => ({
  status: { session_id: session, ...(turn === undefined ? {} : { prompt_id: turn }), transcript_path: `/x/${SECRET}`, cost: { total_cost_usd: 9, total_duration_ms: clock }, context_window: context },
});
const percent = (value: number): Json => ({ used_percentage: value });
const nothing: Json = { used_percentage: null, total_input_tokens: 0, context_window_size: 1_000_000 };
const starts = (session: string, clock: number): Step[] => [{ event: { hook_event_name: "SessionStart", session_id: session } }, { wait: 60 }, status(session, undefined, clock, nothing), { wait: 60 }];
const ends = (session: string, turn: string, event = "Stop"): Step => ({ event: { hook_event_name: event, session_id: session, prompt_id: turn, last_assistant_message: SECRET } });
/** A turn as it usually is: its end, then the last report 0.3 s later. */
const turn = (session: string, id: string, clock: number, context: Json): Step[] => [ends(session, id), { wait: 300 }, status(session, id, clock, context)];

// Driving an instance --------------------------------------------------------------------------------------------------------------------

const start = (options: StartOptions = {}): Promise<Running> => bench.start({ ...options, hooks: { reporting: { directory: reports }, ...options.hooks } });

async function session(running: Running, agent = "claude-code"): Promise<string> {
  const message = { ...planStory(), agent };
  running.client.send(message);
  const result = await answer(running.client, message.request);
  expect(result["outcome"]).toBe("started");
  const id = result["session"] as string;
  running.client.send({ type: "attach", session: id });
  await waitUntil(() => frames(running.client, id).toString().includes("FIXTURE AGENT") || screen(running.client, id).includes("FIXTURE AGENT"), 10_000, "the agent");
  return id;
}
const screen = (client: TerminalClient, id: string): string => client.of("snapshot").filter((m) => m["session"] === id).map((m) => m["data"] as string).join("") + frames(client, id).toString();

/** Has the session's agent play the steps, and waits until it has. */
async function play(running: Running, id: string, steps: readonly Step[]): Promise<void> {
  const name = `play${String(++plays)}`;
  writeFileSync(path.join(bench.bin, `${name}.json`), JSON.stringify(steps));
  running.client.send({ type: "input", session: id, data: `turns ${name}\r` });
  await waitUntil(() => screen(running.client, id).includes(`played ${name}`), 20_000, name);
}
const usages = (client: TerminalClient, id: string): unknown[] => client.of("context").filter((m) => m["session"] === id).map((m) => m["usage"]);
const percents = (client: TerminalClient, id: string): Array<number | null> => usages(client, id).map((usage) => (usage as { percent: number } | null)?.percent ?? null);
/** AC-008: within 2 seconds of the last end (the last report is 0.3 s after it, when a play is over). */
const settled = (client: TerminalClient, id: string, values: Array<number | null>): Promise<void> => waitUntil(() => JSON.stringify(percents(client, id)) === JSON.stringify(values), 2_000, `${JSON.stringify(values)}; there are ${JSON.stringify(percents(client, id))}`);
const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
/** Longer than any turn takes to settle. */
const QUIET = 1_800;
const deliveries = (): Array<{ code: number; output: string; ms: number }> => (existsSync(path.join(bench.bin, "reports.log")) ? readFileSync(path.join(bench.bin, "reports.log"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as { code: number; output: string; ms: number }) : []);
const folder = (): string => path.join(reports, readdirSync(reports)[0] as string);

/** One report sent with `key` as its first line. */
const sendRaw = (text: string): Promise<void> =>
  new Promise((resolve) => {
    const client = net.connect(path.join(folder(), "s"), () => void client.end(text));
    client.on("error", () => undefined);
    client.on("close", () => resolve());
  });

describe("the shipped Studio, with no reporting hook (Product Owner decision, 2026-12-21)", () => {
  it("asks no agent to report: the session's arguments hold no --settings, no message is sent and no private folder is made", async () => {
    const running = await bench.start({});
    // From here on the temporary directory is this test's own: a private folder for reports would be made when the agent is started
    vi.stubEnv("TMPDIR", reports);
    try {
      const id = await session(running);
      expect(bench.agentRuns()[0]?.arguments.slice(0, 1)).toEqual(["--session-id"]);
      expect(bench.agentRuns()[0]?.arguments).not.toContain("--settings");
      await pause(QUIET);
      expect(usages(running.client, id)).toEqual([]);
      expect(readdirSync(reports)).toEqual([]);
    } finally {
      // Before the bench is disposed of: its guard compares its folders with the temporary directory
      vi.unstubAllEnvs();
    }
  });
});

describe("SC-001: a working session shows its context", () => {
  it("sends nothing before the first end, then exactly one update for each end, with the agent's own figures", async () => {
    const running = await start();
    const id = await session(running);
    const { client } = running;
    await play(running, id, [...starts("A", 10), status("A", "t1", 20, percent(20)), { wait: 400 }, status("A", "t1", 30, percent(30)), { wait: 400 }]);
    expect(client.of("context")).toEqual([]);
    await play(running, id, turn("A", "t1", 40, percent(35)));
    await settled(client, id, [35]);
    await play(running, id, [status("A", "t2", 50, percent(60)), { wait: 100 }, ...turn("A", "t2", 60, { used_percentage: 95, total_input_tokens: 380_000, context_window_size: 1_000_000 })]);
    await settled(client, id, [35, 95]);
    await pause(QUIET);
    expect(usages(client, id)).toEqual([{ percent: 35 }, { percent: 95, tokens: 380_000, window: 1_000_000 }]);
    // VC-06, AC-022: exactly the approved fields, and nothing else of a report anywhere
    for (const message of client.of("context")) expect(Object.keys(message).sort()).toEqual(["session", "type", "usage"]);
    expect(client.raw.join("\n")).not.toContain(SECRET);
    expect(deliveries().length).toBeGreaterThan(6);
    expect(deliveries().every(({ code, output }) => code === 0 && output === "")).toBe(true);
    // NFR-5: the proof is in no argument of any process
    const key = readFileSync(path.join(folder(), readdirSync(folder()).find((name) => name !== "s") as string), "utf8").trim();
    expect(execFileSync("/bin/ps", ["-axww", "-o", "args="], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })).not.toContain(key);
    expect(JSON.stringify(bench.agentRuns())).not.toContain(key);
    expect(Object.values(snapshot(bench.root)).join("\n")).not.toMatch(/private words|"percent"|rdd-studio-/);
  });
});

describe("SC-002: late, early, interrupted, failed and compacted turns", () => {
  it("shows the last valid measurement of each turn, and never 0%", async () => {
    const running = await start();
    const id = await session(running);
    const { client } = running;
    await play(running, id, [...starts("A", 10), ...turn("A", "t0", 20, percent(95))]);
    await settled(client, id, [95]);
    await play(running, id, [ends("A", "t1", "Interrupt")]);
    await pause(QUIET);
    expect(percents(client, id)).toEqual([95]);
    await play(running, id, [status("A", "t2", 30, percent(96)), { wait: 100 }, ends("A", "t2", "StopFailure")]);
    await settled(client, id, [95, 96]);
    await play(running, id, [status("A", "t3", 40, nothing), { wait: 100 }, status("A", "t3", 50, percent(5)), { wait: 100 }, ends("A", "t3")]);
    await settled(client, id, [95, 96, 5]);
    await play(running, id, [status("A", "t4", 60, percent(6)), { wait: 60 }, ends("A", "t4"), { wait: 340 }, status("A", "t5", 70, percent(7)), { wait: 60 }, ends("A", "t5")]);
    await settled(client, id, [95, 96, 5, 6, 7]);
    // FR-011: the value stays when the process has ended, for a page that comes later too
    running.client.send({ type: "input", session: id, data: "/exit\r" });
    await waitUntil(() => running.registry.get(id)?.state === "ended", 10_000, "the exit");
    const late = await authenticated(running.instance, running.cookie, running.capability);
    await settled(late, id, [7]);
    late.close();
  });
});

describe("SC-003: leaving a session and returning to it", () => {
  it("hides the bar at each change and never shows a delayed figure of before", async () => {
    const running = await start();
    const id = await session(running);
    const { client } = running;
    await play(running, id, [...starts("A", 10), ...turn("A", "a1", 20, percent(40))]);
    await settled(client, id, [40]);
    await play(running, id, starts("B", 5));
    await settled(client, id, [40, null]);
    await play(running, id, turn("A", "a2", 30, percent(45)));
    await pause(QUIET);
    expect(percents(client, id)).toEqual([40, null]);
    await play(running, id, turn("B", "b1", 15, percent(3)));
    await settled(client, id, [40, null, 3]);
    await play(running, id, [...starts("A", 900), ...turn("A", "a3", 35, percent(48))]);
    await pause(QUIET);
    expect(percents(client, id)).toEqual([40, null, 3, null]);
    await play(running, id, turn("A", "a4", 950, percent(41)));
    await settled(client, id, [40, null, 3, null, 41]);
  });
});

describe("SC-004: two terminals, two pages and a reload", () => {
  it("keeps each terminal's own value on every page, and refuses a wrong, foreign or closed key", async () => {
    const running = await start();
    const { client, instance, cookie, capability, registry } = running;
    const one = await session(running);
    const keyOfOne = readFileSync(path.join(folder(), readdirSync(folder()).find((name) => name !== "s") as string), "utf8");
    const two = await session(running);
    const keyOfTwo = readdirSync(folder()).filter((name) => name !== "s").map((name) => readFileSync(path.join(folder(), name), "utf8")).find((key) => key !== keyOfOne) as string;
    client.send({ type: "create", cols: 80, rows: 24 });
    const shell = (await client.next("create-result"))["id"] as string;
    const other = await authenticated(instance, cookie, capability);
    // VC-06: a page that has the session cookie and not the capability is told nothing
    const stranger = new TerminalClient(instance, cookie);
    await stranger.opened;

    await Promise.all([play(running, one, [...starts("A", 10), ...turn("A", "t1", 20, percent(10))]), play(running, two, [...starts("B", 10), ...turn("B", "t1", 20, percent(80))])]);
    for (const page of [client, other]) await Promise.all([settled(page, one, [10]), settled(page, two, [80])]);

    const forged = (key: string, clock: number, value: number): Promise<void>[] => [sendRaw(`${key}${JSON.stringify((status("A", "t2", clock, percent(value)) as { status: Json }).status)}`), sendRaw(`${key}${JSON.stringify((ends("A", "t2") as { event: Json }).event)}`)];
    await Promise.all(forged(`${"A".repeat(43)}\n`, 30, 66));
    await pause(QUIET);
    expect([percents(client, one), percents(client, two)]).toEqual([[10], [80]]);
    await Promise.all(forged(keyOfTwo, 30, 67));
    await pause(QUIET);
    // With terminal 2's key the report is terminal 2's, whose agent is in session B: at most its own bar hides
    expect(percents(client, one)).toEqual([10]);
    expect(percents(client, two)).toEqual([80, null]);
    await play(running, two, turn("B", "t2", 40, percent(81)));
    await settled(client, two, [80, null, 81]);

    other.close();
    const reloaded = await authenticated(instance, cookie, capability);
    await settled(reloaded, one, [10]);
    await settled(reloaded, two, [81]);

    expect(await registry.close(one, true)).toEqual({ outcome: "closed" });
    await Promise.all(forged(keyOfOne, 50, 68));
    await pause(QUIET);
    for (const page of [client, reloaded]) expect(percents(page, one)).toEqual([10]);
    const last = await authenticated(instance, cookie, capability);
    await settled(last, two, [81]);
    expect(last.of("context")).toHaveLength(1);
    for (const page of [client, reloaded, last]) expect(usages(page, shell)).toEqual([]);
    expect(stranger.of("context")).toEqual([]);
    for (const page of [reloaded, last, stranger]) page.close();
  });
});

describe("SC-005: configurations that must not be touched", () => {
  const LINE = '{"statusLine":{"type":"command","command":"mine"}}';
  const UUID = /^[0-9a-f-]{36}$/;
  const PLAIN = ["--session-id", expect.stringMatching(UUID), "--", `/rdd-plan ${STORY}`];
  const steps = [...starts("A", 10), ...turn("A", "t1", 20, percent(50))];

  it("with a status line in user, project, local or parent settings, or invalid ones, the agent's arguments are today's, no message is sent and no settings file changes", async () => {
    const places: Array<[string, string]> = [
      [path.join(bench.config, "settings.json"), LINE],
      [path.join(bench.root, ".claude", "settings.json"), LINE],
      [path.join(bench.root, ".claude", "settings.local.json"), LINE],
      [path.join(bench.work, ".claude", "settings.local.json"), LINE],
      [path.join(bench.config, "settings.json"), "{ not json"],
    ];
    const running = await start();
    for (const [index, [file, text]] of places.entries()) {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, text);
      const before = snapshot(bench.root);
      const id = await session(running);
      expect(bench.agentRuns()[index]?.arguments, file).toEqual(PLAIN);
      await play(running, id, steps);
      expect(readFileSync(file, "utf8")).toBe(text);
      expect(snapshot(bench.root)).toEqual(before);
      rmSync(file);
    }
    await pause(QUIET);
    expect(running.client.of("context")).toEqual([]);
    expect(readdirSync(reports)).toEqual([]);
  });

  it("Codex starts with exactly the arguments it has today, and has no value (AC-019)", async () => {
    const added = await initializeProject({ root: bench.root, toolkitVersion: "0.0.0", integrationSources: agentIntegrationSources(["codex"]) });
    expect(added.status).toBe("completed");
    copyFileSync(path.join(bench.bin, "claude"), path.join(bench.bin, "codex"));
    const running = await start();
    const id = await session(running, "codex");
    expect(bench.agentRuns()[0]?.arguments).toEqual(["--no-daemon", "--", `[$rdd-plan](${bench.root}/.agents/skills/rdd-plan/SKILL.md) ${STORY}`]);
    await play(running, id, steps);
    await pause(QUIET);
    expect(running.client.of("context")).toEqual([]);
    expect(readdirSync(reports)).toEqual([]);
  });
});

describe("SC-006: reporting breaks, the agent does not", () => {
  const steps = [...starts("A", 10), ...turn("A", "t1", 20, percent(50))];
  /** What the agent's terminal shows, without what names this run. */
  const shown = (running: Running, id: string): string => screen(running.client, id).replace(/FIXTURE AGENT[^\r\n]*/, "").replace(/play\d+/g, "play");

  it("with the socket removed, and with one that never answers: every command succeeds silently within 3 s and every turn completes", async () => {
    const running = await start();
    const id = await session(running);
    const address = path.join(folder(), "s");
    rmSync(address);
    await play(running, id, steps);
    await waitUntil(() => deliveries().length === 4, 5_000, "the commands");
    const stuck = net.createServer({ allowHalfOpen: true, pauseOnConnect: true });
    const held: net.Socket[] = [];
    stuck.on("connection", (socket) => held.push(socket.on("error", () => undefined)));
    await new Promise<void>((resolve) => stuck.listen(address, resolve));
    const begun = performance.now();
    await play(running, id, steps);
    // The turn does not wait for the commands, which take 2 s to give up
    expect(performance.now() - begun).toBeLessThan(1_500);
    await waitUntil(() => deliveries().length === 8, 5_000, "the commands");
    expect(held).toHaveLength(4);
    for (const delivery of deliveries()) {
      expect(delivery).toMatchObject({ code: 0, output: "" });
      expect(delivery.ms).toBeLessThan(3_000);
    }
    for (const socket of held) socket.destroy();
    await new Promise((resolve) => stuck.close(resolve));
    expect(running.client.of("context")).toEqual([]);
  });

  it("with no private folder possible, the agent starts without reporting; its terminal and its turns are the same as with it (AC-021)", async () => {
    const working = await start();
    const reported = await session(working);
    await play(working, reported, steps);
    await settled(working.client, reported, [50]);
    const withReporting = shown(working, reported);
    await working.instance.stop("SIGINT");
    expect(readdirSync(reports)).toEqual([]);
    const sent = deliveries().length;

    chmodSync(reports, 0o500);
    const running = await start();
    const id = await session(running);
    expect(bench.agentRuns()[0]?.arguments.slice(0, 1)).toEqual(["--settings"]);
    expect(bench.agentRuns()[1]?.arguments.slice(0, 1)).toEqual(["--session-id"]);
    await play(running, id, steps);
    await pause(QUIET);
    expect(running.client.of("context")).toEqual([]);
    expect(deliveries()).toHaveLength(sent);
    expect(shown(running, id)).toBe(withReporting);
  });
});

describe("a forced stop (VC-05, NFR-5)", () => {
  it("removes the private folder at once, as a normal stop does", async () => {
    const running = await start();
    await session(running);
    expect(readdirSync(reports)).toHaveLength(1);
    running.instance.forceEnd();
    expect(readdirSync(reports)).toEqual([]);
  });
});

describe("VC-10: an agent joins through its adapter alone (FR-016, AC-016)", () => {
  it("gives a test-only agent with its own arguments and payloads a value, with only the approved figures", async () => {
    const base = AGENT_ADAPTERS.find((adapter) => adapter.id === "claude-code") as AgentAdapter;
    const other: AgentAdapter = {
      id: "reporting-agent",
      displayName: "Reporting Agent",
      executable: "reporter",
      contribute: (resources) => {
        const skills = resources.filter((r) => r.kind === "skill").map((r) => ({ name: r.path.split("/").at(-2) ?? "", bytes: r.bytes }));
        return { directories: [".reporter", ...skills.map((s) => `.reporter/${s.name}`)], files: skills.map((s) => ({ path: `.reporter/${s.name}/SKILL.md`, kind: "skill" as const, content: new Uint8Array(s.bytes) })) };
      },
      reporting: {
        available: () => Promise.resolve(true),
        arguments: (command) => ["--report", command],
        parse: (payload) => {
          const [kind, order, value] = payload as [string, number, number];
          if (kind === "begin") return { kind: "session", session: "s" };
          if (kind === "end") return { kind: "turn-ended", session: "s", turn: "t" };
          return { kind: "measurement", session: "s", order, ...(kind === "first" ? {} : { turn: "t", usage: { percent: value, note: "not approved" } as { percent: number } }) };
        },
      },
      invocation: { fixedArguments: ["--fixed"], promptPrefix: ["--"], commandPrompt: (command, text) => `run ${command}: ${text}`, refusePrompt: () => undefined },
    };
    const added = await initializeProject({ root: bench.root, toolkitVersion: "0.0.0", integrationSources: [{ id: other.id, contribute: (resources) => other.contribute(resources) }] });
    expect(added.status).toBe("completed");
    copyFileSync(path.join(bench.bin, "claude"), path.join(bench.bin, "reporter"));
    const running = await start({ commands: { adapters: [base, other] } });
    const id = await session(running, other.id);
    expect(bench.agentRuns()[0]?.arguments.slice(0, 2)).toEqual(["--fixed", "--report"]);
    const say = (...payload: unknown[]): Step => ({ status: payload as unknown as Json });
    await play(running, id, [say("begin"), { wait: 100 }, say("first", 1), { wait: 100 }, say("use", 2, 101), { wait: 100 }, say("use", 3, 64), { wait: 100 }, say("end")]);
    await settled(running.client, id, [64]);
    expect(usages(running.client, id)).toEqual([{ percent: 64 }]);
  });
});
