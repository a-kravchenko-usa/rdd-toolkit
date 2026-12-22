import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { coversPath, readExtraReads } from "../../tests/reporter/src/workspaces.js";
import { workspace } from "./support/load.js";

// GT-D4 and GT-D8 (Story v3/004, plan §6.2, §6.5, correction 3). The affected-selection check of slice 6.3 is in declarations-git.test.ts.

interface Declarations {
  basis: string;
  pages: Record<string, { sources: { path: string; sha256: string }[]; verified?: { record: string; revision: string }; reason?: string }>;
}
const repository = path.resolve(workspace, "..");
const declarations = JSON.parse(readFileSync(path.join(workspace, "sources.json"), "utf8")) as Declarations;
const pages = (JSON.parse(readFileSync(path.join(workspace, "documentation.json"), "utf8")) as { files: { page: string }[] }).files.map((file) => file.page);
const declared = [...new Set(Object.values(declarations.pages).flatMap((entry) => entry.sources.map((source) => source.path)))].sort();
const extraReads = readExtraReads(repository, "public-documentation");

describe("source declarations (GT-D4)", () => {
  it("every page has a declaration, or an empty one with a reason, and nothing else is declared", () => {
    expect(Object.keys(declarations.pages).sort()).toEqual([...pages].sort());
    for (const [page, entry] of Object.entries(declarations.pages)) {
      expect(entry.sources.length > 0 || Boolean(entry.reason?.trim()), page).toBe(true);
      if (entry.sources.length > 0) expect(entry.verified?.record, page).toMatch(/^[^#\s]+#[a-z0-9-]+$/);
    }
  });

  it("every declared path exists, and every digest is 64 hexadecimal characters", () => {
    expect(declared.length).toBeGreaterThan(0);
    for (const file of declared) expect(existsSync(path.join(repository, file)), file).toBe(true);
    for (const entry of Object.values(declarations.pages)) for (const source of entry.sources) expect(source.sha256, source.path).toMatch(/^[0-9a-f]{64}$/);
  });
});

/** The declared sources no extra read covers. */
const uncovered = (paths: readonly string[], reads: readonly string[]) => paths.filter((file) => !reads.some((read) => coversPath(read, file)));

describe("coverage of declared sources by affected selection (GT-D8)", () => {
  it("every declared source is covered by this workspace's rddTest.extraReads, as are the committed releases", () => {
    expect(uncovered(declared, extraReads)).toEqual([]);
    expect(extraReads).toContain("presentation-releases/");
  });

  it("reports an uncovered declaration", () => {
    expect(uncovered([...declared, "apps/cli/bin/rdd.js"], extraReads)).toEqual(["apps/cli/bin/rdd.js"]);
  });
});
