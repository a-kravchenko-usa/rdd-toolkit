import { describe, expect, it } from "vitest";
import { INPUT_MESSAGE_BYTES, PASTE_BYTES, chunkInput, encodeClient, parseOutputFrame, parseServerMessage, pasteAllowed } from "../../src/page/terminal/protocol";

// Story v2/004, slice 7 (FR-005, FR-017; AC-006, AC-019 page side): what the page sends and how it validates what it receives.

const id = "ab".repeat(16);

describe("what the page sends", () => {
  it("encodes each message in exactly the shape the server validates", () => {
    expect(encodeClient({ type: "claim", ticket: "A".repeat(43) })).toBe(`{"type":"claim","ticket":"${"A".repeat(43)}"}`);
    expect(JSON.parse(encodeClient({ type: "create", cols: 100, rows: 30 }))).toEqual({ type: "create", cols: 100, rows: 30 });
    expect(JSON.parse(encodeClient({ type: "close", session: id, confirmed: true }))).toEqual({ type: "close", session: id, confirmed: true });
  });
});

describe("cutting input into messages (FR-005, AC-006)", () => {
  const bytes = (text: string): number => new TextEncoder().encode(text).length;

  it("returns nothing for nothing and the text itself when it fits", () => {
    expect(chunkInput("")).toEqual([]);
    expect(chunkInput("ls -l\r")).toEqual(["ls -l\r"]);
  });

  it("cuts a large paste into pieces of at most 32 KiB that join to exactly the original, in order", () => {
    const text = "x".repeat(INPUT_MESSAGE_BYTES * 3 + 5);
    const pieces = chunkInput(text);
    expect(pieces).toHaveLength(4);
    for (const piece of pieces) expect(bytes(piece)).toBeLessThanOrEqual(INPUT_MESSAGE_BYTES);
    expect(pieces.join("")).toBe(text);
  });

  it("never cuts inside a character, including a surrogate pair, whatever the alignment (so that no message is a half of an emoji)", () => {
    for (const unit of ["é", "日", "😀", "á"]) {
      for (let offset = 0; offset < 4; offset += 1) {
        const text = "a".repeat(offset) + unit.repeat(30_000);
        const pieces = chunkInput(text);
        expect(pieces.join("")).toBe(text);
        for (const piece of pieces) {
          expect(bytes(piece)).toBeLessThanOrEqual(INPUT_MESSAGE_BYTES);
          expect(piece).not.toMatch(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/);
        }
      }
    }
  });

  it("uses a smaller limit when asked and always makes progress", () => {
    expect(chunkInput("😀😀😀", 4)).toEqual(["😀", "😀", "😀"]);
    expect(chunkInput("😀", 2)).toEqual(["😀"]);
  });

  it("allows a paste of up to 4 MiB and refuses one byte more (UTF-8 bytes), so that nothing is silently truncated", () => {
    expect(pasteAllowed("a".repeat(PASTE_BYTES))).toBe(true);
    expect(pasteAllowed("a".repeat(PASTE_BYTES + 1))).toBe(false);
    expect(pasteAllowed("é".repeat(PASTE_BYTES / 2))).toBe(true);
    expect(pasteAllowed("é".repeat(PASTE_BYTES / 2 + 1))).toBe(false);
  });
});

describe("what the page accepts about image attachments (Story v2.1/011)", () => {
  it("keeps `images: true` and nothing else of that field", () => {
    const parse = (images: unknown) => parseServerMessage({ type: "terminals", status: "available", items: [{ id, label: "T", state: "running", images }] });
    expect(parse(true)).toEqual({ type: "terminals", status: "available", items: [{ id, label: "T", state: "running", images: true }] });
    for (const other of [false, "true", 1, null, {}]) expect(parse(other)).toEqual({ type: "terminals", status: "available", items: [{ id, label: "T", state: "running" }] });
  });
});

describe("what the page accepts (AC-019 page side)", () => {
  it("accepts every message of the protocol in its exact shape", () => {
    const items = [{ id, label: "Terminal 1", state: "running" }, { id: "cd".repeat(16), label: "Terminal 2", state: "ended", exit: { code: 3 } }];
    expect(parseServerMessage({ type: "terminals", status: "available", items })).toEqual({ type: "terminals", status: "available", items });
    expect(parseServerMessage({ type: "terminals", status: "unavailable", reason: "missing", items: [] })).toEqual({ type: "terminals", status: "unavailable", reason: "missing", items: [] });
    expect(parseServerMessage({ type: "snapshot", session: id, data: "x", cols: 80, rows: 24, truncated: false })).toMatchObject({ type: "snapshot", truncated: false });
    expect(parseServerMessage({ type: "create-result", outcome: "created", id })).toEqual({ type: "create-result", outcome: "created", id });
    expect(parseServerMessage({ type: "create-result", outcome: "limit" })).toEqual({ type: "create-result", outcome: "limit" });
    expect(parseServerMessage({ type: "close-result", session: id, outcome: "needs-confirmation" })).toBeDefined();
    expect(parseServerMessage({ type: "input-refused", session: id, reason: "ended" })).toBeDefined();
    expect(parseServerMessage({ type: "capability", value: "v" })).toEqual({ type: "capability", value: "v" });
    expect(parseServerMessage({ type: "refused" })).toEqual({ type: "refused" });
  });

  it("ignores anything else: an unknown type, a wrong shape, a malformed identifier or state", () => {
    for (const value of [null, 7, "x", [], {}, { type: "nope" }, { type: "terminals", status: "available", items: [{ id: "x", label: "t", state: "running" }] }, { type: "terminals", status: "weird", items: [] }, { type: "terminals", status: "available", items: [{ id, label: "t", state: "paused" }] }, { type: "create-result", outcome: "created", id: "short" }, { type: "close-result", session: id, outcome: "maybe" }, { type: "snapshot", session: id, data: 1, cols: 1, rows: 1, truncated: false }, { type: "input-refused", session: id, reason: "rude" }]) {
      expect(parseServerMessage(value), JSON.stringify(value)).toBeUndefined();
    }
  });

  it("parses an output frame (kind 1, the 16-byte identifier, the output) and ignores a short or foreign one", () => {
    const frame = new Uint8Array([1, ...Buffer.from(id, "hex"), 104, 105]);
    expect(parseOutputFrame(frame)).toEqual({ session: id, payload: new Uint8Array([104, 105]) });
    expect(parseOutputFrame(frame.buffer)).toEqual({ session: id, payload: new Uint8Array([104, 105]) });
    expect(parseOutputFrame(new Uint8Array([2, ...Buffer.from(id, "hex"), 1]))).toBeUndefined();
    expect(parseOutputFrame(new Uint8Array([1, 2, 3]))).toBeUndefined();
  });
});
