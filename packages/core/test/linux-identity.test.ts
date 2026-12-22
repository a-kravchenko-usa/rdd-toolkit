import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createProjectFileSystem, UPDATE_LOCK_PATH } from "../src/initialization/project-file-system.js";
import { tempDir } from "./initialization-helpers.js";

// Story v2.2/004, slice 3 (plan §2.3, FR-008, AC-008): on Linux a file deleted and recreated can receive the inode number of the deleted one, so
// "the same device and inode" no longer shows that a file is still the one that was published. A file whose identity is decided later is held
// open until then, and an open file's inode number cannot be reused (probe E-4). Run on the temporary directory (an overlay file system in a
// container) and on `/dev/shm` (tmpfs), which both reuse inode numbers at once. Linux only.

const linux = process.platform === "linux";
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const places: Array<[string, () => string]> = [["the temporary directory", () => tempDir("rdd-linux-id-")]];
if (existsSync("/dev/shm")) {
  places.push([
    "tmpfs (/dev/shm)",
    () => {
      const root = mkdtempSync("/dev/shm/rdd-linux-id-");
      roots.push(root);
      return root;
    },
  ]);
}

const descriptors = (): number => readdirSync("/proc/self/fd").length;

/** Whether this process holds `file` open. A count cannot show it: the garbage collector may close an earlier test's descriptor meanwhile. */
const holds = (file: string): boolean => {
  const wanted = statSync(file);
  return readdirSync("/proc/self/fd").some((fd) => {
    try {
      const open = statSync(`/proc/self/fd/${fd}`);
      return open.dev === wanted.dev && open.ino === wanted.ino;
    } catch {
      return false; // the descriptor that listed the directory is already closed
    }
  });
};

function project(make: () => string): string {
  const root = make();
  mkdirSync(path.join(root, ".rdd"));
  return root;
}

describe.skipIf(!linux).each(places)("a file deleted and recreated is not taken for the one published, on %s (FR-008)", (_label, make) => {
  it("reports `changed` for the update coordination state that another writer recreated, leaves that file in place, and holds no descriptor afterwards", async () => {
    const root = project(make);
    const before = descriptors();
    const port = createProjectFileSystem(root);
    expect(await port.establishCoordination()).toEqual({ status: "established" });
    const record = port.heldCoordination();
    expect(record).toBeDefined();
    // The state is deleted and recreated at the same name, many times: where inode numbers are reused at once, one of the new files would have had the recorded one.
    const lock = path.join(root, UPDATE_LOCK_PATH);
    for (let round = 0; round < 20; round++) {
      unlinkSync(lock);
      writeFileSync(lock, `another writer ${round}`);
      expect(statSync(lock).ino, "the recorded inode is still held, so it is never handed out again").not.toBe(Number(record?.inode));
    }
    expect(await port.releaseCoordination(record as NonNullable<typeof record>)).toEqual({ status: "changed" });
    expect(readFileSync(lock, "utf8")).toBe("another writer 19");
    expect(descriptors()).toBeLessThanOrEqual(before);
  });

  it("releases the state it published, and only that, and closes what it held", async () => {
    const root = project(make);
    const before = descriptors();
    const port = createProjectFileSystem(root);
    expect(await port.establishCoordination()).toEqual({ status: "established" });
    expect(holds(path.join(root, UPDATE_LOCK_PATH)), "the published state is held until its release").toBe(true);
    const record = port.heldCoordination() as NonNullable<ReturnType<typeof port.heldCoordination>>;
    expect(await port.releaseCoordination(record)).toEqual({ status: "released" });
    expect(existsSync(path.join(root, UPDATE_LOCK_PATH))).toBe(false);
    expect(descriptors()).toBeLessThanOrEqual(before);
  });

  it("refuses to publish, verify as intact or remove a temporary that was replaced by another file of the same name, and leaves that file", async () => {
    const root = project(make);
    const port = createProjectFileSystem(root);
    const prepared = await port.writeTemporary(new TextEncoder().encode("mine"));
    const file = path.join(root, prepared.path);
    expect(holds(file), "the temporary is held until its record is dropped").toBe(true);
    for (let round = 0; round < 20; round++) {
      unlinkSync(file);
      writeFileSync(file, `theirs ${round}`);
    }
    expect(await port.verifyTemporary(prepared)).toBe("changed");
    await expect(port.publish(prepared, "target.txt")).rejects.toMatchObject({ code: "ESTALE" });
    await expect(port.removeTemporary(prepared)).rejects.toMatchObject({ code: "ESTALE" });
    expect(readFileSync(file, "utf8")).toBe("theirs 19");
    expect(existsSync(path.join(root, "target.txt"))).toBe(false);
  });

  it("closes the descriptor of a temporary when it is removed, replaced or its record is dropped", async () => {
    const root = project(make);
    const port = createProjectFileSystem(root);
    const before = descriptors();
    const removed = await port.writeTemporary(new TextEncoder().encode("a"));
    await port.removeTemporary(removed);
    const replaced = await port.writeTemporary(new TextEncoder().encode("b"));
    await port.replace(replaced, "replaced.txt");
    expect(readFileSync(path.join(root, "replaced.txt"), "utf8")).toBe("b");
    // Closing is asynchronous: let it finish.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(descriptors()).toBeLessThanOrEqual(before);
    expect(port.pendingTemporaries()).toEqual([]);
  });
});
