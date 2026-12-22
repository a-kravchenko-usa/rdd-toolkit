import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { inventoryEntries } from "../src/contract.js";
import { checkoutDir } from "./support/checkout.js";
import { contract } from "./support/fixture.js";

/**
 * Story 009, plan sections 6 and 7.4 (AC-004, AC-068; decisions K-3 and PD-2): the migration protocol and the
 * preparation procedure are methodology and documentation. No Toolkit source (CLI, Core, Schemas, Agents,
 * methodology package) names the procedure, the preparation area, the record or Story 000's files, the command
 * registry is the unchanged six, and the package contains nothing from `tools/`.
 */

const NAMES = /preparing-an-existing-project|rdd-preparation|RECORD\.md|000-migration|\.000-migration\.lock|withdrawals\.md|assessment\.md|charter\.md/;

function sources(directory: string): string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx|js|mjs)$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

describe("no Toolkit source knows the migration protocol or the preparation procedure", () => {
  const roots = ["apps/cli/src", "packages/core/src", "packages/schemas/src", "packages/agents/src", "packages/methodology/src"];

  // Story v2/006 (Product Owner decision D-4, 2026-12-10; FR-016, plan §1.3): the one exception. The record contract data names the
  // Story 000 folder so that the reader can select the Story 000 reading. Exactly this literal, in exactly this file, is allowed; the
  // file is still checked against every pattern with that one assignment removed, and no other file or root is excepted.
  const CONTRACT_DATA = path.join("packages", "methodology", "src", "records", "contracts.ts");
  const STORY_000_LITERAL = 'migrationStory: "000-migration"';

  it.each(roots)("%s names none of the procedure, the preparation area or Story 000's files", (root) => {
    const files = sources(path.join(checkoutDir, root));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const relative = path.relative(checkoutDir, file);
      let text = readFileSync(file, "utf8");
      if (relative === CONTRACT_DATA) {
        // One literal per contract set, no more: each set names exactly one methodology version (2.4.0 added a set; the data holds one set per version it serves).
        const sets = text.split("methodologyVersion:").length - 1;
        expect(sets, `${relative} holds at least one contract set`).toBeGreaterThan(0);
        expect(text.split(STORY_000_LITERAL).length - 1, `${relative} holds the one allowed literal exactly once in each of its ${sets} contract sets`).toBe(sets);
        text = text.replaceAll(STORY_000_LITERAL, 'migrationStory: ""');
      }
      expect(text, relative).not.toMatch(NAMES);
    }
  });

  it("allows the Story 000 folder literal in no file other than the record contract data (Story v2/006, D-4)", () => {
    for (const root of roots) {
      for (const file of sources(path.join(checkoutDir, root))) {
        const relative = path.relative(checkoutDir, file);
        if (relative !== CONTRACT_DATA) expect(readFileSync(file, "utf8"), relative).not.toMatch(/000-migration/);
      }
    }
  });

  it("the command registry is exactly the six commands, adopt, agent, agents, init, update and validate", () => {
    const registry = readFileSync(path.join(checkoutDir, "apps", "cli", "src", "commands", "index.ts"), "utf8");
    const names = [...registry.matchAll(/\bcreate(Adopt|Agent|Agents|Init|Update|Validate)Command\(\)/g)].map((match) => match[1]);
    expect(names.map((name) => (name ?? "").toLowerCase())).toEqual(["adopt", "agent", "agents", "init", "update", "validate"]);
    expect(registry).not.toMatch(/migrat|prepar/i);
  });

  it("the package inventory contains no path from tools, tests or knowledge, and the documentation component holds only the procedure", () => {
    const paths = inventoryEntries(contract.inventory).map((entry) => entry.path);
    expect(paths.filter((candidate) => /^(tools|tests|knowledge|apps|packages)\//.test(candidate))).toEqual([]);
    expect(paths.filter((candidate) => candidate.startsWith("docs/"))).toEqual(["docs/preparing-an-existing-project.md"]);
    expect(contract.descriptor.package.files).toEqual(["LICENSE", "PLATFORMS.md", "README.md", "THIRD-PARTY-NOTICES.md", "bin", "dist", "docs", "lib"]);
  });
});
