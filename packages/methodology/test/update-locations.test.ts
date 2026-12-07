import { describe, expect, it } from "vitest";
import { ACCEPTED_UPDATE_LOCATION_SETS, sha256Hex, updateLocationSetIdentity } from "../src/index.js";
import type { UpdateLocation } from "../src/index.js";

const A: UpdateLocation = { path: "a.md", kind: "governing" };
const B: UpdateLocation = { path: "b/c.md", kind: "template" };
const C: UpdateLocation = { path: "d.md", kind: "skill" };

describe("updateLocationSetIdentity", () => {
  it("is the SHA-256 of a fixed prefix and one `<path>\\0<kind>\\n` line per location in path order", () => {
    expect(updateLocationSetIdentity([A, B, C])).toBe(sha256Hex("rdd-update-locations-v1\na.md\0governing\nb/c.md\0template\nd.md\0skill\n"));
  });

  it("is a lowercase hexadecimal digest of 64 characters, and the empty set has one too", () => {
    expect(updateLocationSetIdentity([A])).toMatch(/^[0-9a-f]{64}$/);
    expect(updateLocationSetIdentity([])).toBe(sha256Hex("rdd-update-locations-v1\n"));
  });

  it("does not depend on the order of the input, and does not modify it", () => {
    const input = [C, A, B];
    expect(updateLocationSetIdentity(input)).toBe(updateLocationSetIdentity([A, B, C]));
    expect(input).toEqual([C, A, B]);
  });

  it("orders paths by code unit, not by locale", () => {
    const upper: UpdateLocation = { path: "Z.md", kind: "template" };
    const lower: UpdateLocation = { path: "a.md", kind: "template" };
    expect(updateLocationSetIdentity([lower, upper])).toBe(sha256Hex("rdd-update-locations-v1\nZ.md\0template\na.md\0template\n"));
  });

  it("changes with any added, removed, renamed or re-kinded location", () => {
    const base = updateLocationSetIdentity([A, B]);
    expect(updateLocationSetIdentity([A, B, C])).not.toBe(base);
    expect(updateLocationSetIdentity([A])).not.toBe(base);
    expect(updateLocationSetIdentity([A, { ...B, path: "b/e.md" }])).not.toBe(base);
    expect(updateLocationSetIdentity([A, { ...B, kind: "governing" }])).not.toBe(base);
  });

  it("does not see contents, sizes or a version: only path and kind are inputs", () => {
    const withExtras = [{ ...A, size: 1, sha256: "x".repeat(64) }, { ...B, size: 2, sha256: "y".repeat(64) }] as unknown as UpdateLocation[];
    expect(updateLocationSetIdentity(withExtras)).toBe(updateLocationSetIdentity([A, B]));
  });

  it("is distinct from every other identity of the package by its prefix", () => {
    expect(updateLocationSetIdentity([])).not.toBe(sha256Hex("rdd-methodology-identity-v1\n"));
    expect(updateLocationSetIdentity([])).not.toBe(sha256Hex("rdd-structure-rules-v1\n"));
  });

  it("refuses a location listed twice, whatever its kind, without naming it", () => {
    expect(() => updateLocationSetIdentity([A, { ...A, kind: "template" }])).toThrow(RangeError);
    expect(() => updateLocationSetIdentity([A, A])).toThrow(/more than once/);
  });
});

describe("ACCEPTED_UPDATE_LOCATION_SETS", () => {
  it("is a list of distinct, well-formed digests", () => {
    expect(ACCEPTED_UPDATE_LOCATION_SETS.length).toBeGreaterThan(0);
    for (const digest of ACCEPTED_UPDATE_LOCATION_SETS) expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(new Set(ACCEPTED_UPDATE_LOCATION_SETS).size).toBe(ACCEPTED_UPDATE_LOCATION_SETS.length);
  });
});
