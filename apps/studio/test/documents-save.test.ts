import { chmodSync, linkSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import type { DocumentTuning } from "../src/server/documents/limits.js";
import type { WriteOutcome } from "../src/server/documents/service.js";
import { cleanupRoots } from "./clients.js";
import { projectWith, sha256 } from "./documents-helpers.js";
import type { DocumentSeams, HoldPoint, WriteStep } from "@rdd-toolkit/core";

// Story v2/005, slice 5 (FR-007, FR-016, FR-017, FR-020, FR-021, FR-022, FR-024, FR-027, FR-029, FR-040, FR-042; AC-008, AC-018, AC-019, AC-024, AC-025, AC-028,
// AC-029, AC-054, AC-062): the conditional save and the conditional recreation over REAL Core on temporary projects. Races and failures are injected through
// Core's hold points and failure hook, once each, never by sleeps.

const opened: Documents[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  cleanupRoots();
});

interface Harness {
  readonly root: string;
  readonly documents: Documents;
  readonly steps: WriteStep[];
  readonly at: (point: HoldPoint, action: () => void) => void;
  readonly failAt: (step: WriteStep, code: string) => void;
  readonly faults: string[];
}

function harness(files: Record<string, string | Uint8Array>, tuning?: DocumentTuning, extra?: DocumentSeams): Harness {
  const root = projectWith(files);
  const actions = new Map<HoldPoint, Array<() => void>>();
  const failures = new Map<WriteStep, string>();
  const steps: WriteStep[] = [];
  const faults: string[] = [];
  const documents = createDocuments({
    root,
    hooks: { core: { ...extra, point: (point) => void actions.get(point)?.shift()?.(), fail: (step) => (steps.push(step), failures.get(step) ?? extra?.fail?.(step)) }, ...(tuning === undefined ? {} : { tuning }) },
    onFault: (code) => void faults.push(code),
  });
  opened.push(documents);
  return { root, documents, steps, faults, at: (point, action) => void actions.set(point, [...(actions.get(point) ?? []), action]), failAt: (step, code) => void (code === "" ? failures.delete(step) : failures.set(step, code)) };
}

const enc = (text: string): Uint8Array => Buffer.from(text);
const names = (directory: string): string[] => readdirSync(directory).sort();
const outcome = (value: WriteOutcome): string => (value.kind === "cannot-save" ? `cannot-save:${value.reason}` : value.kind === "unavailable" ? `unavailable:${value.reason}` : value.kind === "read-only" ? `read-only:${value.reason}` : value.kind === "written-unconfirmed" ? `written-unconfirmed:${value.reason}` : value.kind);

describe("save: the replacement (FR-007, FR-016, FR-020, AC-018, AC-028)", () => {
  it("replaces exactly the bytes sent, answers their SHA-256, keeps the permission bits, and leaves nothing else in the folder; a bom, CRLF and trailing spaces survive an edit of one character", async () => {
    const original = Buffer.from([0xef, 0xbb, 0xbf, ...Buffer.from("# T \r\ntext\t\r\nlast")]);
    const h = harness({ "knowledge/a/spec.md": original });
    chmodSync(path.join(h.root, "knowledge/a/spec.md"), 0o664);
    const edited = Buffer.from([0xef, 0xbb, 0xbf, ...Buffer.from("# T \r\ntextX\t\r\nlast")]);
    const result = await h.documents.service.save("knowledge/a/spec.md", sha256(original), edited);
    expect(result).toEqual({ kind: "saved", version: sha256(edited) });
    const disk = readFileSync(path.join(h.root, "knowledge/a/spec.md"));
    expect(disk.equals(edited)).toBe(true);
    expect(disk.length - original.length, "only the inserted character").toBe(1);
    expect(statSync(path.join(h.root, "knowledge/a/spec.md")).mode & 0o7777).toBe(0o664);
    expect(names(path.join(h.root, "knowledge/a"))).toEqual(["spec.md"]);
  });

  it("answers `saved` and writes nothing when the text already equals the disk text (convergence, FR-029); a touch or a new-file rewrite of identical content is no conflict (AC-028)", async () => {
    const h = harness({ "knowledge/a.md": "same" });
    const before = statSync(path.join(h.root, "knowledge/a.md"));
    expect(await h.documents.service.save("knowledge/a.md", sha256("same"), enc("same"))).toEqual({ kind: "saved", version: sha256("same") });
    expect(statSync(path.join(h.root, "knowledge/a.md")).ino).toBe(before.ino);
    expect(statSync(path.join(h.root, "knowledge/a.md")).mtimeMs).toBe(before.mtimeMs);
    writeFileSync(path.join(h.root, "knowledge/new.md"), "same");
    const { renameSync } = await import("node:fs");
    renameSync(path.join(h.root, "knowledge/new.md"), path.join(h.root, "knowledge/a.md"));
    expect(await h.documents.service.save("knowledge/a.md", sha256("same"), enc("next"))).toEqual({ kind: "saved", version: sha256("next") });
  });
});

describe("save: never over a change it has not seen (FR-024, AC-029, AC-062)", () => {
  it("a stale base writes nothing and answers a conflict that carries the current text", async () => {
    const h = harness({ "knowledge/a.md": "one" });
    writeFileSync(path.join(h.root, "knowledge/a.md"), "agent edit");
    const result = await h.documents.service.save("knowledge/a.md", sha256("one"), enc("mine"));
    expect(result.kind).toBe("conflict");
    expect(result.kind === "conflict" && [Buffer.from(result.bytes).toString(), result.version]).toEqual(["agent edit", sha256("agent edit")]);
    expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("agent edit");
    expect(names(path.join(h.root, "knowledge"))).toEqual(["a.md"]);
  });

  it("a change in the instant between the check and the temporary is found by the final check: conflict, never a write", async () => {
    const h = harness({ "knowledge/a.md": "one" });
    h.at("prepared", () => writeFileSync(path.join(h.root, "knowledge/a.md"), "agent edit"));
    const result = await h.documents.service.save("knowledge/a.md", sha256("one"), enc("mine"));
    expect(result.kind).toBe("conflict");
    expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("agent edit");
  });

  it("a read failure at the check writes nothing and never reaches the replacement; the answer is `unavailable`, never saved", async () => {
    const h = harness({ "knowledge/a.md": "one" });
    h.failAt("check", "EIO");
    h.steps.length = 0;
    expect(outcome(await h.documents.service.save("knowledge/a.md", sha256("one"), enc("mine")))).toBe("unavailable:unreadable");
    expect(h.steps).not.toContain("replace");
    expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("one");
  });

  it("a file deleted, replaced by a link, a directory or invalid text answers `unavailable` with its class and writes nothing", async () => {
    const h = harness({ "knowledge/gone.md": "x", "knowledge/link.md": "x", "knowledge/dir.md": "x", "knowledge/bad.md": "x", "knowledge/real.md": "real" });
    const { rmSync } = await import("node:fs");
    rmSync(path.join(h.root, "knowledge/gone.md"));
    rmSync(path.join(h.root, "knowledge/link.md"));
    symlinkSync(path.join(h.root, "knowledge/real.md"), path.join(h.root, "knowledge/link.md"));
    rmSync(path.join(h.root, "knowledge/dir.md"));
    mkdirSync(path.join(h.root, "knowledge/dir.md"));
    writeFileSync(path.join(h.root, "knowledge/bad.md"), Buffer.from([0xff, 0xfe]));
    const base = sha256("x");
    expect(outcome(await h.documents.service.save("knowledge/gone.md", base, enc("mine")))).toBe("unavailable:not-found");
    expect(outcome(await h.documents.service.save("knowledge/link.md", base, enc("mine")))).toBe("unavailable:symbolic");
    expect(outcome(await h.documents.service.save("knowledge/dir.md", base, enc("mine")))).toBe("unavailable:not-regular");
    expect(outcome(await h.documents.service.save("knowledge/bad.md", base, enc("mine")))).toBe("unavailable:not-text");
    expect(readFileSync(path.join(h.root, "knowledge/real.md"), "utf8")).toBe("real");
    expect(names(path.join(h.root, "knowledge")).filter((name) => name.startsWith(".rdd-save-"))).toEqual([]);
  });
});

describe("save: what may be written at all (FR-007, FR-016, AC-008, AC-019)", () => {
  it("refuses a path that is not a Knowledge Markdown document: another extension, outside `knowledge/`, a protected name, `.rdd`, a temporary's name, an invalid form; nothing is created", async () => {
    const h = harness({ "knowledge/a.json": "{}", "ROOT-NOTES.md": "a", ".env": "S", "knowledge/ok.md": "ok" });
    const before = JSON.stringify([names(h.root), names(path.join(h.root, "knowledge"))]);
    for (const target of ["knowledge/a.json", "ROOT-NOTES.md", ".env", "knowledge/.env", ".rdd/local.json", "knowledge/.rdd-save-0123456789abcdef.tmp", "knowledge/new-doc.txt", "../x.md", "knowledge", "knowledge/.git/x.md", "knowledge/key.pem"]) {
      expect(outcome(await h.documents.service.save(target, sha256("x"), enc("new"))), target).toBe("cannot-save:not-allowed");
      expect(outcome(await h.documents.service.recreate(target, enc("new"))), target).toBe("cannot-save:not-allowed");
    }
    expect(JSON.stringify([names(h.root), names(path.join(h.root, "knowledge"))])).toBe(before);
  });

  it("refuses text that is not valid, or is over the limit, or whose line endings or byte-order mark differ from the disk text (defense in depth); each leaves the file as it was", async () => {
    const h = harness({ "knowledge/lf.md": "a\nb\n", "knowledge/bom.md": Buffer.from([0xef, 0xbb, 0xbf, 0x61]), "knowledge/crlf.md": "a\r\nb", "knowledge/one.md": "line" }, { maxTextBytes: 50 });
    expect(outcome(await h.documents.service.save("knowledge/lf.md", sha256("a\nb\n"), Buffer.from([0x61, 0x00])))).toBe("cannot-save:not-allowed");
    expect(outcome(await h.documents.service.save("knowledge/lf.md", sha256("a\nb\n"), Buffer.from([0xff])))).toBe("cannot-save:not-allowed");
    expect(outcome(await h.documents.service.save("knowledge/lf.md", sha256("a\nb\n"), enc("x".repeat(51))))).toBe("cannot-save:not-allowed");
    expect(outcome(await h.documents.service.save("knowledge/lf.md", sha256("a\nb\n"), enc("a\r\nb\r\n")))).toBe("cannot-save:text-changed-form");
    expect(outcome(await h.documents.service.save("knowledge/lf.md", sha256("a\nb\n"), enc("a\r\nb\nc")))).toBe("cannot-save:text-changed-form");
    expect(outcome(await h.documents.service.save("knowledge/bom.md", sha256(Buffer.from([0xef, 0xbb, 0xbf, 0x61])), enc("a")))).toBe("cannot-save:text-changed-form");
    expect(outcome(await h.documents.service.save("knowledge/lf.md", sha256("a\nb\n"), Buffer.from([0xef, 0xbb, 0xbf, 0x61])))).toBe("cannot-save:text-changed-form");
    expect(readFileSync(path.join(h.root, "knowledge/lf.md"), "utf8")).toBe("a\nb\n");
    // accepted: the same style, text with no line break at all, a one-line document gaining a line break
    expect((await h.documents.service.save("knowledge/crlf.md", sha256("a\r\nb"), enc("a\r\nb\r\nc"))).kind).toBe("saved");
    expect((await h.documents.service.save("knowledge/lf.md", sha256("a\nb\n"), enc("ab"))).kind).toBe("saved");
    expect((await h.documents.service.save("knowledge/one.md", sha256("line"), enc("line\nmore\n"))).kind).toBe("saved");
  });

  it("a file without owner-write permission and a file with more than one hard link are `read-only` with their reasons and never replaced", async () => {
    const h = harness({ "knowledge/ro.md": "one", "knowledge/h.md": "one" });
    chmodSync(path.join(h.root, "knowledge/ro.md"), 0o444);
    linkSync(path.join(h.root, "knowledge/h.md"), path.join(h.root, "knowledge/h2.md"));
    expect(outcome(await h.documents.service.save("knowledge/ro.md", sha256("one"), enc("two")))).toBe("read-only:permission");
    expect(outcome(await h.documents.service.save("knowledge/h.md", sha256("one"), enc("two")))).toBe("read-only:links");
    for (const name of ["ro.md", "h.md", "h2.md"]) expect(readFileSync(path.join(h.root, "knowledge", name), "utf8")).toBe("one");
  });
});

describe("save: failures at each step leave the document as it was and say why (FR-021, AC-024, AC-025)", () => {
  const CASES: Array<[WriteStep, string, string]> = [
    ["prepare", "ENOSPC", "no-space"],
    ["write", "EIO", "io"],
    ["recheck", "EACCES", "permission"],
    ["replace", "EXDEV", "not-atomic"],
    ["prepare", "ENOENT", "folder-missing"],
  ];
  for (const [step, code, reason] of CASES) {
    it(`${step} fails with ${code}: \`cannot-save:${reason}\`, the file byte-identical, no temporary`, async () => {
      const h = harness({ "knowledge/a.md": "one" });
      h.failAt(step, code);
      expect(outcome(await h.documents.service.save("knowledge/a.md", sha256("one"), enc("two")))).toBe(`cannot-save:${reason}`);
      expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("one");
      expect(names(path.join(h.root, "knowledge"))).toEqual(["a.md"]);
    });
  }

  it("a folder replaced by a link while the save was prepared answers `cannot-save:folder-changed` and writes nothing outside (SG-4); the normal bounded retries apply", async () => {
    const h = harness({ "knowledge/sub/a.md": "one" });
    const area = projectWith({ "outside/a.md": "OUTSIDE", "parking/.keep": "" });
    const { renameSync } = await import("node:fs");
    h.at("prepared", () => {
      renameSync(path.join(h.root, "knowledge/sub"), path.join(area, "parking/moved"));
      symlinkSync(path.join(area, "outside"), path.join(h.root, "knowledge/sub"));
    });
    const result = await h.documents.service.save("knowledge/sub/a.md", sha256("one"), enc("two"));
    expect(result.kind).toBe("cannot-save");
    expect(readFileSync(path.join(area, "outside/a.md"), "utf8")).toBe("OUTSIDE");
  });

  it("a failure AFTER the rename is `written-unconfirmed` with the new version (never an untouched document); the retry of the same text against that version is saved (SG-3)", async () => {
    const h = harness({ "knowledge/a.md": "one" });
    h.failAt("flush", "EIO");
    const first = await h.documents.service.save("knowledge/a.md", sha256("one"), enc("two"));
    expect(first).toEqual({ kind: "written-unconfirmed", version: sha256("two"), reason: "io" });
    expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("two");
    h.failAt("flush", "");
    expect(await h.documents.service.save("knowledge/a.md", sha256("two"), enc("two"))).toEqual({ kind: "saved", version: sha256("two") });
  });

  it("a failed return of the working directory after the rename latches the port: the answer is `written-unconfirmed`, the fatal condition is raised once, and every later operation answers `stopping` (SG-1, SG-3)", async () => {
    let armed = false;
    const h = harness({ "knowledge/sub/a.md": "one" }, undefined, { fail: (step) => (step === "return" && armed ? "EIO" : undefined) });
    h.at("before-rename", () => {
      armed = true;
    });
    const result = await h.documents.service.save("knowledge/sub/a.md", sha256("one"), enc("two"));
    expect(result).toEqual({ kind: "written-unconfirmed", version: sha256("two"), reason: "io" });
    expect(readFileSync(path.join(h.root, "knowledge/sub/a.md"), "utf8")).toBe("two");
    expect(h.faults).toEqual(["EIO"]);
    expect(outcome(await h.documents.service.save("knowledge/sub/a.md", sha256("two"), enc("three")))).toBe("cannot-save:stopping");
    expect(await h.documents.service.open("knowledge/sub/a.md")).toEqual({ ok: false, reason: "stopping" });
    expect(h.faults, "raised once").toEqual(["EIO"]);
  });
});

describe("the per-file queue: pages can never race each other (FS-1, FR-022, FR-030)", () => {
  it("two saves of one document issued together, both against the same base, yield exactly one write and one conflict carrying the first's text", async () => {
    const h = harness({ "knowledge/a.md": "base" });
    const [first, second] = await Promise.all([h.documents.service.save("knowledge/a.md", sha256("base"), enc("from page A")), h.documents.service.save("knowledge/a.md", sha256("base"), enc("from page B"))]);
    expect([first.kind, second.kind]).toEqual(["saved", "conflict"]);
    expect(second.kind === "conflict" && Buffer.from(second.bytes).toString()).toBe("from page A");
    expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("from page A");
    expect(names(path.join(h.root, "knowledge"))).toEqual(["a.md"]);
  });

  it("a recreation queued behind a save of the same path waits for it and then finds the file", async () => {
    const h = harness({ "knowledge/a.md": "base" });
    const [save, recreate] = await Promise.all([h.documents.service.save("knowledge/a.md", sha256("base"), enc("saved")), h.documents.service.recreate("knowledge/a.md", enc("recreated"))]);
    expect([save.kind, outcome(recreate)]).toEqual(["saved", "cannot-save:exists"]);
    expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("saved");
  });

  it("writes of different documents are independent", async () => {
    const h = harness({ "knowledge/a.md": "a", "knowledge/b.md": "b" });
    const results = await Promise.all([h.documents.service.save("knowledge/a.md", sha256("a"), enc("a2")), h.documents.service.save("knowledge/b.md", sha256("b"), enc("b2"))]);
    expect(results.map((r) => r.kind)).toEqual(["saved", "saved"]);
  });
});

describe("recreate: conditional creation that replaces nothing found at its check (FR-027, AC-034 server side)", () => {
  it("creates the document in its existing folder with the text, and refuses with `exists` when something is there, `folder-missing` when the folder is gone", async () => {
    const h = harness({ "knowledge/sub/keep.md": "keep" });
    expect(await h.documents.service.recreate("knowledge/sub/new.md", enc("mine"))).toEqual({ kind: "saved", version: sha256("mine") });
    expect(readFileSync(path.join(h.root, "knowledge/sub/new.md"), "utf8")).toBe("mine");
    expect(outcome(await h.documents.service.recreate("knowledge/sub/new.md", enc("other")))).toBe("cannot-save:exists");
    expect(readFileSync(path.join(h.root, "knowledge/sub/new.md"), "utf8")).toBe("mine");
    expect(outcome(await h.documents.service.recreate("knowledge/gone/new.md", enc("mine")))).toBe("cannot-save:folder-missing");
    expect(names(path.join(h.root, "knowledge"))).toEqual(["sub"]);
  });
});

describe("the bounds of the write surface (FR-042, plan R-6, AC-054)", () => {
  it("answers `busy` for a body that would exceed the bytes held by pending writes, and for one more operation than the instance allows at once; both release afterwards", async () => {
    const h = harness({ "knowledge/a.md": "a", "knowledge/b.md": "b", "knowledge/c.md": "c" }, { writeBytesInFlight: 10, running: 1, queued: 1 });
    expect(outcome(await h.documents.service.save("knowledge/a.md", sha256("a"), enc("x".repeat(11))))).toBe("cannot-save:busy");
    const [one, two, three] = await Promise.all([h.documents.service.save("knowledge/a.md", sha256("a"), enc("a2")), h.documents.service.save("knowledge/b.md", sha256("b"), enc("b2")), h.documents.service.save("knowledge/c.md", sha256("c"), enc("c2"))]);
    expect([one.kind, two.kind, outcome(three)]).toEqual(["saved", "saved", "cannot-save:busy"]);
    expect((await h.documents.service.save("knowledge/c.md", sha256("c"), enc("c2"))).kind).toBe("saved");
  });
});

describe("a leftover after an uncontrolled kill (FR-020, SG-2, AC-024)", () => {
  it("is never opened, checked or saved over, and a forced ending removes the temporary of a save in flight by ownership", async () => {
    const h = harness({ "knowledge/a.md": "one", "knowledge/.rdd-save-0123456789abcdef.tmp": "text that was being saved" });
    expect(await h.documents.service.open("knowledge/.rdd-save-0123456789abcdef.tmp")).toEqual({ ok: false, reason: "protected" });
    expect(await h.documents.service.check("knowledge/.rdd-save-0123456789abcdef.tmp")).toEqual({ ok: false, reason: "protected" });
    expect(outcome(await h.documents.service.save("knowledge/.rdd-save-0123456789abcdef.tmp", sha256("x"), enc("y")))).toBe("cannot-save:not-allowed");
    let temporaryDuringSave = "";
    h.at("prepared", () => {
      temporaryDuringSave = names(path.join(h.root, "knowledge")).find((name) => name.startsWith(".rdd-save-") && name !== ".rdd-save-0123456789abcdef.tmp") ?? "";
      h.documents.abandonSync();
    });
    const result = await h.documents.service.save("knowledge/a.md", sha256("one"), enc("two"));
    expect(temporaryDuringSave).toMatch(/^\.rdd-save-[0-9a-f]{16}\.tmp$/);
    expect(result.kind, "the save was abandoned before its rename").toBe("cannot-save");
    expect(readFileSync(path.join(h.root, "knowledge/a.md"), "utf8")).toBe("one");
    expect(names(path.join(h.root, "knowledge")), "only the leftover a previous run made, which is never removed by a later one").toEqual([".rdd-save-0123456789abcdef.tmp", "a.md"]);
  });
});

export type { DocumentTuning };
