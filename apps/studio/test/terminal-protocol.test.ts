import { describe, expect, it } from "vitest";
import { resolveLimits } from "../src/server/terminal/limits.js";
import * as server from "../src/server/terminal/protocol.js";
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
    expect(parse({ type: "label", session: id, name: "Release notes" })).toEqual({ type: "label", session: id, name: "Release notes" });
  });
});

// Minor Enhancement (editable terminal names): the one new message, and the names it refuses.
describe("the word that a finished terminal was seen (Story v3.1.1/003)", () => {
  it("is accepted with a terminal and the number of the finished", () => {
    expect(parse({ type: "activity-seen", session: id, id: 1 })).toEqual({ type: "activity-seen", session: id, id: 1 });
  });

  it("is refused with any other shape", () => {
    for (const message of [{ type: "activity-seen", session: id }, { type: "activity-seen", session: id, id: 0 }, { type: "activity-seen", session: id, id: 1.5 }, { type: "activity-seen", session: id, id: "1" }, { type: "activity-seen", session: id, id: 1, state: "finished" }, { type: "activity-seen", session: "no", id: 1 }]) expect(parse(message), JSON.stringify(message)).toBeUndefined();
  });
});

describe("a rename", () => {
  it("is accepted for a name of 1 to 60 characters, counted as characters and not as bytes or code units", () => {
    for (const name of ["a", "x".repeat(60), "é".repeat(60), "🚀".repeat(60), "Terminal 37", "a  b"]) expect(parse({ type: "label", session: id, name }), name).toEqual({ type: "label", session: id, name });
  });

  it.each(["", " ", "  padded", "padded  ", "x".repeat(61), "🚀".repeat(61), "line\nbreak", "tab\there", "nul\u0000", "bell\u0007", "esc\u001b[31m", "del\u007f", "c1\u0085", "sep\u2028", "para\u2029", "\ud800", "\udc00x", 7, null, { x: 1 }])("refuses the name %j", (name) => {
    expect(parse({ type: "label", session: id, name })).toBeUndefined();
  });

  it("refuses a missing or extra key and a session identifier that is not a session's", () => {
    expect(parse({ type: "label", session: id })).toBeUndefined();
    expect(parse({ type: "label", name: "x" })).toBeUndefined();
    expect(parse({ type: "label", session: id, name: "x", extra: 1 })).toBeUndefined();
    for (const session of ["", "a".repeat(31), "A".repeat(32), 7]) expect(parse({ type: "label", session, name: "x" }), String(session)).toBeUndefined();
  });
});

// Story v3/007: the rename of a conversation, shaped by the command dispatch's own module and holding the one name rule of a terminal's name.
describe("a rename of a conversation (Story v3/007, FR-006, FR-009)", () => {
  const message = { type: "session-name", request: id, agent: "claude-code", conversation: "b".repeat(32), name: "Release notes" };

  it("is accepted for a name of 1 to 60 characters, counted as characters, with exactly its five keys", () => {
    expect(parse(message)).toEqual(message);
    for (const name of ["a", "x".repeat(60), "é".repeat(60), "🚀".repeat(60), "a  b", "Version 3: 計画", "-x \"q\" ; $(id)"]) expect(parse({ ...message, name }), name).toEqual({ ...message, name });
  });

  it.each(["", " ", "  padded", "padded  ", "x".repeat(61), "🚀".repeat(61), "line\nbreak", "tab\there", "nul\u0000", "esc\u001b[31m", "del\u007f", "sep\u2028", "c1\u0085", "\ud800"])("refuses the name %j, with the terminal name's own rule", (name) => {
    expect(parse({ ...message, name })).toBeUndefined();
  });

  it("refuses a missing or extra key, a request or conversation that is not 128 random bits, an agent that is not an integration id and a name that is not text", () => {
    const missing = Object.fromEntries(Object.entries(message).filter(([key]) => key !== "name"));
    expect(parse(missing)).toBeUndefined();
    expect(parse({ ...message, extra: 1 })).toBeUndefined();
    expect(parse({ ...message, request: "z" })).toBeUndefined();
    expect(parse({ ...message, conversation: "B".repeat(32) })).toBeUndefined();
    expect(parse({ ...message, conversation: "b".repeat(31) })).toBeUndefined();
    for (const agent of ["", "Claude", "a/b", "a b", `a${"b".repeat(64)}`, 1, null]) expect(parse({ ...message, agent }), String(agent)).toBeUndefined();
    for (const name of [1, null, ["a"], { a: 1 }]) expect(parse({ ...message, name })).toBeUndefined();
  });

  it("is not one of the high-rate messages: it has the ordinary bucket", () => {
    expect(server.isInput(parse(message) as never)).toBe(false);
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

// The page and the server each hold the rule for a terminal's name (a shared module would be a new distributed file); they must never disagree.
describe("the rule for a terminal's name", () => {
  it("is the same on the page and on the server", async () => {
    const page = await import("../src/page/terminal/protocol.js");
    const samples = ["", " ", "a", "  padded  ", "x".repeat(60), "x".repeat(61), "🚀".repeat(60), "🚀".repeat(61), "é".repeat(60), "a\nb", "a\tb", "a\u0000", "a\u007f", "a\u0085", "a ", "a ", "\ud800", "x\udc00", "Terminal 37", "日本語の名前"];
    expect(page.NAME_MAX).toBe(server.NAME_MAX);
    for (const text of samples) expect(page.terminalNameOf(text), JSON.stringify(text)).toBe(server.terminalNameOf(text));
  });
});
