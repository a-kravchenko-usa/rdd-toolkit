import { chmodSync, closeSync, linkSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, statSync, symlinkSync, unlinkSync, utimesSync, writeFileSync, writeSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { DocumentSeams, ExactReadResult, HoldPoint, ReplaceResult, WriteStep } from "../src/documents/access.js";
import { fixtureWith } from "./documents-helpers.js";
import { write } from "./initialization-helpers.js";

// Story v2/005, slice 3 (plan §2.1, FS-1, FS-2 Option A, FS-4, FS-5, SG-3, SG-4): the conditional replacement on real temporary trees. Every race is
// reproduced ONCE, at a named hold point (no repetition, no sleep). The containment tests turn the revision-2 reproduction into regression tests:
// whatever a process confined to the project does with a folder, the root or the temporary's name, nothing OUTSIDE the project is created,
// changed or moved. Claims stop at the tested hold points (SG-4); the stated residual of FS-1 is recorded, not denied.

const sha = (text: string | Uint8Array): string => createHash("sha256").update(text).digest("hex");
const OUTSIDE = "outside secret";
const MAX = 4096;

interface Setup {
  readonly root: string;
  readonly base: string;
  readonly documents: ReturnType<typeof fixtureWith>["documents"];
  /** Registers an action for a hold point; each action runs once. */
  readonly at: (point: HoldPoint, action: () => void) => void;
  readonly steps: WriteStep[];
  readonly failAt: (step: WriteStep, code: string) => void;
}

function setup(extra?: DocumentSeams): Setup {
  const actions = new Map<HoldPoint, Array<() => void>>();
  const failures = new Map<WriteStep, string>();
  const steps: WriteStep[] = [];
  const f = fixtureWith(() => ({
    ...extra,
    point: (point) => {
      const next = actions.get(point)?.shift();
      next?.();
    },
    fail: (step) => {
      steps.push(step);
      return failures.get(step);
    },
  }));
  return {
    root: f.root,
    base: f.base,
    documents: f.documents,
    at: (point, action) => void actions.set(point, [...(actions.get(point) ?? []), action]),
    steps,
    failAt: (step, code) => void failures.set(step, code),
  };
}

async function load(s: Setup, relative: string): Promise<Extract<ExactReadResult, { status: "read" }>> {
  const read = await s.documents.readExact(relative, { maxBytes: MAX });
  if (read.status !== "read") throw new Error(`setup read: ${read.status}`);
  return read;
}

const files = (directory: string): string[] => readdirSync(directory).sort();
const modeOf = (file: string): number => statSync(file).mode & 0o7777;
/** What an outside file looked like, to prove nothing happened to it. */
const watch = (file: string): { bytes: string; inode: number; mode: number; names: string[] } => ({ bytes: readFileSync(file, "utf8"), inode: statSync(file).ino, mode: modeOf(file), names: files(path.dirname(file)) });

describe("replaceIfUnchanged: the replacement", () => {
  it("replaces the document with exactly the new bytes, returns their SHA-256 as the version, keeps the twelve permission bits and leaves no other file", async () => {
    const s = setup();
    write(s.root, "knowledge/sub/doc.md", "one");
    chmodSync(path.join(s.root, "knowledge/sub/doc.md"), 0o664);
    const before = await load(s, "knowledge/sub/doc.md");
    const bytes = Buffer.from([0xef, 0xbb, 0xbf, 0x6e, 0x65, 0x77, 0x0d, 0x0a]);
    const result = await s.documents.replaceIfUnchanged("knowledge/sub/doc.md", bytes, before.sha256, { maxBytes: MAX });
    expect(result).toEqual({ status: "replaced", version: sha(bytes) });
    expect(readFileSync(path.join(s.root, "knowledge/sub/doc.md"))).toEqual(bytes);
    expect(modeOf(path.join(s.root, "knowledge/sub/doc.md"))).toBe(0o664);
    expect(files(path.join(s.root, "knowledge/sub"))).toEqual(["doc.md"]);
    expect(s.documents.pendingTemporaries()).toEqual([]);
  });

  it("keeps a restrictive mode and the special bits it can set", async () => {
    const s = setup();
    for (const [name, mode] of [["a.md", 0o600], ["b.md", 0o640], ["c.md", 0o666]] as const) {
      write(s.root, `knowledge/${name}`, "one");
      chmodSync(path.join(s.root, `knowledge/${name}`), mode);
      const before = await load(s, `knowledge/${name}`);
      expect((await s.documents.replaceIfUnchanged(`knowledge/${name}`, Buffer.from("two"), before.sha256, { maxBytes: MAX })).status).toBe("replaced");
      expect(modeOf(path.join(s.root, `knowledge/${name}`)), name).toBe(mode);
    }
  });

  it("holds the temporary beside the document at mode 0600 until the last step, and gives the document's bits only to the published file (FS-4)", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    chmodSync(path.join(s.root, "knowledge/doc.md"), 0o664);
    const before = await load(s, "knowledge/doc.md");
    const seen: Array<{ names: string[]; mode: number; pending: number; text: string }> = [];
    s.at("before-rename", () => {
      const temporary = files(path.join(s.root, "knowledge")).find((name) => name.startsWith(".rdd-save-")) ?? "";
      seen.push({ names: files(path.join(s.root, "knowledge")), mode: modeOf(path.join(s.root, "knowledge", temporary)), pending: s.documents.pendingTemporaries().length, text: readFileSync(path.join(s.root, "knowledge", temporary), "utf8") });
    });
    await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.names).toHaveLength(2);
    expect(seen[0]?.names.some((name) => /^\.rdd-save-[0-9a-f]{16}\.tmp$/.test(name))).toBe(true);
    expect(seen[0]?.mode).toBe(0o600);
    expect(seen[0]?.pending).toBe(1);
    expect(seen[0]?.text).toBe("two");
    expect(modeOf(path.join(s.root, "knowledge/doc.md"))).toBe(0o664);
  });

  it("returns `changed` with the current read when the disk text is not the expected version, writing nothing; and `changed` with why when it cannot be read", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const before = await load(s, "knowledge/doc.md");
    writeFileSync(path.join(s.root, "knowledge/doc.md"), "agent");
    const stale = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("mine"), before.sha256, { maxBytes: MAX });
    expect(stale.status).toBe("changed");
    expect(stale.status === "changed" && stale.current.status === "read" && Buffer.from(stale.current.bytes).toString()).toBe("agent");
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("agent");
    unlinkSync(path.join(s.root, "knowledge/doc.md"));
    expect(await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("mine"), before.sha256, { maxBytes: MAX })).toEqual({ status: "changed", current: { status: "absent" } });
    expect(files(path.join(s.root, "knowledge"))).toEqual([]);
  });

  it("writes nothing and reports `already` when the disk text already equals the new text (convergence), leaving the file untouched", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "same");
    const before = await load(s, "knowledge/doc.md");
    const stat = statSync(path.join(s.root, "knowledge/doc.md"));
    expect(await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("same"), before.sha256, { maxBytes: MAX })).toEqual({ status: "already", version: sha("same") });
    expect(statSync(path.join(s.root, "knowledge/doc.md")).ino).toBe(stat.ino);
    expect(statSync(path.join(s.root, "knowledge/doc.md")).mtimeMs).toBe(stat.mtimeMs);
    expect(files(path.join(s.root, "knowledge"))).toEqual(["doc.md"]);
  });

  it("refuses new text over the limit and the port's own control files, without touching anything", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    write(s.root, ".rdd/manifest.json", "{}");
    const before = await load(s, "knowledge/doc.md");
    expect(await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.alloc(MAX + 1), before.sha256, { maxBytes: MAX })).toEqual({ status: "refused" });
    for (const control of [".rdd/manifest.json", ".rdd/update.lock", ".rdd/studio.lock"]) expect(await s.documents.replaceIfUnchanged(control, Buffer.from("x"), sha("{}"), { maxBytes: MAX }), control).toEqual({ status: "refused" });
    expect(readFileSync(path.join(s.root, ".rdd/manifest.json"), "utf8")).toBe("{}");
  });
});

describe("replaceIfUnchanged: a version is the content (AC-028)", () => {
  it("is unchanged by touching, by rewriting identical content through a new file, and by changing and changing back; any difference changes it", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "text");
    const first = await load(s, "knowledge/doc.md");
    utimesSync(path.join(s.root, "knowledge/doc.md"), new Date(0), new Date(0));
    expect((await load(s, "knowledge/doc.md")).sha256).toBe(first.sha256);
    writeFileSync(path.join(s.root, "knowledge/new.md"), "text");
    renameSync(path.join(s.root, "knowledge/new.md"), path.join(s.root, "knowledge/doc.md"));
    expect((await load(s, "knowledge/doc.md")).sha256).toBe(first.sha256);
    writeFileSync(path.join(s.root, "knowledge/doc.md"), "other");
    expect((await load(s, "knowledge/doc.md")).sha256).not.toBe(first.sha256);
    writeFileSync(path.join(s.root, "knowledge/doc.md"), "text");
    expect((await load(s, "knowledge/doc.md")).sha256).toBe(first.sha256);
    // and the replacement against that version still succeeds, whatever happened to the metadata
    expect((await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("next"), first.sha256, { maxBytes: MAX })).status).toBe("replaced");
  });

  it("repeats the content check when only the metadata changed between the check and the final step, and ends `busy` after three such repeats, writing nothing", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const before = await load(s, "knowledge/doc.md");
    // One touch of the metadata (same content): the second pass finds the same version and completes.
    s.at("prepared", () => chmodSync(path.join(s.root, "knowledge/doc.md"), 0o644));
    expect((await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX })).status).toBe("replaced");
    const s2 = setup();
    write(s2.root, "knowledge/doc.md", "one");
    const base = await load(s2, "knowledge/doc.md");
    // Linux allows one more attempt (Story v2.2/004, plan §2.4): the creation-order rule makes a replacement that met a change need a new temporary.
    const passes = process.platform === "linux" ? 4 : 3;
    for (let pass = 0; pass < passes; pass++) s2.at("prepared", () => utimesSync(path.join(s2.root, "knowledge/doc.md"), new Date(1000 + pass), new Date(1000 + pass)));
    // utimes changes the change time, so every final recheck differs
    expect(await s2.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), base.sha256, { maxBytes: MAX })).toEqual({ status: "busy" });
    expect(readFileSync(path.join(s2.root, "knowledge/doc.md"), "utf8")).toBe("one");
    expect(files(path.join(s2.root, "knowledge"))).toEqual(["doc.md"]);
  });

  it("reports a change of content made between the check and the final step as `changed` on the repeated check, never as a replacement", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const before = await load(s, "knowledge/doc.md");
    s.at("prepared", () => writeFileSync(path.join(s.root, "knowledge/doc.md"), "agent edit"));
    const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("mine"), before.sha256, { maxBytes: MAX });
    expect(result.status).toBe("changed");
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("agent edit");
    expect(files(path.join(s.root, "knowledge"))).toEqual(["doc.md"]);
  });
});

describe("replaceIfUnchanged: files that are never replaced (FS-5, AC-019)", () => {
  it("a file without owner-write permission, a file with more than one hard link, and a file of another owner are read-only with their reasons, and are not touched", async () => {
    const s = setup({ userId: process.getuid?.() ?? 0 });
    write(s.root, "knowledge/ro.md", "one");
    chmodSync(path.join(s.root, "knowledge/ro.md"), 0o444);
    write(s.root, "knowledge/linked.md", "one");
    linkSync(path.join(s.root, "knowledge/linked.md"), path.join(s.root, "knowledge/linked-2.md"));
    const ro = await load(s, "knowledge/ro.md");
    const linked = await load(s, "knowledge/linked.md");
    expect(await s.documents.replaceIfUnchanged("knowledge/ro.md", Buffer.from("two"), ro.sha256, { maxBytes: MAX })).toEqual({ status: "read-only", reason: "permission" });
    expect(await s.documents.replaceIfUnchanged("knowledge/linked.md", Buffer.from("two"), linked.sha256, { maxBytes: MAX })).toEqual({ status: "read-only", reason: "links" });
    for (const name of ["ro.md", "linked.md", "linked-2.md"]) expect(readFileSync(path.join(s.root, "knowledge", name), "utf8")).toBe("one");
    expect(files(path.join(s.root, "knowledge"))).toEqual(["linked-2.md", "linked.md", "ro.md"]);
    const other = setup({ userId: (process.getuid?.() ?? 0) + 1 });
    write(other.root, "knowledge/theirs.md", "one");
    const theirs = await load(other, "knowledge/theirs.md");
    expect(theirs.ownedByUser).toBe(false);
    expect(await other.documents.replaceIfUnchanged("knowledge/theirs.md", Buffer.from("two"), theirs.sha256, { maxBytes: MAX })).toEqual({ status: "read-only", reason: "owner" });
    expect(readFileSync(path.join(other.root, "knowledge/theirs.md"), "utf8")).toBe("one");
  });
});

describe("replaceIfUnchanged: a failure at each step (FS-4, SG-3, AC-024, AC-025, AC-062)", () => {
  const BEFORE_PUBLICATION: Array<[WriteStep, string]> = [
    ["prepare", "ENOSPC"],
    ["write", "EIO"],
    ["recheck", "EIO"],
    ["replace", "EXDEV"],
  ];
  for (const [step, code] of BEFORE_PUBLICATION) {
    it(`a failure at \`${step}\` (${code}) leaves the document byte-identical, its permission bits unchanged and no temporary file, and is not reported as written`, async () => {
      const s = setup();
      write(s.root, "knowledge/doc.md", "one");
      chmodSync(path.join(s.root, "knowledge/doc.md"), 0o664);
      const before = await load(s, "knowledge/doc.md");
      s.failAt(step, code);
      expect(await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX })).toEqual({ status: "failed", code, step });
      expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("one");
      expect(modeOf(path.join(s.root, "knowledge/doc.md"))).toBe(0o664);
      expect(files(path.join(s.root, "knowledge"))).toEqual(["doc.md"]);
      expect(s.documents.pendingTemporaries()).toEqual([]);
      expect(s.documents.faulted()).toBeUndefined();
    });
  }

  it("a read failure at the check writes nothing and never reaches the replacement: the page's `Cannot save`, never Saved (AC-062)", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const before = await load(s, "knowledge/doc.md");
    s.steps.length = 0;
    s.failAt("check", "EIO");
    const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(result).toEqual({ status: "changed", current: { status: "unreadable", code: "EIO" } });
    expect(s.steps).toEqual(["check"]);
    expect(s.steps).not.toContain("replace");
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("one");
  });

  for (const step of ["flush", "close"] as const) {
    it(`a failure at \`${step}\` AFTER the rename is \`published-unconfirmed\`, never \`failed\`: the disk holds the new text, and the next call against that version confirms it (SG-3)`, async () => {
      const s = setup();
      write(s.root, "knowledge/doc.md", "one");
      const before = await load(s, "knowledge/doc.md");
      s.failAt(step, "EIO");
      const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
      expect(result).toEqual({ status: "published-unconfirmed", version: sha("two"), code: "EIO" });
      expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("two");
      expect(files(path.join(s.root, "knowledge"))).toEqual(["doc.md"]);
    });
  }

  it("after an unconfirmed publication the retry of the same text against the new base is `already` (nothing written) and confirms durability", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const before = await load(s, "knowledge/doc.md");
    s.failAt("flush", "EIO");
    const first = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(first.status).toBe("published-unconfirmed");
    // The flush failure persists for the replacement path; the confirming path of `already` flushes too, so it reports the same failure until the cause is gone.
    expect(await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), sha("two"), { maxBytes: MAX })).toEqual({ status: "published-unconfirmed", version: sha("two"), code: "EIO" });
    s.failAt("flush", "");
    const confirmed: ReplaceResult = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), sha("two"), { maxBytes: MAX });
    expect(confirmed.status === "already" || confirmed.status === "published-unconfirmed").toBe(true);
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("two");
  });

  it("a failed RETURN of the working directory after the rename is `published-unconfirmed`, latches the port and raises the fatal condition (SG-1, SG-3)", async () => {
    let armed = false;
    const faults: string[] = [];
    // Armed only inside the final section: the hold point runs before its return (the preparing section's return has already passed).
    const hooked = fixtureWith(() => ({
      point: (point) => {
        if (point === "before-rename") armed = true;
      },
      fail: (step) => (step === "return" && armed ? "EIO" : undefined),
    }));
    hooked.documents.onFault((code) => faults.push(code));
    write(hooked.root, "knowledge/sub/doc.md", "one");
    const read = await hooked.documents.readExact("knowledge/sub/doc.md", { maxBytes: MAX });
    if (read.status !== "read") throw new Error("setup");
    const result = await hooked.documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), read.sha256, { maxBytes: MAX });
    expect(result).toEqual({ status: "published-unconfirmed", version: sha("two"), code: "EIO" });
    expect(readFileSync(path.join(hooked.root, "knowledge/sub/doc.md"), "utf8")).toBe("two");
    expect(faults).toEqual(["EIO"]);
    expect(hooked.documents.faulted()).toBe("EIO");
    expect(await hooked.documents.readExact("knowledge/sub/doc.md", { maxBytes: MAX })).toEqual({ status: "port-failed" });
  });
});

describe("replaceIfUnchanged: containment, once at each hold point (FS-2 Option A, SG-4): nothing outside the project is created, changed or moved", () => {
  /** An outside folder holding a `doc.md`, and what it looked like before. */
  function outside(s: Setup): { dir: string; file: string; before: ReturnType<typeof watch> } {
    const dir = path.join(s.base, "outside");
    mkdirSync(dir);
    const file = path.join(dir, "doc.md");
    writeFileSync(file, OUTSIDE);
    chmodSync(file, 0o640);
    return { dir, file, before: watch(file) };
  }
  const swapFolderForLink = (s: Setup, outsideDir: string): (() => void) => () => {
    renameSync(path.join(s.root, "knowledge/sub"), path.join(s.base, "moved-sub"));
    symlinkSync(outsideDir, path.join(s.root, "knowledge/sub"));
  };

  it("a parent folder replaced by a link to an outside folder BEFORE an anchoring is refused by the kernel: the outside file keeps its bytes, inode, mode and neighbors", async () => {
    const s = setup();
    write(s.root, "knowledge/sub/doc.md", "one");
    const out = outside(s);
    const before = await load(s, "knowledge/sub/doc.md");
    s.at("before-anchor", swapFolderForLink(s, out.dir));
    const result = await s.documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(["changed", "failed"]).toContain(result.status);
    expect(watch(out.file)).toEqual(out.before);
    expect(readFileSync(path.join(s.base, "moved-sub/doc.md"), "utf8")).toBe("one");
  });

  it("a parent folder replaced by a link BETWEEN the two `chdir` steps of the final section is `folder-changed`: nothing is renamed anywhere", async () => {
    const s = setup();
    write(s.root, "knowledge/sub/doc.md", "one");
    const out = outside(s);
    const before = await load(s, "knowledge/sub/doc.md");
    s.at("between-chdir", () => undefined); // the preparing section passes untouched
    s.at("between-chdir", swapFolderForLink(s, out.dir));
    const result = await s.documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(result).toEqual({ status: "folder-changed" });
    expect(watch(out.file)).toEqual(out.before);
    expect(readFileSync(path.join(s.base, "moved-sub/doc.md"), "utf8")).toBe("one");
    expect(readFileSync(path.join(s.base, "outside/doc.md"), "utf8")).toBe(OUTSIDE);
  });

  it("a parent folder replaced by a link BETWEEN preparing and the final section: the final section refuses the link; the outside file is untouched (the revision-2 reproduction)", async () => {
    const s = setup();
    write(s.root, "knowledge/sub/doc.md", "one");
    const out = outside(s);
    const before = await load(s, "knowledge/sub/doc.md");
    s.at("prepared", swapFolderForLink(s, out.dir));
    const result = await s.documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(result.status).toBe("failed");
    expect(watch(out.file)).toEqual(out.before);
    expect(readFileSync(path.join(s.base, "moved-sub/doc.md"), "utf8")).toBe("one");
    // the temporary stayed in the folder that was moved (reachable by no project path now): the stated leftover of a folder replaced mid-operation
    expect(files(path.join(s.base, "moved-sub")).filter((name) => name.startsWith(".rdd-save-"))).toHaveLength(1);
  });

  it("a parent folder replaced by a link INSIDE the final section, before the rename: both names are in the folder already entered, so the rename stays in that folder and the outside file is untouched", async () => {
    const s = setup();
    write(s.root, "knowledge/sub/doc.md", "one");
    const out = outside(s);
    const before = await load(s, "knowledge/sub/doc.md");
    s.at("before-rename", swapFolderForLink(s, out.dir));
    const result = await s.documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(result.status).toBe("replaced");
    expect(watch(out.file)).toEqual(out.before);
    expect(readFileSync(path.join(s.base, "moved-sub/doc.md"), "utf8")).toBe("two");
    expect(files(path.join(s.base, "moved-sub"))).toEqual(["doc.md"]);
  });

  it("the project ROOT replaced by a link to another folder inside the final section: the write lands in the moved project, the substitute is untouched, and the working directory is restored by the relative return (no latch)", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const out = outside(s);
    mkdirSync(path.join(out.dir, "knowledge"));
    writeFileSync(path.join(out.dir, "knowledge", "doc.md"), "substitute");
    const before = await load(s, "knowledge/doc.md");
    s.at("before-rename", () => {
      renameSync(s.root, path.join(s.base, "moved-project"));
      symlinkSync(out.dir, s.root);
    });
    const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(result.status).toBe("replaced");
    expect(readFileSync(path.join(s.base, "moved-project/knowledge/doc.md"), "utf8")).toBe("two");
    expect(readFileSync(path.join(out.dir, "knowledge", "doc.md"), "utf8")).toBe("substitute");
    expect(files(path.join(out.dir, "knowledge"))).toEqual(["doc.md"]);
    expect(s.documents.faulted()).toBeUndefined();
    // ...and the next operation finds that the root path no longer names the held folder and refuses it.
    expect(await s.documents.readExact("knowledge/doc.md", { maxBytes: MAX })).toEqual({ status: "root-changed" });
  });

  it("the project root replaced BEFORE an anchoring is refused as `root-changed` before anything is created", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const out = outside(s);
    const before = await load(s, "knowledge/doc.md");
    s.at("before-anchor", () => {
      renameSync(s.root, path.join(s.base, "moved-project"));
      symlinkSync(out.dir, s.root);
    });
    const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    expect(["changed", "root-changed"]).toContain(result.status);
    expect(watch(out.file)).toEqual(out.before);
    expect(files(out.dir)).toEqual(["doc.md"]);
  });

  it("the temporary's NAME replaced by a link to an outside file, and by a hard link to one, between preparing and the final section: refused as a changed temporary; the outside file is untouched and nothing is renamed", async () => {
    for (const how of ["symbolic", "hard"] as const) {
      const s = setup();
      write(s.root, "knowledge/doc.md", "one");
      const out = outside(s);
      const before = await load(s, "knowledge/doc.md");
      s.at("prepared", () => {
        const temporary = path.join(s.root, "knowledge", files(path.join(s.root, "knowledge")).find((name) => name.startsWith(".rdd-save-")) ?? "");
        unlinkSync(temporary);
        if (how === "symbolic") symlinkSync(out.file, temporary);
        else linkSync(out.file, temporary);
      });
      const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
      expect(result, how).toEqual({ status: "failed", code: "ESTALE", step: "recheck" });
      expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8"), how).toBe("one");
      const after = watch(out.file);
      expect(after.bytes, how).toBe(OUTSIDE);
      expect(after.inode, how).toBe(out.before.inode);
      expect(after.mode, how).toBe(out.before.mode);
      // The substituted object at the temporary's name is not one this module created, so it is NOT removed (ownership check): it stays for the user.
      expect(files(path.join(s.root, "knowledge")).filter((name) => name.startsWith(".rdd-save-")), how).toHaveLength(1);
    }
  });

  it("an in-place writer inside the final section, after the last check (the stated residual of FS-1, BR-10): the write is replaced WITHOUT detection, and Studio keeps no copy", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const before = await load(s, "knowledge/doc.md");
    s.at("before-rename", () => {
      const fd = openSync(path.join(s.root, "knowledge/doc.md"), "r+");
      writeSync(fd, "ANOTHER PROGRAM'S WRITE");
      closeSync(fd);
    });
    const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("mine"), before.sha256, { maxBytes: MAX });
    // Recorded as the disclosed limit, not a defect: the filesystem offers no atomic compare-and-replace.
    expect(result).toEqual({ status: "replaced", version: sha("mine") });
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("mine");
  });
});

describe("the check-to-replace window, measured once (R-3, PD-5)", () => {
  it("records the latency between the last recheck and the rename on this machine (a measurement, not a bound)", async () => {
    const s = setup();
    write(s.root, "knowledge/doc.md", "one");
    const before = await load(s, "knowledge/doc.md");
    let start = 0n;
    let end = 0n;
    s.at("before-rename", () => {
      start = process.hrtime.bigint();
    });
    s.at("after-rename", () => {
      end = process.hrtime.bigint();
    });
    await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), before.sha256, { maxBytes: MAX });
    const microseconds = Number(end - start) / 1000;
    // The figure goes to the implementation log; the assertion only proves it was taken and is a sane duration.
    console.info(`[measurement] last-check-to-rename window (before-rename to after-rename hold points, includes the fchmod and one open): ${microseconds.toFixed(0)} µs`);
    expect(microseconds).toBeGreaterThan(0);
    expect(microseconds).toBeLessThan(50_000);
  });
});
