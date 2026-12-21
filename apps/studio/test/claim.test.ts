import { execFileSync } from "node:child_process";
import { existsSync, fstatSync, linkSync, lstatSync, openSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { claimProject, parseRecord, readHolder } from "../src/server/claim.js";
import type { ClaimFileSystem } from "../src/server/claim.js";
import { LOCK_FILE, makeRoot, removeAll, startHolder } from "./holder.js";

// Story v2/002, slice 2: the kernel-lock claim (PD-2, FR-008 to FR-012, AC-013 to AC-015, AC-017).

const created: string[] = [];
afterEach(() => removeAll(created));
// Story v2.2/004: the claim works on macOS (the lock is taken as the file opens) and on Linux (taken at once after, by flock); only another platform refuses.
const claimDescribe = process.platform === "darwin" || process.platform === "linux" ? describe : describe.skip;
const claimIt = process.platform === "darwin" || process.platform === "linux" ? it : it.skip;
const lockOf = (root: string): string => path.join(root, LOCK_FILE);
const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

describe("the record", () => {
  it("accepts exactly the records Studio writes", () => {
    expect(parseRecord(Buffer.from('{"format":1,"pid":12}'))).toEqual({ pid: 12, address: undefined });
    expect(parseRecord(Buffer.from('{"format":1,"pid":12,"address":"http://127.0.0.1:5000/"}'))).toEqual({ pid: 12, address: "http://127.0.0.1:5000/" });
  });

  it.each([
    ["", "empty"],
    ["not json", "not JSON"],
    ["[]", "an array"],
    ["null", "null"],
    ['{"format":2,"pid":12}', "another format"],
    ['{"format":1}', "no pid"],
    ['{"format":1,"pid":0}', "pid zero"],
    ['{"format":1,"pid":-3}', "a negative pid"],
    ['{"format":1,"pid":1.5}', "a fractional pid"],
    ['{"format":1,"pid":"12"}', "a string pid"],
    ['{"format":1,"pid":12,"extra":true}', "another key"],
    ['{"format":1,"pid":12,"address":"http://localhost:5000/"}', "another host"],
    ['{"format":1,"pid":12,"address":"http://127.0.0.1:5000/?key=x"}', "a credential in the address"],
    ['{"format":1,"pid":12,"address":"http://127.0.0.1:0/"}', "port zero"],
    ['{"format":1,"pid":12,"address":"https://127.0.0.1:5000/"}', "another scheme"],
    ['{"format":1,"pid":12,"address":5}', "a non-string address"],
  ])("refuses %j (%s)", (text) => {
    expect(parseRecord(Buffer.from(text))).toBeUndefined();
  });
});

claimDescribe("claiming and releasing (macOS)", () => {
  it("creates the file with the record, mode 0600, and removes it when the instance ends", () => {
    const root = makeRoot(created);
    const outcome = claimProject(root);
    expect(outcome.status).toBe("claimed");
    if (outcome.status !== "claimed") return;
    expect(JSON.parse(readFileSync(lockOf(root), "utf8"))).toEqual({ format: 1, pid: process.pid });
    expect(lstatSync(lockOf(root)).mode & 0o777).toBe(0o600);
    outcome.claim.recordAddress("http://127.0.0.1:4321/");
    expect(JSON.parse(readFileSync(lockOf(root), "utf8"))).toEqual({ format: 1, pid: process.pid, address: "http://127.0.0.1:4321/" });
    outcome.claim.commit();
    outcome.claim.end();
    expect(existsSync(lockOf(root))).toBe(false);
    outcome.claim.end();
  });

  it("refuses a second claim of the same project in this process while held, then succeeds after the end", () => {
    const root = makeRoot(created);
    const first = claimProject(root);
    expect(first.status).toBe("claimed");
    const second = claimProject(root);
    expect(second).toMatchObject({ status: "held", holder: { pid: process.pid } });
    if (first.status === "claimed") first.claim.end();
    expect(claimProject(root).status).toBe("claimed");
  });

  it("ends a failed attempt that created the file by removing it, and one that reused a leftover by restoring its bytes (C-2)", () => {
    const root = makeRoot(created);
    const fresh = claimProject(root);
    if (fresh.status !== "claimed") throw new Error("not claimed");
    fresh.claim.end();
    expect(existsSync(lockOf(root))).toBe(false);

    const leftover = '{"format":1,"pid":4242,"address":"http://127.0.0.1:7000/"}';
    writeFileSync(lockOf(root), leftover);
    const reused = claimProject(root);
    if (reused.status !== "claimed") throw new Error("not claimed");
    expect(JSON.parse(readFileSync(lockOf(root), "utf8"))).toEqual({ format: 1, pid: process.pid });
    reused.claim.end();
    expect(readFileSync(lockOf(root), "utf8")).toBe(leftover);

    const again = claimProject(root);
    if (again.status !== "claimed") throw new Error("not claimed");
    again.claim.commit();
    again.claim.end();
    expect(existsSync(lockOf(root))).toBe(false);
  });

  it("restores an empty leftover too", () => {
    const root = makeRoot(created);
    writeFileSync(lockOf(root), "");
    const outcome = claimProject(root);
    if (outcome.status !== "claimed") throw new Error("not claimed");
    outcome.claim.end();
    expect(readFileSync(lockOf(root), "utf8")).toBe("");
  });
});

claimDescribe("a lock held by another process (macOS)", () => {
  it("is reported as held, with the holder's process and, once recorded, its address, and is never signaled (FR-008, BR-7)", async () => {
    const root = makeRoot(created);
    const holder = startHolder(root, ["--address", "http://127.0.0.1:4555/"]);
    const pid = Number((await holder.line("claimed")).split(" ")[1]);
    const outcome = claimProject(root);
    expect(outcome).toEqual({ status: "held", holder: { pid, address: "http://127.0.0.1:4555/" } });
    expect(readHolder(root)).toEqual({ pid, address: "http://127.0.0.1:4555/" });
    expect(alive(pid)).toBe(true);
    holder.child.stdin?.end();
    expect(await holder.exited).toEqual({ code: 0, signal: null });
    expect(existsSync(lockOf(root))).toBe(false);
  });

  it("reports a holder that has not recorded an address yet as starting (PD-7)", async () => {
    const root = makeRoot(created);
    const holder = startHolder(root);
    const pid = Number((await holder.line("claimed")).split(" ")[1]);
    expect(claimProject(root)).toEqual({ status: "held", holder: { pid, address: undefined } });
    holder.child.kill("SIGKILL");
    await holder.exited;
  });

  it("recognizes a killed holder as gone: the leftover record never decides, whatever it names (FR-010, AC-015, EC-12)", async () => {
    const root = makeRoot(created);
    const holder = startHolder(root, ["--address", "http://127.0.0.1:4555/"]);
    await holder.line("claimed");
    holder.child.kill("SIGKILL");
    await holder.exited;
    expect(existsSync(lockOf(root))).toBe(true);
    // The leftover names a live process (this one) and a port: neither matters.
    writeFileSync(lockOf(root), JSON.stringify({ format: 1, pid: process.pid, address: "http://127.0.0.1:4555/" }));
    const outcome = claimProject(root);
    expect(outcome.status).toBe("claimed");
    if (outcome.status === "claimed") outcome.claim.end();
  });

  it("is not inherited by a child of the holder: killing the holder frees the lock although the child lives on (R-1)", async () => {
    const root = makeRoot(created);
    const holder = startHolder(root, ["--child"]);
    const childPid = Number((await holder.line("child")).split(" ")[1]);
    await holder.line("claimed");
    expect(claimProject(root).status).toBe("held");
    holder.child.kill("SIGKILL");
    await holder.exited;
    expect(alive(childPid)).toBe(true);
    const outcome = claimProject(root);
    expect(outcome.status).toBe("claimed");
    if (outcome.status === "claimed") outcome.claim.end();
    process.kill(childPid, "SIGKILL");
  });

  it("lets exactly one of several processes claim at once, whatever the interleaving", async () => {
    const root = makeRoot(created);
    const holders = Array.from({ length: 6 }, () => startHolder(root));
    const results = await Promise.all(holders.map((holder) => holder.exited.then((exit) => ({ exit, lines: holder.lines() })).catch(() => undefined)).map((promise, index) => Promise.race([promise, new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 3000 + index))])));
    const winners = holders.filter((holder) => holder.lines().some((line) => line.startsWith("claimed")));
    expect(winners).toHaveLength(1);
    expect(results.filter((result) => result?.exit.code === 3)).toHaveLength(5);
    for (const holder of holders) holder.child.kill("SIGKILL");
    await Promise.all(holders.map((holder) => holder.exited));
  });
});

claimDescribe("the file changes while it is being opened (macOS)", () => {
  /** A file system whose `open` first runs `interfere`, as another process's action between two of the claim's operations. */
  const interfering = (root: string, interfere: (call: number) => void): Partial<ClaimFileSystem> => {
    let calls = 0;
    return {
      open(file, flags, mode) {
        interfere(++calls);
        return openReal(file, flags, mode);
      },
    };
  };
  const openReal: ClaimFileSystem["open"] = (file, flags, mode) => openSync(file, flags, mode);

  it("retries when the path was replaced between the check and the open, then claims", () => {
    const root = makeRoot(created);
    writeFileSync(lockOf(root), "");
    const outcome = claimProject(root, {
      fileSystem: {
        ...interfering(root, (call) => {
          if (call === 1) {
            unlinkSync(lockOf(root));
            writeFileSync(lockOf(root), "");
          }
        }),
      },
    });
    expect(outcome.status).toBe("claimed");
    if (outcome.status === "claimed") outcome.claim.end();
  });

  it("retries when the file is created by another launch between the check and the create", () => {
    const root = makeRoot(created);
    const outcome = claimProject(root, { fileSystem: { ...interfering(root, (call) => void (call === 1 && writeFileSync(lockOf(root), ""))) } });
    expect(outcome.status).toBe("claimed");
    if (outcome.status === "claimed") outcome.claim.end();
  });

  it("refuses after three attempts that each found the path replaced", () => {
    const root = makeRoot(created);
    writeFileSync(lockOf(root), "");
    const outcome = claimProject(root, {
      fileSystem: {
        ...interfering(root, () => {
          unlinkSync(lockOf(root));
          writeFileSync(lockOf(root), "");
        }),
        // The replacement is made after the file was opened, so the opened file is no longer the one the path names.
        fstat: (descriptor) => {
          const stats = fstatSync(descriptor);
          unlinkSync(lockOf(root));
          writeFileSync(lockOf(root), "");
          return stats;
        },
      },
    });
    expect(outcome).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it kept changing while it was being opened)' });
    expect(existsSync(lockOf(root))).toBe(true);
  });
});

describe("what is refused before anything is opened (FR-012, AC-017)", () => {
  it("fails closed on another platform, touching nothing", () => {
    const root = makeRoot(created);
    expect(claimProject(root, { platform: "win32" })).toEqual({ status: "unavailable", reason: "exclusive access is supported only on macOS and Linux" });
    expect(existsSync(lockOf(root))).toBe(false);
  });

  claimIt("a read-only .rdd directory is refused with its reason, creating nothing", () => {
    if (process.getuid?.() === 0) return;
    const root = makeRoot(created);
    execFileSync("chmod", ["555", path.join(root, ".rdd")]);
    try {
      expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (EACCES)' });
    } finally {
      execFileSync("chmod", ["755", path.join(root, ".rdd")]);
    }
    expect(existsSync(lockOf(root))).toBe(false);
  });

  claimIt("a hard link is refused and the other file is left alone", () => {
    const root = makeRoot(created);
    const other = path.join(root, "other.txt");
    writeFileSync(other, '{"format":1,"pid":5}');
    linkSync(other, lockOf(root));
    expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it has more than one hard link)' });
    expect(readFileSync(other, "utf8")).toBe('{"format":1,"pid":5}');
  });

  claimIt("an unknown or oversized file is never overwritten", () => {
    const root = makeRoot(created);
    for (const content of ["hello", "x".repeat(5000), '{"format":1,"pid":12,"extra":1}']) {
      writeFileSync(lockOf(root), content);
      expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" contains data Studio did not write; remove it once no Studio is running for this project' });
      expect(readFileSync(lockOf(root), "utf8")).toBe(content);
    }
  });

  claimIt("a symbolic link at the path is refused unopened: its target is never touched", () => {
    const root = makeRoot(created);
    const target = path.join(root, "target.txt");
    writeFileSync(target, "precious");
    symlinkSync(target, lockOf(root));
    expect(claimProject(root)).toEqual({ status: "unavailable", reason: '".rdd/studio.lock" cannot be used (it is a symbolic link)' });
    expect(readFileSync(target, "utf8")).toBe("precious");
  });
});

describe("the reader of a second launch (PD-7)", () => {
  it.each([
    ["no file", undefined],
    ["an empty file", ""],
    ["garbage", "garbage"],
    ["a record with another key", '{"format":1,"pid":3,"x":1}'],
    ["an oversized file", "x".repeat(6000)],
  ])("shows nothing for %s", (_label, content) => {
    const root = makeRoot(created);
    if (content !== undefined) writeFileSync(lockOf(root), content);
    expect(readHolder(root)).toEqual({ pid: undefined, address: undefined });
  });

  it("never creates, writes or locks, and shows nothing for a symbolic link", () => {
    const root = makeRoot(created);
    expect(readHolder(root)).toEqual({ pid: undefined, address: undefined });
    expect(existsSync(lockOf(root))).toBe(false);
    const target = path.join(root, "target.txt");
    writeFileSync(target, '{"format":1,"pid":3}');
    symlinkSync(target, lockOf(root));
    expect(readHolder(root)).toEqual({ pid: undefined, address: undefined });
    expect(readFileSync(target, "utf8")).toBe('{"format":1,"pid":3}');
  });
});
