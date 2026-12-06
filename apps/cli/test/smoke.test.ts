import { describe, expect, it } from "vitest";
import { packageName } from "../src/index.js";
import { packageName as coreName } from "@rdd-toolkit/core";
import { packageName as agentsName } from "@rdd-toolkit/agents";

describe("@rdd-toolkit/cli", () => {
  it("builds and resolves workspace dependencies", () => {
    expect(packageName).toBe("@rdd-toolkit/cli");
    expect(coreName).toBe("@rdd-toolkit/core");
    expect(agentsName).toBe("@rdd-toolkit/agents");
  });
});
