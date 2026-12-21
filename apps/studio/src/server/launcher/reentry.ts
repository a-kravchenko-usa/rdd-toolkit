import { chmodSync, lstatSync, mkdirSync, realpathSync, rmdirSync, unlinkSync } from "node:fs";
import type { Stats } from "node:fs";
import { createServer } from "node:net";
import type { Server, Socket } from "node:net";
import os from "node:os";
import path from "node:path";
import { TokenBucket } from "../terminal/protocol.js";
import { rootKey } from "./record.js";

// Story v2.2/005, plan PD-3 (decision D-2; the constitution's Studio-owned private temporary resources): the re-entry channel. One Unix socket in a folder only this user can open,
// which answers one question: "give me a fresh single-use launch exchange for this project". It exists only while a launcher of the project exists. The reply carries a credential and
// nothing else: no process identifier, path or project content. Nothing is logged.
//
//   <realpath of the temporary directory>/rdd-e-<uid>/<first 16 of the project's key>.s      folder 0700, socket 0600
//
// Stated non-guarantee: a process of the same user can ask for an exchange, as it can already run any command as that user.

export const REQUEST_BYTES = 1024;
export const REQUEST_MS = 2_000;
export const CONNECTIONS = 8;
export const BURST = 8;
export const PER_SECOND = 4;
/** How often the socket is checked to be still the one Studio made (a system cleaner may remove old temporary files). */
export const WATCHDOG_MS = 60_000;
/** The longest path a Unix socket can have on macOS (104 bytes with its end mark). */
const SOCKET_PATH_BYTES = 103;

export type ReentryRefusal = "wrong-project" | "busy" | "stopping" | "no-peer-check";
export type ReentryReply = { readonly v: 1; readonly ok: true; readonly address: string; readonly instance: string } | { readonly v: 1; readonly ok: false; readonly reason: ReentryRefusal };

export interface ReentryOptions {
  /** The project's canonical root. */
  readonly root: string;
  /** A fresh single-use launch address, or why there is none. */
  readonly issue: () => { readonly address: string } | { readonly refused: "busy" | "no-peer-check" };
  readonly instance: string;
  /** The temporary directory; the operating system's by default. A test supplies its own. */
  readonly directory?: string | undefined;
  readonly now?: (() => number) | undefined;
  readonly watchdogMs?: number | undefined;
}

export const channelFolder = (directory: string, uid: number): string => path.join(directory, `rdd-e-${String(uid)}`);
export const channelAddress = (folder: string, root: string): string => path.join(folder, `${rootKey(root).slice(0, 16)}.s`);

const lstatOr = (file: string): Stats | undefined => {
  try {
    return lstatSync(file);
  } catch {
    return undefined;
  }
};

const quietly = (run: () => void): void => {
  try {
    run();
  } catch {
    // Gone already, or not empty: there is nothing of Studio's to do.
  }
};

export class ReentryChannel {
  readonly #connections = new Set<Socket>();
  readonly #bucket: TokenBucket;
  #server: Server | undefined;
  #inode: number | undefined;
  #watchdog: NodeJS.Timeout | undefined;
  #stopping = false;
  #closed = false;
  #checking: Promise<void> = Promise.resolve();

  private constructor(
    private readonly options: ReentryOptions,
    readonly folder: string,
    readonly address: string,
    private readonly uid: number,
  ) {
    this.#bucket = new TokenBucket(BURST, PER_SECOND, options.now ?? (() => Date.now()));
  }

  /**
   * Opens the channel. Called only by the instance that holds the project's lock, so a socket file left under the project's key belongs to no running Studio and is replaced.
   * `undefined` when it cannot be opened safely: then nothing is changed or taken over, and a launch says that Studio does not answer.
   */
  static async open(options: ReentryOptions): Promise<ReentryChannel | undefined> {
    const uid = process.getuid?.();
    if (uid === undefined) return undefined;
    try {
      const folder = channelFolder(realpathSync(options.directory ?? os.tmpdir()), uid);
      const address = channelAddress(folder, options.root);
      if (Buffer.byteLength(address, "utf8") > SOCKET_PATH_BYTES) return undefined;
      const channel = new ReentryChannel(options, folder, address, uid);
      if (!(await channel.#listen())) return undefined;
      channel.#watchdog = setInterval(() => void channel.check(), options.watchdogMs ?? WATCHDOG_MS);
      channel.#watchdog.unref();
      return channel;
    } catch {
      return undefined;
    }
  }

  /** The folder is this user's alone, or nothing is done. */
  #folderUsable(): boolean {
    try {
      mkdirSync(this.folder, { mode: 0o700 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") return false;
    }
    const stats = lstatOr(this.folder);
    return stats !== undefined && stats.isDirectory() && stats.uid === this.uid && (stats.mode & 0o077) === 0;
  }

  async #listen(): Promise<boolean> {
    if (!this.#folderUsable()) return false;
    const existing = lstatOr(this.address);
    if (existing !== undefined) {
      if (!existing.isSocket() || existing.uid !== this.uid) return false;
      unlinkSync(this.address);
    }
    const server = createServer({ allowHalfOpen: true });
    server.maxConnections = CONNECTIONS;
    server.on("connection", (socket) => this.#accept(socket));
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(this.address, resolve);
    });
    server.on("error", () => undefined);
    server.unref();
    chmodSync(this.address, 0o600);
    this.#server = server;
    this.#inode = lstatOr(this.address)?.ino;
    return true;
  }

  /** Re-creates the socket when the one Studio made is no longer there. */
  check(): Promise<void> {
    this.#checking = this.#checking.then(async () => {
      if (this.#closed || lstatOr(this.address)?.ino === this.#inode) return;
      const old = this.#server;
      // closing a server removes the file its path names, so the old one is closed before the new socket is made
      await new Promise<void>((resolve) => (old === undefined ? resolve() : old.close(() => resolve())));
      if (!this.#closed) await this.#listen().catch(() => false);
    });
    return this.#checking;
  }

  /** From now on every request is told that Studio is stopping. */
  stopping(): void {
    this.#stopping = true;
  }

  #accept(socket: Socket): void {
    this.#connections.add(socket);
    const chunks: Buffer[] = [];
    let length = 0;
    const limit = setTimeout(() => socket.destroy(), REQUEST_MS);
    limit.unref();
    socket.on("error", () => undefined);
    socket.on("close", () => {
      clearTimeout(limit);
      this.#connections.delete(socket);
    });
    if (!this.#bucket.take()) return void socket.destroy();
    let answered = false;
    socket.on("data", (chunk: Buffer) => {
      if (answered || socket.destroyed) return;
      chunks.push(chunk);
      length += chunk.length;
      if (length > REQUEST_BYTES) return void socket.destroy();
      const text = Buffer.concat(chunks, length).toString("utf8");
      const end = text.indexOf("\n");
      if (end === -1) return;
      answered = true;
      const reply = end === text.length - 1 ? this.#reply(text.slice(0, end)) : undefined;
      // anything that is not exactly the one request is closed without an answer
      if (reply === undefined) return void socket.destroy();
      socket.end(`${JSON.stringify(reply)}\n`);
    });
    socket.on("end", () => {
      if (!answered) socket.destroy();
    });
  }

  #reply(line: string): ReentryReply | undefined {
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      return undefined;
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
    const request = value as Record<string, unknown>;
    if (Object.keys(request).length !== 3 || request["v"] !== 1 || request["op"] !== "enter" || typeof request["root"] !== "string") return undefined;
    const refused = (reason: ReentryRefusal): ReentryReply => ({ v: 1, ok: false, reason });
    if (request["root"] !== this.options.root) return refused("wrong-project");
    if (this.#stopping) return refused("stopping");
    const issued = this.options.issue();
    return "refused" in issued ? refused(issued.refused) : { v: 1, ok: true, address: issued.address, instance: this.options.instance };
  }

  /** Ends the channel: the socket and, when it is empty, the folder. Synchronous in what it removes, so that a forced ending leaves nothing either. */
  close(): void {
    if (this.#closed) return;
    this.#closed = true;
    if (this.#watchdog !== undefined) clearInterval(this.#watchdog);
    for (const socket of this.#connections) socket.destroy();
    const mine = lstatOr(this.address)?.ino === this.#inode;
    this.#server?.close(() => undefined);
    if (mine) quietly(() => unlinkSync(this.address));
    quietly(() => rmdirSync(this.folder));
  }
}
