import { spawn } from "node:child_process";
import { chmodSync, closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { FLOCK, flockUsable, lockDescriptor } from "../src/server/flock.js";

// Story v2.2/004, slice 4 (plan §3 "Lock", FR-002, FR-004, AC-002): the Linux lock, taken by the system's `flock` on a descriptor that Studio opened.
// Real files and the real program; stand-ins only for a program that is missing, fails, answers something else, hangs or is killed.

const linux = process.platform === "linux";
const created: string[] = [];
afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function folder(): string {
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-studio-flock-"));
  created.push(directory);
  return directory;
}

function stand(body: string): string {
  const file = path.join(folder(), "flock");
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
  return file;
}

const open = (file: string): number => openSync(file, "a+");

describe.skipIf(!linux)("the lock of a descriptor (Linux)", () => {
  it("is taken on a free file, is refused to another open file of the same file, and is given up when the descriptor closes", () => {
    const file = path.join(folder(), "lock");
    const first = open(file);
    const second = open(file);
    try {
      expect(lockDescriptor(first, "exclusive")).toBe("locked");
      expect(lockDescriptor(second, "exclusive")).toBe("held");
      expect(lockDescriptor(second, "shared")).toBe("held");
    } finally {
      closeSync(first);
    }
    try {
      expect(lockDescriptor(second, "shared")).toBe("locked");
    } finally {
      closeSync(second);
    }
  });

  it("lets shared looks coexist and refuses an exclusive claim beside them", () => {
    const file = path.join(folder(), "lock");
    const [a, b, c] = [open(file), open(file), open(file)] as [number, number, number];
    try {
      expect(lockDescriptor(a, "shared")).toBe("locked");
      expect(lockDescriptor(b, "shared")).toBe("locked");
      expect(lockDescriptor(c, "exclusive")).toBe("held");
    } finally {
      for (const descriptor of [a, b, c]) closeSync(descriptor);
    }
  });

  it("stays with the descriptor after the program has ended, and is dropped by the kernel when the holding process is killed with SIGKILL", async () => {
    const file = path.join(folder(), "lock");
    // The holder is a built fixture (the same way the claim tests start theirs): run `npm run build` first.
    const holder = spawn(process.execPath, [fileURLToPath(new URL("./fixtures/flock-holder.mjs", import.meta.url)), file], { stdio: ["ignore", "pipe", "inherit"] });
    try {
      const said = await new Promise<string>((resolve) => holder.stdout.once("data", (chunk: Buffer) => resolve(chunk.toString().trim())));
      expect(said).toBe("locked");
      const probe = open(file);
      try {
        expect(lockDescriptor(probe, "exclusive"), "held by another live process").toBe("held");
        holder.kill("SIGKILL");
        await new Promise((resolve) => holder.once("close", resolve));
        expect(lockDescriptor(probe, "exclusive"), "dropped by the kernel when the holder died").toBe("locked");
      } finally {
        closeSync(probe);
      }
    } finally {
      holder.kill("SIGKILL");
    }
  });

  it("reports `failed`, never `locked` or `held`, for a program that is missing, exits with another status, is ended by a signal or does not answer in time", () => {
    const file = path.join(folder(), "lock");
    const descriptor = open(file);
    try {
      expect(lockDescriptor(descriptor, "exclusive", { executable: path.join(os.tmpdir(), "rdd-no-such-flock") })).toBe("failed");
      expect(lockDescriptor(descriptor, "exclusive", { executable: stand("exit 1") })).toBe("failed");
      expect(lockDescriptor(descriptor, "exclusive", { executable: stand("exit 3") })).toBe("failed");
      expect(lockDescriptor(descriptor, "exclusive", { executable: stand("kill -9 $$") })).toBe("failed");
      const started = Date.now();
      expect(lockDescriptor(descriptor, "exclusive", { executable: stand("exec sleep 30"), timeoutMs: 200 })).toBe("failed");
      expect(Date.now() - started).toBeLessThan(5_000);
      expect(lockDescriptor(descriptor, "exclusive", { executable: stand("exit 75") }), "the program's own conflict status is `held`").toBe("held");
    } finally {
      closeSync(descriptor);
    }
  });

  it("runs the fixed program with a fixed argument list, the descriptor as its fourth stream and an empty environment", () => {
    const file = path.join(folder(), "lock");
    const record = path.join(folder(), "record");
    const descriptor = open(file);
    try {
      const program = stand(`printf '%s\\n' "$@" > '${record}'; env > '${record}.env'; exit 0`);
      expect(lockDescriptor(descriptor, "exclusive", { executable: program })).toBe("locked");
    } finally {
      closeSync(descriptor);
    }
    const arguments_ = readLines(record);
    expect(arguments_).toEqual(["-x", "-n", "-E", "75", "3"]);
    expect(readLines(`${record}.env`).filter((line) => !/^(PWD|SHLVL|_|OLDPWD)=/.test(line))).toEqual([]);
  });

  it("is usable where the program exists and may be run, and not where it does not", () => {
    expect(FLOCK).toBe("/usr/bin/flock");
    expect(flockUsable()).toBe(true);
    expect(flockUsable(path.join(os.tmpdir(), "rdd-no-such-flock"))).toBe(false);
    const notExecutable = stand("exit 0");
    chmodSync(notExecutable, 0o644);
    expect(flockUsable(notExecutable)).toBe(process.getuid?.() === 0);
  });
});

function readLines(file: string): string[] {
  return readFileSync(file, "utf8").split("\n").filter((line) => line !== "");
}
