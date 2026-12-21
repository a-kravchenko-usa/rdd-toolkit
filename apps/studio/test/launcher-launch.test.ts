import { execFileSync, spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { WebSocket } from "ws";
import { LOG_BYTES, macDialogArguments, showFailure } from "../src/launch/dialog.js";
import type { HostHandle, HostReport } from "../src/launch/host.js";
import { parseReport } from "../src/launch/host.js";
import { READY_MS, ask, launch } from "../src/launch/main.js";
import type { LaunchPorts } from "../src/launch/main.js";
import { channelAddress, channelFolder } from "../src/server/launcher/reentry.js";
import { cleanupRoots, header, send, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { startHolder } from "./holder.js";
import { ENTRY, hostsOf, launcherPlaces } from "./launcher-helpers.js";
import type { LauncherPlaces } from "./launcher-helpers.js";
import { LOCK_FILE } from "./project.js";
import { TerminalClient } from "./terminal-client.js";
import { waitUntil } from "./terminal-harness.js";

// Story v2.2/005, slice 3 (PD-1, PD-2, PD-11, PD-12; FR-014 to FR-016, FR-019, FR-020, FR-023, FR-024; AC-012 to AC-018, AC-021 to AC-024; SC-002 and SC-005 steps 2 and 3 on the server's
// side): a launch, with stand-ins for everything that is not the launch itself, and then as a real process that starts a real headless Studio.

vi.setConfig({ testTimeout: 90_000 });
const uid = process.getuid?.() ?? -1;

let places: LauncherPlaces;
beforeAll(async () => {
  places = await launcherPlaces();
});
afterAll(() => places.dispose());
beforeEach(() => {
  for (const file of [places.opened, places.shown]) rmSync(file, { force: true });
  rmSync(places.records, { recursive: true, force: true });
  mkdirSync(places.records);
});

interface Fake {
  readonly ports: LaunchPorts;
  readonly said: string[];
  readonly opened: string[];
  readonly started: Array<{ node: string; entry: string; root: string; environment: NodeJS.ProcessEnv }>;
  readonly ended: () => number;
  readonly passed: () => number;
}

/** A launch whose clock only its own pauses move, and whose host is a stand-in that says what the test says. */
function fake(options: { report?: () => HostReport | undefined; open?: boolean; step?: number; overrides?: Partial<LaunchPorts> } = {}): Fake {
  const said: string[] = [];
  const opened: string[] = [];
  const started: Fake["started"] = [];
  let ended = 0;
  let at = 0;
  const handle: HostHandle = { report: () => options.report?.(), ended: () => options.report?.()?.s === "failed", end: () => void ended++, release: () => undefined };
  return {
    said,
    opened,
    started,
    ended: () => ended,
    passed: () => at,
    ports: {
      platform: process.platform,
      environment: { PATH: "/desktop/bin", HOME: "/h", DISPLAY: ":0" },
      uid,
      records: places.records,
      temporary: places.temporary,
      node: "/the/node",
      entry: "/the/entry.js",
      start: (node, entry, root, environment) => (started.push({ node, entry, root, environment }), handle),
      open: async (address) => (opened.push(address), options.open ?? true),
      show: async (text) => void said.push(text),
      now: () => at,
      sleep: async (ms) => void (at += options.step ?? ms),
      ...options.overrides,
    },
  };
}

describe("what a launch refuses, saying why, and starting nothing (FR-014, FR-020, FR-024)", () => {
  it("a record that is missing, unreadable or of another format, or under another project's key", async () => {
    for (const [prepare, words] of [
      [() => "0".repeat(32), "gone or cannot be read"],
      [() => places.record({ id: "no" }), "gone or cannot be read"],
      [() => places.record({ format: 2 }), "another version of RDD Toolkit, or for another Node.js"],
      [() => places.record({ root: "/elsewhere" }), "gone or cannot be read"],
    ] as const) {
      const test = fake();
      expect(await launch(prepare(), test.ports)).toBe(1);
      expect(test.said).toEqual([expect.stringContaining(words)]);
      expect([test.started, test.opened]).toEqual([[], []]);
    }
  });

  it("a Homebrew Node.js that is now another major version or installation: outdated, and no Studio is started (PD-17)", async () => {
    const key = places.record({ node: "/opt/homebrew/opt/node/bin/node", nodeMajor: 24 });
    const switched = fake({ overrides: { realPath: () => "/opt/homebrew/Cellar/node/26.0.0/bin/node" } });
    expect(await launch(key, switched.ports)).toBe(1);
    expect(switched.said).toEqual([expect.stringContaining("another version of RDD Toolkit, or for another Node.js")]);
    expect(switched.started).toEqual([]);
    const upgraded = fake({ report: () => ({ s: "failed", class: "no-port" }), overrides: { realPath: () => "/opt/homebrew/Cellar/node/24.30.0/bin/node" } });
    await launch(key, upgraded.ports);
    expect(upgraded.started).toHaveLength(1);
  });

  it("a project that was moved, one that is not initialized any more, and on Linux a session with no display", async () => {
    const moved = places.record({}, path.join(places.base, "gone project"));
    const gone = fake();
    expect(await launch(moved, gone.ports)).toBe(1);
    expect(gone.said).toEqual([expect.stringMatching(/“gone project” is not where this launcher expects it: the folder was moved, renamed or deleted/)]);
    expect(gone.said[0]).not.toContain(places.base);

    const bare = path.join(places.base, "bare");
    mkdirSync(bare, { recursive: true });
    const empty = fake();
    expect(await launch(places.record({}, bare), empty.ports)).toBe(1);
    expect(empty.said).toEqual([expect.stringContaining("is not an RDD project any more")]);
    expect(empty.started).toEqual([]);

    const blind = fake({ overrides: { platform: "linux", environment: {} } });
    expect(await launch(places.record(), blind.ports)).toBe(1);
    expect(blind.said).toEqual([expect.stringContaining("no graphical session")]);
    expect(blind.started).toEqual([]);
  });
});

describe("starting Studio when none answers (FR-016, FR-019)", () => {
  it("starts one with the record's search path in place of the desktop's and nothing else added, and says why when it fails", async () => {
    const test = fake({ report: () => ({ s: "failed", class: "port-unavailable" }) });
    expect(await launch(places.record({ path: "/recorded/bin:/usr/bin" }), test.ports)).toBe(1);
    expect(test.started[0]).toEqual({ node: "/the/node", entry: "/the/entry.js", root: places.root, environment: { PATH: "/recorded/bin:/usr/bin", HOME: "/h", DISPLAY: ":0" } });
    expect(test.said).toEqual([expect.stringContaining("could not start for “my project” (port-unavailable)")]);
  });

  it("gives up after the bound, ending the host it started, and says Studio did not become ready", async () => {
    const test = fake();
    expect(await launch(places.record(), test.ports)).toBe(1);
    expect(test.passed()).toBeGreaterThanOrEqual(READY_MS);
    expect(test.said).toEqual([expect.stringContaining("did not become ready")]);
    expect(test.ended()).toBe(1);
  });

  it("ends a host that serves but offers no way in", async () => {
    const test = fake({ report: () => ({ s: "ready" }) });
    expect(await launch(places.record(), test.ports)).toBe(1);
    expect(test.said).toEqual([expect.stringContaining("cannot be entered from here (no channel)")]);
    expect(test.ended()).toBe(1);
  });

  it("reports the holder that keeps the project and never answers, with its process identifier", async () => {
    const test = fake({ report: () => ({ s: "failed", class: "already-running", pid: 4242 }) });
    expect(await launch(places.record(), test.ports)).toBe(1);
    expect(test.said).toEqual([expect.stringContaining("does not answer (process 4242)")]);
    // a new attempt every two seconds, so that a Studio that was just stopping is followed by a fresh one
    expect(test.started.length).toBeGreaterThan(1);
    expect(test.started.length).toBeLessThanOrEqual(Math.ceil(READY_MS / 2_000) + 1);
  });

  it("reads the host's one line strictly", () => {
    expect(parseReport('{"s":"ready"}')).toEqual({ s: "ready" });
    expect(parseReport('{"s":"failed","class":"already-running","pid":7}')).toEqual({ s: "failed", class: "already-running", pid: 7 });
    for (const line of ["x", "null", '{"s":"other"}', '{"s":"failed","class":"Not A Class"}', '{"s":"failed"}']) expect(parseReport(line), line).toBeUndefined();
  });
});

describe("who is believed on the channel (PD-3)", () => {
  const folder = (): string => channelFolder(places.temporary, uid);
  let server: net.Server | undefined;
  const held = new Set<net.Socket>();
  afterEach(async () => {
    for (const socket of held) socket.destroy();
    held.clear();
    await new Promise<void>((resolve) => (server === undefined ? resolve() : server.close(() => resolve())));
    server = undefined;
    rmSync(folder(), { recursive: true, force: true });
  });
  const answering = async (reply: string | undefined, folderMode = 0o700): Promise<() => number> => {
    let connections = 0;
    mkdirSync(folder(), { recursive: true });
    chmodSync(folder(), folderMode);
    server = net.createServer((socket) => {
      connections++;
      held.add(socket);
      socket.on("error", () => undefined);
      if (reply !== undefined) socket.once("data", () => socket.end(`${reply}\n`));
    });
    await new Promise<void>((resolve) => server?.listen(channelAddress(folder(), places.root), resolve));
    return () => connections;
  };

  it("is nobody in a folder that others can reach: nothing is even asked", async () => {
    const connections = await answering(JSON.stringify({ v: 1, ok: true, address: `http://127.0.0.1:1/launch?key=${"a".repeat(43)}`, instance: "x" }), 0o755);
    expect(await ask(places.temporary, uid, places.root, 500)).toEqual({ kind: "none" });
    expect(connections()).toBe(0);
  });

  it("opens only a launch address of this computer", async () => {
    await answering(JSON.stringify({ v: 1, ok: true, address: `http://example.com/launch?key=${"a".repeat(43)}`, instance: "x" }));
    expect(await ask(places.temporary, uid, places.root, 500)).toEqual({ kind: "none" });
  });

  it("is silent when a holder never answers: the launch waits its bound and names the process", async () => {
    await answering(undefined);
    expect(await ask(places.temporary, uid, places.root, 200)).toEqual({ kind: "silent" });
    const test = fake({ step: 5_000 });
    expect(await launch(places.record(), test.ports)).toBe(1);
    expect(test.said).toEqual([expect.stringContaining("does not answer (its process identifier cannot be read)")]);
    expect(test.started).toEqual([]);
  });
});

describe("a Studio that is already running (FR-015)", () => {
  let instance: TestInstance;
  beforeEach(async () => {
    places.record();
    instance = await startInstance({ root: places.root, hooks: { launcher: places.hooks } });
  });
  afterEach(async () => {
    await instance.stop("SIGINT");
    cleanupRoots();
  });

  it("is entered: the browser gets a fresh address of it, and no process is started", async () => {
    const test = fake();
    expect(await launch(places.record(), test.ports)).toBe(0);
    expect(test.started).toEqual([]);
    expect(test.opened).toEqual([expect.stringMatching(new RegExp(`^http://127\\.0\\.0\\.1:${String(instance.port)}/launch\\?key=[A-Za-z0-9_-]{43}$`))]);
    expect(test.opened[0]).not.toBe(instance.launchAddress);
    expect(test.said).toEqual([]);
  });

  it("is left running when the browser cannot be opened", async () => {
    const test = fake({ open: false });
    expect(await launch(places.record(), test.ports)).toBe(1);
    expect(test.said).toEqual([expect.stringContaining("The browser could not be opened")]);
    expect((await send(instance.port, { target: "/" })).status).toBe(403);
    expect(test.ended()).toBe(0);
  });
});

describe("how a failure is shown without a terminal (PD-12)", () => {
  const ran: Array<[string, readonly string[]]> = [];
  const ports = (platform: NodeJS.Platform, installed: readonly string[], succeed: (executable: string) => boolean = () => true) => ({
    platform,
    log: places.log,
    exists: (executable: string) => installed.includes(executable),
    run: async (executable: string, args: readonly string[]) => (ran.push([executable, args]), succeed(executable)),
  });
  beforeEach(() => {
    ran.length = 0;
    rmSync(places.log, { force: true });
  });
  const hostile = 'A "quoted" <b>&text</b> $(x)';

  it("is a native dialog on macOS, with the text as an argument of the script and never a part of it", async () => {
    await showFailure(hostile, ports("darwin", []));
    expect(ran).toEqual([["/usr/bin/osascript", macDialogArguments(hostile)]]);
    expect(macDialogArguments(hostile).slice(-2)).toEqual([hostile, "RDD Studio"]);
    expect(macDialogArguments(hostile).slice(0, -2).join(" ")).not.toContain("quoted");
    expect(existsSync(places.log)).toBe(false);
  });

  it("on Linux, is the first of notify-send, zenity and kdialog that is there and succeeds, with no markup read", async () => {
    await showFailure(hostile, ports("linux", ["/usr/bin/notify-send", "/usr/bin/zenity"], (executable) => executable.endsWith("zenity")));
    expect(ran.map(([executable]) => executable)).toEqual(["/usr/bin/notify-send", "/usr/bin/zenity"]);
    expect(ran[0]?.[1].at(-1)).toBe('A "quoted" &lt;b&gt;&amp;text&lt;/b&gt; $(x)');
    expect(ran[1]?.[1]).toContain("--no-markup");
    expect(existsSync(places.log)).toBe(false);
  });

  it("on Linux with none of them, is a line in the user's log, which is private and stays small", async () => {
    await showFailure("first", ports("linux", []));
    expect(readFileSync(places.log, "utf8")).toMatch(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z first\n$/);
    writeFileSync(places.log, "x".repeat(LOG_BYTES + 1));
    await showFailure("second", ports("linux", []));
    expect(readFileSync(places.log, "utf8")).toMatch(/Z second\n$/);
    expect(readFileSync(places.log).length).toBeLessThan(200);
  });
});

/** What the platform itself adds to the environment of any Node.js that is given none: nothing on a real system; under x64 emulation the emulator adds `UV_USE_IO_URING`. */
async function addedByPlatform(): Promise<string[]> {
  const child = spawn(process.execPath, ["-e", "setTimeout(() => {}, 30_000)"], { env: { ONLY: "1" }, stdio: "ignore" });
  await new Promise((resolve) => child.once("spawn", resolve));
  // the listing is read once the new program is in place
  await new Promise((resolve) => setTimeout(resolve, 300));
  const names = Object.keys(environmentOf(child.pid as number)).filter((name) => name !== "ONLY");
  child.kill();
  return names;
}

/** The environment a process was started with, by name (the system's own listing of a process of this user). */
function environmentOf(pid: number): Record<string, string> {
  const entries =
    process.platform === "linux"
      ? readFileSync(`/proc/${String(pid)}/environ`, "utf8").split("\0")
      : execFileSync("/bin/ps", ["eww", "-o", "command=", "-p", String(pid)], { encoding: "utf8" }).trim().split(/ (?=[A-Za-z_][A-Za-z0-9_]*=)/).slice(1);
  return Object.fromEntries(entries.filter((entry) => entry.includes("=")).map((entry) => [entry.slice(0, entry.indexOf("=")), entry.slice(entry.indexOf("=") + 1)]));
}

describe("a real launch, as the native launcher runs it (FR-014, FR-016, FR-019, FR-023, FR-024)", () => {
  const launched = (key: string): Promise<{ code: number | null; ms: number }> => {
    const began = Date.now();
    const child = spawn(process.execPath, [ENTRY, "launch", key], { env: places.environment(), stdio: "ignore" });
    return new Promise((resolve) => child.once("close", (code) => resolve({ code, ms: Date.now() - began })));
  };
  const gone = (pid: number): Promise<void> => waitUntil(() => !hostsOf(places.root).includes(pid), 10_000, "the host to end");
  afterEach(async () => {
    for (const pid of hostsOf(places.root)) process.kill(pid, "SIGTERM");
    await waitUntil(() => hostsOf(places.root).length === 0, 10_000, "no host left");
  });

  interface Page {
    readonly cookie: string;
    readonly port: number;
    readonly client: TerminalClient;
  }
  async function follow(address: string): Promise<Page> {
    const url = new URL(address);
    const port = Number(url.port);
    const reply = await send(port, { target: url.pathname + url.search, headers: ["Sec-Fetch-Site: none"] });
    const cookie = header(reply, "set-cookie")?.split(";")[0] ?? "";
    const ticket = /#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(header(reply, "location") ?? "")?.[1] ?? "";
    const connect = (value: string | undefined): WebSocket => new WebSocket(`ws://127.0.0.1:${String(port)}/api/channel`, { headers: { Origin: `http://127.0.0.1:${String(port)}`, ...(value === undefined ? {} : { Cookie: value }) } });
    const client = new TerminalClient({ port, connect } as unknown as TestInstance, cookie);
    await client.opened;
    client.send({ type: "claim", ticket });
    await client.waitFor((c) => c.of("terminals").length > 0, "the terminal list");
    return { cookie, port, client };
  }

  it("starts a headless Studio that outlives the launch, enters it again without a second process, starts a fresh one after a kill, and can be stopped from a page", async () => {
    const key = places.record({ path: "/usr/bin:/bin:/usr/sbin" });
    const first = await launched(key);
    expect(first.code).toBe(0);
    expect(first.ms).toBeLessThan(READY_MS);
    expect(places.messages()).toEqual([]);
    expect(places.addresses()).toHaveLength(1);
    const [host] = hostsOf(places.root);
    expect(hostsOf(places.root)).toHaveLength(1);
    expect(existsSync(path.join(places.root, LOCK_FILE))).toBe(true);

    // the desktop's environment with the record's search path, and nothing added
    const given = places.environment();
    const seen = environmentOf(host as number);
    expect(seen["PATH"]).toBe("/usr/bin:/bin:/usr/sbin");
    const platform = await addedByPlatform();
    expect(Object.keys(seen).filter((name) => !(name in given) && name !== "__CF_USER_TEXT_ENCODING" && !platform.includes(name))).toEqual([]);
    // no credential is at rest or in an argument
    const key43 = new URL(places.addresses()[0] as string).searchParams.get("key") as string;
    expect(execFileSync("/bin/ps", ["-A", "-ww", "-o", "command="], { encoding: "utf8" })).not.toContain(key43);
    expect(readFileSync(path.join(places.records, key, "record.json"), "utf8")).not.toContain(key43);

    const page = await follow(places.addresses()[0] as string);
    page.client.send({ type: "create", cols: 100, rows: 30 });
    const created = await page.client.next("create-result");
    expect(created["outcome"]).toBe("created");

    // again, with the first page's session lost: the same process, a new address, the same terminal
    expect((await launched(key)).code).toBe(0);
    expect(hostsOf(places.root)).toEqual([host]);
    expect(places.addresses()).toHaveLength(2);
    const second = await follow(places.addresses()[1] as string);
    expect((second.client.of("terminals")[0]?.["items"] as unknown[]).length).toBe(1);

    // killed: the stale lock and socket stop nothing; a fresh Studio with no terminal
    process.kill(host as number, "SIGKILL");
    await gone(host as number);
    expect((await launched(key)).code).toBe(0);
    const [fresh] = hostsOf(places.root);
    expect(fresh).not.toBe(host);
    const third = await follow(places.addresses()[2] as string);
    expect(third.client.of("terminals")[0]?.["items"]).toEqual([]);

    // Stop from that page, with no terminal there ever was
    third.client.send({ type: "studio-stop-ask" });
    const summary = await third.client.next("studio-stop-summary");
    third.client.send({ type: "studio-stop", ticket: summary["ticket"] as string });
    await gone(fresh as number);
    expect(existsSync(path.join(places.root, LOCK_FILE))).toBe(false);
    expect(existsSync(channelAddress(channelFolder(places.temporary, uid), places.root))).toBe(false);
    expect(places.messages()).toEqual([]);
  });

  it("reports a holder of the project that has no way in, with its process identifier, and leaves it running and no process of its own", async () => {
    const key = places.record();
    const holder = startHolder(places.root);
    const pid = Number((await holder.line("claimed")).split(" ")[1]);
    const result = await launched(key);
    expect(result.code).toBe(1);
    expect(result.ms).toBeGreaterThanOrEqual(READY_MS - 1_000);
    expect(result.ms).toBeLessThan(READY_MS + 10_000);
    expect(places.messages()).toEqual([expect.stringContaining(`does not answer (process ${String(pid)})`)]);
    expect(places.addresses()).toEqual([]);
    expect(holder.child.exitCode).toBeNull();
    await waitUntil(() => hostsOf(places.root).length === 0, 5_000, "no host left");
    holder.child.stdin?.end();
    await holder.exited;
  });

  it("says that the project moved, and starts nothing", async () => {
    const key = places.record();
    renameSync(places.root, `${places.root} moved`);
    try {
      expect((await launched(key)).code).toBe(1);
      expect(places.messages()).toEqual([expect.stringContaining("moved, renamed or deleted")]);
      expect(hostsOf(places.root)).toEqual([]);
    } finally {
      renameSync(`${places.root} moved`, places.root);
    }
  });
});
