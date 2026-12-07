import { describe, expect, it } from "vitest";
import { canonicalJson } from "../src/update/plan-id.js";

describe("canonicalJson (the serialization the plan identifier hashes)", () => {
  it("sorts object keys at every depth and keeps array order", () => {
    expect(canonicalJson({ b: 1, a: { d: [3, 1, 2], c: null } })).toBe('{"a":{"c":null,"d":[3,1,2]},"b":1}');
  });

  it("is independent of the order keys were written in", () => {
    expect(canonicalJson({ x: 1, y: 2, z: { q: 1, p: 2 } })).toBe(canonicalJson({ z: { p: 2, q: 1 }, y: 2, x: 1 }));
  });

  it("omits undefined values and keeps null, empty strings and zero", () => {
    expect(canonicalJson({ a: undefined, b: null, c: "", d: 0, e: false })).toBe('{"b":null,"c":"","d":0,"e":false}');
  });

  it("escapes strings exactly as JSON does, so a value cannot forge a key", () => {
    expect(canonicalJson({ a: 'x","b":"y' })).toBe('{"a":"x\\",\\"b\\":\\"y"}');
    expect(canonicalJson({ a: "line\nbreak " })).toBe(JSON.stringify({ a: "line\nbreak " }));
  });

  it("distinguishes values that only differ in structure", () => {
    expect(canonicalJson([1, 2])).not.toBe(canonicalJson([[1], 2]));
    expect(canonicalJson({ a: [] })).not.toBe(canonicalJson({ a: {} }));
  });
});
