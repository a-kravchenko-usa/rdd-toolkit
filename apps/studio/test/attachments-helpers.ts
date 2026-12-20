import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AttachableSession } from "../src/server/attachments/store.js";

// Story v2.1/011: shared helpers of the attachment tests: a private temporary root, bytes of each format, a fake session, and a real
// process that holds an instance's ownership lock.

export const holderScript = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "attachment-holder.mjs");

/** A fresh, canonical temporary directory standing for the operating system's, removed by `cleanup`. */
export function makeTemp(created: string[]): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-attach-test-")));
  created.push(directory);
  return directory;
}

export function cleanup(created: string[]): void {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
}

const ascii = (text: string): number[] => [...text].map((character) => character.charCodeAt(0));
const fill = (head: number[], total: number, value = 7): Buffer => Buffer.concat([Buffer.from(head), Buffer.alloc(Math.max(0, total - head.length), value)]);

/** Bytes that begin like each supported format and are `total` bytes long. */
export const png = (total = 64): Buffer => fill([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], total);
export const jpeg = (total = 64): Buffer => fill([0xff, 0xd8, 0xff, 0xe0], total);
export const gif = (total = 64): Buffer => fill(ascii("GIF89a"), total);
export const webp = (total = 64): Buffer => fill([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP")], total);

export class FakeSession implements AttachableSession {
  state: "running" | "ending" | "ended" = "running";
  exit: unknown = undefined;
  readonly #listeners = new Set<() => void>();
  constructor(readonly id: string) {}
  onEnded(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  }
  /** The pseudo-terminal reports the process's exit. */
  confirmEnd(): void {
    this.state = "ended";
    this.exit = { code: 0 };
    for (const listener of [...this.#listeners]) listener();
  }
  /** The forced ending: the session is marked ended, but no exit was reported (nothing is confirmed). */
  markEnded(): void {
    this.state = "ended";
  }
}

export const sessionId = (n: number): string => n.toString(16).padStart(32, "0");

export interface InstanceHolder {
  readonly child: ChildProcess;
  readonly claimed: Promise<string>;
  readonly exited: Promise<void>;
}

/** Starts a real process that claims the instance folder and holds the lock. */
export function startHolder(instanceDirectory: string): InstanceHolder {
  mkdirSync(instanceDirectory, { recursive: true, mode: 0o700 });
  const child = spawn(process.execPath, [holderScript, instanceDirectory], { stdio: ["pipe", "pipe", "inherit"] });
  let seen = "";
  const claimed = new Promise<string>((resolve) => {
    child.stdout?.setEncoding("utf8").on("data", (chunk: string) => {
      seen += chunk;
      const line = seen.split("\n").find((candidate) => candidate.length > 0);
      if (line !== undefined) resolve(line);
    });
  });
  const exited = new Promise<void>((resolve) => child.on("close", () => resolve()));
  return { child, claimed, exited };
}

/** The entries of the per-user root inside a temporary directory; none when the root itself is gone. */
export function listing(temp: string): string[] {
  const root = path.join(temp, `rdd-studio-attachments-${String(process.getuid?.() ?? 0)}`);
  return existsSync(root) ? readdirSync(root) : [];
}
