import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseExclusions } from "../src/exclusions.js";
import { LINUX_SCOPE } from "../src/linux-scope.js";
import { imageFor } from "../src/linux.js";
import { findVariant, VARIANTS, variantTestId } from "../src/variants.js";
import { coversPath, discoverWorkspaces, parseTurboLs } from "../src/workspaces.js";

// The reporter's tests that need no temporary Git repository. The others create one and are complex infrastructure tests (tests/complex-tests.json).

describe("workspace discovery", () => {
  it("parses turbo ls output", () => {
    const json = JSON.stringify({ packages: { items: [{ name: "x", path: "apps/cli" }, { name: "y", path: "packages/core" }] } });
    expect(parseTurboLs(json)).toEqual(["apps/cli", "packages/core"]);
  });
});

describe("affected selection by declared extra reads (UT-T1)", () => {
  it("matches an exact path, a path under it, and a directory prefix, and nothing else", () => {
    expect(coversPath("apps/cli/src/main.ts", "apps/cli/src/main.ts")).toBe(true);
    expect(coversPath("apps/cli/src", "apps/cli/src/main.ts")).toBe(true);
    expect(coversPath("apps/cli/src/main.ts", "apps/cli/src/main.tsx")).toBe(false);
    expect(coversPath("releases/", "releases/a/b")).toBe(true);
    expect(coversPath("releases/", "releasesX/a")).toBe(false);
  });
});

describe("the Linux variants (plan §5)", () => {
  it("names the variants of the plan and the Ubuntu one, each with its tier, and only the two CI variants have no local container", () => {
    expect(VARIANTS.map((v) => v.name)).toEqual(["linux-arm64", "linux-arm64-node20", "linux-arm64-node24", "linux-x64-emulated", "linux-ubuntu-arm64", "linux-x64", "linux-arm64-ci"]);
    expect(VARIANTS.filter((v) => v.platform === undefined).map((v) => v.name)).toEqual(["linux-x64", "linux-arm64-ci"]);
    expect(findVariant("linux-x64-emulated")).toMatchObject({ tier: "V2", architecture: "x64", platform: "linux/amd64" });
    expect(findVariant("linux-x64")).toMatchObject({ tier: "V3" });
    expect(() => findVariant("linux-arm32")).toThrow(/Unknown variant/);
    expect(variantTestId("linux-arm64", "packages/a::a.test.js::alpha works")).toBe("[linux-arm64] packages/a::a.test.js::alpha works");
    expect(imageFor(findVariant("linux-arm64-node20"))).toBe("node:20.19.0-bookworm");
    // Ubuntu runs in the image of the installed-package verification, as its own user (AC-013).
    expect(imageFor(findVariant("linux-ubuntu-arm64"))).toBe("rdd-linux-ubuntu-24.04-arm64-node22.12.0");
    expect(findVariant("linux-ubuntu-arm64")).toMatchObject({ user: "rdd", tier: "V1", architecture: "arm64" });
    // The default scope names workspaces that exist in this repository.
    expect(LINUX_SCOPE.filter((dir) => !discoverWorkspaces(path.resolve(import.meta.dirname, "..", "..", "..")).some((workspace) => workspace.dir === dir))).toEqual([]);
  });
});

describe("the exclusion list, checked in both directions (plan §5)", () => {
  const id = "packages/a::a.test.js::needs a macOS tool";

  it("refuses a list that is malformed or names a test twice, or gives no reason", () => {
    expect(() => parseExclusions("{}")).toThrow(/format 1/);
    expect(() => parseExclusions(JSON.stringify({ format: 1, exclusions: [{ testId: id, reason: "" }] }))).toThrow(/reason/);
    expect(() => parseExclusions(JSON.stringify({ format: 1, exclusions: [{ testId: id, reason: "a" }, { testId: id, reason: "b" }] }))).toThrow(/Duplicate/);
  });
});
