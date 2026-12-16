import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { appendFileSync, chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { installGlobalStyle, npmEnvironment } from "./harness/install.js";
import { platformEvidence } from "./harness/platform.js";
import { sha256OfBytes } from "./inventory.js";
import { LOOPBACK_SANDBOX_PROFILE, evaluateIsolation, macosLoopbackControl } from "./isolation.js";
import type { ControlStep, IsolationOutcome } from "./isolation.js";
import type { RunRecord } from "./evidence.js";
import { checkInstalledDocuments, answer, claim, digests, launch } from "./document-run.js";
import type { Launched } from "./document-run.js";
import { checkInstalledTerminals } from "./terminal-run.js";
import { checkInstalledRecords } from "./records-run.js";
import { checkInstalledCommands } from "./commands-run.js";
import { checkInstalledArchive } from "./archive-run.js";
import { checkInstalledTree } from "./tree-run.js";
import { checkInstalledSession } from "./session-run.js";

// The verification of Studio from an installed package (Story v2/002, FR-032, AC-041, AC-040): the package that was
// installed by the existing offline procedure is started from an unrelated working directory in an initialized
// project, with every non-loopback connection blocked and loopback permitted, and driven with the bytes a browser
// would send. The same checks serve the installed-package tests and the finalization run that records the evidence.
// No browser is involved, and no agent is started.

export interface StudioCheck {
  readonly id: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface StudioChecksInput {
  /** The installed `bin/rdd.js`. */
  readonly script: string;
  /** An initialized project (a copy that this run may start Studio in). */
  readonly project: string;
  /** An empty home directory for the run. */
  readonly home: string;
  /** A working directory that is not the project and not the package. */
  readonly unrelatedDirectory: string;
  /** The block to run inside; undefined runs unblocked (then no isolation claim can be made). */
  readonly block?: IsolationOutcome;
  /** The node executable (default: this one). */
  readonly node?: string;
}

interface Reply {
  readonly status: number;
  readonly headers: Map<string, string[]>;
  readonly body: string;
}

const FIXED_REFUSAL = 'This request was refused. Open the address printed by "rdd studio" in the project.\n';

function exchange(port: number, text: string, idleMs = 700): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    let received = "";
    let timer: NodeJS.Timeout | undefined;
    const done = (): void => {
      if (timer !== undefined) clearTimeout(timer);
      socket.destroy();
      resolve(received);
    };
    const arm = (): void => {
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(done, idleMs);
    };
    // The body of /api/project holds the project's path, which can contain any character; the headers are ASCII.
    socket.setEncoding("utf8");
    socket.on("connect", () => {
      socket.write(text, "latin1");
      arm();
    });
    socket.on("data", (chunk: string) => {
      received += chunk;
      arm();
    });
    socket.on("close", done);
    socket.on("error", (error) => {
      if (timer !== undefined) clearTimeout(timer);
      reject(error);
    });
  });
}

function parse(raw: string): Reply {
  const split = raw.indexOf("\r\n\r\n");
  const [statusLine = "", ...lines] = (split === -1 ? raw : raw.slice(0, split)).split("\r\n");
  const headers = new Map<string, string[]>();
  for (const line of lines) {
    const colon = line.indexOf(":");
    if (colon > 0) headers.set(line.slice(0, colon).toLowerCase(), [...(headers.get(line.slice(0, colon).toLowerCase()) ?? []), line.slice(colon + 1).trim()]);
  }
  return { status: Number(/^HTTP\/1\.[01] (\d{3})/.exec(statusLine)?.[1] ?? 0), headers, body: split === -1 ? "" : raw.slice(split + 4) };
}

async function get(port: number, target: string, headers: string[] = []): Promise<Reply> {
  return parse(await exchange(port, [`GET ${target} HTTP/1.1`, `Host: 127.0.0.1:${String(port)}`, ...headers, "Connection: close", "", ""].join("\r\n")));
}

interface Channel {
  readonly status: number;
  readonly frames: string[];
  readonly closed: Promise<{ code: number; reason: string }>;
  readonly socket: net.Socket;
}

function openChannel(port: number, headers: string[]): Promise<Channel> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const frames: string[] = [];
    let buffer = Buffer.alloc(0);
    let head = false;
    let settle: (value: { code: number; reason: string }) => void = () => undefined;
    const closed = new Promise<{ code: number; reason: string }>((resolveClosed) => (settle = resolveClosed));
    const channel = { status: 0, frames, closed, socket };
    socket.on("error", () => undefined);
    socket.on("connect", () => socket.write(["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${String(port)}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", ...headers, "", ""].join("\r\n")));
    socket.on("data", (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!head) {
        const end = buffer.indexOf("\r\n\r\n");
        if (end === -1) return;
        channel.status = Number(/^HTTP\/1\.1 (\d{3})/.exec(buffer.subarray(0, end).toString("latin1"))?.[1] ?? 0);
        buffer = buffer.subarray(end + 4);
        head = true;
        resolve(channel);
        if (channel.status !== 101) return settle({ code: 0, reason: "" });
      }
      for (;;) {
        if (buffer.length < 2) return;
        const opcode = (buffer[0] ?? 0) & 0x0f;
        let length = (buffer[1] ?? 0) & 0x7f;
        let offset = 2;
        if (length === 126) {
          if (buffer.length < 4) return;
          length = buffer.readUInt16BE(2);
          offset = 4;
        } else if (length === 127) {
          if (buffer.length < 10) return;
          length = Number(buffer.readBigUInt64BE(2));
          offset = 10;
        }
        if (buffer.length < offset + length) return;
        const payload = buffer.subarray(offset, offset + length);
        buffer = buffer.subarray(offset + length);
        if (opcode === 1) frames.push(payload.toString("utf8"));
        else if (opcode === 8) settle({ code: payload.length >= 2 ? payload.readUInt16BE(0) : 1005, reason: payload.subarray(2).toString("utf8") });
      }
    });
    socket.on("close", () => settle({ code: 1006, reason: "" }));
    setTimeout(() => reject(new Error("the channel did not answer")), 10_000).unref();
  });
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function snapshot(root: string): string {
  const lines: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = path.join(directory, entry.name);
      lines.push(`${path.relative(root, full)}:${entry.isDirectory() ? "d" : String(readFileSync(full).length)}`);
      if (entry.isDirectory()) walk(full);
    }
  };
  walk(root);
  return lines.join("\n");
}

interface Running {
  readonly child: ChildProcess;
  output(): string;
  errors(): string;
  done: Promise<{ code: number | null; signal: NodeJS.Signals | null; stdout: string; stderr: string }>;
}

function start(input: StudioChecksInput, args: string[], env: NodeJS.ProcessEnv, profile: string | undefined): Running {
  const node = input.node ?? process.execPath;
  const argv = [input.script, "--cwd", input.project, "studio", ...args];
  const [command, commandArgs] = profile !== undefined ? ["sandbox-exec", ["-p", profile, node, ...argv]] : [node, argv];
  const child = spawn(command, commandArgs, { cwd: input.unrelatedDirectory, env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout?.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
  child.stderr?.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
  const done = new Promise<{ code: number | null; signal: NodeJS.Signals | null; stdout: string; stderr: string }>((resolve) => child.on("close", (code, signal) => resolve({ code, signal, stdout, stderr })));
  return { child, output: () => stdout, errors: () => stderr, done };
}

async function waitFor(condition: () => boolean, ms = 15_000): Promise<boolean> {
  for (let waited = 0; waited < ms && !condition(); waited += 20) await sleep(20);
  return condition();
}

/**
 * Runs the checks of the installed Studio. Each check says what it saw. A missing block (or one that was not shown effective) is
 * itself a failed check, so that no run can claim a network-isolation result it did not have.
 */
export async function checkInstalledStudio(input: StudioChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  const blocked = input.block?.effective === true;
  check("network-block", blocked, blocked ? "every non-loopback connection is blocked and loopback is permitted (positive control passed)" : `no effective block: ${input.block?.reason ?? "none was given"}`);

  // Fake native add-ons that record that they were loaded: Studio must not load them (ws's switches, PA-1 D-4).
  const trap = mkdtempSync(path.join(os.tmpdir(), "rdd-addon-trap-"));
  const mark = path.join(trap, "mark");
  for (const name of ["bufferutil", "utf-8-validate"]) {
    mkdirSync(path.join(trap, "node_modules", name), { recursive: true });
    writeFileSync(path.join(trap, "node_modules", name, "index.js"), `require("node:fs").appendFileSync(process.env.RDD_ADDON_MARK, ${JSON.stringify(`${name}\n`)});\nexports.mask = () => undefined; exports.unmask = () => undefined; module.exports.isValidUTF8 = () => true;\n`);
  }
  const env: NodeJS.ProcessEnv = { HOME: input.home, PATH: [path.dirname(input.node ?? process.execPath), "/usr/bin", "/bin"].join(path.delimiter), NODE_PATH: path.join(trap, "node_modules"), RDD_ADDON_MARK: mark };
  const lock = path.join(input.project, ".rdd", "studio.lock");
  const before = snapshot(input.project);
  const homeBefore = snapshot(input.home);

  let first: Running | undefined;
  let channel: Channel | undefined;
  try {
    first = start(input, ["--no-open"], env, blocked ? LOOPBACK_SANDBOX_PROFILE : undefined);
    const ready = await waitFor(() => /Press Ctrl-C to stop Studio\./.test(first?.output() ?? ""));
    const output = first.output();
    const address = /^Address: (http:\/\/127\.0\.0\.1:(\d+)\/)$/m.exec(output);
    const launch = /^Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})$/m.exec(output);
    const port = Number(address?.[2] ?? 0);
    check("starts-and-reports", ready && address !== null && launch !== null && output.includes(`for the project at "${realpathSync(input.project)}".`), ready ? `reported ${address?.[1] ?? "no address"} for ${realpathSync(input.project)}, from ${input.unrelatedDirectory}` : `no ready output: ${output.slice(0, 200)}`);
    if (port === 0 || launch?.[1] === undefined) throw new Error("not serving");

    const url = new URL(launch[1]);
    const session = await get(port, url.pathname + url.search, ["Sec-Fetch-Site: none"]);
    const cookie = (session.headers.get("set-cookie")?.[0] ?? "").split(";")[0] ?? "";
    check("session-established", session.status === 303 && /^\/#rdd-terminal-claim=[A-Za-z0-9_-]{43}$/.test(session.headers.get("location")?.[0] ?? "") && /^rdd-studio-\d+=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; SameSite=Strict$/.test(session.headers.get("set-cookie")?.[0] ?? ""), `launch address: ${String(session.status)}`);
    const page = await get(port, "/", [`Cookie: ${cookie}`]);
    const script = await get(port, "/assets/studio.js", [`Cookie: ${cookie}`]);
    const style = await get(port, "/assets/studio.css", [`Cookie: ${cookie}`]);
    const identity = await get(port, "/api/project", [`Cookie: ${cookie}`]);
    let parsed: { name?: unknown; root?: unknown; instance?: unknown } = {};
    try {
      parsed = JSON.parse(identity.body) as typeof parsed;
    } catch {
      // The check below reports it.
    }
    check("page-assets-and-identity", page.status === 200 && script.status === 200 && style.status === 200 && page.headers.has("content-security-policy") && parsed.root === realpathSync(input.project) && parsed.name === path.basename(realpathSync(input.project)), `page ${String(page.status)}, script ${String(script.status)}, style ${String(style.status)}, identity ${JSON.stringify(parsed.name)}`);
    const refused = await get(port, "/api/project");
    check("refuses-without-credential", refused.status === 403 && refused.body === FIXED_REFUSAL, `without the session: ${String(refused.status)}`);
    channel = await openChannel(port, [`Origin: http://127.0.0.1:${String(port)}`, `Cookie: ${cookie}`]);
    await sleep(150);
    check("channel-hello", channel.status === 101 && channel.frames[0] === JSON.stringify({ type: "hello", instance: parsed.instance }), `channel ${String(channel.status)}, first frame ${channel.frames[0] ?? "none"}`);

    // A second launch for the same project fails naming the running instance.
    const second = start(input, ["--no-open"], env, blocked ? LOOPBACK_SANDBOX_PROFILE : undefined);
    const outcome = await second.done;
    const named = `Studio is already running for this project at http://127.0.0.1:${String(port)}/ (process ${String(first.child.pid)})`;
    check("second-launch-refused", outcome.code === 1 && outcome.stderr === `rdd: error: ${named}\n`, `exit ${String(outcome.code)}: ${outcome.stderr.trim()}`);
    check("first-keeps-serving", (await get(port, "/api/project", [`Cookie: ${cookie}`])).status === 200, "the first instance still answers");

    // The graceful stop.
    const begun = Date.now();
    first.child.kill("SIGTERM");
    const ended = await first.done;
    const closed = await Promise.race([channel.closed, sleep(5000).then(() => ({ code: -1, reason: "no close" }))]);
    check("stops-on-sigterm", ended.code === 0 && ended.signal === null && ended.stdout.endsWith("Studio stopped.\n") && ended.stderr === "" && Date.now() - begun < 5000, `exit ${String(ended.code)} in ${String(Date.now() - begun)} ms`);
    check("channel-closed-normally", closed.code === 4001 && closed.reason === "stopped", `close ${String(closed.code)} ${closed.reason}`);
    check("state-removed", !existsSync(lock) && (await refusedConnection(port)) && snapshot(input.project) === before, "the lock file is gone, the port is free and the project is as it was");
  } catch (error) {
    check("run-completed", false, error instanceof Error ? error.message : "failed");
  } finally {
    channel?.socket.destroy();
    if (first !== undefined && first.child.exitCode === null && first.child.signalCode === null) first.child.kill("SIGKILL");
  }
  check("no-native-add-on-loaded", !existsSync(mark), existsSync(mark) ? `loaded: ${readFileSync(mark, "utf8").trim().split("\n").join(", ")}` : "ws did not load bufferutil or utf-8-validate from the surrounding environment");
  check("nothing-outside-the-project", snapshot(input.home) === homeBefore, "the home directory is as it was");
  rmSync(trap, { recursive: true, force: true });
  return checks;
}

function refusedConnection(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    socket.once("connect", () => (socket.destroy(), resolve(false)));
    socket.once("error", () => resolve(true));
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Studio's observation of `knowledge/` from the installed package (Story v2/003, FR-031, AC-030, PD-8). The same installed
// package, started the same way (an unrelated working directory, the loopback-permitting block), is driven with the bytes a
// page-less client would send. No browser is involved and no agent is started. The page's view is a function of the messages,
// so the checks apply them with a reference rule and compare the result with an independent scan of the disk (no product code)
// and with the complete `state` that a new connection receives.
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The block of the Studio runs plus a denial of the system's change-notification service: the watch starts and then fails
 * asynchronously with a real error, so the failure is produced without any test seam (plan PD-8; research probe).
 */
export const FSEVENTS_DENYING_PROFILE = `${LOOPBACK_SANDBOX_PROFILE}(deny mach-lookup (global-name "com.apple.FSEvents"))`;

const WATCH_PROBE = `
const fs = require("node:fs");
const dir = process.argv[1];
let result = "none";
try {
  const watcher = fs.watch(dir, { recursive: true, persistent: false }, () => { if (result === "none") result = "event"; });
  watcher.on("error", (error) => { result = "error " + error.code; });
} catch (error) { result = "throw " + error.code; }
setTimeout(() => fs.writeFileSync(dir + "/probe.txt", "x"), 300);
setTimeout(() => { console.log(result); process.exit(0); }, 2500);
`;

/**
 * The control of the profile that denies the change notifications: the block still permits loopback and blocks everything
 * else (the steps of the loopback control, run under this profile), a recursive watch delivers an event outside any profile and
 * under the plain block, and under this profile it reports an error and delivers nothing. Only then is the failure of the
 * watch attributed to the denial, and only then can a run claim that it saw a real failure.
 */
export async function macosFsEventsDenialControl(): Promise<IsolationOutcome> {
  const base = await macosLoopbackControl(FSEVENTS_DENYING_PROFILE);
  if (process.platform !== "darwin" || base.steps.length === 0) return base;
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-fsevents-control-"));
  try {
    const probe = (profile?: string): string => {
      const argv = profile === undefined ? [process.execPath, ["-e", WATCH_PROBE, directory]] : ["sandbox-exec", ["-p", profile, process.execPath, "-e", WATCH_PROBE, directory]];
      return spawnSync(argv[0] as string, argv[1] as string[], { encoding: "utf8", timeout: 20_000 }).stdout.trim();
    };
    const outside = probe();
    const plain = probe(LOOPBACK_SANDBOX_PROFILE);
    const denied = probe(FSEVENTS_DENYING_PROFILE);
    const steps: ControlStep[] = [
      { name: "watch-works-outside", passed: outside === "event", detail: `a recursive watch outside any profile: ${outside}` },
      { name: "watch-works-under-the-plain-block", passed: plain === "event", detail: `a recursive watch under the plain loopback block: ${plain}` },
      { name: "watch-fails-under-the-denial", passed: /^error [A-Z0-9_]+$/.test(denied), detail: `a recursive watch under the profile that denies the change notifications: ${denied}` },
    ];
    return evaluateIsolation("sandbox-exec", [...base.steps, ...steps]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

interface WireNode {
  name: string;
  type: string;
  size?: number;
  indicator?: string;
  unreadable?: true;
  hidden?: number;
  children?: WireNode[];
}
interface WireArea {
  presence: string;
  node?: WireNode;
  incomplete?: unknown;
}
interface Status {
  kind: string;
  reason?: string;
}
interface View {
  seq: number;
  status: Status;
  areas: Record<string, WireArea>;
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function nodeAt(root: WireNode | undefined, segments: string[]): WireNode | undefined {
  let current = root;
  for (const segment of segments) current = current?.children?.find((child) => child.name === segment);
  return current;
}

/** The reference rule for what a page holds: the first `state`, then every `changes` in order. A gap or a misfit throws. */
function viewOf(frames: readonly string[]): View | undefined {
  let view: View | undefined;
  for (const frame of frames) {
    const message = JSON.parse(frame) as Record<string, unknown>;
    if (message["type"] === "state") view = { seq: message["seq"] as number, status: message["status"] as Status, areas: clone(message["areas"] as Record<string, WireArea>) };
    else if (message["type"] === "changes") {
      if (view === undefined) throw new Error("changes arrived before any state");
      if (message["base"] !== view.seq) throw new Error(`a gap: changes based on ${String(message["base"])} after ${String(view.seq)}`);
      view = { seq: message["seq"] as number, status: message["status"] as Status, areas: view.areas };
      for (const op of message["ops"] as Array<Record<string, unknown>>) {
        if (op["op"] === "clear") view.areas = {};
        else if (op["op"] === "area") {
          const area = op["area"] as string;
          const existing = view.areas[area];
          view.areas[area] = { presence: op["presence"] as string, ...(op["presence"] === "present" && existing?.node !== undefined ? { node: existing.node } : {}), ...(op["incomplete"] === undefined ? {} : { incomplete: op["incomplete"] }) };
        } else {
          const full = op["path"] as string;
          const [area = "", ...segments] = full.split("/");
          const state = view.areas[area] ?? { presence: "present" };
          if (op["op"] === "put") {
            if (segments.length === 0) view.areas[area] = { ...state, presence: "present", node: clone(op["node"] as WireNode) };
            else {
              const parent = nodeAt(state.node, segments.slice(0, -1));
              if (parent === undefined) throw new Error(`an operation does not fit: no parent for ${full}`);
              const name = segments[segments.length - 1] as string;
              parent.children = (parent.children ?? []).filter((child) => child.name !== name).concat(clone(op["node"] as WireNode));
              parent.children.sort((a, b) => (a.name < b.name ? -1 : 1));
            }
          } else {
            const parent = nodeAt(state.node, segments.slice(0, -1));
            if (parent?.children === undefined) throw new Error(`an operation does not fit: no parent for ${full}`);
            const name = segments[segments.length - 1] as string;
            parent.children = parent.children.filter((child) => child.name !== name);
          }
        }
      }
    }
  }
  return view;
}

/** An independent scan of `knowledge/` by plain filesystem calls (no product code), in the wire form without indicators. */
function diskArea(root: string, area = "knowledge"): WireArea {
  const base = path.join(root, area);
  let stat;
  try {
    stat = lstatSync(base);
  } catch {
    return { presence: "absent" };
  }
  if (stat.isSymbolicLink()) return { presence: "symbolic" };
  if (!stat.isDirectory()) return { presence: "not-directory" };
  const read = (directory: string, name: string): WireNode => {
    const children: WireNode[] = [];
    let unreadable = false;
    try {
      for (const entry of readdirSync(directory)) {
        const full = path.join(directory, entry);
        const info = lstatSync(full);
        if (info.isSymbolicLink()) children.push({ name: entry, type: "symbolic" });
        else if (info.isDirectory()) children.push(read(full, entry));
        else if (info.isFile()) children.push({ name: entry, type: "file", size: info.size });
        else children.push({ name: entry, type: "other" });
      }
    } catch {
      unreadable = true;
    }
    children.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return unreadable ? { name, type: "directory", unreadable: true } : { name, type: "directory", children };
  };
  return { presence: "present", node: read(base, area) };
}

const withoutIndicators = (value: unknown): string => JSON.stringify(value ?? null, (key, inner: unknown) => (key === "indicator" ? undefined : inner));

/** A fixture beneath `knowledge/` of an initialized project: nested folders, an empty folder, names that are not ASCII, a link to an unrelated folder, a FIFO and a file nobody may open. */
function buildObservationFixture(project: string, outside: string): void {
  const root = path.join(project, "knowledge", "observed fixture");
  mkdirSync(path.join(root, "alpha", "deep"), { recursive: true });
  mkdirSync(path.join(root, "empty"));
  mkdirSync(path.join(root, "with space"));
  writeFileSync(path.join(root, "alpha", "notes.md"), "twelve bytes");
  writeFileSync(path.join(root, "alpha", "deep", "leaf.txt"), "leaf");
  writeFileSync(path.join(root, "with space", "ünï ✓ 日本.md"), "unicode name");
  writeFileSync(path.join(outside, "must-not-appear.txt"), "behind the link");
  symlinkSync(outside, path.join(root, "link-out"));
  spawnSync("mkfifo", [path.join(root, "pipe")]);
  writeFileSync(path.join(root, "locked.txt"), "nobody may open this");
  chmodSync(path.join(root, "locked.txt"), 0o000);
}

interface Instance {
  readonly running: Running;
  readonly port: number;
  readonly cookie: string;
  readonly ready: string;
}

async function launchInstance(input: StudioChecksInput, env: NodeJS.ProcessEnv, profile: string): Promise<Instance> {
  const running = start(input, ["--no-open"], env, profile);
  const ready = await waitFor(() => /Press Ctrl-C to stop Studio\./.test(running.output()));
  const output = running.output();
  const address = /^Address: (http:\/\/127\.0\.0\.1:(\d+)\/)$/m.exec(output);
  const launch = /^Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})$/m.exec(output);
  if (!ready || address === null || launch?.[1] === undefined) {
    running.child.kill("SIGKILL");
    throw new Error(`Studio did not report that it serves: ${output.slice(0, 200)} ${running.errors().slice(0, 200)}`);
  }
  const port = Number(address[2]);
  const url = new URL(launch[1]);
  const session = await get(port, url.pathname + url.search, ["Sec-Fetch-Site: none"]);
  const cookie = (session.headers.get("set-cookie")?.[0] ?? "").split(";")[0] ?? "";
  if (session.status !== 303 || cookie === "") {
    running.child.kill("SIGKILL");
    throw new Error(`the launch address did not establish a session: ${String(session.status)}`);
  }
  return { running, port, cookie, ready: output };
}

async function connectTo(instance: Instance): Promise<Channel> {
  const channel = await openChannel(instance.port, [`Origin: http://127.0.0.1:${String(instance.port)}`, `Cookie: ${instance.cookie}`]);
  if (channel.status !== 101) throw new Error(`the channel did not open: ${String(channel.status)}`);
  return channel;
}

/** Waits until `condition` holds; returns the milliseconds it took, or -1 when it did not hold within `ms`. */
async function until(condition: () => boolean, ms: number): Promise<number> {
  const started = Date.now();
  while (!condition()) {
    if (Date.now() - started > ms) return -1;
    await sleep(15);
  }
  return Date.now() - started;
}

const safely = <T>(compute: () => T): T | undefined => {
  try {
    return compute();
  } catch {
    return undefined;
  }
};

/** The environment of an observation run: nothing the shipped command should read, and the names of every seam of the test commands, so that a reachable seam would change what the run sees. */
function observationEnvironment(input: StudioChecksInput, scratch: string, withSeamNames: boolean): NodeJS.ProcessEnv {
  const environment: NodeJS.ProcessEnv = { HOME: input.home, PATH: [path.dirname(input.node ?? process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
  if (withSeamNames) {
    const mode = path.join(scratch, "watch-mode");
    writeFileSync(mode, "silent");
    environment["RDD_FIXTURE_OBS_HOLD"] = path.join(scratch, "never-created");
    environment["RDD_FIXTURE_OBS_WATCH_MODE"] = mode;
    environment["RDD_FIXTURE_OBS_INTERVALS"] = JSON.stringify({ fullMs: 600_000, quietMs: 600_000, maxHintMs: 600_000 });
    environment["RDD_FIXTURE_HEARTBEAT_MS"] = "1";
  }
  return environment;
}

function filesUnder(directory: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) found.push(...filesUnder(full));
    else if (entry.isFile()) found.push(full);
  }
  return found;
}

export interface ObservationChecksInput extends StudioChecksInput {
  /** A second initialized project (a copy): the run that loses its change notifications uses it. */
  readonly failureProject: string;
  /** The profile of the failing run (default: the plain block with the change notifications denied). A run with the plain block must fail its check. */
  readonly failureProfile?: string;
}

/**
 * The checks of Studio's observation from the installed package (AC-001, a selection of AC-013, AC-005, the failure of AC-018,
 * AC-031, AC-030). Each check says what it saw.
 */
export async function checkInstalledObservation(input: ObservationChecksInput): Promise<StudioCheck[]> {
  const checks = await checkObservedChanges(input);
  checks.push(...(await checkWatchFailure({ ...input, project: input.failureProject }, input.failureProfile)));
  return checks;
}

/** The run with working change notifications: the first state, a selection of external changes, links and special files, no seam, nothing printed, a normal stop. */
export async function checkObservedChanges(input: StudioChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  const scratch = mkdtempSync(path.join(os.tmpdir(), "rdd-observation-scratch-"));
  const outside = path.join(scratch, "behind-the-link");
  mkdirSync(outside);
  const profile = input.block?.effective === true ? LOOPBACK_SANDBOX_PROFILE : undefined;
  if (profile === undefined) {
    check("observation-network-block", false, `no effective block: ${input.block?.reason ?? "none was given"}`);
    rmSync(scratch, { recursive: true, force: true });
    return checks;
  }
  buildObservationFixture(input.project, outside);
  const fixture = path.join(input.project, "knowledge", "observed fixture");
  let instance: Instance | undefined;
  const channels: Channel[] = [];
  try {
    instance = await launchInstance(input, observationEnvironment(input, scratch, true), profile);
    const page = await connectTo(instance);
    channels.push(page);
    check("observation-starts", page.status === 101 && (await until(() => page.frames.length >= 2, 5000)) >= 0 && (JSON.parse(page.frames[0] ?? "{}") as { type?: string }).type === "hello" && (JSON.parse(page.frames[1] ?? "{}") as { type?: string }).type === "state", `the channel opened and its first messages were ${page.frames.slice(0, 3).map((frame) => (JSON.parse(frame) as { type?: string }).type ?? "?").join(", ")}`);

    const reached = await until(() => safely(() => viewOf(page.frames)?.status.kind) === "current", 10_000);
    check("observation-current", reached >= 0, reached >= 0 ? `the status was current after ${String(reached)} ms` : `the status never became current: ${JSON.stringify(safely(() => viewOf(page.frames)?.status))}`);

    // AC-001: what a client that connects after the scan receives first is exactly the fixture beneath `knowledge/`, and no other area.
    const fresh = await connectTo(instance);
    channels.push(fresh);
    await until(() => fresh.frames.length >= 2, 5000);
    const first = JSON.parse(fresh.frames[1] ?? "{}") as { type?: string; areas?: Record<string, WireArea>; status?: Status };
    const expected = withoutIndicators(diskArea(input.project));
    check("observation-first-state", first.type === "state" && JSON.stringify(Object.keys(first.areas ?? {})) === JSON.stringify(["knowledge"]) && first.status?.kind === "current" && withoutIndicators(first.areas?.["knowledge"]) === expected, first.type === "state" ? `a new client's first state named ${JSON.stringify(Object.keys(first.areas ?? {}))}, status ${first.status?.kind ?? "?"}, equal to the disk beneath knowledge/: ${String(withoutIndicators(first.areas?.["knowledge"]) === expected)}` : `the second message was ${first.type ?? "none"}`);

    // AC-005 and AC-002: facts only; a link is a link, a FIFO and a file nobody may open are listed and never opened.
    const area = safely(() => viewOf(page.frames)?.areas["knowledge"]);
    const entries = nodeAt(area?.node, ["observed fixture"])?.children ?? [];
    const link = entries.find((entry) => entry.name === "link-out");
    const pipe = entries.find((entry) => entry.name === "pipe");
    const locked = entries.find((entry) => entry.name === "locked.txt");
    check("observation-metadata-only", link?.type === "symbolic" && link.children === undefined && pipe?.type === "other" && locked?.type === "file" && locked.size === 20 && !JSON.stringify(area).includes("must-not-appear"), `link ${link?.type ?? "missing"}, pipe ${pipe?.type ?? "missing"}, unreadable file ${locked?.type ?? "missing"} of ${String(locked?.size)} bytes; nothing behind the link appears`);

    // A selection of AC-013: a new file, an edit, a renamed folder, a deleted subtree; each reaches the page as `changes` and equals a fresh scan.
    const before = page.frames.length;
    const sample: Array<[string, () => void]> = [
      ["a new file", () => writeFileSync(path.join(fixture, "alpha", "created.md"), "created")],
      ["an edit", () => appendFileSync(path.join(fixture, "alpha", "notes.md"), " and more")],
      ["a renamed folder", () => renameSync(path.join(fixture, "with space"), path.join(fixture, "renamed ü"))],
      ["a deleted subtree", () => rmSync(path.join(fixture, "alpha", "deep"), { recursive: true })],
    ];
    const timings: string[] = [];
    let allEqual = true;
    for (const [label, act] of sample) {
      act();
      const took = await until(() => safely(() => withoutIndicators(viewOf(page.frames)?.areas["knowledge"]) === withoutIndicators(diskArea(input.project))) === true, 5000);
      timings.push(`${label}: ${took >= 0 ? `${String(took)} ms` : "not within 5 s"}`);
      if (took < 0) allEqual = false;
    }
    const viewed = safely(() => viewOf(page.frames));
    const snapshotAgain = await connectTo(instance);
    channels.push(snapshotAgain);
    await until(() => snapshotAgain.frames.length >= 2, 5000);
    const complete = JSON.parse(snapshotAgain.frames[1] ?? "{}") as { areas?: Record<string, WireArea> };
    const incremental = page.frames.slice(before).filter((frame) => (JSON.parse(frame) as { type?: string }).type === "changes").length;
    check("observation-changes-equal-fresh-scan", allEqual && incremental >= 1 && JSON.stringify(viewed?.areas) === JSON.stringify(complete.areas), `${timings.join("; ")}; ${String(incremental)} changes messages applied in order; the view equals the complete state of a new connection (indicators included): ${String(JSON.stringify(viewed?.areas) === JSON.stringify(complete.areas))}`);

    // FR-031, AC-031: the names of every seam of the test commands were in the environment, and none changed what the run saw; the package names none.
    const packageRoot = path.dirname(path.dirname(input.script));
    const named = ["dist", "lib", "bin"].flatMap((directory) => (existsSync(path.join(packageRoot, directory)) ? filesUnder(path.join(packageRoot, directory)) : [])).filter((file) => readFileSync(file, "utf8").includes("RDD_FIXTURE"));
    const heartbeats = page.frames.filter((frame) => (JSON.parse(frame) as { type?: string }).type === "heartbeat").length;
    check("observation-no-seam-reachable", named.length === 0 && reached >= 0 && allEqual && heartbeats < 20, `the environment named the held first scan, silent notifications, long intervals and a 1 ms heartbeat; the first scan finished, changes arrived in time and ${String(heartbeats)} heartbeats were seen; ${named.length === 0 ? "no installed file names a test seam" : `seam names found in ${named.map((file) => path.relative(packageRoot, file)).join(", ")}`}`);

    // Nothing is printed by the observation, and the stop is the normal one.
    const atReady = instance.ready;
    const begun = Date.now();
    instance.running.child.kill("SIGTERM");
    const ended = await instance.running.done;
    const closed = await Promise.race([page.closed, sleep(5000).then(() => ({ code: -1, reason: "no close" }))]);
    check("observation-prints-nothing-and-stops", ended.code === 0 && ended.signal === null && ended.stdout === `${atReady}Studio stopped.\n` && ended.stderr === "" && Date.now() - begun < 5000 && closed.code === 4001 && closed.reason === "stopped", `exit ${String(ended.code)} in ${String(Date.now() - begun)} ms; standard output after the report was only "Studio stopped."; standard error was ${ended.stderr === "" ? "empty" : "not empty"}; the channel closed with ${String(closed.code)} ${closed.reason}`);
  } catch (error) {
    check("observation-run-completed", false, error instanceof Error ? error.message : "failed");
  } finally {
    for (const channel of channels) channel.socket.destroy();
    if (instance !== undefined && instance.running.child.exitCode === null && instance.running.child.signalCode === null) instance.running.child.kill("SIGKILL");
    rmSync(scratch, { recursive: true, force: true });
  }
  return checks;
}

/**
 * The real failure of the change notifications (AC-018): a second profile denies the system's notification service, the watch
 * fails asynchronously, and Studio says so with a reason class, still converges through its re-examinations, prints nothing
 * and stops normally. With a profile that does not produce the failure the check fails; it never claims a failure it did not see.
 */
export async function checkWatchFailure(input: StudioChecksInput, profile: string = FSEVENTS_DENYING_PROFILE): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  const control = profile === FSEVENTS_DENYING_PROFILE ? await macosFsEventsDenialControl() : await macosLoopbackControl(profile);
  check("observation-fsevents-denial-effective", control.effective, control.effective ? control.steps.map((step) => step.detail).join("; ") : `the profile was not shown to deny the change notifications: ${control.reason ?? "unknown"}`);
  if (!control.effective) return checks;
  const scratch = mkdtempSync(path.join(os.tmpdir(), "rdd-observation-scratch-"));
  const outside = path.join(scratch, "behind-the-link");
  mkdirSync(outside);
  buildObservationFixture(input.project, outside);
  const fixture = path.join(input.project, "knowledge", "observed fixture");
  let instance: Instance | undefined;
  let page: Channel | undefined;
  try {
    instance = await launchInstance(input, observationEnvironment(input, scratch, false), profile);
    page = await connectTo(instance);
    const channel = page;
    const failed = await until(() => safely(() => viewOf(channel.frames)?.status.kind) === "not-current", 8000);
    const status = safely(() => viewOf(channel.frames)?.status);
    const text = channel.frames.join("\n");
    check("observation-watch-failure-reported", failed >= 0 && (status?.reason === "watch-unavailable" || status?.reason === "resources") && !text.includes("EMFILE") && !text.includes(realpathSync(input.project)), failed >= 0 ? `the status became not-current (${status?.reason ?? "no reason"}) after ${String(failed)} ms; no error text and no path in any message` : `the status never became not-current within 8 s (last: ${JSON.stringify(status)})`);
    if (failed < 0) return checks;

    // The state converges by re-examination alone (no notification can arrive), and the status does not read `current` at the end of the run (BR-9).
    await until(() => safely(() => withoutIndicators(viewOf(channel.frames)?.areas["knowledge"]) === withoutIndicators(diskArea(input.project))) === true, 10_000);
    writeFileSync(path.join(fixture, "created while notifications fail.md"), "late");
    const took = await until(() => safely(() => withoutIndicators(viewOf(channel.frames)?.areas["knowledge"]) === withoutIndicators(diskArea(input.project))) === true, 35_000);
    const last = safely(() => viewOf(channel.frames)?.status);
    check("observation-converges-without-notifications", took >= 0 && last?.kind === "not-current", took >= 0 ? `an external change reached the page after ${String(took)} ms although no notification could be delivered (Studio examines completely after each restart of the failed watch and every 20 s), and the status then read ${last?.kind ?? "?"}${last?.reason === undefined ? "" : ` (${last.reason})`}` : "the view did not equal the disk within 35 s");

    const atReady = instance.ready;
    const begun = Date.now();
    instance.running.child.kill("SIGTERM");
    const ended = await instance.running.done;
    check("observation-failure-prints-nothing-and-stops", ended.code === 0 && ended.signal === null && ended.stdout === `${atReady}Studio stopped.\n` && ended.stderr === "" && Date.now() - begun < 5000, `exit ${String(ended.code)} in ${String(Date.now() - begun)} ms; standard output after the report was only "Studio stopped."; standard error was ${ended.stderr === "" ? "empty" : "not empty"}`);
  } catch (error) {
    check("observation-failure-run-completed", false, error instanceof Error ? error.message : "failed");
  } finally {
    page?.socket.destroy();
    if (instance !== undefined && instance.running.child.exitCode === null && instance.running.child.signalCode === null) instance.running.child.kill("SIGKILL");
    rmSync(scratch, { recursive: true, force: true });
  }
  return checks;
}

// ---------------------------------------------------------------------------------------------------------------------
// Installed security and launch, and the readiness figure (Story v2/012, slice 4; FR-004, FR-005, FR-013; AC-003, AC-013; SC-005 steps 1 and 2,
// SC-001 step 1; `Q-008`). Inside the loopback-only block, driven with the bytes a page would send. The refusals are the product's own; nothing
// here decides what Studio should refuse, the checks only ask that each refusal still happens on the installed candidate. The readiness figure is
// recorded, never asserted (PD-1).
// ---------------------------------------------------------------------------------------------------------------------

export interface SecurityChecksInput extends StudioChecksInput {
  /** A second initialized project (a copy): the run that serves two projects at once uses it. */
  readonly secondProject: string;
}

const FORGED_VALUE = "A".repeat(43);

const launchAddressOf = (started: Launched): string | undefined => /^Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})$/m.exec(started.output())?.[1];

/** The kinds of refusal that leave no doubt: the fixed 403 reply and nothing else (no cookie, no body that names anything). */
const isFixedRefusal = (reply: Reply): boolean => reply.status === 403 && reply.body === FIXED_REFUSAL && !reply.headers.has("set-cookie");

async function stopRunning(started: Launched, project: string): Promise<{ code: number | null; ended: boolean; lockGone: boolean }> {
  started.child.kill("SIGTERM");
  const outcome = await Promise.race([started.done, sleep(8000).then(() => undefined)]);
  return { code: outcome?.code ?? null, ended: outcome !== undefined && outcome.signal === null, lockGone: !existsSync(path.join(project, ".rdd", "studio.lock")) };
}

/**
 * The installed Studio's refusals (AC-003, SC-005 steps 1 and 2): another origin on a request and on an upgrade; no session, a forged session and the session
 * of a stopped instance; a launch address used a second time; an upgrade without the cookie, with no protocol switch; a document open of `../` and of an absolute path
 * and of a link out of the project, with nothing sent; and two projects served at once, each only its own identity, both stopping cleanly. Each check says what it saw.
 */
export async function checkInstalledSecurity(input: SecurityChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  const blocked = input.block?.effective === true;
  check("security-network-block", blocked, blocked ? "these checks ran inside the block: every non-loopback connection blocked, loopback permitted (positive control passed)" : `no effective block: ${input.block?.reason ?? "none was given"}`);
  const profile = blocked ? LOOPBACK_SANDBOX_PROFILE : undefined;
  const env: NodeJS.ProcessEnv = { HOME: input.home, PATH: [path.dirname(input.node ?? process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
  const outside = path.join(input.unrelatedDirectory, "security-outside.md");
  const secret = "outside-the-project-secret";
  writeFileSync(outside, `${secret}\n`);
  symlinkSync(outside, path.join(input.project, "knowledge", "escape.md"));
  const secondInput = { ...input, project: input.secondProject };
  const before = digests(input.project);
  const secondBefore = digests(input.secondProject);
  let one: Launched | undefined;
  let two: Launched | undefined;
  let again: Launched | undefined;
  const wires: Array<{ destroy(): void }> = [];
  const channels: Channel[] = [];
  try {
    one = await launch(input, env, profile);
    const port = one.port;

    // 1. The launch address works once.
    const address = launchAddressOf(one);
    const reused = address === undefined ? undefined : await get(port, new URL(address).pathname + new URL(address).search, ["Sec-Fetch-Site: none"]);
    check("security-launch-address-is-single-use", reused !== undefined && isFixedRefusal(reused), reused === undefined ? "the launch address was not printed" : `the launch address used a second time: ${String(reused.status)}, no cookie set, the fixed refusal text`);

    // 2. Another origin: a request and an upgrade, each with a valid session.
    const foreign = await get(port, "/api/project", ["Origin: http://evil.example", `Cookie: ${one.cookie}`]);
    const otherPort = await get(port, "/api/project", [`Origin: http://127.0.0.1:${String(port === 65535 ? 65534 : port + 1)}`, `Cookie: ${one.cookie}`]);
    const foreignUpgrade = await openChannel(port, ["Origin: http://evil.example", `Cookie: ${one.cookie}`]);
    channels.push(foreignUpgrade);
    check("security-foreign-origin-refused", isFixedRefusal(foreign) && isFixedRefusal(otherPort) && foreignUpgrade.status === 403 && foreignUpgrade.frames.length === 0, `another origin on a request: ${String(foreign.status)}; another port's origin: ${String(otherPort.status)}; on an upgrade: ${String(foreignUpgrade.status)} with no frame`);

    // 3. No session, a forged session; an upgrade without the cookie.
    const none = await get(port, "/api/project");
    const forged = await get(port, "/api/project", [`Cookie: rdd-studio-${String(port)}=${FORGED_VALUE}`]);
    const forgedUpgrade = await openChannel(port, [`Origin: http://127.0.0.1:${String(port)}`, `Cookie: rdd-studio-${String(port)}=${FORGED_VALUE}`]);
    const bareUpgrade = await openChannel(port, [`Origin: http://127.0.0.1:${String(port)}`]);
    channels.push(forgedUpgrade, bareUpgrade);
    check("security-no-or-forged-session-refused", isFixedRefusal(none) && isFixedRefusal(forged) && forgedUpgrade.status === 403 && bareUpgrade.status === 403 && forgedUpgrade.frames.length === 0 && bareUpgrade.frames.length === 0, `no session: ${String(none.status)}; a forged session: ${String(forged.status)}; an upgrade with a forged session: ${String(forgedUpgrade.status)}; an upgrade without the cookie: ${String(bareUpgrade.status)}; no protocol switch and no frame`);

    // 4. Documents outside the project: nothing is sent.
    const session = await claim(one);
    wires.push(session.wire);
    const sent = (): string => [...session.wire.texts.map((message) => JSON.stringify(message)), ...session.wire.binary.map((data) => data.toString("latin1"))].join("\n");
    const requests: Array<[string, string]> = [
      ["a parent segment inside the path", `knowledge/${path.relative(path.join(realpathSync(input.project), "knowledge"), realpathSync(outside))}`],
      ["a leading parent segment", path.relative(realpathSync(input.project), realpathSync(outside))],
      ["an absolute path", realpathSync(outside)],
      ["a link that leads out of the project", "knowledge/escape.md"],
    ];
    const refusals: string[] = [];
    let allRefused = true;
    let id = 100;
    for (const [label, wanted] of requests) {
      id += 1;
      const requestId = id;
      session.wire.send({ type: "doc-open", id: requestId, path: wanted });
      const outcome = await answer(session.wire, requestId, 5000);
      const refused = outcome.reply?.["type"] === "doc-refused" && outcome.frame === undefined;
      if (!refused) allRefused = false;
      refusals.push(`${label}: ${outcome.reply?.["type"] === undefined ? (outcome.frame === undefined ? "no answer" : "CONTENT SENT") : String(outcome.reply["type"])}`);
    }
    check("security-documents-outside-the-project-refused", allRefused && session.wire.binary.length === 0 && !sent().includes(secret) && readFileSync(outside, "utf8") === `${secret}\n`, `${refusals.join("; ")}; no content frame, the outside text appears in nothing the server sent, and the outside file is unchanged`);

    // 5. Two projects at once.
    two = await launch(secondInput, env, profile);
    const identityOne = JSON.parse((await get(one.port, "/api/project", [`Cookie: ${one.cookie}`])).body || "{}") as { root?: string; name?: string };
    const identityTwo = JSON.parse((await get(two.port, "/api/project", [`Cookie: ${two.cookie}`])).body || "{}") as { root?: string; name?: string };
    const crossOne = await get(one.port, "/api/project", [`Cookie: rdd-studio-${String(one.port)}=${two.cookie.split("=")[1] ?? ""}`]);
    const crossTwo = await get(two.port, "/api/project", [`Cookie: rdd-studio-${String(two.port)}=${one.cookie.split("=")[1] ?? ""}`]);
    check("security-two-projects-at-once", one.port !== two.port && identityOne.root === realpathSync(input.project) && identityTwo.root === realpathSync(input.secondProject) && identityOne.root !== identityTwo.root && isFixedRefusal(crossOne) && isFixedRefusal(crossTwo), `ports ${String(one.port)} and ${String(two.port)}; each served only its own project (${JSON.stringify(identityOne.name)} and ${JSON.stringify(identityTwo.name)}); the session of one is refused by the other`);
    const sessionTwo = await claim(two);
    wires.push(sessionTwo.wire);
    sessionTwo.wire.send({ type: "doc-open", id: 1, path: "knowledge/escape.md" });
    const missing = await answer(sessionTwo.wire, 1, 5000);
    check("security-second-instance-has-its-own-documents", missing.reply?.["type"] === "doc-refused" || missing.reply?.["type"] === "doc-unavailable", `a document of the first project asked of the second instance: ${String(missing.reply?.["type"])}`);

    // 6. Both stop cleanly.
    const stoppedOne = await stopRunning(one, input.project);
    const stoppedTwo = await stopRunning(two, input.secondProject);
    check("security-both-stop-cleanly", stoppedOne.code === 0 && stoppedTwo.code === 0 && stoppedOne.lockGone && stoppedTwo.lockGone && (await refusedConnection(one.port)) && (await refusedConnection(two.port)), `exit ${String(stoppedOne.code)} and ${String(stoppedTwo.code)}, both locks gone, both ports free`);

    // 7. The session of a stopped instance is refused by the next instance, as a cookie and as a credential under the new instance's own cookie name.
    again = await launch(input, env, profile);
    const old = one.cookie.split("=")[1] ?? "";
    const asIs = await get(again.port, "/api/project", [`Cookie: ${one.cookie}`]);
    const renamed = await get(again.port, "/api/project", [`Cookie: rdd-studio-${String(again.port)}=${old}`]);
    const staleUpgrade = await openChannel(again.port, [`Origin: http://127.0.0.1:${String(again.port)}`, `Cookie: rdd-studio-${String(again.port)}=${old}`]);
    channels.push(staleUpgrade);
    check("security-session-of-a-stopped-instance-refused", isFixedRefusal(asIs) && isFixedRefusal(renamed) && staleUpgrade.status === 403 && staleUpgrade.frames.length === 0, `the earlier instance's session as it was: ${String(asIs.status)}; under the new instance's cookie name: ${String(renamed.status)}; on an upgrade: ${String(staleUpgrade.status)}`);
    const stoppedAgain = await stopRunning(again, input.project);
    check("security-final-stop-and-project-unchanged", stoppedAgain.code === 0 && stoppedAgain.lockGone && sameDigests(before, digests(input.project), ["knowledge/escape.md"]) && sameDigests(secondBefore, digests(input.secondProject), []), `exit ${String(stoppedAgain.code)}, the lock gone; both projects hold exactly what they held before the run (the one link this check made apart)`);
  } catch (error) {
    check("security-run", false, `the security checks could not complete: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    for (const wire of wires) wire.destroy();
    for (const channel of channels) channel.socket.destroy();
    for (const started of [one, two, again]) {
      if (started !== undefined && started.child.exitCode === null && started.child.signalCode === null) {
        started.child.kill("SIGTERM");
        await Promise.race([started.done, sleep(5000)]);
        if (started.child.exitCode === null && started.child.signalCode === null) started.child.kill("SIGKILL");
      }
    }
    rmSync(path.join(input.project, "knowledge", "escape.md"), { force: true });
  }
  return checks;
}

/** Whether `after` holds what `before` held, plus nothing but the paths named in `added`. */
function sameDigests(before: Map<string, string>, after: Map<string, string>, added: readonly string[]): boolean {
  const names = [...new Set([...before.keys(), ...after.keys()])].filter((name) => before.get(name) !== after.get(name));
  return names.every((name) => added.includes(name) && !before.has(name));
}

export interface ReadinessLaunch {
  /** Milliseconds from the process spawn to the first accepted TCP connection on the port the launch was asked to use. */
  readonly connectMs: number;
  /** Milliseconds from the process spawn to the start report on standard output. */
  readonly reportMs: number;
}

export interface Readiness {
  readonly launches: readonly ReadinessLaunch[];
  readonly medianConnectMs: number;
  readonly maxConnectMs: number;
  readonly medianReportMs: number;
  readonly maxReportMs: number;
}

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? (sorted[middle] as number) : ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2;
};

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen({ host: "127.0.0.1", port: 0 }, () => {
      const address = server.address();
      server.close(() => (typeof address === "object" && address !== null ? resolve(address.port) : reject(new Error("no port"))));
    });
  });
}

/** Tries to connect until one is accepted; the milliseconds since `begun` (a `performance.now()` reading), or -1 at the deadline. */
async function firstAccepted(port: number, begun: number, ms: number): Promise<number> {
  while (performance.now() - begun < ms) {
    const accepted = await new Promise<boolean>((resolve) => {
      const socket = net.connect({ host: "127.0.0.1", port });
      socket.once("connect", () => (socket.destroy(), resolve(true)));
      socket.once("error", () => resolve(false));
    });
    if (accepted) return performance.now() - begun;
    await sleep(3);
  }
  return -1;
}

/**
 * The readiness figure (FR-013, AC-013, `Q-008`; plan PD-1): `launches` launches of the installed command, each timed from the process spawn to the first accepted TCP
 * connection and to the start report. The figures, the median and the maximum are recorded in the run record. They are **recorded, not asserted**: no bound is applied.
 */
export async function measureReadiness(input: StudioChecksInput, launches = 5): Promise<{ checks: StudioCheck[]; readiness: Readiness | undefined }> {
  const checks: StudioCheck[] = [];
  const blocked = input.block?.effective === true;
  const profile = blocked ? LOOPBACK_SANDBOX_PROFILE : undefined;
  const env: NodeJS.ProcessEnv = { HOME: input.home, PATH: [path.dirname(input.node ?? process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
  const measured: ReadinessLaunch[] = [];
  try {
    for (let index = 0; index < launches; index += 1) {
      const port = await freePort();
      const begun = performance.now();
      const running = start(input, ["--no-open", "--port", String(port)], env, profile);
      let reportMs = -1;
      const reporting = (async (): Promise<void> => {
        while (performance.now() - begun < 20_000 && !/Press Ctrl-C to stop Studio\./.test(running.output())) await sleep(2);
        if (/Press Ctrl-C to stop Studio\./.test(running.output())) reportMs = performance.now() - begun;
      })();
      const connectMs = await firstAccepted(port, begun, 20_000);
      await reporting;
      running.child.kill("SIGTERM");
      const ended = await Promise.race([running.done, sleep(8000).then(() => undefined)]);
      if (ended === undefined) running.child.kill("SIGKILL");
      if (connectMs < 0 || reportMs < 0) throw new Error(`launch ${String(index + 1)} was not ready within 20 s (connection ${String(connectMs)} ms, report ${String(reportMs)} ms)`);
      measured.push({ connectMs: Math.round(connectMs), reportMs: Math.round(reportMs) });
    }
  } catch (error) {
    checks.push({ id: "readiness-run", passed: false, detail: `the readiness launches could not complete: ${error instanceof Error ? error.message : String(error)}` });
    return { checks, readiness: undefined };
  }
  const readiness: Readiness = {
    launches: measured,
    medianConnectMs: median(measured.map((item) => item.connectMs)),
    maxConnectMs: Math.max(...measured.map((item) => item.connectMs)),
    medianReportMs: median(measured.map((item) => item.reportMs)),
    maxReportMs: Math.max(...measured.map((item) => item.reportMs)),
  };
  checks.push({
    id: "readiness-figures-recorded",
    passed: measured.length === launches && measured.every((item) => item.connectMs >= 0 && item.reportMs >= 0),
    detail: `${String(launches)} launches from the process spawn: first accepted connection ${measured.map((item) => item.connectMs).join(", ")} ms (median ${String(readiness.medianConnectMs)}, maximum ${String(readiness.maxConnectMs)}); start report ${measured.map((item) => item.reportMs).join(", ")} ms (median ${String(readiness.medianReportMs)}, maximum ${String(readiness.maxReportMs)}). Recorded, not asserted (the experiment's reference figure is about 3 s)`,
  });
  return { checks, readiness };
}

export interface StudioTarballInput {
  readonly tarballPath: string;
  readonly sha256: string;
  readonly evidenceDirectory?: string;
}

/**
 * Installs the tarball by the existing offline procedure into an isolated prefix, initializes a project with the installed
 * `rdd`, and runs the Studio checks on that installation.
 */
export async function verifyStudioTarball(input: StudioTarballInput): Promise<RunRecord & Record<string, unknown>> {
  const bytes = readFileSync(input.tarballPath);
  if (sha256OfBytes(bytes) !== input.sha256) throw new Error("digest mismatch before installing");
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd studio install ü é 日本 ")));
  try {
    const home = path.join(root, "home");
    mkdirSync(home);
    const installation = installGlobalStyle(input.tarballPath, path.join(root, "prefix"), npmEnvironment(home));
    const template = path.join(root, "template");
    mkdirSync(template);
    const initialized = spawnSync(process.execPath, [installation.script, "--cwd", template, "init"], { env: { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) }, encoding: "utf8" });
    if (initialized.status !== 0) throw new Error(`the installed rdd could not initialize a project: ${initialized.stderr.trim()}`);
    // The checks that copy this template were written for a project with no versions.
    rmSync(path.join(template, "knowledge", "ongoing", "v1"), { recursive: true, force: true });
    return await verifyStudioRun({ script: installation.script, projectTemplate: template, artifactSha256: input.sha256, ...(input.evidenceDirectory === undefined ? {} : { evidenceDirectory: input.evidenceDirectory }) });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export interface StudioRunInput {
  readonly script: string;
  /** An initialized project to copy; the copy is used. */
  readonly projectTemplate: string;
  readonly artifactSha256: string;
  readonly evidenceDirectory?: string;
}

/**
 * The finalization run for Studio: an isolated home, a copy of an initialized project, the loopback-permitting block shown
 * effective by its positive control, and the checks above. The record is bound to the artifact's SHA-256. Nothing is
 * written to the repository.
 */
export async function verifyStudioRun(input: StudioRunInput): Promise<RunRecord & Record<string, unknown>> {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd studio run ü é 日本 ")));
  try {
    const project = path.join(root, "project");
    const home = path.join(root, "home");
    const unrelated = path.join(root, "elsewhere");
    for (const directory of [home, unrelated]) mkdirSync(directory);
    spawnSync("cp", ["-R", input.projectTemplate, project]);
    const observedProject = path.join(root, "observed-project");
    const failureProject = path.join(root, "failure-project");
    spawnSync("cp", ["-R", input.projectTemplate, observedProject]);
    spawnSync("cp", ["-R", input.projectTemplate, failureProject]);
    const block = await macosLoopbackControl();
    const checks = await checkInstalledStudio({ script: input.script, project, home, unrelatedDirectory: unrelated, block });
    checks.push(...(await checkInstalledObservation({ script: input.script, project: observedProject, failureProject, home, unrelatedDirectory: unrelated, block })));
    // The document workspace, inside the block (Story v2/005, gate PA-1, finding F-5): its own home and project copy.
    const documentProject = path.join(root, "document-project");
    const documentHome = path.join(root, "document-home");
    mkdirSync(documentHome);
    spawnSync("cp", ["-R", input.projectTemplate, documentProject]);
    checks.push(...(await checkInstalledDocuments({ script: input.script, project: documentProject, home: documentHome, unrelatedDirectory: unrelated, block })));
    // The terminals, outside the block (finding F-3 of gate PA-1): their own home and project copy, and their own checks.
    const terminalProject = path.join(root, "terminal-project");
    const terminalHome = path.join(root, "terminal-home");
    mkdirSync(terminalHome);
    spawnSync("cp", ["-R", input.projectTemplate, terminalProject]);
    checks.push(...(await checkInstalledTerminals({ script: input.script, project: terminalProject, home: terminalHome, unrelatedDirectory: unrelated })));
    // Story v2/012, slice 4: the installed refusals and two projects at once, and the readiness figure (recorded, not asserted), inside the block.
    const securityProject = path.join(root, "security-project");
    const securitySecond = path.join(root, "security-second-project");
    const securityHome = path.join(root, "security-home");
    const readinessProject = path.join(root, "readiness-project");
    const readinessHome = path.join(root, "readiness-home");
    for (const directory of [securityHome, readinessHome]) mkdirSync(directory);
    for (const copy of [securityProject, securitySecond, readinessProject]) spawnSync("cp", ["-R", input.projectTemplate, copy]);
    checks.push(...(await checkInstalledSecurity({ script: input.script, project: securityProject, secondProject: securitySecond, home: securityHome, unrelatedDirectory: unrelated, block })));
    const measured = await measureReadiness({ script: input.script, project: readinessProject, home: readinessHome, unrelatedDirectory: unrelated, block });
    checks.push(...measured.checks);
    // Story v2/012, slice 5: the records of a normally initialized project, inside the block (the project is built by the installed `rdd init`, so it is an EMPTY directory here).
    const recordsHome = path.join(root, "records-home");
    mkdirSync(recordsHome);
    checks.push(...(await checkInstalledRecords({ script: input.script, project: path.join(root, "records-project"), home: recordsHome, unrelatedDirectory: unrelated, block })));
    // Story v2/012, slice 6: the commands, outside the block (a command starts the agent in a terminal), with a stand-in agent and its own empty project directory and home.
    const commandsHome = path.join(root, "commands-home");
    mkdirSync(commandsHome);
    checks.push(...(await checkInstalledCommands({ script: input.script, project: path.join(root, "commands-project"), home: commandsHome, unrelatedDirectory: unrelated })));
    // Story v2/012, slice 7: the read-only archive, outside the block (the refusals of a command need terminals), with the stand-in agent.
    const archiveHome = path.join(root, "archive-home");
    mkdirSync(archiveHome);
    checks.push(...(await checkInstalledArchive({ script: input.script, project: path.join(root, "archive-project"), home: archiveHome, unrelatedDirectory: unrelated })));
    // Story v2/012, slice 8: Knowledge Search and Working Tree Review with and without Git (copy A a fixture repository built by the check, copy B none). Inside the block where Git is shown to run there.
    const treeHome = path.join(root, "tree-home");
    mkdirSync(treeHome);
    checks.push(...(await checkInstalledTree({ script: input.script, project: path.join(root, "tree-project"), secondProject: path.join(root, "tree-second-project"), home: treeHome, unrelatedDirectory: unrelated, block })));
    // Story v2/012, slice 9: one continuous session on one project and one instance, ended by SIGTERM, then a killed one and its recovery. Outside the block; sequential, after every other pass.
    const sessionHome = path.join(root, "session-home");
    mkdirSync(sessionHome);
    checks.push(...(await checkInstalledSession({ script: input.script, project: path.join(root, "session-project"), home: sessionHome, unrelatedDirectory: unrelated })));
    const evidence = platformEvidence(process.execPath, "npm");
    const record: RunRecord & Record<string, unknown> = {
      kind: "studio",
      artifactSha256: input.artifactSha256,
      os: evidence.os === "darwin" ? "macOS" : evidence.os,
      osVersion: evidence.osRelease.split(" ")[1] ?? evidence.osRelease,
      arch: evidence.architecture,
      node: evidence.node.version.replace(/^v/, ""),
      npm: evidence.npm ?? "unknown",
      result: checks.every((check) => check.passed) ? "passed" : "failed",
      isolation: block.effective
        ? { evidence: "E4", positiveControl: true, observation: `sandbox-exec block that permits loopback only; ${block.steps.map((step) => step.detail).join("; ")}` }
        : { evidence: "E2", positiveControl: false, observation: `sandbox-exec not effective (${block.reason ?? "unknown"})` },
      platform: evidence,
      ...(measured.readiness === undefined ? {} : { readiness: measured.readiness }),
      checks,
    };
    if (input.evidenceDirectory !== undefined) {
      mkdirSync(path.join(input.evidenceDirectory, "runs"), { recursive: true });
      writeFileSync(path.join(input.evidenceDirectory, "runs", "studio.json"), `${JSON.stringify(record, null, 2)}\n`);
    }
    return record;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
