import { describe, expect, it } from "vitest";
import { compareMethodologyVersions } from "../src/update/version.js";

describe("compareMethodologyVersions (numeric precedence of strict MAJOR.MINOR.PATCH)", () => {
  it.each([
    ["1.0.0", "1.0.0", 0],
    ["1.0.0", "2.0.0", -1],
    ["2.0.0", "1.0.0", 1],
    ["2.9.0", "2.10.0", -1],
    ["2.10.0", "2.9.0", 1],
    ["2.0.9", "2.0.10", -1],
    ["10.0.0", "9.99.99", 1],
    ["0.9.0", "0.10.0", -1],
    ["1.2.3", "1.2.3", 0],
    ["1.2.3", "1.3.0", -1],
    ["1.10.0", "1.2.0", 1],
  ])("orders %s against %s as %i", (a, b, expected) => {
    expect(Math.sign(compareMethodologyVersions(a, b))).toBe(expected);
  });

  it("is antisymmetric", () => {
    const versions = ["0.0.1", "0.1.0", "1.0.0", "1.9.9", "1.10.0", "2.0.0", "10.0.0"];
    for (const a of versions) for (const b of versions) expect(Math.sign(compareMethodologyVersions(a, b)) + Math.sign(compareMethodologyVersions(b, a))).toBe(0);
  });

  it("compares numbers, not text, and has no overflow for very large parts", () => {
    expect(compareMethodologyVersions("1.0.0", "1.0.0")).toBe(0);
    expect(Math.sign(compareMethodologyVersions("9007199254740993.0.0", "9007199254740992.0.0"))).toBe(1);
    expect(Math.sign(compareMethodologyVersions("1.0.0", "1.0.1"))).toBe(-1);
  });
});
