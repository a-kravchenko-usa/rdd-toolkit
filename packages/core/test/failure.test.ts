import { describe, expect, it } from "vitest";
import { RddFailure, isRddFailure } from "../src/index.js";

describe("RddFailure", () => {
  it("carries its category and message and is an Error", () => {
    const usage = new RddFailure("usage", "bad input");
    expect(usage).toBeInstanceOf(Error);
    expect(usage.category).toBe("usage");
    expect(usage.message).toBe("bad input");
    expect(usage.name).toBe("RddFailure");
    expect(new RddFailure("operational", "x").category).toBe("operational");
  });

  it("isRddFailure accepts failures and rejects everything else", () => {
    expect(isRddFailure(new RddFailure("usage", "x"))).toBe(true);
    for (const other of [new Error("x"), new TypeError("x"), "x", 1, null, undefined, { category: "usage" }]) {
      expect(isRddFailure(other)).toBe(false);
    }
  });
});
