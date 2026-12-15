import { execFileSync, spawn } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { StudioCheck, StudioChecksInput } from "./studio-run.js";

// The verification of Studio's terminals from an installed package (Story v2/004, plan §7.5, FR-025, AC-027; gate PA-1, finding F-3).
//
// These checks run OUTSIDE the loopback-only network block, in a second run beside the blocked one: a terminal lists the processes it started
// with `/bin/ps`, a setuid program that macOS refuses to execute inside any `sandbox-exec` profile. No isolation claim is made for them, and the
// blocked run's isolation claims are not extended to them. A client that sends the bytes a page would send drives the installed Studio: no
// browser, no agent, and the shell is the account's own in a home without start-up files.

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export interface Wire {
  readonly status: number;
  readonly texts: Array<Record<string, unknown>>;
  readonly binary: Buffer[];
  closed: boolean;
  send(message: Record<string, unknown>): void;
  /** One masked binary frame (a document save carries the exact bytes in one). */
  sendBinary(payload: Buffer): void;
  until(predicate: () => boolean, ms?: number): Promise<boolean>;
  destroy(): void;
}

function masked(payload: Buffer, opcode = 0x81): Buffer {
  const mask = randomBytes(4);
  const length = payload.length;
  const head = length < 126 ? Buffer.from([opcode, 0x80 | length]) : length < 65_536 ? Buffer.from([opcode, 0x80 | 126, length >> 8, length & 0xff]) : Buffer.from([opcode, 0x80 | 127, 0, 0, 0, 0, (length >> 24) & 0xff, (length >> 16) & 0xff, (length >> 8) & 0xff, length & 0xff]);
  return Buffer.concat([head, mask, Buffer.from(payload.map((byte, index) => byte ^ (mask[index % 4] as number)))]);
}

export function openWire(port: number, headers: string[]): Promise<Wire> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const texts: Array<Record<string, unknown>> = [];
    const binary: Buffer[] = [];
    let buffer = Buffer.alloc(0);
    let head = false;
    let status = 0;
    const wire: Wire = {
      get status() {
        return status;
      },
      texts,
      binary,
      closed: false,
      send: (message) => void socket.write(masked(Buffer.from(JSON.stringify(message), "utf8"))),
      sendBinary: (payload) => void socket.write(masked(payload, 0x82)),
      async until(predicate, ms = 15_000) {
        for (let waited = 0; waited < ms && !predicate(); waited += 15) await sleep(15);
        return predicate();
      },
      destroy: () => socket.destroy(),
    };
    socket.on("error", () => undefined);
    socket.on("close", () => (wire.closed = true));
    socket.on("connect", () => socket.write(["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${String(port)}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", ...headers, "", ""].join("\r\n")));
    socket.on("data", (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!head) {
        const end = buffer.indexOf("\r\n\r\n");
        if (end === -1) return;
        status = Number(/^HTTP\/1\.1 (\d{3})/.exec(buffer.subarray(0, end).toString("latin1"))?.[1] ?? 0);
        buffer = buffer.subarray(end + 4);
        head = true;
        resolve(wire);
      }
      for (;;) {
        if (buffer.length < 2) return;
        const opcode = (buffer[0] as number) & 0x0f;
        let length = (buffer[1] as number) & 0x7f;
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
        if (opcode === 1) {
          try {
            texts.push(JSON.parse(payload.toString("utf8")) as Record<string, unknown>);
          } catch {
            texts.push({ type: "unparsed" });
          }
        } else if (opcode === 2) binary.push(Buffer.from(payload));
        else if (opcode === 8) {
          wire.closed = true;
          socket.end();
        }
      }
    });
    setTimeout(() => reject(new Error("the channel did not answer")), 10_000).unref();
  });
}

export function httpGet(port: number, target: string, headers: string[]): Promise<{ status: number; headers: Map<string, string>; body: string }> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const chunks: Buffer[] = [];
    socket.on("connect", () => socket.write([`GET ${target} HTTP/1.1`, `Host: 127.0.0.1:${String(port)}`, ...headers, "Connection: close", "", ""].join("\r\n")));
    socket.on("data", (chunk: Buffer) => chunks.push(chunk));
    socket.on("error", reject);
    socket.on("close", () => {
      const received = Buffer.concat(chunks);
      const split = received.indexOf("\r\n\r\n");
      const lines = (split === -1 ? received : received.subarray(0, split)).toString("latin1").split("\r\n");
      const map = new Map<string, string>();
      for (const line of lines.slice(1)) {
        const colon = line.indexOf(":");
        if (colon > 0) map.set(line.slice(0, colon).toLowerCase(), line.slice(colon + 1).trim());
      }
      resolve({ status: Number(/^HTTP\/1\.[01] (\d{3})/.exec(lines[0] ?? "")?.[1] ?? 0), headers: map, body: split === -1 ? "" : received.subarray(split + 4).toString("utf8") });
    });
  });
}

export function snapshotOf(root: string): string {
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

function filesUnder(directory: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) found.push(...filesUnder(full));
    else if (entry.isFile()) found.push(full);
  }
  return found;
}

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
  } catch {
    return false;
  }
  try {
    return !execFileSync("/bin/ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().startsWith("Z");
  } catch {
    return false;
  }
};

const onTerminal = (tty: string): number => {
  try {
    return execFileSync("/bin/ps", ["-t", tty, "-o", "pid="], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter((line) => line.trim() !== "").length;
  } catch {
    return 0;
  }
};

/** Runs the terminal checks of the installed Studio (unblocked; see above). Each check says what it saw. */
export async function checkInstalledTerminals(input: StudioChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  check("terminals-outside-the-network-block", true, "these checks run without the network block, in a second run beside the blocked one: a terminal lists its processes with /bin/ps, which macOS refuses to run inside a sandbox-exec block; no isolation claim is made for them");
  const node = input.node ?? process.execPath;
  const work = mkdtempSync(path.join(os.tmpdir(), "rdd-terminal-check-"));
  symlinkSync("/dev/null", path.join(input.home, ".zsh_history"));
  const env: NodeJS.ProcessEnv = { HOME: input.home, ZDOTDIR: input.home, PATH: [path.dirname(node), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(path.delimiter), LANG: "en_US.UTF-8" };
  const before = snapshotOf(input.project);
  const packageDirectory = path.dirname(path.dirname(input.script));
  const child = spawn(node, [input.script, "--cwd", input.project, "studio", "--no-open"], { cwd: input.unrelatedDirectory, env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
  const done = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => child.on("close", (code, signal) => resolve({ code, signal })));
  const pids: number[] = [];
  let wire: Wire | undefined;
  try {
    for (let waited = 0; waited < 15_000 && !/Press Ctrl-C to stop Studio\./.test(stdout); waited += 20) await sleep(20);
    const address = /^Address: (http:\/\/127\.0\.0\.1:(\d+)\/)$/m.exec(stdout);
    const launch = /^Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})$/m.exec(stdout);
    const port = Number(address?.[2] ?? 0);
    if (port === 0 || launch?.[1] === undefined) throw new Error(`Studio did not report that it serves: ${stdout.slice(0, 200)} ${stderr.slice(0, 200)}`);
    const url = new URL(launch[1]);
    const reply = await httpGet(port, url.pathname + url.search, ["Sec-Fetch-Site: none"]);
    const cookie = (reply.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
    const location = reply.headers.get("location") ?? "";
    const ticket = /^\/#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(location)?.[1];
    check("launch-redirect-carries-a-ticket", reply.status === 303 && ticket !== undefined && !location.includes(url.searchParams.get("key") ?? "?"), `303 with a single-use claim ticket in the fragment: ${String(ticket !== undefined)}`);
    if (ticket === undefined) throw new Error("no claim ticket");
    wire = await openWire(port, [`Origin: http://127.0.0.1:${String(port)}`, `Cookie: ${cookie}`]);
    wire.send({ type: "claim", ticket });
    const claimed = await wire.until(() => wire?.texts.some((message) => message["type"] === "capability") === true && wire.texts.some((message) => message["type"] === "terminals"));
    check("capability-claimed", claimed && wire.texts.find((message) => message["type"] === "terminals")?.["status"] === "available", claimed ? "the ticket was redeemed over the channel and terminals are available" : "no capability arrived");
    if (!claimed) throw new Error("terminals are not available");

    const w = wire;
    const next = async (type: string): Promise<Record<string, unknown>> => {
      const seen = w.texts.filter((message) => message["type"] === type).length;
      await w.until(() => w.texts.filter((message) => message["type"] === type).length > seen);
      return w.texts.filter((message) => message["type"] === type)[seen] ?? {};
    };
    const open = async (): Promise<string> => {
      w.send({ type: "create", cols: 100, rows: 30 });
      const result = await next("create-result");
      if (result["outcome"] !== "created") throw new Error(`a terminal was not created: ${JSON.stringify(result)}`);
      const id = result["id"] as string;
      w.send({ type: "attach", session: id });
      return id;
    };
    const text = (id: string): string => {
      const key = Buffer.from(id, "hex");
      return Buffer.concat(w.binary.filter((frame) => frame[0] === 1 && frame.subarray(1, 17).equals(key)).map((frame) => frame.subarray(17))).toString("utf8");
    };
    const type = (id: string, data: string): void => w.send({ type: "input", session: id, data });
    const waitText = (id: string, needle: string | RegExp): Promise<boolean> => w.until(() => (typeof needle === "string" ? text(id).includes(needle) : needle.test(text(id))));

    const root = realpathSync(input.project);
    const one = await open();
    await sleep(700);
    type(one, `tty; [[ -o login ]] && echo LOGIN-OK; pwd; stty size; echo END-OF-FIRST\n`);
    const first = await waitText(one, "END-OF-FIRST\r\n");
    const out = text(one);
    const tty = /\/dev\/(ttys\d+)/.exec(out)?.[1] ?? "";
    check("login-shell-in-the-canonical-root", first && tty !== "" && out.includes("LOGIN-OK") && out.includes(`${root}\r\n`) && out.includes("30 100\r\n"), `a terminal device ${tty || "?"}, a login shell, ${root}, 30 100`);

    const pidFile = path.join(work, "sleep.pid");
    type(one, `sh -c 'echo $$ > ${pidFile}; exec sleep 300'\n`);
    for (let waited = 0; waited < 8000 && !existsSync(pidFile); waited += 20) await sleep(20);
    const sleeper = Number(existsSync(pidFile) ? readFileSync(pidFile, "utf8").trim() : 0);
    pids.push(sleeper);
    type(one, "\x03");
    let interrupted = false;
    for (let waited = 0; waited < 5000 && !interrupted; waited += 20) {
      interrupted = !alive(sleeper);
      if (!interrupted) await sleep(20);
    }
    type(one, "echo ECHO-AFTER-INTERRUPT\n");
    check("input-and-interrupt", sleeper > 0 && interrupted && (await waitText(one, "ECHO-AFTER-INTERRUPT\r\n")), `a command was interrupted with Ctrl-C (${String(interrupted)}) and the shell went on`);

    w.send({ type: "resize", session: one, cols: 120, rows: 40 });
    await sleep(300);
    type(one, "stty size; echo END-OF-RESIZE\n");
    check("resize", (await waitText(one, "END-OF-RESIZE\r\n")) && text(one).includes("40 120\r\n"), "the program saw 40 rows and 120 columns after the resize");

    // Closing: an idle shell needs no confirmation; a running command is closed only after one; nothing is left on its terminal.
    let idleOutcome = "";
    for (let attempt = 0; attempt < 5 && idleOutcome !== "closed"; attempt += 1) {
      await sleep(200);
      w.send({ type: "close", session: one, confirmed: false });
      idleOutcome = String((await next("close-result"))["outcome"]);
    }
    const two = await open();
    await sleep(700);
    type(two, "tty; echo END-OF-TTY\n");
    await waitText(two, "END-OF-TTY\r\n");
    const tty2 = /\/dev\/(ttys\d+)/.exec(text(two))?.[1] ?? "";
    const pidFile2 = path.join(work, "sleep2.pid");
    type(two, `sh -c 'echo $$ > ${pidFile2}; exec sleep 301'\n`);
    for (let waited = 0; waited < 8000 && !existsSync(pidFile2); waited += 20) await sleep(20);
    const running = Number(existsSync(pidFile2) ? readFileSync(pidFile2, "utf8").trim() : 0);
    pids.push(running);
    w.send({ type: "close", session: two, confirmed: false });
    const asked = String((await next("close-result"))["outcome"]);
    const stillThere = alive(running);
    w.send({ type: "close", session: two, confirmed: true });
    const confirmed = String((await next("close-result"))["outcome"]);
    check("close-and-confirmation", idleOutcome === "closed" && asked === "needs-confirmation" && stillThere && confirmed === "closed" && !alive(running) && tty2 !== "" && onTerminal(tty2) === 0 && onTerminal(tty) === 0, `an idle shell: ${idleOutcome}; a running command: ${asked}, then ${confirmed}; nothing runs on either terminal`);

    // The installation: the helper of the native component is executable, and no test seam is reachable.
    const helper = path.join(packageDirectory, "lib", "node-pty", "prebuilds", "darwin-arm64", "spawn-helper");
    const mode = statSync(helper).mode & 0o777;
    check("native-helper-executable", (mode & 0o111) !== 0 && lstatSync(helper).isFile(), `spawn-helper is a regular file with mode ${mode.toString(8)}`);
    const seam = filesUnder(packageDirectory).filter((file) => readFileSync(file).includes("RDD_FIXTURE_"));
    check("no-test-seam-in-the-package", seam.length === 0, seam.length === 0 ? "no name of a test seam appears in any file of the installed package" : `found in ${seam.map((file) => path.relative(packageDirectory, file)).join(", ")}`);

    // Stopping: every terminal is ended, and nothing is left.
    const three = await open();
    await sleep(500);
    type(three, "sleep 302\n");
    await sleep(500);
    const begun = Date.now();
    child.kill("SIGTERM");
    const ended = await done;
    const left = !existsSync(path.join(input.project, ".rdd", "studio.lock"));
    check("stops-ending-every-terminal-and-leaves-nothing", ended.code === 0 && stdout.endsWith("Studio stopped.\n") && stderr === "" && Date.now() - begun < 7000 && left && onTerminal(tty) === 0 && snapshotOf(input.project) === before, `exit ${String(ended.code)} in ${String(Date.now() - begun)} ms, the lock is gone and the project is as it was`);
  } catch (error) {
    check("run-completed", false, error instanceof Error ? error.message : "failed");
  } finally {
    wire?.destroy();
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    for (const pid of pids) {
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // Gone already.
      }
    }
    rmSync(work, { recursive: true, force: true });
    mkdirSync(input.home, { recursive: true });
  }
  return checks;
}
