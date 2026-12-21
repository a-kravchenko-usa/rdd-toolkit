import { mkdirSync, renameSync, symlinkSync, writeFileSync, readFileSync, chmodSync, linkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createProjectDocuments } from "../src/documents/access.js";
import { fixture, fixtureWith } from "./documents-helpers.js";
import { write } from "./initialization-helpers.js";

// Story v2/005, slice 2 (plan §2.1, FS-3, SG-4): exact content reads on real temporary trees. Containment is the kernel's: the whole path is
// opened under O_NOFOLLOW_ANY from the launch-time root folder. Each race is reproduced ONCE, at a named hold point (no repetition).

const OUTSIDE_TEXT = "outside secret";

describe("readExact: what is read", () => {
  it("returns the exact bytes, their SHA-256 version, the twelve permission bits, the link count, the owner and the identities", async () => {
    const { root, documents } = fixture();
    const bytes = Buffer.from([0xef, 0xbb, 0xbf, 0x61, 0x0d, 0x0a, 0x62, 0x20, 0x09, 0xcc, 0x81]);
    write(root, "knowledge/ongoing/v9/spec.md", bytes);
    chmodSync(path.join(root, "knowledge/ongoing/v9/spec.md"), 0o664);
    const result = await documents.readExact("knowledge/ongoing/v9/spec.md", { maxBytes: 1024 });
    expect(result.status).toBe("read");
    if (result.status !== "read") return;
    expect(Buffer.from(result.bytes).equals(bytes)).toBe(true);
    expect(result.sha256).toBe((await import("node:crypto")).createHash("sha256").update(bytes).digest("hex"));
    expect(result.mode).toBe(0o664);
    expect(result.links).toBe(1);
    expect(result.ownedByUser).toBe(true);
    expect(result.identity.inode).toBeGreaterThan(0n);
    expect(result.fingerprint.size).toBe(BigInt(bytes.length));
    expect(result.parentIdentity).not.toEqual(result.identity);
  });

  it("reads a file directly in the root, and an empty file", async () => {
    const { root, documents } = fixture();
    write(root, "AGENTS.md", "x");
    write(root, "knowledge/empty.md", "");
    expect((await documents.readExact("AGENTS.md", { maxBytes: 10 })).status).toBe("read");
    const empty = await documents.readExact("knowledge/empty.md", { maxBytes: 10 });
    expect(empty.status === "read" && empty.bytes.length === 0).toBe(true);
  });

  it("reports a hard-linked file with its link count", async () => {
    const { root, documents } = fixture();
    write(root, "knowledge/a.md", "a");
    linkSync(path.join(root, "knowledge/a.md"), path.join(root, "knowledge/b.md"));
    const result = await documents.readExact("knowledge/a.md", { maxBytes: 10 });
    expect(result.status === "read" && result.links === 2).toBe(true);
  });

  it("accepts a file of exactly the limit and refuses one byte more as too large, reading nothing of it", async () => {
    const { root, documents } = fixture();
    write(root, "knowledge/at.md", "x".repeat(100));
    write(root, "knowledge/over.md", "x".repeat(101));
    expect((await documents.readExact("knowledge/at.md", { maxBytes: 100 })).status).toBe("read");
    expect(await documents.readExact("knowledge/over.md", { maxBytes: 100 })).toEqual({ status: "too-large" });
  });
});

describe("readExact: the reasons a file is not read (each fixed, none about anything outside the project)", () => {
  it("absent: nothing there, a parent that is a file, a spelling that differs only by letter case, a Unicode-normalization variant", async () => {
    const { root, documents } = fixture();
    write(root, "knowledge/doc.md", "x");
    write(root, "knowledge/café.md", "y");
    expect(await documents.readExact("knowledge/missing.md", { maxBytes: 10 })).toEqual({ status: "absent" });
    expect(await documents.readExact("knowledge/doc.md/inner.md", { maxBytes: 10 })).toEqual({ status: "absent" });
    expect(await documents.readExact("knowledge/DOC.md", { maxBytes: 10 })).toEqual({ status: "absent" });
    expect(await documents.readExact("KNOWLEDGE/doc.md", { maxBytes: 10 })).toEqual({ status: "absent" });
    expect(await documents.readExact("knowledge/café.md", { maxBytes: 10 })).toEqual({ status: "absent" });
    expect((await documents.readExact("knowledge/café.md", { maxBytes: 10 })).status).toBe("read");
  });

  it("symbolic: a link as the file, as any parent, as `knowledge` itself, and one whose target is inside the project", async () => {
    const { root, base, documents } = fixture();
    mkdirSync(path.join(base, "outside"));
    writeFileSync(path.join(base, "outside", "doc.md"), OUTSIDE_TEXT);
    write(root, "real/doc.md", "inside");
    write(root, "knowledge/sub/doc.md", "inside");
    symlinkSync(path.join(base, "outside", "doc.md"), path.join(root, "knowledge", "file-link.md"));
    symlinkSync(path.join(root, "real", "doc.md"), path.join(root, "knowledge", "inside-link.md"));
    symlinkSync(path.join(base, "outside"), path.join(root, "knowledge", "dir-link"));
    symlinkSync(path.join(root, "real"), path.join(root, "alias"));
    for (const target of ["knowledge/file-link.md", "knowledge/inside-link.md", "knowledge/dir-link/doc.md", "alias/doc.md"]) {
      expect(await documents.readExact(target, { maxBytes: 100 }), target).toEqual({ status: "symbolic" });
    }
    renameSync(path.join(root, "knowledge"), path.join(base, "moved-knowledge"));
    symlinkSync(path.join(base, "moved-knowledge"), path.join(root, "knowledge"));
    expect(await documents.readExact("knowledge/sub/doc.md", { maxBytes: 100 })).toEqual({ status: "symbolic" });
  });

  it("not-regular: a directory", async () => {
    const { root, documents } = fixture();
    mkdirSync(path.join(root, "knowledge"));
    expect(await documents.readExact("knowledge", { maxBytes: 10 })).toEqual({ status: "not-regular" });
  });

  it("refused: an empty path, `.`, `..`, an empty segment, an absolute path, a NUL (no filesystem access)", async () => {
    const { documents } = fixture();
    for (const target of ["", ".", "..", "a/../b", "a//b", "/etc/hosts", "a\0b", "knowledge/"]) {
      expect(await documents.readExact(target, { maxBytes: 10 }), JSON.stringify(target)).toEqual({ status: "refused" });
    }
  });

  it("unreadable: a file without read permission carries only the system's error code", async () => {
    const { root, documents } = fixture();
    write(root, "knowledge/secret.md", "x");
    chmodSync(path.join(root, "knowledge/secret.md"), 0o000);
    if (typeof process.getuid === "function" && process.getuid() === 0) return;
    expect(await documents.readExact("knowledge/secret.md", { maxBytes: 10 })).toEqual({ status: "unreadable", code: "EACCES" });
  });
});

describe("readExact: the root of the project (FS-3 clarification)", () => {
  it("refuses, before anything is opened, a root path replaced by a link to another folder, replaced by another folder, or moved away", async () => {
    for (const how of ["link", "folder", "moved"] as const) {
      const { root, base, documents } = fixture();
      write(root, "knowledge/doc.md", "inside");
      mkdirSync(path.join(base, "other", "knowledge"), { recursive: true });
      writeFileSync(path.join(base, "other", "knowledge", "doc.md"), OUTSIDE_TEXT);
      renameSync(root, path.join(base, "moved-project"));
      if (how === "link") symlinkSync(path.join(base, "other"), root);
      if (how === "folder") renameSync(path.join(base, "other"), root);
      expect(await documents.readExact("knowledge/doc.md", { maxBytes: 100 }), how).toEqual({ status: "root-changed" });
      expect(await documents.probeExact("knowledge/doc.md", { prefixBytes: 8 }), how).toEqual({ status: "root-changed" });
      expect(documents.faulted(), "a replaced root path is a refusal, not a latched fault").toBeUndefined();
    }
  });

  it("serves nothing when the root is replaced while a read is between its two opens, and never returns bytes from the substitute", async () => {
    let swap: (() => void) | undefined;
    const { root, base, documents } = fixtureWith(() => ({ point: (point) => point === "between-opens" && swap?.() }));
    write(root, "knowledge/doc.md", "inside");
    mkdirSync(path.join(base, "other", "knowledge"), { recursive: true });
    writeFileSync(path.join(base, "other", "knowledge", "doc.md"), OUTSIDE_TEXT);
    swap = () => {
      renameSync(root, path.join(base, "moved-project"));
      symlinkSync(path.join(base, "other"), root);
      swap = undefined;
    };
    const result = await documents.readExact("knowledge/doc.md", { maxBytes: 100 });
    expect(result.status).toBe("root-changed");
    expect(JSON.stringify(result)).not.toContain("outside");
  });
});

describe("readExact: a race at the hold points (once each)", () => {
  it("a parent folder replaced by a link to an outside folder before the open is refused by the kernel; nothing outside is returned", async () => {
    let swap: (() => void) | undefined;
    const { root, base, documents } = fixtureWith(() => ({ point: (point) => point === "before-anchor" && swap?.() }));
    write(root, "knowledge/sub/doc.md", "inside");
    mkdirSync(path.join(base, "outside"));
    writeFileSync(path.join(base, "outside", "doc.md"), OUTSIDE_TEXT);
    swap = () => {
      renameSync(path.join(root, "knowledge/sub"), path.join(base, "moved-sub"));
      symlinkSync(path.join(base, "outside"), path.join(root, "knowledge/sub"));
      swap = undefined;
    };
    expect(await documents.readExact("knowledge/sub/doc.md", { maxBytes: 100 })).toEqual({ status: "symbolic" });
  });

  it("a parent folder swapped for a link between the first and the second open is `changed`, never content from outside", async () => {
    let swap: (() => void) | undefined;
    const { root, base, documents } = fixtureWith(() => ({ point: (point) => point === "between-opens" && swap?.() }));
    write(root, "knowledge/sub/doc.md", "inside");
    mkdirSync(path.join(base, "outside"));
    writeFileSync(path.join(base, "outside", "doc.md"), OUTSIDE_TEXT);
    swap = () => {
      renameSync(path.join(root, "knowledge/sub"), path.join(base, "moved-sub"));
      symlinkSync(path.join(base, "outside"), path.join(root, "knowledge/sub"));
      swap = undefined;
    };
    const result = await documents.readExact("knowledge/sub/doc.md", { maxBytes: 100 });
    expect(result).toEqual({ status: "changed" });
  });

  it("the file replaced by another file between the two opens is `changed`", async () => {
    let swap: (() => void) | undefined;
    const { root, documents } = fixtureWith(() => ({ point: (point) => point === "between-opens" && swap?.() }));
    write(root, "knowledge/doc.md", "one");
    swap = () => {
      writeFileSync(path.join(root, "knowledge/new.md"), "two");
      renameSync(path.join(root, "knowledge/new.md"), path.join(root, "knowledge/doc.md"));
      swap = undefined;
    };
    expect(await documents.readExact("knowledge/doc.md", { maxBytes: 100 })).toEqual({ status: "changed" });
  });
});

describe("readExact: a listing cache shared by many reads", () => {
  it("lists each directory once for many reads of one request", async () => {
    const { root, documents } = fixture();
    for (let index = 0; index < 5; index++) write(root, `knowledge/d${index}.md`, "x");
    const listing = new Map();
    for (let index = 0; index < 5; index++) expect((await documents.probeExact(`knowledge/d${index}.md`, { prefixBytes: 8, listing })).status).toBe("probed");
    expect([...listing.keys()].sort()).toEqual([root, path.join(root, "knowledge")].sort());
  });
});

describe("probeExact", () => {
  it("reports the size, and whether the first bytes already show the file is not text (a sequence cut by the prefix is not invalid)", async () => {
    const { root, documents } = fixture();
    write(root, "knowledge/ok.md", "café text that is long enough");
    write(root, "knowledge/nul.bin", Buffer.from([0x61, 0x00, 0x62]));
    write(root, "knowledge/bad.txt", Buffer.from([0x61, 0xff, 0x62]));
    const cutAt = Buffer.byteLength("caf");
    expect(await documents.probeExact("knowledge/ok.md", { prefixBytes: cutAt + 1, listing: undefined })).toEqual({ status: "probed", size: Buffer.byteLength("café text that is long enough") });
    expect(await documents.probeExact("knowledge/nul.bin", { prefixBytes: 8 })).toEqual({ status: "probed", size: 3, notText: "nul" });
    expect(await documents.probeExact("knowledge/bad.txt", { prefixBytes: 8 })).toEqual({ status: "probed", size: 3, notText: "invalid-utf8" });
    expect((await documents.probeExact("knowledge", { prefixBytes: 8 })).status).toBe("not-regular");
  });

  it("classifies a directory, a link and a missing path like readExact", async () => {
    const { root, base, documents } = fixture();
    mkdirSync(path.join(root, "knowledge"));
    symlinkSync(base, path.join(root, "out"));
    expect(await documents.probeExact("knowledge", { prefixBytes: 8 })).toEqual({ status: "not-regular" });
    expect(await documents.probeExact("out", { prefixBytes: 8 })).toEqual({ status: "symbolic" });
    expect(await documents.probeExact("nothing.md", { prefixBytes: 8 })).toEqual({ status: "absent" });
    expect(await documents.probeExact("../x", { prefixBytes: 8 })).toEqual({ status: "refused" });
  });
});

describe("the platform and the order of use", () => {
  it("is unsupported off macOS 11 or later, and nothing is held or opened", () => {
    const { root } = fixture();
    for (const observationPlatform of [{ platform: "freebsd", release: "14.0" }, { platform: "darwin", release: "19.6.0" }]) {
      const documents = createProjectDocuments(root, { observationPlatform });
      expect(documents.holdRoot()).toEqual({ status: "unsupported" });
    }
  });

  it("refuses to read before the root is held (the port is not started)", async () => {
    const { root } = fixture();
    write(root, "a.md", "x");
    const documents = createProjectDocuments(root);
    expect(await documents.readExact("a.md", { maxBytes: 10 })).toEqual({ status: "root-changed" });
    expect(readFileSync(path.join(root, "a.md"), "utf8")).toBe("x");
  });
});
