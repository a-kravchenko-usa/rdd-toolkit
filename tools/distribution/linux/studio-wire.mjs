// Runs INSIDE the container (Story v2.2/004, plan §5): what the installed-Studio checks need to talk to `rdd studio` the way a page does, with none of the product's code:
// a plain HTTP request, the WebSocket handshake by hand, masked client frames, and the server's text and binary frames. It imports only Node built-ins.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { Buffer } from "node:buffer";
import { setTimeout } from "node:timers";
import { URL } from "node:url";

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function until(predicate, what, ms = 20_000) {
  const end = Date.now() + ms;
  while (!(await predicate())) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(20);
  }
}

/** One HTTP/1.1 exchange over a plain socket: the status and the lower-cased headers. */
export function request(port, target, headers = []) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    let text = "";
    socket.on("connect", () => socket.write([`GET ${target} HTTP/1.1`, `Host: 127.0.0.1:${String(port)}`, ...headers, "Connection: close", "", ""].join("\r\n")));
    socket.on("data", (chunk) => (text += chunk.toString("latin1")));
    socket.on("error", reject);
    socket.on("close", () => {
      const head = text.split("\r\n\r\n")[0] ?? "";
      const lines = head.split("\r\n");
      const status = Number(/^HTTP\/1\.1 (\d{3})/.exec(lines[0] ?? "")?.[1] ?? 0);
      const found = new Map();
      for (const line of lines.slice(1)) {
        const cut = line.indexOf(":");
        if (cut > 0) found.set(line.slice(0, cut).toLowerCase(), line.slice(cut + 1).trim());
      }
      resolve({ status, headers: found, body: text.slice(head.length + 4) });
    });
  });
}

const masked = (opcode, payload) => {
  const mask = randomBytes(4);
  const length = payload.length;
  const head = length < 126 ? Buffer.from([0x80 | opcode, 0x80 | length]) : length < 65536 ? Buffer.from([0x80 | opcode, 0x80 | 126, length >> 8, length & 0xff]) : Buffer.concat([Buffer.from([0x80 | opcode, 0x80 | 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(length)); return b; })()]);
  return Buffer.concat([head, mask, Buffer.from(payload.map((byte, index) => byte ^ mask[index % 4]))]);
};

/** The channel, opened with the page's own headers. Resolves after the handshake answered. */
export function openWire(port, headers) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const texts = [];
    const binary = [];
    let buffer = Buffer.alloc(0);
    let head = false;
    let status = 0;
    const wire = {
      get status() { return status; },
      texts,
      binary,
      of: (type) => texts.filter((message) => message.type === type),
      send: (message) => void socket.write(masked(0x1, Buffer.from(typeof message === "string" ? message : JSON.stringify(message), "utf8"))),
      sendBinary: (data) => void socket.write(masked(0x2, Buffer.from(data))),
      until: (predicate, what, ms) => until(predicate, what, ms),
      close: () => socket.end(masked(0x8, Buffer.from([0x03, 0xe8]))),
    };
    socket.on("error", () => undefined);
    socket.on("connect", () => socket.write(["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${String(port)}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", ...headers, "", ""].join("\r\n")));
    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!head) {
        const end = buffer.indexOf("\r\n\r\n");
        if (end === -1) return;
        status = Number(/^HTTP\/1\.1 (\d{3})/.exec(buffer.subarray(0, end).toString("latin1"))?.[1] ?? 0);
        buffer = buffer.subarray(end + 4);
        head = true;
        resolve(wire);
        if (status !== 101) return;
      }
      for (;;) {
        if (buffer.length < 2) return;
        const opcode = buffer[0] & 0x0f;
        let length = buffer[1] & 0x7f;
        let offset = 2;
        if (length === 126) { if (buffer.length < 4) return; length = buffer.readUInt16BE(2); offset = 4; }
        else if (length === 127) { if (buffer.length < 10) return; length = Number(buffer.readBigUInt64BE(2)); offset = 10; }
        if (buffer.length < offset + length) return;
        const payload = buffer.subarray(offset, offset + length);
        buffer = buffer.subarray(offset + length);
        if (opcode === 0x1) { try { texts.push(JSON.parse(payload.toString("utf8"))); } catch { texts.push({ type: "unparsed" }); } }
        else if (opcode === 0x2) binary.push(Buffer.from(payload));
        else if (opcode === 0x9) socket.write(masked(0xa, Buffer.from(payload)));
        else if (opcode === 0x8) socket.end();
      }
    });
  });
}

/** Opens the launch address as a browser does, and claims the ticket on the channel. */
export async function pageSession(launchAddress) {
  const url = new URL(launchAddress);
  const port = Number(url.port);
  const reply = await request(port, url.pathname + url.search, ["Sec-Fetch-Site: none"]);
  const cookie = reply.headers.get("set-cookie")?.split(";")[0];
  const ticket = /#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(reply.headers.get("location") ?? "")?.[1];
  if (reply.status !== 303 || cookie === undefined || ticket === undefined) throw new Error(`the launch address gave status ${String(reply.status)}`);
  const wire = await openWire(port, [`Origin: http://127.0.0.1:${String(port)}`, `Cookie: ${cookie}`]);
  if (wire.status !== 101) throw new Error(`the channel was refused (${String(wire.status)})`);
  wire.send({ type: "claim", ticket });
  await wire.until(() => wire.of("capability").length > 0 && wire.of("terminals").length > 0, "the capability and the terminal list");
  return { wire, port, cookie };
}

/** Everything under `directory`, as sorted `relative|type|size` lines (no content): what a project looked like. */
export function snapshotOf(directory) {
  const lines = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = path.join(current, entry.name);
      const relative = path.relative(directory, full);
      if (entry.isDirectory()) { lines.push(`${relative}|d`); walk(full); }
      else lines.push(`${relative}|${entry.isSymbolicLink() ? "l" : "f"}|${String(readFileSync(full).length)}`);
    }
  };
  walk(directory);
  return lines;
}

/** Starts `rdd studio` from the installation and collects its output. */
export function startStudio(script, project, home, options = {}) {
  const env = { HOME: home, PATH: options.path ?? "/usr/local/bin:/usr/bin:/bin", LANG: "C.UTF-8", ...(options.env ?? {}) };
  const child = spawn(process.execPath, [script, "--cwd", project, "studio", ...(options.open === true ? [] : ["--no-open"]), ...(options.args ?? [])], { env, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  let errors = "";
  child.stdout.on("data", (chunk) => (output += chunk.toString()));
  child.stderr.on("data", (chunk) => (errors += chunk.toString()));
  const done = new Promise((resolve) => child.on("close", (code, signal) => resolve({ code, signal })));
  const instance = {
    child,
    done,
    output: () => output,
    errors: () => errors,
    async launchAddress() {
      await until(() => /Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})/.test(output), "the launch address", 20_000);
      return /Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})/.exec(output)[1];
    },
    async address() {
      await until(() => /Address: (http:\/\/127\.0\.0\.1:\d+\/)/.test(output), "the address", 20_000);
      return /Address: (http:\/\/127\.0\.0\.1:\d+\/)/.exec(output)[1];
    },
  };
  return instance;
}

/** A project initialized by the installed `rdd init`, with one commit, so that Working Tree Review has something to review. */
export function prepareProject(script, root, home) {
  const project = path.join(root, "project");
  mkdirSync(project, { recursive: true });
  const env = { HOME: home, PATH: "/usr/local/bin:/usr/bin:/bin", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  const run = (command, args) => spawnSync(command, args, { cwd: project, env, encoding: "utf8" });
  const init = spawnSync(process.execPath, [script, "--cwd", project, "init"], { env, encoding: "utf8" });
  if (init.status !== 0) throw new Error(`rdd init failed: ${init.stderr.slice(0, 300)}`);
  run("git", ["init", "-q"]);
  run("git", ["add", "-A"]);
  run("git", ["commit", "-q", "-m", "baseline"]);
  mkdirSync(path.join(project, "knowledge", "fundamental"), { recursive: true });
  writeFileSync(path.join(project, "knowledge", "fundamental", "note.md"), "# Note\n\nfirst text\n");
  run("git", ["add", "-A"]);
  run("git", ["commit", "-q", "-m", "note"]);
  return { project, git: run, tmp: os.tmpdir() };
}
