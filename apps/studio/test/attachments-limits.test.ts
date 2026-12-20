import { describe, expect, it } from "vitest";
import { DEFAULT_LIMITS, PASTEABLE_PATH, limitsOf } from "../src/server/attachments/limits.js";

// Story v2.1/011, slice 2 (FR-005, D-3): the approved bounds, and a test seam that can only lower them.
describe("the limits of image attachments", () => {
  it("are the approved numbers", () => {
    const MIB = 1024 * 1024;
    expect(limitsOf()).toEqual({ imageBytes: 10 * MIB, imagesPerTerminal: 20, bytesPerTerminal: 100 * MIB, bytesPerInstance: 200 * MIB, chunkBytes: 256 * 1024, inFlightPerInstance: 4, framesBurst: 1024, framesPerSecond: 2048 });
    expect(DEFAULT_LIMITS.inFlightPerInstance * DEFAULT_LIMITS.imageBytes).toBe(40 * MIB);
  });

  it("can be lowered by tuning and never raised or set to a nonsense value", () => {
    expect(limitsOf({ imageBytes: 1024, imagesPerTerminal: 2 })).toMatchObject({ imageBytes: 1024, imagesPerTerminal: 2, bytesPerTerminal: DEFAULT_LIMITS.bytesPerTerminal });
    for (const value of [DEFAULT_LIMITS.imageBytes + 1, 0, -1, 1.5, Number.NaN]) expect(limitsOf({ imageBytes: value }).imageBytes, String(value)).toBe(DEFAULT_LIMITS.imageBytes);
  });

  it("allow a path of plain characters only to be pasted", () => {
    expect(PASTEABLE_PATH.test("/var/folders/ab/c_d-1/T/rdd-studio-attachments-501/i-0123456789abcdef/aa/bb.png")).toBe(true);
    for (const path of ["relative/a.png", "/tmp/a b.png", "/tmp/a'b.png", '/tmp/a"b.png', "/tmp/a\\b.png", "/tmp/a\nb.png", "/tmp/é.png", "", "/tmp/a$b.png"]) expect(PASTEABLE_PATH.test(path), path).toBe(false);
  });
});
