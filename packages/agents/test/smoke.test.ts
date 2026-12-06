import { describe, expect, it } from "vitest";
import { packageName } from "../src/index.js";
import { packageName as coreName } from "@rdd-toolkit/core";

describe("@rdd-toolkit/agents", () => {
  it("builds and resolves workspace dependencies", () => {
    expect(packageName).toBe("@rdd-toolkit/agents");
    expect(coreName).toBe("@rdd-toolkit/core");
  });
});
