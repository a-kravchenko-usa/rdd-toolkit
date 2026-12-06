import { describe, expect, it } from "vitest";
import { LedgerFormatError, compareVersions, parseLedger, serializeLedger, withEntry } from "../src/ledger.js";

const A = "a".repeat(64);
const B = "b".repeat(64);
const C = "c".repeat(64);

function rejected(value: unknown): string {
  try {
    parseLedger(typeof value === "string" ? value : JSON.stringify(value));
  } catch (error) {
    expect(error).toBeInstanceOf(LedgerFormatError);
    return (error as Error).message;
  }
  throw new Error("expected the ledger to be rejected");
}

describe("compareVersions", () => {
  it("orders by numeric precedence, not by text", () => {
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
    expect(compareVersions("1.2.9", "1.2.10")).toBe(-1);
    expect(compareVersions("1.2.10", "1.2.9")).toBe(1);
    expect(compareVersions("9.0.0", "10.0.0")).toBe(-1);
    expect(compareVersions("1.10.0", "1.9.9")).toBe(1);
    expect(compareVersions("0.0.1", "0.1.0")).toBe(-1);
    expect(compareVersions("99999999999999999999.0.0", "1.0.0")).toBe(1);
  });
});

describe("parseLedger and serializeLedger", () => {
  const ledger = { versions: [{ version: "1.0.0", identity: A }, { version: "1.2.0", identity: B }] };

  it("round-trips and serializes deterministically with a final LF", () => {
    const text = serializeLedger(ledger);
    expect(text).toBe(
      `{\n  "versions": [\n    {\n      "version": "1.0.0",\n      "identity": "${A}"\n    },\n    {\n      "version": "1.2.0",\n      "identity": "${B}"\n    }\n  ]\n}\n`,
    );
    expect(parseLedger(text)).toEqual(ledger);
    expect(serializeLedger(parseLedger(text))).toBe(text);
  });

  it("accepts a ledger without entries", () => {
    expect(parseLedger(serializeLedger({ versions: [] }))).toEqual({ versions: [] });
  });

  it.each([
    ["empty text", ""],
    ["invalid JSON", "{"],
    ["null", "null"],
    ["an array", "[]"],
  ])("rejects %s", (_name, text) => {
    expect(() => parseLedger(text)).toThrow(LedgerFormatError);
  });

  it("rejects missing and unknown fields, naming them", () => {
    expect(rejected({})).toContain("versions");
    expect(rejected({ versions: [], extra: 1 })).toContain("extra");
    expect(rejected({ versions: {} })).toContain("versions");
    expect(rejected({ versions: [{ version: "1.0.0" }] })).toContain("identity");
    expect(rejected({ versions: [{ identity: A }] })).toContain("version");
    expect(rejected({ versions: [{ version: "1.0.0", identity: A, note: "x" }] })).toContain("note");
    expect(rejected({ versions: ["1.0.0"] })).toContain("versions[0]");
  });

  it.each(["1", "1.0", "v1.0.0", "1.0.0-rc.1", "01.0.0", ""])("rejects the malformed version %j", (version) => {
    expect(rejected({ versions: [{ version, identity: A }] })).toContain("malformed version");
  });

  it.each(["", "abc", "A".repeat(64), "g".repeat(64), "a".repeat(63), "a".repeat(65)])("rejects the malformed digest %j, naming the version", (identity) => {
    expect(rejected({ versions: [{ version: "1.0.0", identity }] })).toMatch(/version "1\.0\.0" has a malformed identity digest/);
  });

  it("rejects duplicates and unsorted versions, naming them", () => {
    expect(rejected({ versions: [{ version: "1.0.0", identity: A }, { version: "1.0.0", identity: B }] })).toMatch(/"1\.0\.0" is listed twice/);
    expect(rejected({ versions: [{ version: "1.10.0", identity: A }, { version: "1.9.0", identity: B }] })).toMatch(/not sorted/);
  });

  it("refuses to serialize an invalid ledger", () => {
    expect(() => serializeLedger({ versions: [{ version: "2.0.0", identity: A }, { version: "1.0.0", identity: B }] })).toThrow(LedgerFormatError);
  });
});

describe("withEntry", () => {
  it("inserts in precedence order, also below the lowest and between entries", () => {
    const base = { versions: [{ version: "1.0.0", identity: A }, { version: "2.0.0", identity: B }] };
    expect(withEntry(base, { version: "1.5.0", identity: C }).versions.map((e) => e.version)).toEqual(["1.0.0", "1.5.0", "2.0.0"]);
    expect(withEntry(base, { version: "0.9.0", identity: C }).versions.map((e) => e.version)).toEqual(["0.9.0", "1.0.0", "2.0.0"]);
    expect(withEntry(base, { version: "10.0.0", identity: C }).versions.map((e) => e.version)).toEqual(["1.0.0", "2.0.0", "10.0.0"]);
  });

  it("does not modify its input and refuses a recorded version", () => {
    const base = { versions: [{ version: "1.0.0", identity: A }] };
    withEntry(base, { version: "1.1.0", identity: B });
    expect(base.versions.length).toBe(1);
    expect(() => withEntry(base, { version: "1.0.0", identity: B })).toThrow(RangeError);
  });
});
