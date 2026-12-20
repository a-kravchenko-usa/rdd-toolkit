import { describe, expect, it } from "vitest";
import { IMAGE_FRAME_KIND, encodeDelivered, encodeReady, encodeRefused, parseImageFrame, parseImageMessage } from "../src/server/attachments/protocol.js";
import { FRAME_KIND } from "../src/shared/documents.js";

// Story v2.1/011, slice 3 (plan section 4; FR-022, AC-020): the page's messages are accepted only in their exact shape.
const SESSION = "ab".repeat(16);
const frame = (header: unknown, body: Buffer = Buffer.alloc(3), kind = IMAGE_FRAME_KIND): Buffer => {
  const json = Buffer.from(typeof header === "string" ? header : JSON.stringify(header));
  const prefix = Buffer.alloc(5);
  prefix[0] = kind;
  prefix.writeUInt32BE(json.length, 1);
  return Buffer.concat([prefix, json, body]);
};

describe("the page's text messages", () => {
  it("accepts the three messages in their exact shape", () => {
    expect(parseImageMessage(JSON.stringify({ type: "image-begin", id: 1, session: SESSION, size: 10 }))).toEqual({ type: "image-begin", id: 1, session: SESSION, size: 10 });
    expect(parseImageMessage(JSON.stringify({ type: "image-end", id: 7 }))).toEqual({ type: "image-end", id: 7 });
    expect(parseImageMessage(JSON.stringify({ type: "image-abort", id: 2147483647 }))).toEqual({ type: "image-abort", id: 2147483647 });
    expect(parseImageMessage(JSON.stringify({ type: "image-begin", id: 1, session: SESSION, size: 0 }))?.type).toBe("image-begin");
  });

  it("refuses everything else: extra or missing keys, wrong types, out-of-range numbers, a foreign session shape, unknown types, not JSON", () => {
    const bad: unknown[] = [
      { type: "image-begin", id: 1, session: SESSION },
      { type: "image-begin", id: 1, session: SESSION, size: 10, name: "a.png" },
      { type: "image-begin", id: 1, session: SESSION.toUpperCase(), size: 10 },
      { type: "image-begin", id: 1, session: SESSION.slice(1), size: 10 },
      { type: "image-begin", id: 1, session: SESSION, size: -1 },
      { type: "image-begin", id: 1, session: SESSION, size: 1.5 },
      { type: "image-begin", id: 1, session: SESSION, size: "10" },
      { type: "image-begin", id: 1, session: SESSION, size: 2 ** 41 },
      { type: "image-begin", id: 0, session: SESSION, size: 10 },
      { type: "image-begin", id: 2 ** 31, session: SESSION, size: 10 },
      { type: "image-begin", id: "1", session: SESSION, size: 10 },
      { type: "image-end", id: 1, extra: true },
      { type: "image-end" },
      { type: "image-abort", id: -1 },
      { type: "image-chunk", id: 1 },
      { type: "image-", id: 1 },
      [],
      null,
      "x",
      7,
    ];
    for (const value of bad) expect(parseImageMessage(JSON.stringify(value)), JSON.stringify(value)).toBeUndefined();
    for (const text of ["", "{", "not json", '{"type":"image-end","id":1}x']) expect(parseImageMessage(text), text).toBeUndefined();
  });
});

describe("the chunk frame", () => {
  it("is kind 18, distinct from every kind in use, with the header `{id, seq}` and the bytes", () => {
    expect(IMAGE_FRAME_KIND).toBe(18);
    expect([1, FRAME_KIND.content, FRAME_KIND.conflict, FRAME_KIND.save, FRAME_KIND.recreate]).not.toContain(IMAGE_FRAME_KIND);
    const parsed = parseImageFrame(frame({ id: 3, seq: 0 }, Buffer.from("abc")), 1024);
    expect(parsed?.id).toBe(3);
    expect(parsed?.seq).toBe(0);
    expect(parsed?.body.toString()).toBe("abc");
  });

  it("refuses a frame of another kind, a header that is not exactly `{id, seq}`, a header longer than the bound, a body over the chunk size, and a truncated frame", () => {
    expect(parseImageFrame(frame({ id: 3, seq: 0 }, Buffer.alloc(3), 17), 1024)).toBeUndefined();
    for (const header of [{ id: 3 }, { id: 3, seq: 0, x: 1 }, { id: 0, seq: 0 }, { id: 3, seq: -1 }, { id: "3", seq: 0 }, { id: 3, seq: 1.5 }, [3, 0], null, "x"]) expect(parseImageFrame(frame(header), 1024), JSON.stringify(header)).toBeUndefined();
    expect(parseImageFrame(frame("not json"), 1024)).toBeUndefined();
    expect(parseImageFrame(frame({ id: 3, seq: 0, pad: "x".repeat(100) }), 1024)).toBeUndefined();
    expect(parseImageFrame(frame({ id: 3, seq: 0 }, Buffer.alloc(1025)), 1024)).toBeUndefined();
    expect(parseImageFrame(frame({ id: 3, seq: 0 }, Buffer.alloc(1024)), 1024)).toBeDefined();
    expect(parseImageFrame(Buffer.from([IMAGE_FRAME_KIND, 0, 0]), 1024)).toBeUndefined();
    const lying = frame({ id: 3, seq: 0 });
    lying.writeUInt32BE(1000, 1);
    expect(parseImageFrame(lying, 1024)).toBeUndefined();
  });
});

describe("what the server says", () => {
  it("carries a class and at most which limit, and never a path, a name or content", () => {
    expect(JSON.parse(encodeReady(4))).toEqual({ type: "image-ready", id: 4 });
    expect(JSON.parse(encodeDelivered(4))).toEqual({ type: "image-result", id: 4, outcome: "delivered" });
    expect(JSON.parse(encodeRefused(4, "no-paste"))).toEqual({ type: "image-result", id: 4, outcome: "refused", reason: "no-paste" });
    expect(JSON.parse(encodeRefused(4, "limit", "terminal"))).toEqual({ type: "image-result", id: 4, outcome: "refused", reason: "limit", which: "terminal" });
  });
});
