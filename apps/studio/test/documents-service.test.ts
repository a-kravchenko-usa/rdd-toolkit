import { mkdirSync, realpathSync, symlinkSync, writeFileSync, chmodSync, linkSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { ContentGate } from "../src/server/documents/service.js";
import { cleanupRoots } from "./clients.js";
import { projectWith, sha256 } from "./documents-helpers.js";

// Story v2/005, slice 4 (FR-001 to FR-006, FR-016, FR-040, FR-042; AC-001 to AC-003, AC-005 to AC-007, AC-019, AC-054): the document service over REAL Core on
// temporary projects. Every refusal is one of the fixed classes and says nothing about anything outside the project; a protected path is refused before
// any filesystem access (Core's anchorings are counted through its hold-point hook).

const opened: Documents[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  cleanupRoots();
});

function documentsFor(root: string, tuning?: Record<string, number>): { documents: Documents; anchorings: () => number } {
  let anchorings = 0;
  const documents = createDocuments({
    root,
    hooks: { core: { point: (point) => void (point === "before-anchor" && anchorings++) }, ...(tuning === undefined ? {} : { tuning }) },
    onFault: () => undefined,
  });
  opened.push(documents);
  return { documents, anchorings: () => anchorings };
}

describe("open: what is returned (FR-001, FR-016, FR-023)", () => {
  it("returns the exact bytes with kind, version, language, line ending, byte-order mark and size; a Knowledge document is editable", async () => {
    const bytes = Buffer.from([0xef, 0xbb, 0xbf, ...Buffer.from("# T\r\ntext \t\r\n")]);
    const root = projectWith({ "knowledge/ongoing/v9/spec.md": bytes });
    const { documents } = documentsFor(root);
    const outcome = await documents.service.open("knowledge/ongoing/v9/spec.md");
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(Buffer.from(outcome.bytes).equals(bytes)).toBe(true);
    expect(outcome.header).toEqual({ path: "knowledge/ongoing/v9/spec.md", kind: "knowledge-document", version: sha256(bytes), editable: true, lineEnding: "crlf", bom: true, language: "markdown", size: bytes.length });
  });

  it("a Knowledge file that is not Markdown and a file outside `knowledge/` are read-only with their kind as the reason, in a language from the table", async () => {
    const root = projectWith({ "knowledge/a.json": "{}\n", "knowledge/x.diff": "-a\n+b\n", "ROOT-NOTES.md": "# agents\n", "tests/x.unknown": "text" });
    const { documents } = documentsFor(root);
    const json = await documents.service.open("knowledge/a.json");
    const diff = await documents.service.open("knowledge/x.diff");
    const agents = await documents.service.open("ROOT-NOTES.md");
    const unknown = await documents.service.open("tests/x.unknown");
    expect(json.ok && [json.header.kind, json.header.editable, json.header.readOnly, json.header.language]).toEqual(["knowledge-file", false, "knowledge-file", "json"]);
    expect(diff.ok && [diff.header.kind, diff.header.language]).toEqual(["knowledge-file", "diff"]);
    expect(agents.ok && [agents.header.kind, agents.header.editable, agents.header.readOnly, agents.header.language]).toEqual(["linked-file", false, "linked-file", "markdown"]);
    expect(unknown.ok && [unknown.header.kind, unknown.header.language]).toEqual(["linked-file", "plain"]);
  });

  it("opens a Knowledge document read-only, with the reason, for no owner-write permission, more than one hard link and mixed or lone-CR line endings (AC-019); never for plain CRLF or LF", async () => {
    const root = projectWith({ "knowledge/ro.md": "x", "knowledge/a.md": "x", "knowledge/mixed.md": "a\r\nb\nc", "knowledge/cr.md": "a\rb", "knowledge/crlf.md": "a\r\nb", "knowledge/lf.md": "a\nb" });
    chmodSync(path.join(root, "knowledge/ro.md"), 0o444);
    linkSync(path.join(root, "knowledge/a.md"), path.join(root, "knowledge/a-2.md"));
    const { documents } = documentsFor(root);
    const reasons: Record<string, unknown> = {};
    for (const name of ["ro", "a", "mixed", "cr", "crlf", "lf"]) {
      const outcome = await documents.service.open(`knowledge/${name}.md`);
      reasons[name] = outcome.ok ? (outcome.header.readOnly ?? "editable") : outcome.reason;
    }
    expect(reasons).toEqual({ ro: "permission", a: "links", mixed: "line-endings", cr: "line-endings", crlf: "editable", lf: "editable" });
  });

  it("check returns the version without any content, equal to the open's version and changing with the content only", async () => {
    const root = projectWith({ "knowledge/a.md": "one" });
    const { documents } = documentsFor(root);
    expect(await documents.service.check("knowledge/a.md")).toEqual({ ok: true, version: sha256("one") });
    writeFileSync(path.join(root, "knowledge/a.md"), "two");
    expect(await documents.service.check("knowledge/a.md")).toEqual({ ok: true, version: sha256("two") });
    expect(await documents.service.check("knowledge/missing.md")).toEqual({ ok: false, reason: "not-found" });
  });
});

describe("open: each class of refusal has its own fixed reason and shows no content (FR-002, AC-002)", () => {
  it("not-found, symbolic, protected, too-large, not-text, not-regular, unreadable, outside", async () => {
    const root = projectWith({ "knowledge/doc.md": "x", "knowledge/big.md": "x".repeat(101), "knowledge/bin.md": Buffer.from([0x61, 0x00]), "knowledge/bad.md": Buffer.from([0xff, 0xfe]), ".env": "SECRET=1", "knowledge/secret.md": "x" });
    mkdirSync(path.join(root, "knowledge/dir.md"));
    symlinkSync(path.join(root, "knowledge/doc.md"), path.join(root, "knowledge/link.md"));
    chmodSync(path.join(root, "knowledge/secret.md"), 0o000);
    const { documents } = documentsFor(root, { maxTextBytes: 100 });
    const reason = async (p: unknown): Promise<unknown> => {
      const outcome = await documents.service.open(p);
      return outcome.ok ? "OPENED" : outcome.reason;
    };
    expect(await reason("knowledge/missing.md")).toBe("not-found");
    expect(await reason("knowledge/link.md")).toBe("symbolic");
    expect(await reason(".env")).toBe("protected");
    expect(await reason("knowledge/big.md")).toBe("too-large");
    expect(await reason("knowledge/bin.md")).toBe("not-text");
    expect(await reason("knowledge/bad.md")).toBe("not-text");
    expect(await reason("knowledge/dir.md")).toBe("not-regular");
    expect(await reason("../x")).toBe("outside");
    if (typeof process.getuid !== "function" || process.getuid() !== 0) expect(await reason("knowledge/secret.md")).toBe("unreadable");
    expect(await reason("knowledge/doc.md")).toBe("OPENED");
    expect(await reason("knowledge/DOC.md"), "a case variant is not the same document").toBe("not-found");
  });

  it("a file at exactly the size limit opens and one byte more is too large (AC-054)", async () => {
    const root = projectWith({ "knowledge/at.md": "x".repeat(100), "knowledge/over.md": "x".repeat(101) });
    const { documents } = documentsFor(root, { maxTextBytes: 100 });
    expect((await documents.service.open("knowledge/at.md")).ok).toBe(true);
    expect(await documents.service.open("knowledge/over.md")).toEqual({ ok: false, reason: "too-large" });
  });
});

describe("containment and the absence of an existence oracle (FR-004, FR-005, BR-8; AC-003, AC-005, AC-006)", () => {
  it("every malformed or escaping form is refused as `outside`, whether or not anything exists there, without a filesystem access", async () => {
    const root = projectWith({ "knowledge/a.md": "x" });
    const area = projectWith({ "outside-secret.md": "outside" });
    const outside = path.join(area, "outside-secret.md");
    const { documents, anchorings } = documentsFor(root);
    const forms = ["../x", "a\\b", "a\0b", "a\nb", "/etc/hosts", "", "knowledge/../knowledge/a.md", "./knowledge/a.md", "../../../../etc/hosts", `../${path.basename(area)}/${path.basename(outside)}`, "a//b", "knowledge/a.md/"];
    const before = anchorings();
    for (const form of forms) expect(await documents.service.open(form), JSON.stringify(form)).toEqual({ ok: false, reason: "outside" });
    expect(anchorings(), "no filesystem access for any of them").toBe(before);
  });

  it("encoded forms are NOT decoded: `%2e%2e/x`, `%2e%2E%2fx` and a double-encoded form are ordinary names that are not found, and `x?raw??` is a name, not a query (AC-005)", async () => {
    const root = projectWith({ "knowledge/a.md": "x" });
    const { documents } = documentsFor(root);
    for (const form of ["%2e%2e/x", "%2e%2E%2fx", "%252e%252e/x", "x?raw??", "knowledge/a.md?raw"]) expect(await documents.service.open(form), form).toEqual({ ok: false, reason: "not-found" });
  });

  it("a protected path is refused as `protected` BEFORE any filesystem access, identically whether or not it exists", async () => {
    const root = projectWith({ ".env": "S=1", "keys/a.pem": "k", ".ssh/config": "c", ".rdd/manifest.json": "{}", ".git/HEAD": "ref", "knowledge/.rdd-save-0123456789abcdef.tmp": "leftover" });
    const { documents, anchorings } = documentsFor(root);
    const before = anchorings();
    for (const p of [".env", ".ENV", ".env.example", "keys/a.pem", ".ssh/config", ".rdd/manifest.json", ".git/HEAD", "sub/.git", "nothing/id_rsa", "knowledge/.rdd-save-0123456789abcdef.tmp", "knowledge/.rdd-save-fedcba9876543210.tmp"]) {
      expect(await documents.service.open(p), p).toEqual({ ok: false, reason: "protected" });
      expect(await documents.service.check(p), p).toEqual({ ok: false, reason: "protected" });
    }
    expect(anchorings()).toBe(before);
  });

  it("a symbolic link as the file, as a parent or as `knowledge` itself is refused whatever its target; names are exact (ROOT-NOTES.md is not root-notes.md, NFD is not NFC)", async () => {
    const root = projectWith({ "real/doc.md": "inside", "ROOT-NOTES.md": "a", "knowledge/café.md": "c" });
    mkdirSync(path.join(root, "knowledge"), { recursive: true });
    symlinkSync(path.join(root, "real"), path.join(root, "knowledge/dirlink"));
    symlinkSync(path.join(root, "real/doc.md"), path.join(root, "knowledge/filelink.md"));
    const { documents } = documentsFor(root);
    expect(await documents.service.open("knowledge/filelink.md")).toEqual({ ok: false, reason: "symbolic" });
    expect(await documents.service.open("knowledge/dirlink/doc.md")).toEqual({ ok: false, reason: "symbolic" });
    expect(await documents.service.open("root-notes.md")).toEqual({ ok: false, reason: "not-found" });
    expect(await documents.service.open("knowledge/café.md")).toEqual({ ok: false, reason: "not-found" });
    expect((await documents.service.open("knowledge/café.md")).ok).toBe(true);
  });

  it("a folder swapped for a link between the first and second open never returns content from outside (injected at the exact step)", async () => {
    const root = projectWith({ "knowledge/sub/doc.md": "inside" });
    const area = projectWith({ "outside-folder/doc.md": "OUTSIDE SECRET", "parking/.keep": "" });
    const outside = path.join(area, "outside-folder");
    const { renameSync } = await import("node:fs");
    let swapped = false;
    const documents = createDocuments({
      root,
      hooks: {
        core: {
          point: (point) => {
            if (point !== "between-opens" || swapped) return;
            swapped = true;
            renameSync(path.join(root, "knowledge/sub"), path.join(area, "parking/moved-sub"));
            symlinkSync(outside, path.join(root, "knowledge/sub"));
          },
        },
      },
      onFault: () => undefined,
    });
    opened.push(documents);
    const outcome = await documents.service.open("knowledge/sub/doc.md");
    expect(outcome).toEqual({ ok: false, reason: "unreadable" });
    expect(JSON.stringify(outcome)).not.toContain("OUTSIDE");
  });
});

describe("the resting working directory and the end of the resource (SG-1, FR-043)", () => {
  it("rests at the launch-time root while the resource lives, and the previous directory returns when it is disposed; afterwards operations answer `stopping`", async () => {
    const root = projectWith({ "knowledge/a.md": "x" });
    const before = realpathSync(process.cwd());
    const { documents } = documentsFor(root);
    expect(realpathSync(process.cwd())).toBe(root);
    await documents.dispose();
    expect(realpathSync(process.cwd())).toBe(before);
    expect(await documents.service.open("knowledge/a.md")).toEqual({ ok: false, reason: "stopping" });
  });
});

describe("the content gate (FR-042, plan R-6): bounded by operations and by bytes", () => {
  const deferred = (): { promise: Promise<void>; release: () => void } => {
    let release: () => void = () => undefined;
    const promise = new Promise<void>((resolve) => (release = resolve));
    return { promise, release };
  };

  it("runs at most `running` at once, queues at most `queued` and answers `busy` beyond, at the bound and one beyond", async () => {
    const gate = new ContentGate({ running: 2, queued: 3, writeBytesInFlight: 1_000_000 });
    const holds = Array.from({ length: 5 }, deferred);
    const started: number[] = [];
    const runs = holds.map((hold, index) =>
      gate.run(0, async () => {
        started.push(index);
        await hold.promise;
        return index;
      }),
    );
    await Promise.resolve();
    await new Promise((resolve) => setImmediate(resolve));
    expect(started, "two run").toEqual([0, 1]);
    expect(await gate.run(0, async () => 99), "the sixth finds the queue full").toBe("busy");
    holds[0]?.release();
    await runs[0];
    await new Promise((resolve) => setImmediate(resolve));
    expect(started).toEqual([0, 1, 2]);
    for (const hold of holds) hold.release();
    expect(await Promise.all(runs)).toEqual([0, 1, 2, 3, 4]);
    expect(gate.idle).toBe(true);
  });

  it("counts the bytes of write bodies held by running and waiting operations: one more byte than the bound is `busy`, and the bytes are released afterwards", async () => {
    const gate = new ContentGate({ running: 1, queued: 8, writeBytesInFlight: 100 });
    const hold = deferred();
    const first = gate.run(60, async () => void (await hold.promise));
    expect(await gate.run(41, async () => 1), "60 + 41 > 100").toBe("busy");
    const second = gate.run(40, async () => 2);
    hold.release();
    await first;
    expect(await second).toBe(2);
    expect(await gate.run(100, async () => 3), "everything was released").toBe(3);
  });
});
