import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PASTEABLE_PATH } from "../src/server/attachments/limits.js";
import { AttachmentTree } from "../src/server/attachments/tree.js";
import type { Step } from "../src/server/attachments/tree.js";
import { cleanup, listing, makeTemp, png, sessionId, startHolder } from "./attachments-helpers.js";

// Story v2.1/011, slice 2 (plan 3.1, 3.2, 3.4; FR-015, FR-019, FR-020, AC-015, AC-019, AC-023): the private tree, over a temporary root.
const created: string[] = [];
afterEach(() => cleanup(created));

const uid = process.getuid?.() ?? 0;
const rootOf = (temp: string): string => path.join(temp, `rdd-studio-attachments-${String(uid)}`);
const mode = (file: string): number => lstatSync(file).mode & 0o777;
const open = (temp: string, fail?: Step): AttachmentTree => {
  const tree = AttachmentTree.open({ directory: temp, ...(fail === undefined ? {} : { fail: (step: Step) => step === fail }) });
  return tree as AttachmentTree;
};

describe("the layout and the permissions", () => {
  it("makes the per-user root, the instance folder and its lock file, private to the user", () => {
    const temp = makeTemp(created);
    const tree = open(temp);
    expect(tree).toBeDefined();
    expect(mode(rootOf(temp))).toBe(0o700);
    const [instance] = readdirSync(rootOf(temp));
    expect(instance).toMatch(/^i-[0-9a-f]{16}$/);
    expect(mode(path.join(rootOf(temp), instance as string))).toBe(0o700);
    expect(readdirSync(path.join(rootOf(temp), instance as string))).toEqual(["owner"]);
    expect(mode(path.join(rootOf(temp), instance as string, "owner"))).toBe(0o600);
    tree.close();
  });

  it("stores an image as a new 0600 file with a generated name in a 0700 session folder, byte for byte, and gives a path an agent can take as plain text", async () => {
    const temp = makeTemp(created);
    const tree = open(temp);
    const bytes = png(300);
    const file = await tree.writeImage(sessionId(1), bytes, "png");
    expect(file).toBeDefined();
    expect(file).toMatch(PASTEABLE_PATH);
    expect(path.isAbsolute(file as string)).toBe(true);
    expect(path.basename(file as string)).toMatch(/^[0-9a-f]{24}\.png$/);
    expect(path.basename(path.dirname(file as string))).toBe(sessionId(1));
    expect(mode(file as string)).toBe(0o600);
    expect(mode(path.dirname(file as string))).toBe(0o700);
    expect(readFileSync(file as string).equals(bytes)).toBe(true);
    const second = await tree.writeImage(sessionId(1), bytes, "png");
    expect(second).not.toBe(file);
    expect(readdirSync(path.dirname(file as string))).toHaveLength(2);
    tree.close();
  });

  it("takes no name, session or extension that is not the generated form, and never a path outside its own folder to remove", async () => {
    const temp = makeTemp(created);
    const tree = open(temp);
    for (const bad of ["../x", "a/b", "", "ZZ".repeat(16), sessionId(1).slice(1)]) expect(await tree.writeImage(bad, png(), "png"), bad).toBeUndefined();
    for (const bad of ["../png", "p/g", "", "PNG", "toolong"]) expect(await tree.writeImage(sessionId(1), png(), bad), bad).toBeUndefined();
    const outside = path.join(temp, "keep.txt");
    writeFileSync(outside, "mine");
    expect(tree.removeFile(outside)).toBe(false);
    expect(readFileSync(outside, "utf8")).toBe("mine");
    expect(tree.removeSession("../..")).toBe(false);
    tree.close();
  });
});

describe("an unusable root makes attachments unavailable and changes nothing", () => {
  it("refuses a root that others can reach, a link in its place, and one that is not a directory", () => {
    const loose = makeTemp(created);
    mkdirSync(rootOf(loose), { mode: 0o755 });
    chmodSync(rootOf(loose), 0o755);
    expect(AttachmentTree.open({ directory: loose })).toBeUndefined();
    expect(mode(rootOf(loose)), "not taken over").toBe(0o755);
    const linked = makeTemp(created);
    const target = makeTemp(created);
    symlinkSync(target, rootOf(linked));
    expect(AttachmentTree.open({ directory: linked })).toBeUndefined();
    expect(readdirSync(target)).toEqual([]);
    const file = makeTemp(created);
    writeFileSync(rootOf(file), "x");
    expect(AttachmentTree.open({ directory: file })).toBeUndefined();
  });

  it("is unavailable when the temporary directory is missing or its path could not be pasted, and when the platform has no lock", () => {
    expect(AttachmentTree.open({ directory: path.join(makeTemp(created), "absent") })).toBeUndefined();
    const spaced = path.join(makeTemp(created), "has space");
    mkdirSync(spaced);
    expect(AttachmentTree.open({ directory: spaced })).toBeUndefined();
    const temp = makeTemp(created);
    expect(AttachmentTree.open({ directory: temp, platform: "linux" })).toBeUndefined();
    expect(listing(temp), "the instance folder is not left behind").toEqual([]);
  });

  it("fails cleanly at each step a test can make fail (AC-023): no partial file, no throw", async () => {
    for (const step of ["root", "mkdir", "lock"] as const) expect(AttachmentTree.open({ directory: makeTemp(created), fail: (s) => s === step }), step).toBeUndefined();
    for (const step of ["mkdir", "write"] as const) {
      const temp = makeTemp(created);
      let failing = false;
      const tree = AttachmentTree.open({ directory: temp, fail: (s) => failing && s === step }) as AttachmentTree;
      failing = true;
      expect(await tree.writeImage(sessionId(2), png(), "png"), step).toBeUndefined();
      failing = false;
      const [instance] = readdirSync(rootOf(temp));
      const found = readdirSync(path.join(rootOf(temp), instance as string), { recursive: true }).filter((name) => String(name).endsWith(".png"));
      expect(found, step).toEqual([]);
      tree.close();
    }
  });
});

describe("removal", () => {
  it("removes one file, a whole session folder, and treats a file already gone as removed", async () => {
    const tree = open(makeTemp(created));
    const a = (await tree.writeImage(sessionId(1), png(), "png")) as string;
    const b = (await tree.writeImage(sessionId(2), png(), "png")) as string;
    expect(tree.removeFile(a)).toBe(true);
    expect(existsSync(a)).toBe(false);
    expect(tree.removeFile(a)).toBe(true);
    expect(tree.removeSession(sessionId(2))).toBe(true);
    expect(existsSync(b)).toBe(false);
    expect(tree.sessionNames()).toEqual([sessionId(1)]);
    tree.close();
  });

  it("closes by removing its own folder when only the lock file is left, and leaves everything when a session's images remain", async () => {
    const temp = makeTemp(created);
    const tidy = open(temp);
    await tidy.writeImage(sessionId(1), png(), "png");
    tidy.removeSession(sessionId(1));
    expect(tidy.close()).toBe(true);
    expect(listing(temp)).toEqual([]);
    const other = makeTemp(created);
    const keeps = open(other);
    const file = (await keeps.writeImage(sessionId(1), png(), "png")) as string;
    expect(keeps.close()).toBe(false);
    expect(existsSync(file)).toBe(true);
    expect(keeps.close(), "once").toBe(false);
  });

  it("removes the shared per-user root with the last instance's folder, and leaves it while another instance's folder is in it", () => {
    const temp = makeTemp(created);
    const first = open(temp);
    const second = open(temp);
    expect(first.close()).toBe(true);
    expect(existsSync(rootOf(temp)), "another instance is still in it").toBe(true);
    expect(second.close()).toBe(true);
    expect(existsSync(rootOf(temp))).toBe(false);
    expect(open(temp), "a later instance makes it again").toBeDefined();
  });

  it("keeps the folder when a removal fails, for the next start", async () => {
    const temp = makeTemp(created);
    let failing = false;
    const tree = AttachmentTree.open({ directory: temp, fail: (step) => failing && step === "remove" }) as AttachmentTree;
    const file = (await tree.writeImage(sessionId(1), png(), "png")) as string;
    failing = true;
    expect(tree.removeFile(file)).toBe(false);
    expect(tree.removeSession(sessionId(1))).toBe(false);
    expect(tree.close()).toBe(false);
    expect(existsSync(file)).toBe(true);
  });
});

describe("the recovery of abandoned instances (FR-019, AC-019, BR-7)", () => {
  it("removes a provably dead instance's whole folder, and only that", async () => {
    const temp = makeTemp(created);
    const root = rootOf(temp);
    const first = open(temp);
    const file = (await first.writeImage(sessionId(1), png(), "png")) as string;
    const deadName = path.basename(path.dirname(path.dirname(file)));
    // The first instance "dies": its lock is dropped without any cleanup
    first.close();
    expect(existsSync(file)).toBe(true);
    const second = open(temp);
    expect(second.sweepAbandoned()).toBe(1);
    expect(existsSync(path.join(root, deadName))).toBe(false);
    expect(readdirSync(root)).toHaveLength(1);
    second.close();
  });

  it("leaves a live instance's folder, held by another process, untouched, and removes it once that process is killed", async () => {
    const temp = makeTemp(created);
    const root = rootOf(temp);
    const mine = open(temp);
    const theirs = path.join(root, "i-aaaaaaaaaaaaaaaa");
    const holder = startHolder(theirs);
    await holder.claimed;
    writeFileSync(path.join(theirs, "keep"), "x");
    expect(mine.sweepAbandoned()).toBe(0);
    expect(existsSync(path.join(theirs, "keep"))).toBe(true);
    holder.child.kill("SIGKILL");
    await holder.exited;
    expect(mine.sweepAbandoned()).toBe(1);
    expect(existsSync(theirs)).toBe(false);
    mine.close();
  });

  it("leaves what it cannot prove dead: no lock file, a foreign name, a plain file, a link, and a folder of someone else's name pattern", () => {
    const temp = makeTemp(created);
    const root = rootOf(temp);
    const mine = open(temp);
    const outside = makeTemp(created);
    writeFileSync(path.join(outside, "precious"), "x");
    mkdirSync(path.join(root, "i-bbbbbbbbbbbbbbbb"), { mode: 0o700 });
    mkdirSync(path.join(root, "not-an-instance"), { mode: 0o700 });
    writeFileSync(path.join(root, "i-cccccccccccccccc"), "a file");
    symlinkSync(outside, path.join(root, "i-dddddddddddddddd"));
    mkdirSync(path.join(root, "I-EEEEEEEEEEEEEEEE"), { mode: 0o700 });
    const before = readdirSync(root).sort();
    expect(mine.sweepAbandoned()).toBe(0);
    expect(readdirSync(root).sort()).toEqual(before);
    expect(readFileSync(path.join(outside, "precious"), "utf8")).toBe("x");
    mine.close();
  });

  it("never touches its own folder and survives a root that cannot be listed", () => {
    const temp = makeTemp(created);
    const tree = open(temp);
    expect(tree.sweepAbandoned()).toBe(0);
    expect(readdirSync(rootOf(temp))).toHaveLength(1);
    chmodSync(rootOf(temp), 0o300);
    expect(tree.sweepAbandoned()).toBe(0);
    chmodSync(rootOf(temp), 0o700);
    tree.close();
  });
});
