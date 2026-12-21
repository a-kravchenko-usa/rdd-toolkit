import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { claimProject } from "../src/server/claim.js";
import { LOCK_FILE, makeRoot, removeAll } from "./holder.js";

// Story v2.2/004, slice 4 (plan §3 "Lock", FR-002, FR-004, AC-002, AC-004): what is particular to the claim on Linux. The lock is taken by `flock` right after
// the open; its outcomes are `locked`, `held` and `failed`, here made by stand-ins where a real one cannot be made. The rest of the claim's behavior (a second
// launch, SIGKILL, a leftover or forged record, a link, a pipe, another user's file, hard links) is the macOS suite, which runs on Linux unchanged.

const created: string[] = [];
afterEach(() => removeAll(created));
const linux = process.platform === "linux";
const lockOf = (root: string): string => path.join(root, LOCK_FILE);
const tree = (root: string): string[] => readdirSync(path.join(root, ".rdd")).sort();

describe("the claim on Linux without its program", () => {
  it.each(["linux"] as const)("refuses before any file of the project is touched when /usr/bin/flock is missing (%s)", (platform) => {
    const root = makeRoot(created);
    const before = tree(root);
    expect(claimProject(root, { platform, lockUsable: () => false })).toEqual({ status: "unavailable", reason: "exclusive access needs /usr/bin/flock (util-linux), which was not found" });
    expect(tree(root)).toEqual(before);
    expect(existsSync(lockOf(root))).toBe(false);
  });

  it("refuses a platform that is neither macOS nor Linux, touching nothing, and names both", () => {
    const root = makeRoot(created);
    const before = tree(root);
    for (const platform of ["win32", "freebsd"] as const) {
      expect(claimProject(root, { platform })).toEqual({ status: "unavailable", reason: "exclusive access is supported only on macOS and Linux" });
    }
    expect(tree(root)).toEqual(before);
  });
});

describe.skipIf(!linux)("the outcomes of the lock (Linux)", () => {
  it("takes the lock after the open: one launch claims, a second one is held and reads the holder, and the claim ends with the first", () => {
    const root = makeRoot(created);
    const first = claimProject(root);
    expect(first.status).toBe("claimed");
    if (first.status !== "claimed") return;
    first.claim.recordAddress("http://127.0.0.1:5000/");
    first.claim.commit();
    const second = claimProject(root);
    expect(second).toEqual({ status: "held", holder: { pid: process.pid, address: "http://127.0.0.1:5000/" } });
    expect(JSON.parse(readFileSync(lockOf(root), "utf8"))).toEqual({ format: 1, pid: process.pid, address: "http://127.0.0.1:5000/" });
    first.claim.end();
    expect(existsSync(lockOf(root))).toBe(false);
    const third = claimProject(root);
    expect(third.status).toBe("claimed");
    if (third.status === "claimed") third.claim.end();
    expect(tree(root)).toEqual([]);
  });

  it("when the lock is held, removes nothing, even a file that this launch created, and says who holds it", () => {
    const root = makeRoot(created);
    const outcome = claimProject(root, { lock: () => "held" });
    expect(outcome.status).toBe("held");
    // The holder may be the launch that created the file a moment earlier: the file is the holder's now.
    expect(existsSync(lockOf(root))).toBe(true);
    expect(readFileSync(lockOf(root))).toHaveLength(0);
  });

  it("when the lock cannot be established, refuses the start, says why, and removes the file it created", () => {
    const root = makeRoot(created);
    const outcome = claimProject(root, { lock: () => "failed" });
    expect(outcome).toEqual({ status: "unavailable", reason: "exclusive access could not be established (the lock program did not answer)" });
    expect(tree(root)).toEqual([]);
  });

  it("when the lock cannot be established on a leftover file, leaves that file as it was", () => {
    const root = makeRoot(created);
    const record = '{"format":1,"pid":4242}';
    writeFileSync(lockOf(root), record);
    expect(claimProject(root, { lock: () => "failed" }).status).toBe("unavailable");
    expect(readFileSync(lockOf(root), "utf8")).toBe(record);
  });

  it("validates the file after it holds the lock exactly as on macOS: foreign data is refused and never overwritten", () => {
    const root = makeRoot(created);
    writeFileSync(lockOf(root), "something Studio did not write");
    const outcome = claimProject(root);
    expect(outcome.status).toBe("unavailable");
    expect(readFileSync(lockOf(root), "utf8")).toBe("something Studio did not write");
  });
});
