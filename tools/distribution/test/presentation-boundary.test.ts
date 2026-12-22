import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { inventoryEntries } from "../src/contract.js";
import { checkoutDir } from "./support/checkout.js";
import { contract } from "./support/fixture.js";

/**
 * GT-X1 (Story v3/004, FR-004, AC-004; the constitution's *Presentation deliverables* invariant): the public
 * Documentation, the presentation releases and their tooling are Toolkit deliverables outside the product package.
 * No inventory path, `governedBy.source`, component source or descriptor `files` entry names them, and the
 * descriptor's `files` list is unchanged.
 */

const NAMES = /public-documentation|presentation-releases|tools\/presentation|presentation-release-staging/;

describe("the product package excludes the presentation deliverables (GT-X1)", () => {
  it("no inventory path or governing source names them", () => {
    const entries = inventoryEntries(contract.inventory);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.path).not.toMatch(NAMES);
      const source = (entry as { governedBy?: { source?: string } }).governedBy?.source;
      if (source !== undefined) expect(source).not.toMatch(NAMES);
    }
  });

  it("no component source names them, and the descriptor's files list is as declared", () => {
    for (const source of Object.values(contract.descriptor.components)) expect(source).not.toMatch(NAMES);
    expect(contract.descriptor.package.files).toEqual(["LICENSE", "PLATFORMS.md", "README.md", "THIRD-PARTY-NOTICES.md", "bin", "dist", "docs", "lib"]);
  });

  it("no reviewed contract file mentions them", () => {
    const directory = path.join(checkoutDir, "tools", "distribution", "contract");
    const files = readdirSync(directory);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(readFileSync(path.join(directory, file), "utf8"), file).not.toMatch(NAMES);
  });
});
