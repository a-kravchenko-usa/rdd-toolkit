import { existsSync, mkdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { OWNER_FILE, claim, probe, release } from "../src/server/attachments/ownership.js";
import { cleanup, makeTemp, startHolder } from "./attachments-helpers.js";

// Story v2.1/011, slice 2 (plan 3.2, FR-019, decisions P-2 and C-1): the ownership proof, over a REAL process that holds the lock.
const created: string[] = [];
afterEach(() => cleanup(created));

const instance = (): string => {
  const directory = path.join(makeTemp(created), "i-0123456789abcdef");
  mkdirSync(directory, { mode: 0o700 });
  return directory;
};

describe("the kernel lock of an instance", () => {
  it("is created exclusively with mode 0600, is held while the instance lives, and is given up by release", () => {
    const directory = instance();
    const ownership = claim(directory);
    expect(ownership).toBeDefined();
    expect(statSync(path.join(directory, OWNER_FILE)).mode & 0o777).toBe(0o600);
    expect(probe(directory)).toBe("alive");
    expect(claim(directory), "never claimed twice").toBeUndefined();
    release(ownership as NonNullable<typeof ownership>);
    expect(probe(directory)).toBe("dead");
  });

  it("is held by another process: alive while it lives, provably dead once it is killed with SIGKILL, with no file removed by the kernel", async () => {
    const directory = path.join(makeTemp(created), "i-fedcba9876543210");
    const holder = startHolder(directory);
    expect((await holder.claimed).startsWith("claimed ")).toBe(true);
    expect(probe(directory)).toBe("alive");
    holder.child.kill("SIGKILL");
    await holder.exited;
    expect(probe(directory)).toBe("dead");
    expect(statSync(path.join(directory, OWNER_FILE)).isFile()).toBe(true);
  });

  it("knows nothing when there is nothing to know: a missing file, a link, a directory in its place, an unreadable place", () => {
    const missing = instance();
    expect(probe(missing)).toBe("unknown");
    const linked = instance();
    writeFileSync(path.join(linked, "target"), "x");
    symlinkSync(path.join(linked, "target"), path.join(linked, OWNER_FILE));
    expect(probe(linked)).toBe("unknown");
    const directory = instance();
    mkdirSync(path.join(directory, OWNER_FILE));
    expect(probe(directory)).toBe("unknown");
    expect(probe(path.join(makeTemp(created), "absent"))).toBe("unknown");
  });

  it("is refused outright on a platform other than macOS and Linux, where no mechanism of the two would mean anything", () => {
    const directory = instance();
    expect(claim(directory, { platform: "win32" })).toBeUndefined();
    expect(probe(directory, { platform: "win32" })).toBe("unknown");
    expect(() => statSync(path.join(directory, OWNER_FILE))).toThrow();
  });
});

// Story v2.2/004, slice 4 (plan §3, FR-011, AC-011, L-2): the proof on Linux. The file is created, locked at once, and only then marked with one byte, so that a file
// that is still empty is never taken for a dead instance's. The real lock is used wherever a real one can be made; a stand-in only where it cannot.
describe.skipIf(process.platform !== "linux")("the ownership proof on Linux", () => {
  it("writes its one byte only after it holds the lock, and a probe of the finished file says alive, then dead", () => {
    const directory = instance();
    const ownership = claim(directory);
    expect(ownership).toBeDefined();
    expect(statSync(path.join(directory, OWNER_FILE)).size).toBe(1);
    expect(statSync(path.join(directory, OWNER_FILE)).mode & 0o777).toBe(0o600);
    expect(probe(directory)).toBe("alive");
    release(ownership as NonNullable<typeof ownership>);
    expect(probe(directory)).toBe("dead");
  });

  it("says unknown for an empty owner file, without touching the lock: a half-made owner never looks dead", () => {
    const directory = instance();
    writeFileSync(path.join(directory, OWNER_FILE), "", { mode: 0o600 });
    const calls: string[] = [];
    expect(probe(directory, { lock: (_descriptor, kind) => (calls.push(kind), "locked") })).toBe("unknown");
    expect(calls).toEqual([]);
  });

  it("maps the lock to the three outcomes: a lock another file holds is alive, a lock it can take is dead, and anything else is unknown", () => {
    const directory = instance();
    writeFileSync(path.join(directory, OWNER_FILE), "1", { mode: 0o600 });
    expect(probe(directory, { lock: () => "held" })).toBe("alive");
    expect(probe(directory, { lock: () => "locked" })).toBe("dead");
    expect(probe(directory, { lock: () => "failed" })).toBe("unknown");
  });

  it("is unavailable, and leaves no empty owner file behind, when the lock cannot be taken or is held", () => {
    for (const outcome of ["held", "failed"] as const) {
      const directory = instance();
      expect(claim(directory, { lock: () => outcome })).toBeUndefined();
      expect(existsSync(path.join(directory, OWNER_FILE))).toBe(false);
    }
  });

  it("never claims a file that exists, a link, or a folder it cannot write", () => {
    const directory = instance();
    writeFileSync(path.join(directory, OWNER_FILE), "1");
    expect(claim(directory)).toBeUndefined();
    const other = instance();
    symlinkSync(path.join(directory, OWNER_FILE), path.join(other, OWNER_FILE));
    expect(claim(other)).toBeUndefined();
    expect(probe(other)).toBe("unknown");
    expect(probe(path.join(directory, "missing"))).toBe("unknown");
  });
});
