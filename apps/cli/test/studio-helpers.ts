import type { ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { LOOPBACK_PROFILE } from "./network-block.js";
import { binPath, cleanEnv, exec, finish, fixturePath, start } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

// Helpers of the Studio process suites (Story v2/002): initialized projects, started instances, raw clients.

const created: string[] = [];
/** Every instance `startStudio` started and `cleanup` has not yet looked at: a test that does not end its instance leaves it running (`Q-018`). */
const started: ChildProcess[] = [];

const hasEnded = (child: ChildProcess): boolean => child.exitCode !== null || child.signalCode !== null;

function endedWithin(child: ChildProcess, milliseconds: number): Promise<boolean> {
  if (hasEnded(child)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), milliseconds);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve(true);
    });
  });
}

/** Ends the instances that a test started and left running: the normal stop first, a forced end only if it does not come. */
async function endInstances(): Promise<void> {
  const running = started.splice(0).filter((child) => !hasEnded(child));
  for (const child of running) child.kill("SIGTERM");
  await Promise.all(
    running.map(async (child) => {
      if (await endedWithin(child, 10_000)) return;
      child.kill("SIGKILL");
      await endedWithin(child, 5_000);
    }),
  );
}

/** A new temporary directory (canonical path), removed by `cleanup`. */
export function scratch(prefix = "rdd-studio-"): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  created.push(directory);
  return directory;
}

export async function cleanup(): Promise<void> {
  await endInstances();
  for (const directory of created.splice(0)) {
    try {
      rmSync(directory, { recursive: true, force: true });
    } catch {
      // A directory made read-only by a test is restored by that test.
    }
  }
}

let template: string | undefined;

/** The template project lives for the whole test file, outside the per-test cleanup, and is removed when the process ends. */
function persistent(prefix: string): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  process.once("exit", () => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

/** An initialized project, made once per process by the real `rdd init` and copied for every test. */
export async function initializedProject(): Promise<string> {
  if (template === undefined) {
    const source = persistent("rdd-studio-template-");
    const home = persistent("rdd-studio-template-home-");
    const result = await exec(binPath, ["--cwd", source, "init"], { env: cleanEnv({ HOME: home, USERPROFILE: home }) });
    if (result.code !== 0) throw new Error(`the template project could not be initialized: ${result.stderr}`);
    // These suites write their own versions: the template is an initialized project with none.
    rmSync(path.join(source, "knowledge", "ongoing", "v1"), { recursive: true });
    template = source;
  }
  const copy = scratch("rdd-studio-project-");
  cpSync(template, copy, { recursive: true, preserveTimestamps: true });
  return copy;
}

/** A port that was free a moment ago. */
export function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen({ host: "127.0.0.1", port: 0, exclusive: true }, () => {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

/** A loopback listener that answers every connection with a fixed line and closes it. */
export async function occupy(port = 0, host = "127.0.0.1"): Promise<{ port: number; answers: () => Promise<string>; close: () => Promise<void> }> {
  const server = net.createServer((socket) => {
    socket.on("error", () => undefined);
    socket.resume();
    socket.end("occupant\n");
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen({ host, port, exclusive: true }, () => resolve());
  });
  const address = server.address();
  const bound = typeof address === "object" && address !== null ? address.port : 0;
  return {
    port: bound,
    answers: () => rawExchange(bound, "GET / HTTP/1.1\r\nHost: x\r\n\r\n", host),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

/** Connects, sends `text`, and returns everything received until the peer closes (or `idleMs` passes without data). */
export function rawExchange(port: number, text: string, host = "127.0.0.1", idleMs = 1500): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port });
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
    socket.setEncoding("utf8");
    socket.on("connect", () => {
      socket.write(text);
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

/** Whether something accepts connections at the loopback `port`. */
export function accepts(port: number, host = "127.0.0.1"): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

export interface Instance {
  child: ChildProcess;
  done: Promise<Finished>;
  output: () => string;
  /** The credential-free address Studio printed, once it did. */
  address: () => Promise<string>;
  port: () => Promise<number>;
}

export interface StartOptions {
  /** The fixture command (`studio-paused`, `studio-seams`) or the shipped `studio` through `bin/rdd.js` (default). */
  command?: "studio" | "studio-paused" | "studio-seams";
  env?: Record<string, string>;
  home: string;
  /** The working directory of the process; the project is given with `--cwd` unless `cwdArgument` is false. */
  cwd?: string;
  cwdArgument?: boolean;
  /** Runs the process inside the loopback-permitting network block (see `network-block.ts`). */
  blocked?: boolean;
}

/** Starts `rdd studio` for `root` (through the shipped executable, or a fixture command), collecting its output from the start. */
export function startStudio(root: string, args: string[] = [], options: StartOptions): Instance {
  const command = options.command ?? "studio";
  // The shipped command asks the system to open a real browser: a test never lets it. The fixture's commands use an opener that opens nothing.
  if (command === "studio" && !args.includes("--no-open")) args = [...args, "--no-open"];
  const env = cleanEnv({ HOME: options.home, USERPROFILE: options.home, ...options.env });
  const head = options.cwdArgument === false ? [] : ["--cwd", root];
  const file = command === "studio" ? binPath : fixturePath;
  const argv = command === "studio" ? [...head, "studio", ...args] : [...head, command, ...args];
  const place = options.cwd === undefined ? {} : { cwd: options.cwd };
  const child =
    options.blocked === true ? start("sandbox-exec", ["-p", LOOPBACK_PROFILE, process.execPath, file, ...argv], { env, viaNode: false, ...place }) : start(file, argv, { env, ...place });
  started.push(child);
  const done = finish(child);
  let seen = "";
  child.stdout?.on("data", (chunk: Buffer | string) => (seen += chunk.toString()));
  let ended = false;
  void done.then(() => (ended = true));
  const address = async (): Promise<string> => {
    for (let i = 0; i < 1500; i++) {
      const match = /Address: (http:\/\/127\.0\.0\.1:\d+\/)/.exec(seen);
      if (match?.[1] !== undefined) return match[1];
      if (ended) throw new Error(`Studio ended before it reported an address: ${seen}`);
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error("Studio did not report an address");
  };
  return { child, done, output: () => seen, address, port: async () => Number(new URL(await address()).port) };
}

/** Waits until a file exists. */
export async function waitFor(file: string, ms = 20_000): Promise<void> {
  for (let i = 0; i < ms / 20 && !existsSync(file); i++) await new Promise((resolve) => setTimeout(resolve, 20));
  if (!existsSync(file)) throw new Error(`${file} did not appear`);
}

export function makeDirectory(directory: string): string {
  mkdirSync(directory, { recursive: true });
  return directory;
}

/** Asserts the shape every outcome has (AC-042): only exit codes 0, 1, 2, 130 (or SIGTERM), no stack trace, no escape sequence. */
export function cleanOutcome(result: Finished): void {
  const allowed = (result.code === null && result.signal === "SIGTERM") || (result.code !== null && [0, 1, 2, 130].includes(result.code));
  if (!allowed) throw new Error(`unexpected ending: code ${String(result.code)} signal ${String(result.signal)}`);
  if (/\n\s+at /.test(result.stderr) || result.stderr.includes("\u001b") || result.stdout.includes("\u001b")) throw new Error(`unclean output: ${result.stdout}${result.stderr}`);
}

/** A snapshot of a tree: names, types, sizes, modes and content digests; modification times of files only (creating or removing an entry changes its directory's by nature). */
export function treeSnapshot(root: string): string[] {
  return snapshotTree(root);
}


function snapshotTree(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      const stat = lstatSync(full);
      let extra = "";
      if (stat.isSymbolicLink()) extra = `->${readlinkSync(full)}`;
      else if (stat.isFile()) extra = `${createHash("sha256").update(readFileSync(full)).digest("hex")}|${stat.mtimeMs}`;
      out.push(`${path.relative(root, full)}|${stat.isDirectory() ? "d" : stat.isFile() ? "f" : "o"}|${stat.isFile() ? stat.size : 0}|${stat.mode}|${extra}`);
      if (stat.isDirectory()) walk(full);
    }
  };
  walk(root);
  return out.sort();
}

// Raw HTTP and WebSocket clients (Story v2/002): they send exactly the bytes a browser would, with no library of the product.

export interface Reply {
  raw: string;
  status: number;
  headers: Map<string, string[]>;
  body: string;
}

export const FIXED_REFUSAL = 'This request was refused. Open the address printed by "rdd studio" in the project.\n';

export function parseReply(raw: string): Reply {
  const split = raw.indexOf("\r\n\r\n");
  const head = split === -1 ? raw : raw.slice(0, split);
  const body = split === -1 ? "" : raw.slice(split + 4);
  const [statusLine = "", ...lines] = head.split("\r\n");
  const headers = new Map<string, string[]>();
  for (const line of lines) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const name = line.slice(0, colon).toLowerCase();
    headers.set(name, [...(headers.get(name) ?? []), line.slice(colon + 1).trim()]);
  }
  return { raw, status: Number(/^HTTP\/1\.[01] (\d{3})/.exec(statusLine)?.[1] ?? 0), headers, body };
}

export const headerOf = (reply: Reply, name: string): string | undefined => reply.headers.get(name.toLowerCase())?.[0];

/** One request on its own connection. */
export async function http(port: number, options: { method?: string; target?: string; host?: string | null; headers?: string[] } = {}): Promise<Reply> {
  const lines = [`${options.method ?? "GET"} ${options.target ?? "/"} HTTP/1.1`];
  if (options.host !== null) lines.push(`Host: ${options.host ?? `127.0.0.1:${port}`}`);
  lines.push(...(options.headers ?? []), "Connection: close", "", "");
  return parseReply(await rawExchange(port, lines.join("\r\n"), "127.0.0.1", 600));
}

/** Opens the launch address the way a browser does and returns the session's `Cookie` value. */
export async function openLaunch(launchAddress: string): Promise<string> {
  const url = new URL(launchAddress);
  const reply = await http(Number(url.port), { target: url.pathname + url.search, headers: ["Sec-Fetch-Site: none"] });
  const cookie = headerOf(reply, "set-cookie");
  if (reply.status !== 303 || cookie === undefined) throw new Error(`the launch address did not establish a session: ${reply.raw}`);
  return cookie.split(";")[0] ?? "";
}

/** The credential-bearing launch address that `--no-open` printed. */
export async function launchAddressOf(instance: Instance): Promise<string> {
  for (let i = 0; i < 1500; i++) {
    const match = /^Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})$/m.exec(instance.output());
    if (match?.[1] !== undefined) return match[1];
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`no launch address was printed: ${instance.output()}`);
}

export interface Channel {
  status: number;
  frames: string[];
  closed: Promise<{ code: number; reason: string }>;
  socket: net.Socket;
}

/** Opens the live channel by hand: the handshake, then the server's text frames and its close frame. */
export function openChannel(port: number, headers: string[]): Promise<Channel> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const frames: string[] = [];
    let buffer = Buffer.alloc(0);
    let head = false;
    let status = 0;
    let settleClosed: (value: { code: number; reason: string }) => void = () => undefined;
    const closed = new Promise<{ code: number; reason: string }>((r) => (settleClosed = r));
    const channel: Channel = { status: 0, frames, closed, socket };
    socket.on("error", () => undefined);
    socket.on("connect", () => {
      socket.write(["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${port}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", ...headers, "", ""].join("\r\n"));
    });
    socket.on("data", (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!head) {
        const end = buffer.indexOf("\r\n\r\n");
        if (end === -1) return;
        const text = buffer.subarray(0, end).toString("latin1");
        status = Number(/^HTTP\/1\.1 (\d{3})/.exec(text)?.[1] ?? 0);
        channel.status = status;
        buffer = buffer.subarray(end + 4);
        head = true;
        if (status !== 101) {
          settleClosed({ code: 0, reason: buffer.toString("latin1") });
          resolve(channel);
          return;
        }
        resolve(channel);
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
        else if (opcode === 8) settleClosed({ code: payload.length >= 2 ? payload.readUInt16BE(0) : 1005, reason: payload.subarray(2).toString("utf8") });
      }
    });
    socket.on("close", () => settleClosed({ code: 1006, reason: "" }));
    setTimeout(() => reject(new Error("the channel did not answer")), 10_000).unref();
  });
}

/** Story v3.1/007: the user's theme file beneath a test's own home, with the folder above Studio's made, as it is on a real computer. */
export function userSettings(home: string): string {
  const above = process.platform === "darwin" ? path.join(home, "Library", "Application Support") : path.join(home, ".local", "share");
  mkdirSync(above, { recursive: true });
  return path.join(above, process.platform === "darwin" ? "RDD Toolkit" : "rdd-toolkit", "theme.json");
}
