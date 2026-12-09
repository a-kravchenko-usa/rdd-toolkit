import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { DEFAULT_DOCUMENT_LIMITS } from "../src/server/documents/limits.js";
import { decodeFrame, encodeFrame } from "../src/server/documents/protocol.js";
import { cleanupRoots } from "./clients.js";
import { projectWith } from "./documents-helpers.js";

// Story v2/005, slice 12 (FR-042, AC-054; plan §7): the bounds that had no case at the bound and one beyond it elsewhere. Every other bound of the table has its own test
// (the text limit, the path and segment, the channel message, the requests in flight, the queue and the bytes held, the save and request rates, the links per rendering, the diff,
// the autosave delays, the retries, the page watchdog, the recheck repeats, the cross-document anchors in `page/documents-links.test.ts`); the table's completeness is recorded in
// the implementation log. One case each, no sustained load.

vi.setConfig({ testTimeout: 30_000 });
const opened: Documents[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  cleanupRoots();
});

describe("the JSON header of a binary frame is bounded at 16 KiB (plan §7)", () => {
  const limit = DEFAULT_DOCUMENT_LIMITS.headerBytes;
  const frameWithHeader = (length: number): Buffer => {
    // a JSON header of exactly `length` bytes: {"id":1,"pad":"xxx…"}
    const base = Buffer.byteLength('{"id":1,"pad":""}');
    return encodeFrame(16, { id: 1, pad: "x".repeat(length - base) }, new Uint8Array([1, 2, 3]));
  };

  it("a header of exactly 16 KiB is decoded, one byte more is refused", () => {
    expect(limit).toBe(16 * 1024);
    expect(decodeFrame(frameWithHeader(limit), limit)?.body).toEqual(Buffer.from([1, 2, 3]));
    expect(decodeFrame(frameWithHeader(limit + 1), limit)).toBeUndefined();
  });
});

describe("the link check reads a prefix of 8 KiB of each target to decide whether it is text (plan §7, PD-6d)", () => {
  it("a NUL inside the prefix makes the target not text; the same NUL one byte beyond the prefix does not", async () => {
    const prefix = DEFAULT_DOCUMENT_LIMITS.probePrefixBytes;
    expect(prefix).toBe(8 * 1024);
    const root = projectWith({
      "knowledge/a.md": "# A",
      "real/inside.txt": Buffer.concat([Buffer.alloc(prefix - 1, 0x78), Buffer.from([0]), Buffer.from("tail")]),
      "real/beyond.txt": Buffer.concat([Buffer.alloc(prefix, 0x78), Buffer.from([0]), Buffer.from("tail")]),
    });
    const documents = createDocuments({ root, onFault: () => undefined });
    opened.push(documents);
    const result = await documents.service.links(["real/inside.txt", "real/beyond.txt"]);
    expect(result).toEqual({ ok: true, outcomes: [{ state: "blocked", reason: "not-text" }, { state: "opens", kind: "linked-file" }] });
  });
});

describe("the settings file is bounded at 64 KiB (plan §7)", () => {
  const limit = 64 * 1024;
  const settingsOf = (size: number): string => {
    const head = '{"studio":{"theme":"dark"},"pad":"';
    const tail = '"}';
    return head + "x".repeat(size - head.length - tail.length) + tail;
  };

  it("a file of exactly 64 KiB is read, one byte more is not and is left untouched", async () => {
    const at = settingsOf(limit);
    expect(Buffer.byteLength(at)).toBe(limit);
    const read = projectWith({ ".rdd/local.json": at });
    const one = createDocuments({ root: read, onFault: () => undefined });
    opened.push(one);
    await one.settings.load();
    expect(one.settings.theme).toBe("dark");

    const over = settingsOf(limit + 1);
    const root = projectWith({ ".rdd/local.json": over });
    const two = createDocuments({ root, onFault: () => undefined });
    opened.push(two);
    await two.settings.load();
    expect(two.settings.theme).toBe("system");
    await two.settings.set("light");
    expect(readFileSync(path.join(root, ".rdd", "local.json"), "utf8"), "never overwritten").toBe(over);
  });
});
