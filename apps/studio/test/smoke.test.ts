import { describe, expect, it } from "vitest";
import { packageName } from "../src/index.js";
import { packageName as coreName } from "@rdd-toolkit/core";

describe("@rdd-toolkit/studio", () => {
  it("builds and resolves workspace dependencies", () => {
    expect(packageName).toBe("@rdd-toolkit/studio");
    expect(coreName).toBe("@rdd-toolkit/core");
  });
});
