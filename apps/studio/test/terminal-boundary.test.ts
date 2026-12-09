import { describe, expect, it } from "vitest";
import { BoundaryCarrier, safeBoundary } from "../src/server/terminal/boundary.js";

// Story v2/004, slice 2 (PD-5, FR-006, AC-007): the safe-boundary scanner. A stream is cut only outside an incomplete UTF-8
// sequence and outside an incomplete ESC, CSI, OSC, DCS, APC, PM or SOS sequence; the held tail is bounded.

const b = (text: string): Buffer => Buffer.from(text, "utf8");

describe("safeBoundary", () => {
  it("is the whole input for complete text, in every escape class", () => {
    for (const sample of ["plain", "café 日本 😀", "\x1b[1;31mred\x1b[0m", "\x1b[?1049h", "\x1b]0;title\x07", "\x1b]8;;http://x\x1b\\", "\x1bP1$r\x1b\\", "\x1b_data\x1b\\", "\x1b^pm\x1b\\", "\x1bXsos\x1b\\", "\x1b7\x1b8\x1bM", "\x1b(0", "\x1b(B"]) {
      expect(safeBoundary(b(sample)), JSON.stringify(sample)).toBe(b(sample).length);
    }
  });

  it("stops before an incomplete UTF-8 sequence, however long it is so far", () => {
    expect(safeBoundary(b("ab").subarray(0))).toBe(2);
    expect(safeBoundary(Buffer.concat([b("ab"), Buffer.from([0xc3])]))).toBe(2);
    expect(safeBoundary(Buffer.concat([b("ab"), Buffer.from([0xe6, 0x97])]))).toBe(2);
    expect(safeBoundary(Buffer.concat([b("ab"), Buffer.from([0xf0, 0x9f, 0x98])]))).toBe(2);
    expect(safeBoundary(Buffer.concat([b("ab"), b("😀")]))).toBe(6);
  });

  it("stops before an incomplete escape sequence of each class, at every position inside it", () => {
    for (const sequence of ["\x1b[1;31m", "\x1b[?1049h", "\x1b]0;a title\x07", "\x1b]8;;http://example.com\x1b\\", "\x1bP1$rtext\x1b\\", "\x1b_apc\x1b\\", "\x1b^pm\x1b\\", "\x1bXsos\x1b\\", "\x1b(0", "\x1b7"]) {
      const data = b(`ok${sequence}`);
      for (let end = 2; end < data.length; end += 1) expect(safeBoundary(data.subarray(0, end)), `${JSON.stringify(sequence)} cut at ${String(end)}`).toBe(2);
      expect(safeBoundary(data)).toBe(data.length);
    }
  });

  it("treats a stray byte, a broken sequence and a CAN or SUB inside a string as complete, so the carry never grows on garbage", () => {
    expect(safeBoundary(Buffer.from([0x80, 0xbf, 0xf8, 0xff]))).toBe(4);
    expect(safeBoundary(Buffer.concat([Buffer.from([0xe6]), b("a")]))).toBe(2);
    expect(safeBoundary(b("\x1b]0;title\x18after"))).toBe(b("\x1b]0;title\x18after").length);
    expect(safeBoundary(b("\x1b[1\x1b[2J"))).toBe(b("\x1b[1\x1b[2J").length);
  });
});

describe("BoundaryCarrier", () => {
  it("emits only safe prefixes and carries the rest into the next chunk, losing and reordering nothing", () => {
    const data = b("a日b\x1b[38;2;1;2;3mc\x1b]0;t\x07d😀e");
    for (let cut = 0; cut <= data.length; cut += 1) {
      const carrier = new BoundaryCarrier(1024);
      const first = carrier.push(Buffer.from(data.subarray(0, cut)));
      expect(safeBoundary(first), `first part cut at ${String(cut)}`).toBe(first.length);
      const second = carrier.push(Buffer.from(data.subarray(cut)));
      expect(Buffer.concat([first, second, carrier.flush()]).equals(data), `cut at ${String(cut)}`).toBe(true);
      expect(carrier.held).toBe(0);
    }
  });

  it("flushes a longer unterminated string as it is, so that memory is bounded", () => {
    const carrier = new BoundaryCarrier(100);
    expect(carrier.push(b("\x1b]0;")).length).toBe(0);
    expect(carrier.held).toBe(4);
    const flood = Buffer.alloc(200, 0x61);
    const out = carrier.push(flood);
    expect(out.length).toBe(204);
    expect(carrier.held).toBe(0);
  });
});
