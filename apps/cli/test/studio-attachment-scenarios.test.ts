import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { cleanup, launchAddressOf, scratch, startStudio, treeSnapshot } from "./studio-helpers.js";
import type { Instance } from "./studio-helpers.js";
import { authWire, claimWire, launchWire } from "./terminal-wire.js";
import type { Wire } from "./terminal-wire.js";

// Story v2.1/011, slice 3 (plan section 9; SC-002, SC-004 and the server side of SC-005; AC-003, AC-005, AC-007, AC-009, AC-010, AC-016 to AC-019):
// image attachments through the SHIPPED command, as a separate process, with a raw channel client that sends exactly what a page would. The agent is the
// fixture agent (no real agent, no model, no network); its search path is a temporary directory of the test; the private tree is made in a temporary
// directory of the test (the fixture hook `RDD_FIXTURE_ATTACHMENTS`). Conditions: the built Studio runs as a child process; the home is temporary.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

const TRIPWIRE_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../tests/support/agent-tripwire/bin");
const studioTest = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "studio", "test");
const UID = String(process.getuid?.() ?? 0);

let template: string | undefined;
/** A project initialized by the real `rdd init --agent claude-code`, made once for the file and copied for each test. */
async function agentProject(): Promise<string> {
  if (template === undefined) {
    const source = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-att-template-")));
    const home = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-att-template-home-")));
    process.once("exit", () => {
      rmSync(source, { recursive: true, force: true });
      rmSync(home, { recursive: true, force: true });
    });
    const result = await exec(binPath, ["--cwd", source, "init", "--agent", "claude-code"], { env: cleanEnv({ HOME: home, USERPROFILE: home }) });
    if (result.code !== 0) throw new Error(`the template project could not be initialized: ${result.stderr}`);
    mkdirSync(path.join(source, "knowledge", "ongoing", "v2", "stories", "003-export-reports"), { recursive: true });
    writeFileSync(path.join(source, "knowledge", "ongoing", "v2", "v2.md"), ["# Version v2", "", "- **Status:** In Development", "- **Base Version:** —", "- **Created:** 2026-12-07", "- **Released:** —", "", "## Stories", "", "| Story | Status |", "|---|---|", ""].join("\n"));
    template = source;
  }
  const copy = scratch("rdd-att-project-");
  cpSync(template, copy, { recursive: true, preserveTimestamps: true });
  return copy;
}

const bytes = (head: number[], total: number): Buffer => Buffer.concat([Buffer.from(head), Buffer.alloc(Math.max(0, total - head.length), 7)]);
const png = (total = 300): Buffer => bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], total);
const jpeg = (total = 300): Buffer => bytes([0xff, 0xd8, 0xff, 0xe0], total);

interface Running {
  readonly studio: Instance;
  readonly wire: Wire;
  readonly session: string;
  readonly bin: string;
  readonly root: string;
  readonly home: string;
  readonly port: number;
  readonly cookie: string;
  readonly capability: string;
}

const treeOf = (temp: string): string => path.join(temp, `rdd-studio-attachments-${UID}`);
const instancesIn = (temp: string): string[] => (existsSync(treeOf(temp)) ? readdirSync(treeOf(temp)).filter((name) => /^i-[0-9a-f]{16}$/.test(name)) : []);
const imagesIn = (temp: string): string[] => (existsSync(treeOf(temp)) ? (readdirSync(treeOf(temp), { recursive: true }) as string[]).filter((name) => /\.(png|jpg|gif|webp)$/.test(name)) : []);

let requestNumber = 0;
const nextRequest = (): string => (++requestNumber).toString(16).padStart(32, "0");

/** Starts the shipped Studio for a fresh project with the fixture agent, and the first command-started terminal with bracketed paste on and its input captured. */
async function start(temp: string, options: { attachments?: Record<string, unknown>; project?: string; keepBracketed?: boolean } = {}): Promise<Running> {
  const root = options.project ?? (await agentProject());
  const home = scratch("rdd-att-home-");
  const bin = scratch("rdd-att-bin-");
  const installer = (await import(pathToFileUrl(path.join(studioTest, "fixtures", "agent", "install.mjs")))) as { installFixtureAgent(bin: string): string };
  installer.installFixtureAgent(bin);
  const env = { PATH: [bin, TRIPWIRE_DIRECTORY, path.dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"), LANG: "en_US.UTF-8", RDD_FIXTURE_ATTACHMENTS: JSON.stringify({ root: temp, ...options.attachments }) };
  const studio = startStudio(root, ["--no-open"], { home, command: "studio-seams", env });
  const port = await studio.port();
  const launch = await launchWire(await launchAddressOf(studio));
  const { wire, capability } = await claimWire(port, launch);
  const session = await newAgentTerminal(wire);
  await type(wire, session, "capture\r");
  await until(() => bytesText(wire, session).includes("capturing"), "the fixture agent to capture");
  if (options.keepBracketed !== false) await bracketedOn(wire, session);
  return { studio, wire, session, bin, root, home, port, cookie: launch.cookie, capability };
}

/** Polls a condition (a test's own wait; the product has no timer for this). */
async function until(condition: () => boolean, what: string, ms = 20_000): Promise<void> {
  const end = Date.now() + ms;
  while (!condition()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

/** Asks the fixture agent to turn bracketed paste on, and waits until its next line shows that it did (the server reads the mode in the order of the output). */
async function bracketedOn(wire: Wire, session: string): Promise<void> {
  const mark = `bracketed-${String(++imageNumber)}`;
  await type(wire, session, `\rbracketed on\rsay ${mark}\r`);
  await until(() => bytesText(wire, session).includes(mark), "bracketed paste to be on");
}

const pathToFileUrl = (file: string): string => new URL(`file://${file}`).href;

async function newAgentTerminal(wire: Wire): Promise<string> {
  const request = nextRequest();
  wire.send({ type: "dispatch", request, agent: "claude-code", command: "rdd-fix", target: { kind: "version", path: "knowledge/ongoing/v1" }, destination: { kind: "new", model: null, effort: null }, text: "images", cols: 100, rows: 30 });
  await wire.until(() => wire.of("dispatch-result").some((message) => message["request"] === request), "the answer to the dispatch");
  const result = wire.of("dispatch-result").find((message) => message["request"] === request) as Record<string, unknown>;
  if (result["outcome"] !== "started") throw new Error(`the command did not start: ${JSON.stringify(result)}`);
  const session = result["session"] as string;
  wire.send({ type: "attach", session });
  await wire.until(() => wire.of("snapshot").some((message) => message["session"] === session), "the snapshot");
  return session;
}

const bytesText = (wire: Wire, session: string): string => {
  const id = Buffer.from(session, "hex");
  return Buffer.concat(wire.binary.filter((frame) => frame[0] === 1 && frame.subarray(1, 17).equals(id)).map((frame) => frame.subarray(17))).toString("utf8");
};

async function type(wire: Wire, session: string, data: string): Promise<void> {
  wire.send({ type: "input", session, data });
  await Promise.resolve();
}

/** What the fixture agent was sent since it began to capture. */
const captured = (running: Pick<Running, "bin">): Buffer => {
  const log = path.join(running.bin, "input.log");
  return existsSync(log) ? Buffer.concat(readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => Buffer.from(line, "hex"))) : Buffer.alloc(0);
};

const frameOf = (id: number, seq: number, body: Buffer): Buffer => {
  const json = Buffer.from(JSON.stringify({ id, seq }));
  const prefix = Buffer.alloc(5);
  prefix[0] = 18;
  prefix.writeUInt32BE(json.length, 1);
  return Buffer.concat([prefix, json, body]);
};

let imageNumber = 0;
/** Sends one image as a page does (begin, chunks, end) and returns the server's answer. */
async function sendImage(wire: Wire, session: string, data: Buffer, chunk = 256 * 1024): Promise<Record<string, unknown>> {
  const id = ++imageNumber;
  const result = (): Record<string, unknown> | undefined => wire.of("image-result").find((message) => message["id"] === id);
  wire.send({ type: "image-begin", id, session, size: data.length });
  await wire.until(() => result() !== undefined || wire.of("image-ready").some((message) => message["id"] === id), "the image to be accepted or refused");
  if (result() === undefined) {
    for (let seq = 0, at = 0; at < data.length; seq += 1, at += chunk) wire.sendBinary(frameOf(id, seq, data.subarray(at, at + chunk)));
    wire.send({ type: "image-end", id });
  }
  await wire.until(() => result() !== undefined, "the image's result");
  return result() as Record<string, unknown>;
}

const pasteOf = (data: Buffer): string[] =>
  data
    .toString("utf8")
    .split("\u001b[200~")
    .slice(1)
    .map((part) => part.split("\u001b[201~")[0] as string);

const ended = async (studio: Instance): Promise<void> => {
  studio.child.kill("SIGINT");
  await studio.done;
};

describe("SC-002: several images, then the end of the process [Happy Path]", () => {
  it("delivers two of three files as two separate pastes in order, keeps them while the process runs, removes them when the process ends, and leaves no folder after a graceful or a forced stop", async () => {
    const temp = scratch("rdd-att-tmp-");
    const one = await start(temp);
    await until(() => instancesIn(temp).length === 1, "the instance's folder");
    const results = [await sendImage(one.wire, one.session, png()), await sendImage(one.wire, one.session, Buffer.from("not an image, only some plain text that is long enough to judge")), await sendImage(one.wire, one.session, jpeg())];
    expect(results.map((result) => (result["outcome"] === "delivered" ? "delivered" : `refused ${String(result["reason"])}`))).toEqual(["delivered", "refused unsupported", "delivered"]);
    await until(() => pasteOf(captured(one)).length === 2, "both pastes");
    const pastes = pasteOf(captured(one));
    expect(pastes.map((file) => path.extname(file))).toEqual([".png", ".jpg"]);
    for (const file of pastes) {
      expect(file.startsWith(treeOf(temp))).toBe(true);
      expect(statSync(file).mode & 0o777).toBe(0o600);
    }
    // Nothing but the two pastes since the capture began, and no Enter (bytes after the typed words of the test itself)
    const after = captured(one).toString("utf8").slice(captured(one).toString("utf8").indexOf("\x1b[200~"));
    expect(after).toBe(pastes.map((file) => `\x1b[200~${file}\x1b[201~`).join(""));
    // Further input and the end of any placeholder change nothing: the files stay while the process runs
    await type(one.wire, one.session, "\rsay more\r");
    await until(() => bytesText(one.wire, one.session).includes("more"), "more output");
    for (const file of pastes) expect(existsSync(file)).toBe(true);
    // The fixture agent ends by itself: the session stays listed as ended and its folder is gone
    await type(one.wire, one.session, "/exit 0\r");
    await until(() => !existsSync(path.dirname(pastes[0] as string)), "the session's folder to go");
    expect((one.wire.of("terminals").at(-1)?.["items"] as Array<Record<string, unknown>>).find((item) => item["id"] === one.session)?.["state"]).toBe("ended");
    // A second terminal with an image, then the graceful stop: nothing remains
    const second = await newAgentTerminal(one.wire);
    await type(one.wire, second, "capture\r");
    await until(() => bytesText(one.wire, second).includes("capturing"), "the second agent to capture");
    await bracketedOn(one.wire, second);
    expect((await sendImage(one.wire, second, png()))["outcome"]).toBe("delivered");
    expect(imagesIn(temp)).toHaveLength(1);
    await ended(one.studio);
    expect(instancesIn(temp)).toEqual([]);

    // A forced stop (a second signal) after the agent's exit was confirmed also leaves nothing
    const forced = await start(temp);
    expect((await sendImage(forced.wire, forced.session, png()))["outcome"]).toBe("delivered");
    await type(forced.wire, forced.session, "\r/exit 0\r");
    await until(() => imagesIn(temp).length === 0, "the confirmed end to remove the image");
    forced.studio.child.kill("SIGINT");
    forced.studio.child.kill("SIGINT");
    await forced.studio.done;
    expect(instancesIn(temp)).toEqual([]);
  });
});

describe("SC-004: a killed instance's images are recovered, a live one's are not [Offline / Cross-Cutting]", () => {
  it("removes the killed instance's folder at the next start and leaves a live instance's folder and images alone", async () => {
    const temp = scratch("rdd-att-tmp-");
    const a = await start(temp, { project: await agentProject() });
    const b = await start(temp, { project: await agentProject() });
    expect((await sendImage(a.wire, a.session, png()))["outcome"]).toBe("delivered");
    expect((await sendImage(b.wire, b.session, png()))["outcome"]).toBe("delivered");
    expect(instancesIn(temp)).toHaveLength(2);
    const [bImage] = imagesIn(temp).filter((name) => name.includes(path.basename(path.dirname(path.dirname(String(pasteOf(captured(b))[0]))))));
    a.studio.child.kill("SIGKILL");
    await a.studio.done;
    const began = Date.now();
    const c = await start(temp, { project: await agentProject() });
    const readyAfter = Date.now() - began;
    await until(() => instancesIn(temp).length === 2, "the sweep to remove the killed instance's folder");
    expect(imagesIn(temp)).toHaveLength(1);
    expect(existsSync(path.join(treeOf(temp), bImage as string))).toBe(true);
    expect(readyAfter, "the sweep delays nothing: the instance is up well inside the existing bound").toBeLessThan(30_000);
    expect((await sendImage(b.wire, b.session, jpeg()))["outcome"]).toBe("delivered");
    expect(imagesIn(temp)).toHaveLength(2);
    await ended(b.studio);
    await ended(c.studio);
    expect(instancesIn(temp)).toEqual([]);
  });

  it("removes at the next start whatever a forced stop left of the images, since only a confirmed end removes them earlier (decision C-2)", async () => {
    const temp = scratch("rdd-att-tmp-");
    const one = await start(temp);
    expect((await sendImage(one.wire, one.session, png()))["outcome"]).toBe("delivered");
    one.studio.child.kill("SIGTERM");
    one.studio.child.kill("SIGINT");
    await one.studio.done;
    // The terminal's process end may not have been confirmed at a forced stop: whatever it left is there for the next start, and only that start removes it
    const next = await start(temp);
    await until(() => instancesIn(temp).length === 1 && imagesIn(temp).length === 0, "the next start's recovery");
    await ended(next.studio);
    expect(instancesIn(temp)).toEqual([]);
  });
});

// Story v2.2/004, SC-003 (plan §8.3, FR-002, FR-011, AC-002, AC-011): what a killed Studio leaves, on the shipped command.
describe("SC-003 (Story v2.2/004): a killed Studio leaves nothing to clean up [Edge Case]", () => {
  it("fails a second launch naming the running address and process, starts normally after SIGKILL, removes only the killed instance's image folder, and adds to the project nothing but the lock file", async () => {
    const temp = scratch("rdd-att-tmp-");
    const projectA = await agentProject();
    const a = await start(temp, { project: projectA });
    const c = await start(temp, { project: await agentProject() });
    expect((await sendImage(a.wire, a.session, png()))["outcome"]).toBe("delivered");
    expect((await sendImage(c.wire, c.session, png()))["outcome"]).toBe("delivered");
    expect(instancesIn(temp)).toHaveLength(2);
    const cImages = imagesIn(temp).filter((name) => name.includes(path.basename(path.dirname(path.dirname(String(pasteOf(captured(c))[0]))))));
    expect(cImages).toHaveLength(1);
    const aAddress = await a.studio.address();
    const withoutLock = (snapshot: string[]): string[] => snapshot.filter((entry) => !entry.startsWith(".rdd/studio.lock|") && !entry.startsWith(".rdd|"));
    const before = withoutLock(treeSnapshot(projectA));

    // 1. Studio B on A's project: it fails, and names A's address and process
    const refused = startStudio(projectA, ["--no-open"], { home: scratch("rdd-att-home-") });
    const refusal = await refused.done;
    expect(refusal.code).not.toBe(0);
    expect(refusal.stderr).toBe(`rdd: error: Studio is already running for this project at ${aAddress} (process ${String(a.studio.child.pid)})\n`);

    // 2. A is killed with SIGKILL
    a.studio.child.kill("SIGKILL");
    await a.studio.done;

    // 3. Studio B starts again: normally, with nothing to clean by hand; A's image folder goes, C's folder and image stay
    const b = await start(temp, { project: projectA });
    await until(() => instancesIn(temp).length === 2, "the killed instance's folder to be removed");
    expect(imagesIn(temp)).toEqual(cImages);
    expect(existsSync(path.join(treeOf(temp), cImages[0] as string))).toBe(true);
    expect(withoutLock(treeSnapshot(projectA)).filter((entry) => !before.includes(entry))).toEqual([]);
    await ended(b.studio);
    await ended(c.studio);
    expect(instancesIn(temp)).toEqual([]);
    expect(existsSync(path.join(projectA, ".rdd", "studio.lock"))).toBe(false);
  });
});

describe("SC-005, the server side: a drop that cannot succeed says why and leaves nothing [Guard]", () => {
  it("refuses with a bracketed paste off, over the limits and for a file that is not an image, and writes and keeps nothing for any of them", async () => {
    const temp = scratch("rdd-att-tmp-");
    const off = await start(temp, { keepBracketed: false, attachments: { tuning: { imageBytes: 1024, imagesPerTerminal: 2 } } });
    // Bracketed paste was never turned on in this terminal
    expect(await sendImage(off.wire, off.session, png(100))).toMatchObject({ outcome: "refused", reason: "no-paste" });
    await bracketedOn(off.wire, off.session);
    const mark = captured(off).length;
    expect(await sendImage(off.wire, off.session, png(2000))).toMatchObject({ reason: "too-large" });
    expect(await sendImage(off.wire, off.session, Buffer.from("this is text and not an image, long enough"))).toMatchObject({ reason: "unsupported" });
    expect((await sendImage(off.wire, off.session, png(100)))["outcome"]).toBe("delivered");
    expect((await sendImage(off.wire, off.session, jpeg(100)))["outcome"]).toBe("delivered");
    expect(await sendImage(off.wire, off.session, png(100))).toMatchObject({ reason: "limit", which: "images" });
    expect(imagesIn(temp)).toHaveLength(2);
    await until(() => pasteOf(captured(off).subarray(mark)).length === 2, "the two pastes");
    // Every other session still answers
    const other = await newAgentTerminal(off.wire);
    await type(off.wire, other, "say alive\r");
    await until(() => bytesText(off.wire, other).includes("alive"), "another terminal to answer");
    await ended(off.studio);
  });

  it("answers storage and writes nothing when the temporary directory cannot be written, and Studio and its terminals still work", async () => {
    const temp = scratch("rdd-att-tmp-");
    const locked = path.join(temp, "locked");
    mkdirSync(locked);
    chmodSync(locked, 0o500);
    try {
      const one = await start(temp, { attachments: { root: locked } });
      const before = captured(one).length;
      expect(await sendImage(one.wire, one.session, png())).toMatchObject({ outcome: "refused", reason: "storage" });
      expect(captured(one).length).toBe(before);
      await type(one.wire, one.session, "\rsay fine\r");
      await until(() => bytesText(one.wire, one.session).includes("fine"), "the terminal to answer");
      await ended(one.studio);
    } finally {
      chmodSync(locked, 0o700);
    }
  });

  it("drops a transfer whose connection is lost in the middle: no file, no paste", async () => {
    const temp = scratch("rdd-att-tmp-");
    const one = await start(temp);
    const before = captured(one).length;
    one.wire.send({ type: "image-begin", id: 900, session: one.session, size: 5000 });
    await one.wire.until(() => one.wire.of("image-ready").length > 0, "the image to be accepted");
    one.wire.sendBinary(frameOf(900, 0, png(1000)));
    one.wire.drop();
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(imagesIn(temp)).toEqual([]);
    expect(captured(one).length).toBe(before);
    await ended(one.studio);
  });
});

describe("VC-16: four 10 MiB transfers at once hold at most the bound in the server's own memory, and give it back", () => {
  it("does not grow beyond a gross bound above its working size, the observed figures being recorded (the bound itself is by construction)", async () => {
    const temp = scratch("rdd-att-tmp-");
    const one = await start(temp);
    const rss = (): number => Number(execFileSync("/bin/ps", ["-o", "rss=", "-p", String(one.studio.child.pid)]).toString().trim()) / 1024;
    const sessions = [one.session];
    const wires = [one.wire];
    for (let i = 1; i < 4; i += 1) {
      const wire = await authWire(one.port, one.cookie, one.capability);
      wires.push(wire);
      const session = await newAgentTerminal(wire);
      await type(wire, session, "capture\r");
      await until(() => bytesText(wire, session).includes("capturing"), "the agent to capture");
      await bracketedOn(wire, session);
      sessions.push(session);
    }
    const data = Buffer.concat([png(), Buffer.alloc(10 * 1024 * 1024 - 300, 9)]);
    // A first image warms the server up, so that the baseline is its working size
    expect((await sendImage(wires[0] as Wire, sessions[0] as string, png(1000)))["outcome"]).toBe("delivered");
    await new Promise((resolve) => setTimeout(resolve, 300));
    const baseline = rss();
    const round = async (): Promise<number> => {
      let peak = rss();
      const sampler = setInterval(() => (peak = Math.max(peak, rss())), 25);
      const results = await Promise.all(wires.map((wire, index) => sendImage(wire, sessions[index] as string, data)));
      clearInterval(sampler);
      peak = Math.max(peak, rss());
      expect(results.map((result) => result["outcome"])).toEqual(["delivered", "delivered", "delivered", "delivered"]);
      await new Promise((resolve) => setTimeout(resolve, 500));
      return peak;
    };
    const peaks: number[] = [];
    for (let i = 0; i < 3; i += 1) peaks.push(await round());
    console.info(`VC-16 server process: baseline ${baseline.toFixed(1)} MiB; peaks of three rounds of four 10 MiB transfers at once: ${peaks.map((peak) => peak.toFixed(1)).join(", ")} MiB (the size of the process, which includes memory that was freed and not yet collected or returned to the system, so it is an observation and no tight bound). The bound itself is by construction: a transfer holds one buffer of its declared size, at most 10 MiB, and the instance admits four (the store's accounting, unit-tested); that nothing is retained is checked in the process of the tests (attachments-performance: the memory returns to its starting size after a collection). A gross failure (more than four times the bound) is what is asserted here.`);
    for (const peak of peaks) expect(peak - baseline).toBeLessThanOrEqual(160);
    await ended(one.studio);
  });
});
