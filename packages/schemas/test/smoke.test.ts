import { describe, expect, it } from "vitest";
import { packageName } from "../src/index.js";

describe("@rdd-toolkit/schemas", () => {
  it("builds and resolves workspace dependencies", () => {
    expect(packageName).toBe("@rdd-toolkit/schemas");
  });
});
