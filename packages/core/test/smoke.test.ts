import { describe, expect, it } from "vitest";
import { packageName } from "../src/index.js";
import { packageName as schemasName } from "@rdd-toolkit/schemas";
import { packageName as methodologyName } from "@rdd-toolkit/methodology";

describe("@rdd-toolkit/core", () => {
  it("builds and resolves workspace dependencies", () => {
    expect(packageName).toBe("@rdd-toolkit/core");
    expect(schemasName).toBe("@rdd-toolkit/schemas");
    expect(methodologyName).toBe("@rdd-toolkit/methodology");
  });
});
