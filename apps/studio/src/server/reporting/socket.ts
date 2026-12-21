import crypto from "node:crypto";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import type { Server, Socket } from "node:net";
import os from "node:os";
import path from "node:path";
import { TokenBucket } from "../terminal/protocol.js";

// Story v3/006, exception E-1 (approved by the Product Owner; NFR-4, NFR-5, NFR-6; plan §2): how a report of an agent reaches Studio without
// any change to Studio's web server. One folder that only this user can open, outside the project, holds one Unix socket and one small key
// file for each terminal. A report is accepted only with the key of a live terminal. The key is in its file and never in an argument, so a
// list of processes does not show it; Studio keeps only its digest and compares in constant time. The socket never answers. This module is
// the only one that listens here, it writes only inside the folder it created, and it opens no network address. What a report holds is
// handed on and not kept, and nothing here is ever logged.

/** The largest report, the longest a report may take, the most at once, and the rate for each terminal. A breach drops that report alone. */
export const REPORT_BYTES = 1024 * 1024;
export const REPORT_MS = 2_000;
export const REPORT_CONNECTIONS = 32;
export const REPORT_BURST = 32;
export const REPORTS_PER_SECOND = 10;

/** The longest path a Unix socket can have on macOS (104 bytes with its end mark). */
const SOCKET_PATH_BYTES = 103;
const KEY_BYTES = 32;
/** A key as it is sent: base64url, then one line feed. */
const KEY_LINE = 44;

const digest = (value: Buffer | string): Buffer => crypto.createHash("sha256").update(value).digest();
const quoted = (value: string): string => `'${value.replaceAll("'", "'\\''")}'`;

/** Removes what this module made. What cannot be removed holds no content and is left to the system: it is never a failure of anything else. */
function remove(target: string): void {
  try {
    rmSync(target, { recursive: true, force: true });
  } catch {
    // The key it held is refused from now on in any case
  }
}

/** One terminal's way in. */
export interface ReportKey {
  /** The shell command that hands its standard input to Studio. It prints nothing and always succeeds, also when Studio is gone. */
  readonly command: string;
  /** Ends the key: a report with it is refused from now on, and its file is removed. */
  revoke(): void;
}

interface Holder {
  readonly digest: Buffer;
  readonly bucket: TokenBucket;
  readonly receive: (body: string, place: number) => void;
}

/**
 * What the command of a key runs to hand a report to the socket. macOS has `nc -U`; a standard Debian or Ubuntu installation has no `nc`, so on Linux
 * the sender is the Node.js that runs Studio (its own executable, `NODE_OPTIONS` cleared) with a one-line script that has the same 2 s limit
 * (Story v2.2/004, FR-013). The key stays in its file, and no key is in any argument.
 */
const LINUX_SENDER = 'const s=require("net").connect(process.argv[1]);s.setTimeout(2000,()=>s.destroy());process.stdin.pipe(s);s.on("error",()=>process.exit(0));s.on("close",()=>process.exit(0))';

export interface ReportSocketOptions {
  /** The folder in which the private folder is made; a test supplies its own. */
  readonly directory?: string | undefined;
  /** The platform the commands are made for; the running one by default. */
  readonly platform?: NodeJS.Platform | undefined;
  /** The Node.js that sends a report on Linux; the one running Studio by default. */
  readonly nodeExecutable?: string | undefined;
  readonly now?: (() => number) | undefined;
}

export class ReportSocket {
  readonly #holders = new Set<Holder>();
  readonly #connections = new Set<Socket>();
  #places = 0;
  #closed = false;

  private constructor(
    readonly folder: string,
    private readonly address: string,
    private readonly server: Server,
    private readonly now: () => number,
    private readonly platform: NodeJS.Platform,
    private readonly nodeExecutable: string,
  ) {}

  /** Makes the folder and the socket. It rejects when that is not possible, and then leaves nothing. */
  static async open(options: ReportSocketOptions = {}): Promise<ReportSocket> {
    // `mkdtemp` makes a folder that only this user can open
    const folder = mkdtempSync(path.join(options.directory ?? os.tmpdir(), "rdd-studio-"));
    try {
      const address = path.join(folder, "s");
      if (Buffer.byteLength(address, "utf8") > SOCKET_PATH_BYTES) throw new Error("the path is too long for a socket");
      const server = createServer({ allowHalfOpen: true });
      server.maxConnections = REPORT_CONNECTIONS;
      const opened = new ReportSocket(folder, address, server, options.now ?? (() => Date.now()), options.platform ?? process.platform, options.nodeExecutable ?? process.execPath);
      server.on("connection", (socket) => opened.#accept(socket));
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(address, resolve);
      });
      // A later failure of the socket means no further reports, and nothing else
      server.on("error", () => undefined);
      chmodSync(address, 0o600);
      return opened;
    } catch (error) {
      remove(folder);
      throw error;
    }
  }

  /** Issues a key. `receive` gets each report made with it, with its place in the order in which reports were accepted. */
  issue(receive: (body: string, place: number) => void): ReportKey {
    const key = crypto.randomBytes(KEY_BYTES).toString("base64url");
    const file = path.join(this.folder, crypto.randomBytes(8).toString("hex"));
    writeFileSync(file, `${key}\n`, { flag: "wx", mode: 0o600 });
    const holder: Holder = { digest: digest(key), bucket: new TokenBucket(REPORT_BURST, REPORTS_PER_SECOND, this.now), receive };
    this.#holders.add(holder);
    return {
      command: `{ /bin/cat ${quoted(file)} - | ${this.sender()}; } >/dev/null 2>&1; exit 0`,
      revoke: () => {
        this.#holders.delete(holder);
        remove(file);
      },
    };
  }

  /** The program at the end of the pipe: `nc` on macOS, a one-line Node.js sender on Linux. */
  private sender(): string {
    return this.platform === "linux" ? `NODE_OPTIONS= ${quoted(this.nodeExecutable)} -e ${quoted(LINUX_SENDER)} ${quoted(this.address)}` : `/usr/bin/nc -U -w 2 ${quoted(this.address)}`;
  }

  /** Ends everything and removes the folder, at once and synchronously, so that a forced stop leaves nothing either. */
  close(): void {
    if (this.#closed) return;
    this.#closed = true;
    this.#holders.clear();
    for (const socket of this.#connections) socket.destroy();
    this.server.close(() => undefined);
    remove(this.folder);
  }

  /** The terminal whose key this is. Every live key is compared, whatever the first ones give. */
  #holderOf(line: Buffer): Holder | undefined {
    if (line[KEY_LINE - 1] !== 0x0a) return undefined;
    const candidate = digest(line.subarray(0, KEY_LINE - 1));
    let found: Holder | undefined;
    for (const holder of this.#holders) if (crypto.timingSafeEqual(candidate, holder.digest)) found = holder;
    return found;
  }

  #accept(socket: Socket): void {
    const place = this.#places++;
    const chunks: Buffer[] = [];
    let length = 0;
    let holder: Holder | undefined;
    const limit = setTimeout(() => socket.destroy(), REPORT_MS);
    limit.unref();
    this.#connections.add(socket);
    socket.on("error", () => undefined);
    socket.on("close", () => {
      clearTimeout(limit);
      this.#connections.delete(socket);
      chunks.length = 0;
    });
    socket.on("data", (chunk: Buffer) => {
      if (socket.destroyed) return;
      chunks.push(chunk);
      length += chunk.length;
      if (length > KEY_LINE + REPORT_BYTES) return void socket.destroy();
      if (holder !== undefined || length < KEY_LINE) return;
      // The key is checked before the rest is waited for
      holder = this.#holderOf(Buffer.concat(chunks, length).subarray(0, KEY_LINE));
      if (holder?.bucket.take() !== true) socket.destroy();
    });
    socket.on("end", () => {
      if (socket.destroyed) return;
      const body = holder === undefined ? undefined : Buffer.concat(chunks, length).toString("utf8", KEY_LINE);
      socket.destroy();
      // A key revoked while its report was on the way counts no more
      if (holder !== undefined && body !== undefined && this.#holders.has(holder)) holder.receive(body, place);
    });
  }
}
