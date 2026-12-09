import { chmodSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { DocumentSeams, HoldPoint, WriteStep } from "../src/documents/access.js";
import { fixtureWith } from "./documents-helpers.js";
import { write } from "./initialization-helpers.js";

// Story v2/005, slice 3 (plan §2.1, FS-1): CONDITIONAL creation. `createIfAbsent` refuses when something is present at a check and otherwise
// publishes a complete temporary file by a rename. It is NOT strictly exclusive: a file that another program creates at that path in the
// instant between the final check and the rename is replaced (the stated residual of the FS-1 class, recorded below, not denied). It never
// uses `link`: macOS `link` follows a link at its source's last component.

const sha = (text: string): string => createHash("sha256").update(text).digest("hex");
const names = (directory: string): string[] => readdirSync(directory).sort();

function setup(extra?: DocumentSeams) {
  const actions = new Map<HoldPoint, Array<() => void>>();
  const failures = new Map<WriteStep, string>();
  const f = fixtureWith(() => ({
    ...extra,
    point: (point) => void actions.get(point)?.shift()?.(),
    fail: (step) => failures.get(step),
  }));
  return { ...f, at: (point: HoldPoint, action: () => void) => void actions.set(point, [...(actions.get(point) ?? []), action]), failAt: (step: WriteStep, code: string) => void failures.set(step, code) };
}

describe("createIfAbsent: conditional creation", () => {
  it("creates the document with exactly the bytes, mode 0666 minus the launch umask, the version as the answer and no other file", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, "knowledge"));
    const bytes = Buffer.from([0xef, 0xbb, 0xbf, 0x68, 0x69, 0x0d, 0x0a]);
    expect(await s.documents.createIfAbsent("knowledge/new.md", bytes)).toEqual({ status: "created", version: createHash("sha256").update(bytes).digest("hex") });
    expect(readFileSync(path.join(s.root, "knowledge/new.md"))).toEqual(bytes);
    const mask = process.umask();
    expect(statSync(path.join(s.root, "knowledge/new.md")).mode & 0o7777).toBe(0o666 & ~mask);
    expect(names(path.join(s.root, "knowledge"))).toEqual(["new.md"]);
    expect(s.documents.pendingTemporaries()).toEqual([]);
  });

  it("holds the temporary at 0600 until the last step", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, "knowledge"));
    let mode = 0;
    s.at("before-rename", () => {
      const temporary = names(path.join(s.root, "knowledge")).find((name) => name.startsWith(".rdd-save-")) ?? "";
      mode = statSync(path.join(s.root, "knowledge", temporary)).mode & 0o7777;
    });
    await s.documents.createIfAbsent("knowledge/new.md", Buffer.from("x"));
    expect(mode).toBe(0o600);
  });

  it("answers `exists` and writes nothing when something is present: a file, a directory, a link, and a spelling that differs only by letter case (this volume treats it as the same name)", async () => {
    const s = setup();
    write(s.root, "knowledge/file.md", "mine");
    mkdirSync(path.join(s.root, "knowledge/dir.md"));
    symlinkSync(path.join(s.root, "knowledge/file.md"), path.join(s.root, "knowledge/link.md"));
    for (const name of ["file.md", "dir.md", "link.md"]) expect(await s.documents.createIfAbsent(`knowledge/${name}`, Buffer.from("new")), name).toEqual({ status: "exists" });
    expect(readFileSync(path.join(s.root, "knowledge/file.md"), "utf8")).toBe("mine");
    expect(names(path.join(s.root, "knowledge"))).toEqual(["dir.md", "file.md", "link.md"]);
    const insensitive = (() => {
      try {
        statSync(path.join(s.root, "knowledge/FILE.md"));
        return true;
      } catch {
        return false;
      }
    })();
    if (insensitive) expect(await s.documents.createIfAbsent("knowledge/FILE.md", Buffer.from("new"))).toEqual({ status: "exists" });
  });

  it("answers `folder-unavailable` for a missing folder, a link as the folder and a file as the folder, creating nothing", async () => {
    const s = setup();
    mkdirSync(path.join(s.base, "outside"));
    symlinkSync(path.join(s.base, "outside"), path.join(s.root, "alias"));
    write(s.root, "afile", "x");
    expect(await s.documents.createIfAbsent("missing/new.md", Buffer.from("x"))).toEqual({ status: "folder-unavailable", reason: "absent" });
    expect(await s.documents.createIfAbsent("alias/new.md", Buffer.from("x"))).toEqual({ status: "folder-unavailable", reason: "symbolic" });
    expect(await s.documents.createIfAbsent("afile/new.md", Buffer.from("x"))).toEqual({ status: "folder-unavailable", reason: "not-directory" });
    expect(names(path.join(s.base, "outside"))).toEqual([]);
  });

  it("a file that appears between the check and the preparing is found by the FINAL check: `exists`, and the other program's file is kept", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, "knowledge"));
    s.at("prepared", () => writeFileSync(path.join(s.root, "knowledge/new.md"), "another program"));
    expect(await s.documents.createIfAbsent("knowledge/new.md", Buffer.from("mine"))).toEqual({ status: "exists" });
    expect(readFileSync(path.join(s.root, "knowledge/new.md"), "utf8")).toBe("another program");
    expect(names(path.join(s.root, "knowledge"))).toEqual(["new.md"]);
  });

  it("THE STATED RESIDUAL: a file that another program creates in the instant AFTER the final check and BEFORE the rename is replaced (conditional, not strictly exclusive creation)", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, "knowledge"));
    s.at("before-rename", () => writeFileSync(path.join(s.root, "knowledge/new.md"), "another program"));
    expect(await s.documents.createIfAbsent("knowledge/new.md", Buffer.from("mine"))).toEqual({ status: "created", version: sha("mine") });
    // Recorded, not denied: the other program's text is gone and Studio keeps no copy (BR-10). The word "exclusive" is not claimed anywhere for this operation.
    expect(readFileSync(path.join(s.root, "knowledge/new.md"), "utf8")).toBe("mine");
  });

  it("refuses the temporary's name and the port's control files without touching anything", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, ".rdd"));
    expect(await s.documents.createIfAbsent("knowledge/.rdd-save-0123456789abcdef.tmp", Buffer.from("x"))).toEqual({ status: "refused" });
    for (const control of [".rdd/manifest.json", ".rdd/update.lock", ".rdd/studio.lock"]) expect(await s.documents.createIfAbsent(control, Buffer.from("x")), control).toEqual({ status: "refused" });
    expect(names(path.join(s.root, ".rdd"))).toEqual([]);
  });

  it("creates the settings file beside the state's other files, with its temporary in the same folder", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, ".rdd"));
    expect(await s.documents.createIfAbsent(".rdd/local.json", Buffer.from('{"studio":{"theme":"dark"}}\n'))).toMatchObject({ status: "created" });
    expect(names(path.join(s.root, ".rdd"))).toEqual(["local.json"]);
  });
});

describe("createIfAbsent: failures and containment", () => {
  for (const [step, code] of [["prepare", "ENOSPC"], ["write", "EIO"], ["recheck", "EIO"], ["replace", "EXDEV"]] as Array<[WriteStep, string]>) {
    it(`a failure at \`${step}\` (${code}) creates nothing and leaves no temporary`, async () => {
      const s = setup();
      mkdirSync(path.join(s.root, "knowledge"));
      s.failAt(step, code);
      expect(await s.documents.createIfAbsent("knowledge/new.md", Buffer.from("x"))).toEqual({ status: "failed", code, step });
      expect(names(path.join(s.root, "knowledge"))).toEqual([]);
      expect(s.documents.pendingTemporaries()).toEqual([]);
    });
  }

  it("a failure at the flush AFTER the rename is `published-unconfirmed` with the file in place, never `failed`", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, "knowledge"));
    s.failAt("flush", "EIO");
    expect(await s.documents.createIfAbsent("knowledge/new.md", Buffer.from("x"))).toEqual({ status: "published-unconfirmed", version: sha("x"), code: "EIO" });
    expect(readFileSync(path.join(s.root, "knowledge/new.md"), "utf8")).toBe("x");
  });

  it("a folder replaced by a link to an outside folder between preparing and the final section: nothing is created outside, and no document appears", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, "knowledge/sub"), { recursive: true });
    mkdirSync(path.join(s.base, "outside"));
    s.at("prepared", () => {
      renameSync(path.join(s.root, "knowledge/sub"), path.join(s.base, "moved-sub"));
      symlinkSync(path.join(s.base, "outside"), path.join(s.root, "knowledge/sub"));
    });
    const result = await s.documents.createIfAbsent("knowledge/sub/new.md", Buffer.from("x"));
    expect(result.status).toBe("failed");
    expect(names(path.join(s.base, "outside"))).toEqual([]);
    expect(names(path.join(s.base, "moved-sub")).filter((name) => !name.startsWith(".rdd-save-"))).toEqual([]);
  });

  it("never replaces a file through `link` (macOS `link` follows a link at its source's last component): no hard link to an outside file can result", async () => {
    const s = setup();
    mkdirSync(path.join(s.root, "knowledge"));
    writeFileSync(path.join(s.base, "outside.md"), "outside");
    chmodSync(path.join(s.base, "outside.md"), 0o600);
    s.at("before-rename", () => symlinkSync(path.join(s.base, "outside.md"), path.join(s.root, "knowledge/new.md")));
    // A link that another program places at the document's name in the instant before the rename is itself replaced (the stated residual); the outside file is not touched.
    expect((await s.documents.createIfAbsent("knowledge/new.md", Buffer.from("mine"))).status).toBe("created");
    expect(readFileSync(path.join(s.base, "outside.md"), "utf8")).toBe("outside");
    expect(statSync(path.join(s.root, "knowledge/new.md")).nlink).toBe(1);
  });
});
