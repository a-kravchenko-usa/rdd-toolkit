import { describe, expect, it } from "vitest";
import { DEFAULT_LIMITS } from "../../src/server/attachments/limits";
import { IMAGE_FRAME_KIND } from "../../src/server/attachments/protocol";
import { parseImageFrame, parseImageMessage } from "../../src/server/attachments/protocol";
import { IMAGE_LIMITS } from "../../src/shared/attachments";
import { IMAGE_REFUSALS } from "../../src/shared/attachments";
import { WORDS, causeOf, encodeAbort, encodeBegin, encodeChunk, encodeEnd, noticeOf, parseImageServerMessage } from "../../src/page/terminal/attach/protocol";
import type { Cause } from "../../src/page/terminal/attach/protocol";
import { parseServerMessage } from "../../src/page/terminal/protocol";

// Story v2.1/011, slice 4 (FR-003, FR-007, FR-022; AC-003, AC-007): the page's messages for images, the words of every failure, and the numbers it shares with the server.
const SESSION = "ab".repeat(16);

describe("the numbers the page shows are the server's own", () => {
  it("are written in one place and the server's defaults are read from it", () => {
    expect(IMAGE_LIMITS).toEqual({ imageBytes: 10 * 1024 * 1024, imagesPerTerminal: 20, bytesPerTerminal: 100 * 1024 * 1024, bytesPerInstance: 200 * 1024 * 1024, chunkBytes: 256 * 1024 });
    for (const key of Object.keys(IMAGE_LIMITS) as Array<keyof typeof IMAGE_LIMITS>) expect(DEFAULT_LIMITS[key], key).toBe(IMAGE_LIMITS[key]);
  });
});

describe("what the page sends is exactly what the server accepts", () => {
  it("encodes the three text messages with `type` first and in the shape the server validates", () => {
    expect(encodeBegin(3, SESSION, 100).startsWith('{"type":"image-begin"')).toBe(true);
    expect(parseImageMessage(encodeBegin(3, SESSION, 100))).toEqual({ type: "image-begin", id: 3, session: SESSION, size: 100 });
    expect(parseImageMessage(encodeEnd(3))).toEqual({ type: "image-end", id: 3 });
    expect(parseImageMessage(encodeAbort(3))).toEqual({ type: "image-abort", id: 3 });
  });

  it("encodes a chunk as the frame the server parses, with the bytes untouched", () => {
    const body = Uint8Array.from([1, 2, 3, 250, 0, 7]);
    const frame = encodeChunk(9, 4, body);
    expect(frame[0]).toBe(IMAGE_FRAME_KIND);
    const parsed = parseImageFrame(Buffer.from(frame), 1024);
    expect(parsed).toMatchObject({ id: 9, seq: 4 });
    expect([...(parsed?.body ?? [])]).toEqual([...body]);
    expect(parseImageFrame(Buffer.from(encodeChunk(1, 0, new Uint8Array(0))), 1024)?.body.length).toBe(0);
  });
});

describe("what the page understands from the server", () => {
  it("takes `image-ready` and the delivered and refused results in their exact shape, and nothing else", () => {
    expect(parseImageServerMessage({ type: "image-ready", id: 4 })).toEqual({ type: "image-ready", id: 4 });
    expect(parseImageServerMessage({ type: "image-result", id: 4, outcome: "delivered" })).toEqual({ type: "image-result", id: 4, outcome: "delivered" });
    expect(parseImageServerMessage({ type: "image-result", id: 4, outcome: "refused", reason: "limit", which: "terminal" })).toEqual({ type: "image-result", id: 4, outcome: "refused", reason: "limit", which: "terminal" });
    for (const reason of IMAGE_REFUSALS) expect(parseImageServerMessage({ type: "image-result", id: 1, outcome: "refused", reason })?.type, reason).toBe("image-result");
    const bad: unknown[] = [{ type: "image-ready" }, { type: "image-ready", id: 0 }, { type: "image-ready", id: "1" }, { type: "image-result", id: 1, outcome: "refused", reason: "weird" }, { type: "image-result", id: 1, outcome: "refused", reason: "limit", which: "world" }, { type: "image-result", id: 1, outcome: "maybe" }, { type: "image-other", id: 1 }, null, [], "x"];
    for (const value of bad) expect(parseImageServerMessage(value), JSON.stringify(value)).toBeUndefined();
    expect(parseServerMessage({ type: "image-ready", id: 2 })).toEqual({ type: "image-ready", id: 2 });
    expect(parseServerMessage({ type: "image-result", id: 2, outcome: "refused", reason: "storage" })).toMatchObject({ reason: "storage" });
  });
});

describe("the words of every failure (FR-007, AC-007)", () => {
  const causes = Object.keys(WORDS) as Cause[];

  it("give each cause a sentence that starts with what did not happen, says why, and never claims that anything was attached or received", () => {
    expect(causes).toHaveLength(12);
    for (const cause of causes) {
      const { sentence, phrase } = WORDS[cause];
      expect(sentence.startsWith("Not attached: "), cause).toBe(true);
      expect(sentence.length, cause).toBeGreaterThan(30);
      expect(phrase.length, cause).toBeGreaterThan(5);
      expect(`${sentence} ${phrase}`, cause).not.toMatch(/\b(attached!|received|success|done|uploaded|sent to the agent)\b/i);
      expect(sentence, cause).not.toMatch(/\/|\\|\.png\b|\.jpe?g\b/);
    }
    expect(new Set(causes.map((cause) => WORDS[cause].sentence)).size).toBe(causes.length);
  });

  it("have the approved sentences for the ten classes of the Sandbox", () => {
    expect(WORDS["too-large"].sentence).toBe("Not attached: the image is larger than 10 MiB.");
    expect(WORDS["limit-images"].sentence).toBe("Not attached: this terminal already holds 20 images, its limit.");
    expect(WORDS["no-paste"].sentence).toBe("Not attached: this terminal's program is not accepting pasted input right now.");
    expect(WORDS.lost.sentence).toBe("Not attached: the connection to Studio was lost.");
    expect(WORDS.unsupported.sentence).toBe("Not attached: only PNG, JPEG, GIF and WebP images can be attached.");
  });

  it("map every class of the server to a cause with a sentence", () => {
    for (const reason of IMAGE_REFUSALS) {
      for (const which of [undefined, "images", "terminal", "instance"] as const) expect(WORDS[causeOf(reason, which)], `${reason} ${String(which)}`).toBeDefined();
    }
    expect(causeOf("limit", "terminal")).toBe("limit-terminal");
    expect(causeOf("limit", "instance")).toBe("limit-instance");
    expect(causeOf("limit", "images")).toBe("limit-images");
  });

  it("read after \"is\" or \"are\" for every cause, in a notice of several failures", () => {
    for (const cause of causes) {
      const text = noticeOf([cause, cause], 2) ?? "";
      expect(text, cause).toBe(`Not attached: 2 of 2 files. 2 are ${WORDS[cause].phrase}.`);
      expect(WORDS[cause].phrase, cause).not.toMatch(/^(the|this|could|was|is)\b/);
    }
  });

  it("say nothing for a drop that succeeded, the sentence for one failure of one file, and the count with each cause once for several", () => {
    expect(noticeOf([], 3)).toBeUndefined();
    expect(noticeOf(["unsupported"], 1)).toBe(WORDS.unsupported.sentence);
    expect(noticeOf(["unsupported"], 3)).toBe("Not attached: 1 of 3 files. 1 is not PNG, JPEG, GIF or WebP.");
    expect(noticeOf(["unsupported", "too-large", "unsupported"], 5)).toBe("Not attached: 3 of 5 files. 2 are not PNG, JPEG, GIF or WebP; 1 is larger than 10 MiB.");
  });
});
