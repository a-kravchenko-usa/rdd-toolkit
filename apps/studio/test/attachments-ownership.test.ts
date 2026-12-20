import { mkdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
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

  it("is refused outright on a platform other than macOS, where the flag values would mean something else", () => {
    const directory = instance();
    expect(claim(directory, { platform: "linux" })).toBeUndefined();
    expect(probe(directory, { platform: "linux" })).toBe("unknown");
    expect(() => statSync(path.join(directory, OWNER_FILE))).toThrow();
  });
});
