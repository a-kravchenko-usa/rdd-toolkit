import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { rootKey } from "../src/server/launcher/record.js";
import { ReentryChannel, channelAddress, channelFolder } from "../src/server/launcher/reentry.js";
import type { ReentryOptions } from "../src/server/launcher/reentry.js";
import { cleanupRoots, header, send, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { launcherPlaces } from "./launcher-helpers.js";
import type { LauncherPlaces } from "./launcher-helpers.js";
import { TerminalClient, authenticated } from "./terminal-client.js";

// Story v2.2/005, slice 3 (PD-3, PD-4; FR-015, FR-023; AC-013, AC-014, AC-022): the re-entry channel on a real socket, alone and in a real instance.

vi.setConfig({ testTimeout: 30_000 });
const uid = process.getuid?.() ?? -1;

/** Sends `text` and returns what the channel said before it closed. */
const talk = (address: string, text: string): Promise<string> =>
  new Promise((resolve) => {
    let said = "";
    const socket = net.connect(address);
    socket.setEncoding("utf8");
    socket.on("connect", () => void (text !== "" && socket.write(text)));
    socket.on("data", (chunk: string) => (said += chunk));
    socket.on("error", () => resolve(said));
    socket.on("close", () => resolve(said));
  });
const enter = (address: string, root: string): Promise<string> => talk(address, `${JSON.stringify({ v: 1, op: "enter", root })}\n`);
const mode = (file: string): number => lstatSync(file).mode & 0o777;

describe("the channel alone (PD-3)", () => {
  const made: string[] = [];
  const open: ReentryChannel[] = [];
  const temporary = (): string => {
    const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-r-")));
    made.push(directory);
    return directory;
  };
  afterEach(() => {
    for (const channel of open.splice(0)) channel.close();
    for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
  });
  const root = "/work/project";
  let issued = 0;
  const channelIn = async (directory: string, overrides: Partial<ReentryOptions> = {}): Promise<ReentryChannel | undefined> => {
    const channel = await ReentryChannel.open({ root, instance: "0123456789abcdef", directory, issue: () => ({ address: `http://127.0.0.1:1/launch?key=${"k".repeat(42)}${String(++issued % 10)}` }), ...overrides });
    if (channel !== undefined) open.push(channel);
    return channel;
  };

  it("is a socket only this user can open, in a folder only this user can open, and answers the one request with an address and nothing else of the instance", async () => {
    const directory = temporary();
    const channel = (await channelIn(directory)) as ReentryChannel;
    expect(channel.folder).toBe(channelFolder(directory, uid));
    expect(channel.address).toBe(path.join(directory, `rdd-e-${String(uid)}`, `${rootKey(root).slice(0, 16)}.s`));
    expect([mode(channel.folder), mode(channel.address)]).toEqual([0o700, 0o600]);
    const reply = JSON.parse(await enter(channel.address, root)) as Record<string, unknown>;
    expect(Object.keys(reply).sort()).toEqual(["address", "instance", "ok", "v"]);
    expect(reply).toMatchObject({ v: 1, ok: true, instance: "0123456789abcdef" });
  });

  it("says which refusal, and nothing more, for another project, a busy or stopping instance or no peer check", async () => {
    let refusal: "busy" | "no-peer-check" = "busy";
    const channel = (await channelIn(temporary(), { issue: () => ({ refused: refusal }) })) as ReentryChannel;
    expect(JSON.parse(await enter(channel.address, "/work/other"))).toEqual({ v: 1, ok: false, reason: "wrong-project" });
    expect(JSON.parse(await enter(channel.address, root))).toEqual({ v: 1, ok: false, reason: "busy" });
    refusal = "no-peer-check";
    expect(JSON.parse(await enter(channel.address, root))).toEqual({ v: 1, ok: false, reason: "no-peer-check" });
    channel.stopping();
    expect(JSON.parse(await enter(channel.address, root))).toEqual({ v: 1, ok: false, reason: "stopping" });
  });

  it("closes without an answer anything that is not exactly that request", async () => {
    let calls = 0;
    const channel = (await channelIn(temporary(), { issue: () => (calls++, { refused: "busy" }) })) as ReentryChannel;
    const bad = ["x\n", "[]\n", "{}\n", `${JSON.stringify({ v: 2, op: "enter", root })}\n`, `${JSON.stringify({ v: 1, op: "leave", root })}\n`, `${JSON.stringify({ v: 1, op: "enter", root, extra: 1 })}\n`, `${JSON.stringify({ v: 1, op: "enter", root })}\nmore\n`, `${"x".repeat(1100)}\n`];
    for (const text of bad) expect(await talk(channel.address, text), text.slice(0, 60)).toBe("");
    expect(calls).toBe(0);
  });

  it("gives a silent or unfinished connection two seconds", async () => {
    const channel = (await channelIn(temporary())) as ReentryChannel;
    const began = Date.now();
    expect(await talk(channel.address, '{"v":1')).toBe("");
    expect(Date.now() - began).toBeGreaterThanOrEqual(1_900);
    expect(Date.now() - began).toBeLessThan(5_000);
  });

  it("answers a burst of eight and then only as fast as four a second", async () => {
    let at = 0;
    const channel = (await channelIn(temporary(), { now: () => at })) as ReentryChannel;
    const answers: string[] = [];
    for (let i = 0; i < 12; i++) answers.push(await enter(channel.address, root));
    expect(answers.filter((answer) => answer !== "")).toHaveLength(8);
    at += 1_000;
    const later: string[] = [];
    for (let i = 0; i < 6; i++) later.push(await enter(channel.address, root));
    expect(later.filter((answer) => answer !== "")).toHaveLength(4);
  });

  it("replaces a socket left by an instance that was killed, and takes over nothing else", async () => {
    const directory = temporary();
    const folder = channelFolder(directory, uid);
    mkdirSync(folder, { mode: 0o700 });
    const address = channelAddress(folder, root);
    const left = net.createServer();
    await new Promise<void>((resolve) => left.listen(address, resolve));
    left.unref();
    const channel = (await channelIn(directory)) as ReentryChannel;
    expect(JSON.parse(await enter(channel.address, root))).toMatchObject({ ok: true });
    channel.close();
    left.close();

    mkdirSync(folder, { mode: 0o700, recursive: true });
    writeFileSync(address, "not a socket");
    expect(await channelIn(directory)).toBeUndefined();
    expect(existsSync(address)).toBe(true);
    unlinkSync(address);
    chmodSync(folder, 0o755);
    expect(await channelIn(directory)).toBeUndefined();
    expect(mode(folder)).toBe(0o755);
  });

  it("is not opened where its path would be too long for a socket", async () => {
    const directory = path.join(temporary(), "d".repeat(90));
    mkdirSync(directory);
    expect(await channelIn(directory)).toBeUndefined();
  });

  it("makes its socket again when it is gone, and removes the socket and the empty folder when it ends", async () => {
    const channel = (await channelIn(temporary())) as ReentryChannel;
    unlinkSync(channel.address);
    await channel.check();
    expect(JSON.parse(await enter(channel.address, root))).toMatchObject({ ok: true });
    channel.close();
    expect(existsSync(channel.address)).toBe(false);
    expect(existsSync(channel.folder)).toBe(false);
  });
});

describe("the channel in an instance (FR-015, FR-023)", () => {
  let places: LauncherPlaces;
  beforeAll(async () => {
    places = await launcherPlaces();
  });
  const running: TestInstance[] = [];
  afterEach(async () => {
    for (const instance of running.splice(0)) await instance.stop("SIGINT");
    cleanupRoots();
    rmSync(places.records, { recursive: true, force: true });
    mkdirSync(places.records);
  });
  afterAll(() => places.dispose());

  const socketOf = (): string => channelAddress(channelFolder(places.temporary, uid), places.root);
  const start = async (hooks: Record<string, unknown> = {}): Promise<TestInstance> => {
    const instance = await startInstance({ root: places.root, hooks: { launcher: places.hooks, ...hooks } });
    running.push(instance);
    return instance;
  };
  const addressFrom = async (): Promise<string> => (JSON.parse(await enter(socketOf(), places.root)) as { address: string }).address;
  /** Follows a launch address as a new browser would. */
  const follow = async (instance: TestInstance, address: string): Promise<{ status: number; cookie: string; ticket: string }> => {
    const url = new URL(address);
    const reply = await send(instance.port, { target: url.pathname + url.search, headers: ["Sec-Fetch-Site: none"] });
    return { status: reply.status, cookie: header(reply, "set-cookie")?.split(";")[0] ?? "", ticket: /#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(header(reply, "location") ?? "")?.[1] ?? "" };
  };
  const claim = async (instance: TestInstance, cookie: string, ticket: string): Promise<{ client: TerminalClient; capability: string }> => {
    const client = new TerminalClient(instance, cookie);
    await client.opened;
    client.send({ type: "claim", ticket });
    const reply = await client.next("capability");
    return { client, capability: reply["value"] as string };
  };

  it("does not exist without a record of this project: nothing is made in the temporary directory", async () => {
    await start();
    expect(existsSync(channelFolder(places.temporary, uid))).toBe(false);
    for (const instance of running.splice(0)) await instance.stop("SIGINT");
    // a record under this project's key that names another project opens nothing either
    places.record({ root: "/work/another" });
    await start();
    expect(existsSync(channelFolder(places.temporary, uid))).toBe(false);
  });

  it("with a record, is open when the instance reports ready, gives a page that works beside the first one, and is gone after the instance ends", async () => {
    places.record();
    const instance = await start();
    expect(existsSync(socketOf())).toBe(true);
    const first = await follow(instance, instance.launchAddress);
    const original = await claim(instance, first.cookie, first.ticket);

    const address = await addressFrom();
    expect(address).toMatch(new RegExp(`^http://127\\.0\\.0\\.1:${String(instance.port)}/launch\\?key=[A-Za-z0-9_-]{43}$`));
    expect(address).not.toBe(instance.launchAddress);
    const second = await follow(instance, address);
    expect(second.status).toBe(303);
    const entered = await claim(instance, second.cookie, second.ticket);
    expect(entered.capability).not.toBe(original.capability);
    // both pages work: the first one reconnects with what it holds, and the new one too
    await authenticated(instance, first.cookie, original.capability);
    await authenticated(instance, second.cookie, entered.capability);

    // the address is used once; the session cookie alone gets no capability
    expect((await follow(instance, address)).status).toBe(403);
    const cookieOnly = new TerminalClient(instance, first.cookie);
    await cookieOnly.opened;
    cookieOnly.send({ type: "claim", ticket: second.ticket });
    expect(await cookieOnly.closed).toEqual({ code: 1008, reason: "refused" });

    await instance.stop("SIGTERM");
    running.splice(0);
    expect(existsSync(socketOf())).toBe(false);
    expect(existsSync(channelFolder(places.temporary, uid))).toBe(false);
  });

  it("is removed by a forced ending too", async () => {
    places.record();
    const instance = await start();
    expect(existsSync(socketOf())).toBe(true);
    instance.forceEnd();
    expect(existsSync(socketOf())).toBe(false);
  });

  it.runIf(process.platform === "linux")("on Linux, accepts an entry key only over a connection of this user", async () => {
    places.record();
    const instance = await start({ peerTables: (table: string) => `header\n${table}` });
    // the tables say nothing about the connection: its owner is unknown, and the key is not used up
    expect((await follow(instance, await addressFrom())).status).toBe(403);
  });
});
