import { describe, expect, it } from "vitest";
import { checkArchiveSafety, display } from "../src/safety.js";
import { readArchive } from "../src/tar.js";
import { archiveOf, codesOf, validSpecs, verifyArchive } from "./support/fixture.js";
import type { EntrySpec } from "./support/archive-writer.js";
import { buildArchive } from "./support/archive-writer.js";

const base = validSpecs();

interface Kind {
  readonly code: string;
  /** The entry that is added to a safe archive, or the entries when the violation needs a pair. */
  readonly entry: EntrySpec | readonly EntrySpec[];
  /** What the violation must name. Default: the path of the last added entry. */
  readonly named?: string;
}

function added(kind: Kind): EntrySpec[] {
  return Array.isArray(kind.entry) ? [...(kind.entry as readonly EntrySpec[])] : [kind.entry as EntrySpec];
}

function namedBy(kind: Kind): string {
  return kind.named ?? (added(kind).at(-1) as EntrySpec).path;
}

// One synthetic archive per rejected kind (AC-008).
const KINDS: readonly Kind[] = [
  { code: "duplicate-path", entry: { path: "package/LICENSE", content: "again" } },
  { code: "path-traversal", entry: { path: "package/../escape.js", content: "x" } },
  { code: "path-absolute", entry: { path: "/etc/escape.js", content: "x" } },
  { code: "path-backslash", entry: { path: "package/dist\\escape.js", content: "x" } },
  { code: "path-control-character", entry: { path: "package/dist/bad\u0001name.js", content: "x" } },
  { code: "path-nul", entry: { path: "package/dist/nul.js", rawName: Buffer.from("package/dist/a\0b.js"), content: "x" }, named: "package/dist/a" },
  { code: "path-invalid-utf8", entry: { path: "package/dist/utf8.js", rawName: Buffer.from([0x70, 0x61, 0x63, 0x6b, 0x61, 0x67, 0x65, 0x2f, 0xff, 0x2e, 0x6a, 0x73]), content: "x" }, named: "package/�.js" },
  { code: "path-outside-package", entry: { path: "other/escape.js", content: "x" } },
  { code: "path-unsafe-segment", entry: { path: "package/dist//twice.js", content: "x" } },
  { code: "path-case-collision", entry: { path: "package/DIST/main.js", content: "x" } },
  { code: "path-normalization-collision", entry: [{ path: "package/dist/\u00e9.js", content: "x" }, { path: "package/dist/e\u0301.js", content: "x" }] },
  { code: "hard-link", entry: { path: "package/dist/hard.js", type: "1", linkname: "package/LICENSE" } },
  { code: "symbolic-link", entry: { path: "package/dist/soft.js", type: "2", linkname: "../../outside" } },
  { code: "character-device", entry: { path: "package/dist/chr", type: "3" } },
  { code: "block-device", entry: { path: "package/dist/blk", type: "4" } },
  { code: "fifo", entry: { path: "package/dist/pipe", type: "6" } },
  { code: "extension-header", entry: { path: "package/dist/pax", type: "x", content: "30 path=package/dist/other.js\n" } },
  { code: "extension-header", entry: { path: "package/dist/long", type: "L", content: "package/dist/long\0" } },
  { code: "undeclared-directory", entry: { path: "package/dist/newdir/", type: "5" } },
  { code: "unsupported-entry-type", entry: { path: "package/dist/contiguous.js", type: "7", content: "x" } },
  { code: "mode-setuid", entry: { path: "package/dist/suid.js", mode: 0o4755, content: "x" } },
  { code: "mode-setgid", entry: { path: "package/dist/sgid.js", mode: 0o2755, content: "x" } },
  { code: "mode-sticky", entry: { path: "package/dist/sticky.js", mode: 0o1755, content: "x" } },
  { code: "mode-group-writable", entry: { path: "package/dist/gw.js", mode: 0o664, content: "x" } },
  { code: "mode-world-writable", entry: { path: "package/dist/ww.js", mode: 0o666, content: "x" } },
  { code: "owner-not-neutral", entry: { path: "package/dist/owner.js", uname: "someone", content: "x" } },
  { code: "owner-not-neutral", entry: { path: "package/dist/uid.js", uid: 1000, gid: 1000, content: "x" } },
];

describe("archive safety rejects every unsafe kind and names the entry and reason (FR-008, AC-008)", () => {
  it("accepts a safe archive", () => {
    expect(checkArchiveSafety(readArchive(archiveOf(base).bytes))).toEqual([]);
  });

  it.each(KINDS.map((kind) => [`${kind.code} (${namedBy(kind).replace(/[^\x20-\x7e]/g, "?")})`, kind] as const))("%s", (_label, kind) => {
    const bytes = buildArchive([...base, ...added(kind)]);
    const violations = checkArchiveSafety(readArchive(bytes));
    const named = violations.filter((violation) => violation.code === kind.code);
    expect(named.length, JSON.stringify(violations)).toBeGreaterThan(0);
    expect(named.some((violation) => violation.entry === display(namedBy(kind))), JSON.stringify(named)).toBe(true);
    for (const violation of violations) expect(violation.reason).not.toBe("");
  });

  it.each(KINDS.map((kind) => [`${kind.code} (${namedBy(kind).replace(/[^\x20-\x7e]/g, "?")})`, kind] as const))("%s ends verification: no later step accepts the archive", (_label, kind) => {
    const report = verifyArchive(archiveOf([...base, ...added(kind)]));
    expect(report.ok).toBe(false);
    expect(codesOf(report, "archive-safety")).toContain(kind.code);
    expect(report.steps.map((step) => step.id)).toEqual(["digest", "archive-reader", "archive-safety"]);
    expect(report.notRun).toEqual(["inventory", "exclusions-and-policy", "scan", "identity", "methodology", "closure"]);
  });

  it("allows a directory entry the contract declares", () => {
    const entries = readArchive(buildArchive([{ path: "package/dist", type: "5", mode: 0o755 }]));
    expect(checkArchiveSafety(entries, { declaredDirectories: ["package/dist"] })).toEqual([]);
    expect(checkArchiveSafety(entries).map((violation) => violation.code)).toEqual(["undeclared-directory"]);
  });
});
