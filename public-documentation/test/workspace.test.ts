import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as Record<string, unknown>;

describe("public-documentation workspace (Story v3/004)", () => {
  it("is private, ships no files from source and exports only its built entry", () => {
    expect(pkg["private"]).toBe(true);
    expect(pkg["files"]).toEqual([]);
    expect(pkg["exports"]).toEqual({ ".": "./dist/index.js" });
    expect(pkg["bin"]).toBeUndefined();
  });

  it("declares the committed releases as an extra read for affected selection", () => {
    expect((pkg["rddTest"] as { extraReads: string[] }).extraReads).toContain("presentation-releases/");
  });
});
