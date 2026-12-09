import { describe, expect, it } from "vitest";
import { resolveLimits } from "../src/server/terminal/limits.js";
import { TokenBucket, parseClientMessage } from "../src/server/terminal/protocol.js";

// Story v2/004, slice 4 (FR-017, BR-10, AC-019, AC-031): every shape refusal, and the bounds of messages, sizes and rates, at, one below
// and one above their limits with deterministic counters.

const limits = resolveLimits();
const id = "a".repeat(32);
const token = "A".repeat(43);
const parse = (value: unknown): ReturnType<typeof parseClientMessage> => parseClientMessage(typeof value === "string" ? value : JSON.stringify(value), limits);

describe("valid messages", () => {
  it("are accepted exactly in their shapes", () => {
    expect(parse({ type: "claim", ticket: token })).toEqual({ type: "claim", ticket: token });
    expect(parse({ type: "auth", capability: token })).toEqual({ type: "auth", capability: token });
    expect(parse({ type: "create", cols: 100, rows: 30 })).toEqual({ type: "create", cols: 100, rows: 30 });
    expect(parse({ type: "close", session: id, confirmed: false })).toEqual({ type: "close", session: id, confirmed: false });
    expect(parse({ type: "input", session: id, data: "ls\r" })).toEqual({ type: "input", session: id, data: "ls\r" });
    expect(parse({ type: "resize", session: id, cols: 2, rows: 1 })).toEqual({ type: "resize", session: id, cols: 2, rows: 1 });
    expect(parse({ type: "activate", session: id })).toEqual({ type: "activate", session: id });
    expect(parse({ type: "attach", session: id })).toEqual({ type: "attach", session: id });
    expect(parse({ type: "ack", session: id, bytes: 32768 })).toEqual({ type: "ack", session: id, bytes: 32768 });
  });
});

describe("refused messages (AC-019)", () => {
  it("refuses what is not JSON, not an object, or has no or an unknown type", () => {
    for (const text of ["", "hello", "[]", "null", "7", '"x"', "{", "{}", '{"type":1}', '{"type":"nope"}', '{"type":"__proto__"}', '{"type":"toString"}', '{"type":"constructor"}']) expect(parse(text), text).toBeUndefined();
  });

  it("refuses a message with a missing key, an extra key or a wrong type of value", () => {
    expect(parse({ type: "create", cols: 80 })).toBeUndefined();
    expect(parse({ type: "create", cols: 80, rows: 24, extra: 1 })).toBeUndefined();
    expect(parse({ type: "create", cols: "80", rows: 24 })).toBeUndefined();
    expect(parse({ type: "close", session: id })).toBeUndefined();
    expect(parse({ type: "close", session: id, confirmed: "yes" })).toBeUndefined();
    expect(parse({ type: "input", session: id, data: 7 })).toBeUndefined();
    expect(parse({ type: "claim", ticket: token, capability: token })).toBeUndefined();
    expect(parse({ type: "auth" })).toBeUndefined();
  });

  it("refuses a session identifier that is not 128 random bits in lower-case hexadecimal", () => {
    for (const session of ["", "a".repeat(31), "a".repeat(33), "A".repeat(32), "g".repeat(32), `${"a".repeat(31)}\n`, 7, null]) {
      expect(parse({ type: "activate", session }), String(session)).toBeUndefined();
    }
  });

  it("refuses a ticket or capability that is not 43 base64url characters", () => {
    for (const value of ["", "A".repeat(42), "A".repeat(44), `${"A".repeat(42)}=`, `${"A".repeat(42)}+`, 7]) {
      expect(parse({ type: "claim", ticket: value })).toBeUndefined();
      expect(parse({ type: "auth", capability: value })).toBeUndefined();
    }
  });
});

describe("the sizes (FR-007, AC-008, AC-031)", () => {
  it("accepts the limits and refuses one beyond each, a non-integer, a negative, zero, NaN and the absurd", () => {
    for (const [cols, rows] of [[2, 1], [500, 200], [80, 24]] as const) expect(parse({ type: "create", cols, rows }), `${String(cols)}x${String(rows)}`).toBeDefined();
    for (const [cols, rows] of [[1, 1], [501, 200], [2, 0], [500, 201], [0, 0], [-1, 5], [1.5, 5], [80, 24.5], [9999, 9999], [null, 5], [Number.MAX_SAFE_INTEGER, 5]] as const) {
      expect(parse({ type: "create", cols, rows }), `${String(cols)}x${String(rows)}`).toBeUndefined();
      expect(parse({ type: "resize", session: id, cols, rows })).toBeUndefined();
    }
    expect(parse('{"type":"create","cols":NaN,"rows":5}')).toBeUndefined();
  });
});

describe("the size of input (FR-005, AC-031)", () => {
  it("accepts text of up to 32 KiB after UTF-8 encoding, and refuses one byte more, and an empty string", () => {
    expect(parse({ type: "input", session: id, data: "a".repeat(32 * 1024) })).toBeDefined();
    expect(parse({ type: "input", session: id, data: "a".repeat(32 * 1024 + 1) })).toBeUndefined();
    // Multi-byte characters count by their encoded size: 10,923 three-byte characters are 32,769 bytes.
    expect(parse({ type: "input", session: id, data: "日".repeat(10_922) })).toBeDefined();
    expect(parse({ type: "input", session: id, data: "日".repeat(10_923) })).toBeUndefined();
    expect(parse({ type: "input", session: id, data: "" })).toBeUndefined();
  });

  it("accepts an acknowledgment of a positive count within a sane bound only", () => {
    expect(parse({ type: "ack", session: id, bytes: 1 })).toBeDefined();
    expect(parse({ type: "ack", session: id, bytes: 0 })).toBeUndefined();
    expect(parse({ type: "ack", session: id, bytes: -1 })).toBeUndefined();
    expect(parse({ type: "ack", session: id, bytes: 1.5 })).toBeUndefined();
    expect(parse({ type: "ack", session: id, bytes: limits.connectionUnackedBytes * 4 + 1 })).toBeUndefined();
  });
});

describe("the token bucket (the rate bounds, AC-031)", () => {
  it("allows the burst, then the rate: at the burst, one below and one above", () => {
    let now = 0;
    const bucket = new TokenBucket(5, 2, () => now);
    expect(Array.from({ length: 5 }, () => bucket.take())).toEqual([true, true, true, true, true]);
    expect(bucket.take()).toBe(false);
    now += 500;
    expect(bucket.take()).toBe(true);
    expect(bucket.take()).toBe(false);
    now += 10_000;
    expect(Array.from({ length: 6 }, () => bucket.take())).toEqual([true, true, true, true, true, false]);
  });

  it("is the planned bounds by default: input burst 256 then 128 a second; others burst 64 then 32 a second", () => {
    expect([limits.inputBurst, limits.inputPerSecond, limits.otherBurst, limits.otherPerSecond]).toEqual([256, 128, 64, 32]);
    let now = 0;
    const input = new TokenBucket(limits.inputBurst, limits.inputPerSecond, () => now);
    for (let i = 0; i < 256; i += 1) expect(input.take()).toBe(true);
    expect(input.take()).toBe(false);
    now += 1000;
    for (let i = 0; i < 128; i += 1) expect(input.take()).toBe(true);
    expect(input.take()).toBe(false);
  });
});
