import { spawn } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ReportFact } from "../src/server/commands.js";
import { ContextReporting } from "../src/server/reporting/index.js";
import { REPORTS_PER_SECOND, REPORT_BURST, REPORT_BYTES, REPORT_CONNECTIONS, REPORT_MS, ReportSocket } from "../src/server/reporting/socket.js";
import { SETTLE_MS } from "../src/server/reporting/tracker.js";
import { FakeClock } from "./reporting-helpers.js";
import { waitUntil } from "./terminal-harness.js";

// Story v3/006, Slice 2, VC-05 (FR-014, NFR-4, NFR-5; AC-012, AC-014, AC-022): the private socket, its keys, its limits and what it leaves.

let base: string;
let sockets: ReportSocket[];
beforeEach(() => {
  base = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-rep-")));
  sockets = [];
});
afterEach(() => {
  for (const socket of sockets) socket.close();
  chmodSync(base, 0o700);
  rmSync(base, { recursive: true, force: true });
});

const open = async (now?: () => number): Promise<ReportSocket> => {
  const socket = await ReportSocket.open({ directory: base, now });
  sockets.push(socket);
  return socket;
};
const addressIn = (folder: string): string => path.join(folder, "s");
const keysIn = (folder: string): string[] => readdirSync(folder).filter((name) => name !== "s").map((name) => path.join(folder, name));

/** Sends bytes as they are and resolves with what came back once the connection has ended. */
const raw = (folder: string, bytes: Buffer | string, end = true): Promise<string> =>
  new Promise((resolve) => {
    let received = "";
    const client = net.connect(addressIn(folder), () => void (end ? client.end(bytes) : client.write(bytes)));
    client.on("data", (chunk) => (received += chunk.toString()));
    client.on("error", () => undefined);
    client.on("close", () => resolve(received));
  });

/** Runs a reporting command as an agent does. */
const runs = (command: string, input: string): Promise<{ code: number | null; output: string; ms: number }> =>
  new Promise((resolve) => {
    const started = performance.now();
    const child = spawn("/bin/sh", ["-c", command], { stdio: ["pipe", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk) => (output += String(chunk)));
    child.stderr.on("data", (chunk) => (output += String(chunk)));
    child.stdin.on("error", () => undefined);
    child.on("close", (code) => resolve({ code, output, ms: performance.now() - started }));
    child.stdin.end(input);
  });

describe("the folder, the socket and the key files", () => {
  it("can be opened by this user only, and hold nothing but the socket and one key file for each terminal", async () => {
    const socket = await open();
    const mode = (file: string): number => lstatSync(file).mode & 0o777;
    expect(path.dirname(socket.folder)).toBe(base);
    expect(mode(socket.folder)).toBe(0o700);
    expect(lstatSync(addressIn(socket.folder)).isSocket()).toBe(true);
    expect(mode(addressIn(socket.folder))).toBe(0o600);
    socket.issue(() => undefined);
    socket.issue(() => undefined);
    const keys = keysIn(socket.folder);
    expect(keys).toHaveLength(2);
    for (const key of keys) {
      expect(mode(key)).toBe(0o600);
      expect(readFileSync(key, "utf8")).toMatch(/^[A-Za-z0-9_-]{43}\n$/);
    }
    expect(readFileSync(keys[0] as string, "utf8")).not.toBe(readFileSync(keys[1] as string, "utf8"));
  });

  it("names no key in the command, only the file that holds it (AC-022)", async () => {
    const socket = await open();
    const { command } = socket.issue(() => undefined);
    const [file] = keysIn(socket.folder);
    expect(command).toContain(file);
    expect(command).not.toContain(readFileSync(file as string, "utf8").trim());
  });

  it("works in a folder whose name holds spaces, quotes and dollar signs", async () => {
    const folder = path.join(base, "a'b \"$");
    mkdirSync(folder);
    const socket = await ReportSocket.open({ directory: folder });
    sockets.push(socket);
    const got: string[] = [];
    const result = await runs(socket.issue((body) => got.push(body)).command, "{}");
    await waitUntil(() => got.length === 1, 2_000, "the report");
    expect(result).toMatchObject({ code: 0, output: "" });
  });

  it("is refused, and leaves nothing, when the path is too long or the folder cannot be made", async () => {
    const long = path.join(base, "x".repeat(90));
    mkdirSync(long);
    await expect(ReportSocket.open({ directory: long })).rejects.toThrow();
    expect(readdirSync(long)).toEqual([]);
    chmodSync(base, 0o500);
    await expect(ReportSocket.open({ directory: base })).rejects.toThrow();
  });
});

describe("what is accepted", () => {
  it("hands on each report of a live key, whole and in UTF-8, with its place, and answers nothing", async () => {
    const socket = await open();
    const got: Array<[string, number]> = [];
    const { command } = socket.issue((body, place) => got.push([body, place]));
    const big = JSON.stringify({ text: "é日😀".repeat(80_000) });
    for (const body of ['{"a":1}', big]) expect(await runs(command, body)).toMatchObject({ code: 0, output: "" });
    await waitUntil(() => got.length === 2, 2_000, "the reports");
    expect(got.map(([body]) => body)).toEqual(['{"a":1}', big]);
    expect((got[0]?.[1] as number) < (got[1]?.[1] as number)).toBe(true);
    const key = readFileSync(keysIn(socket.folder)[0] as string, "utf8");
    expect(await raw(socket.folder, `${key}{}`)).toBe("");
  });

  it("gives a report to the terminal of its key and to no other (AC-012)", async () => {
    const socket = await open();
    const got: string[] = [];
    const one = socket.issue((body) => got.push(`one ${body}`));
    const two = socket.issue((body) => got.push(`two ${body}`));
    await Promise.all([runs(one.command, "1"), runs(two.command, "2"), runs(two.command, "3")]);
    await waitUntil(() => got.length === 3, 2_000, "the reports");
    expect(got.sort()).toEqual(["one 1", "two 2", "two 3"]);
  });

  it("refuses a wrong, partial, missing, unterminated and revoked key, and answers nothing", async () => {
    const socket = await open();
    const got: string[] = [];
    const issued = socket.issue((body) => got.push(body));
    const key = readFileSync(keysIn(socket.folder)[0] as string, "utf8").trim();
    const wrong = `${key.startsWith("A") ? "B" : "A"}${key.slice(1)}`;
    for (const bytes of [`${wrong}\n{}`, key.slice(0, 20), "", "{}", `${key}{}`, `\n${key}\n{}`, `${"A".repeat(43)}\n{}`]) expect(await raw(socket.folder, bytes)).toBe("");
    issued.revoke();
    expect(keysIn(socket.folder)).toEqual([]);
    expect(await raw(socket.folder, `${key}\n{}`)).toBe("");
    expect(got).toEqual([]);
  });

  it("drops a report whose key is revoked while it is on the way", async () => {
    const socket = await open();
    const got: string[] = [];
    const issued = socket.issue((body) => got.push(body));
    const key = readFileSync(keysIn(socket.folder)[0] as string, "utf8");
    const client = net.connect(addressIn(socket.folder));
    await new Promise<void>((resolve) => client.write(`${key}{"a"`, () => resolve()));
    await new Promise((resolve) => setTimeout(resolve, 50));
    issued.revoke();
    client.end(":1}");
    await new Promise((resolve) => client.on("close", resolve).resume());
    expect(got).toEqual([]);
  });
});

describe("the limits: a breach drops that report alone", () => {
  it("takes the largest report and refuses one byte more", async () => {
    const socket = await open();
    const got: number[] = [];
    socket.issue((body) => got.push(body.length));
    const key = readFileSync(keysIn(socket.folder)[0] as string, "utf8");
    await raw(socket.folder, key + "x".repeat(REPORT_BYTES + 1));
    await raw(socket.folder, key + "x".repeat(REPORT_BYTES));
    await waitUntil(() => got.length > 0, 2_000, "the report");
    expect(got).toEqual([REPORT_BYTES]);
  });

  it("ends a report that takes too long, and one that says nothing", async () => {
    const socket = await open();
    const got: string[] = [];
    socket.issue((body) => got.push(body));
    const key = readFileSync(keysIn(socket.folder)[0] as string, "utf8");
    const started = performance.now();
    await Promise.all([raw(socket.folder, `${key}{"a":`, false), raw(socket.folder, "", false)]);
    expect(performance.now() - started).toBeGreaterThan(REPORT_MS - 100);
    expect(performance.now() - started).toBeLessThan(REPORT_MS + 1_500);
    expect(got).toEqual([]);
  });

  it("drops what comes while the most connections are open, and takes the next one after", async () => {
    const socket = await open();
    const got: string[] = [];
    const { command } = socket.issue((body) => got.push(body));
    const held = await Promise.all(
      Array.from({ length: REPORT_CONNECTIONS }, () => new Promise<net.Socket>((resolve) => {
        const client = net.connect(addressIn(socket.folder), () => resolve(client));
        client.on("error", () => undefined);
      })),
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await runs(command, "over")).toMatchObject({ code: 0, output: "" });
    expect(got).toEqual([]);
    for (const client of held) client.destroy();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await runs(command, "after");
    await waitUntil(() => got.length === 1, 2_000, "the next report");
    expect(got).toEqual(["after"]);
  });

  it("holds one terminal to its rate without touching another, and lets it report again later", async () => {
    let now = 0;
    const socket = await open(() => now);
    const got: string[] = [];
    socket.issue(() => got.push("one"));
    const first = readFileSync(keysIn(socket.folder)[0] as string, "utf8");
    socket.issue(() => got.push("two"));
    const second = keysIn(socket.folder).map((file) => readFileSync(file, "utf8")).find((key) => key !== first) as string;
    for (let i = 0; i < REPORT_BURST + 5; i += 1) await raw(socket.folder, `${first}{}`);
    await raw(socket.folder, `${second}{}`);
    expect(got.filter((name) => name === "one")).toHaveLength(REPORT_BURST);
    expect(got.filter((name) => name === "two")).toHaveLength(1);
    now += 1_000;
    for (let i = 0; i < REPORTS_PER_SECOND + 5; i += 1) await raw(socket.folder, `${first}{}`);
    expect(got.filter((name) => name === "one")).toHaveLength(REPORT_BURST + REPORTS_PER_SECOND);
  });
});

describe("when Studio is gone or stuck, the command still succeeds and says nothing (NFR-4)", () => {
  it("with the folder removed, at once", async () => {
    const socket = await open();
    const { command } = socket.issue(() => undefined);
    socket.close();
    expect(existsSync(socket.folder)).toBe(false);
    const result = await runs(command, JSON.stringify({ x: "y".repeat(800_000) }));
    expect(result).toMatchObject({ code: 0, output: "" });
    expect(result.ms).toBeLessThan(1_000);
  });

  it("with a socket that accepts and never answers, within 3 seconds", async () => {
    const folder = path.join(base, "stuck");
    mkdirSync(folder);
    const socket = await ReportSocket.open({ directory: folder });
    const { command } = socket.issue(() => undefined);
    const address = addressIn(socket.folder);
    const key = keysIn(socket.folder)[0] as string;
    const content = readFileSync(key);
    socket.close();
    mkdirSync(socket.folder);
    writeFileSync(key, content);
    const stuck = net.createServer({ allowHalfOpen: true, pauseOnConnect: true });
    const clients: net.Socket[] = [];
    stuck.on("connection", (client) => {
      client.on("error", () => undefined);
      clients.push(client);
    });
    await new Promise<void>((resolve) => stuck.listen(address, resolve));
    const result = await runs(command, "{}");
    expect(clients).toHaveLength(1);
    expect(result).toMatchObject({ code: 0, output: "" });
    expect(result.ms).toBeLessThan(3_000);
    for (const client of clients) client.destroy();
    await new Promise((resolve) => stuck.close(resolve));
  });
});

describe("the reporting of an instance", () => {
  /** The agent of these tests writes its facts as they are. */
  const parse = (payload: unknown): ReportFact | undefined => ((payload as { kind?: unknown } | null)?.kind === undefined ? undefined : (payload as ReportFact));
  const started = (percent: number): ReportFact[] => [
    { kind: "session", session: "A" },
    { kind: "measurement", session: "A", order: 1 },
    { kind: "measurement", session: "A", turn: "t", order: 2, usage: { percent } },
    { kind: "turn-ended", session: "A", turn: "t" },
  ];
  const make = (): { reporting: ContextReporting; clock: FakeClock; told: Array<[string, number | null]> } => {
    const clock = new FakeClock();
    const reporting = new ContextReporting({ directory: base, scheduler: clock });
    const told: Array<[string, number | null]> = [];
    reporting.subscribe((id, usage) => told.push([id, usage?.percent ?? null]));
    return { reporting, clock, told };
  };
  const send = async (command: string, facts: readonly unknown[]): Promise<void> => {
    for (const fact of facts) await runs(command, typeof fact === "string" ? fact : JSON.stringify(fact));
    await new Promise((resolve) => setTimeout(resolve, 50));
  };

  it("makes no folder until the first slot, one for all slots, and removes it with everything when it ends", async () => {
    const { reporting } = make();
    expect(readdirSync(base)).toEqual([]);
    const slots = await Promise.all([reporting.slot(parse), reporting.slot(parse)]);
    expect(slots.every((slot) => slot !== undefined)).toBe(true);
    expect(readdirSync(base)).toHaveLength(1);
    reporting.dispose();
    expect(readdirSync(base)).toEqual([]);
    reporting.dispose();
    expect(await reporting.slot(parse)).toBeUndefined();
    expect(readdirSync(base)).toEqual([]);
  });

  it("leaves nothing when it ends while the socket is being made", async () => {
    const { reporting } = make();
    const pending = reporting.slot(parse);
    reporting.dispose();
    expect(await pending).toBeUndefined();
    await waitUntil(() => readdirSync(base).length === 0, 2_000, "the folder's removal");
  });

  it("keeps each terminal's own value, tells each change once, and gives the current values", async () => {
    const { reporting, clock, told } = make();
    const one = await reporting.slot(parse);
    const two = await reporting.slot(parse);
    one?.bind("one");
    two?.bind("two");
    await Promise.all([send(one?.command ?? "", started(10)), send(two?.command ?? "", started(80))]);
    expect(told).toEqual([]);
    clock.advance(SETTLE_MS);
    expect(told.sort()).toEqual([["one", 10], ["two", 80]]);
    expect(reporting.values()).toEqual([["one", { percent: 10 }], ["two", { percent: 80 }]]);
    reporting.dispose();
  });

  it("takes nothing from text that is not JSON, from what the agent's rules refuse, or before the slot is bound", async () => {
    const { reporting, clock, told } = make();
    const slot = await reporting.slot(parse);
    await send(slot?.command ?? "", started(10));
    slot?.bind("one");
    await send(slot?.command ?? "", ["not json", "", "null", "{}", '{"kind":']);
    clock.advance(SETTLE_MS);
    expect(told).toEqual([]);
    expect(reporting.values()).toEqual([]);
    reporting.dispose();
  });

  it("survives an agent rule that throws", async () => {
    const { reporting } = make();
    const slot = await reporting.slot(() => {
      throw new Error("a fault of the adapter's");
    });
    slot?.bind("one");
    await send(slot?.command ?? "", started(10));
    expect(reporting.values()).toEqual([]);
    reporting.dispose();
  });

  it("forgets a terminal that is gone: its value, its key and whatever it still sends (R9)", async () => {
    const { reporting, clock, told } = make();
    const slot = await reporting.slot(parse);
    slot?.bind("one");
    await send(slot?.command ?? "", started(10));
    clock.advance(SETTLE_MS);
    reporting.retain((id) => id === "one");
    expect(reporting.values()).toHaveLength(1);
    reporting.retain(() => false);
    expect(reporting.values()).toEqual([]);
    expect(keysIn(path.join(base, readdirSync(base)[0] as string))).toEqual([]);
    await send(slot?.command ?? "", started(20));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([["one", 10]]);
    reporting.dispose();
  });

  it("gives back a slot that nothing used", async () => {
    const { reporting } = make();
    const slot = await reporting.slot(parse);
    slot?.revoke();
    expect(keysIn(path.join(base, readdirSync(base)[0] as string))).toEqual([]);
    reporting.dispose();
  });

  it("gives no slot when the folder cannot be made, and one once it can", async () => {
    const { reporting } = make();
    chmodSync(base, 0o500);
    expect(await reporting.slot(parse)).toBeUndefined();
    chmodSync(base, 0o700);
    expect(await reporting.slot(parse)).toBeDefined();
    reporting.dispose();
  });
});

// Story v2.2/004, slice 5 (plan §3 "Reports", FR-013, AC-013): the report command on Linux, where a standard Debian or Ubuntu installation has no `nc`. The sender is the
// Node.js that runs Studio, with `NODE_OPTIONS` cleared and the same 2 s limit; the key stays in its file and is in no argument. The macOS command is unchanged.
describe("the report command on Linux and on macOS", () => {
  const openFor = async (platform: NodeJS.Platform): Promise<ReportSocket> => {
    const socket = await ReportSocket.open({ directory: base, platform });
    sockets.push(socket);
    return socket;
  };

  it("uses nc on macOS and the Node.js that runs Studio on Linux, and names no key in either", async () => {
    const mac = (await openFor("darwin")).issue(() => undefined).command;
    expect(mac).toContain("/usr/bin/nc -U -w 2 ");
    const linux = await openFor("linux");
    const { command } = linux.issue(() => undefined);
    expect(command).not.toMatch(/\bnc\b/);
    expect(command).toContain(`NODE_OPTIONS= '${process.execPath}' -e '`);
    expect(command).toContain(addressIn(linux.folder));
    const [file] = keysIn(linux.folder);
    expect(command).toContain(file);
    expect(command).not.toContain(readFileSync(file as string, "utf8").trim());
  });

  it.skipIf(process.platform !== "linux")("delivers a report with only what a standard installation has, also when the environment would break a Node.js start, in under the limit", async () => {
    const socket = await openFor("linux");
    const got: string[] = [];
    const { command } = socket.issue((body) => got.push(body));
    const started = performance.now();
    const result = await new Promise<{ code: number | null; output: string }>((resolve) => {
      const child = spawn("/bin/sh", ["-c", command], { stdio: ["pipe", "pipe", "pipe"], env: { PATH: "/usr/bin:/bin", NODE_OPTIONS: "--require /nonexistent/poison.js" } });
      let output = "";
      child.stdout.on("data", (chunk) => (output += String(chunk)));
      child.stderr.on("data", (chunk) => (output += String(chunk)));
      child.on("close", (code) => resolve({ code, output }));
      child.stdin.end('{"tokens":1,"text":"héllo 日本"}');
    });
    await waitUntil(() => got.length === 1, 3_000, "the report");
    expect(got).toEqual(['{"tokens":1,"text":"héllo 日本"}']);
    expect(result).toEqual({ code: 0, output: "" });
    expect(performance.now() - started).toBeLessThan(REPORT_MS + 1_500);
  });

  it.skipIf(process.platform !== "linux")("keeps the key out of every process's arguments while a report is on its way", async () => {
    const socket = await openFor("linux");
    const { command } = socket.issue(() => undefined);
    const key = readFileSync(keysIn(socket.folder)[0] as string, "utf8").trim();
    // A report that never ends keeps both ends of the pipe alive, so that the process list can be read while they run.
    const child = spawn("/bin/sh", ["-c", command], { stdio: ["pipe", "pipe", "pipe"] });
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const listing = await new Promise<string>((resolve) => {
        const ps = spawn("/bin/ps", ["-eo", "args"], { stdio: ["ignore", "pipe", "ignore"] });
        let text = "";
        ps.stdout.on("data", (chunk) => (text += String(chunk)));
        ps.on("close", () => resolve(text));
      });
      expect(listing).toContain("-e");
      expect(listing).toContain(socket.folder);
      expect(listing).not.toContain(key);
    } finally {
      child.kill("SIGKILL");
    }
  });

  it("still answers nothing and ends within the limit when Studio is gone", async () => {
    const socket = await openFor("linux");
    const { command } = socket.issue(() => undefined);
    socket.close();
    const result = await runs(command, "{}");
    expect(result.code).toBe(0);
    expect(result.output).toBe("");
    expect(result.ms).toBeLessThan(REPORT_MS + 1_500);
  });
});
