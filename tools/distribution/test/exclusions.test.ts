import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REQUIRED_EXCLUSION_CATEGORIES, inventoryEntries, parseExclusions } from "../src/contract.js";
import { checkExclusions } from "../src/exclusions.js";
import { archiveOf, codesOf, contract, replaceSpec, validSpecs, verifyArchive } from "./support/fixture.js";

// The sample paths live in a data file so that this test names no development-copy file (guard F-7).
const samples = JSON.parse(readFileSync(path.join(import.meta.dirname, "samples", "exclusion-paths.json"), "utf8")) as Record<string, string[]>;

describe("exclusion categories (FR-009, AC-009)", () => {
  it("covers exactly the categories FR-009 lists", () => {
    expect(contract.exclusions.map((category) => category.id).sort()).toEqual([...REQUIRED_EXCLUSION_CATEGORIES].sort());
  });

  it.each(REQUIRED_EXCLUSION_CATEGORIES.map((id) => [id] as const))("%s: every sample path is found and named by its category", (id) => {
    const paths = samples[id];
    expect(paths?.length, `samples for ${id}`).toBeGreaterThanOrEqual(2);
    for (const sample of paths ?? []) {
      const codes = checkExclusions([sample], contract.exclusions).map((finding) => finding.code);
      expect(codes, sample).toContain(`excluded-${id}`);
    }
  });

  it("lets every declared inventory path and the allowed samples through", () => {
    expect(checkExclusions(inventoryEntries(contract.inventory).map((entry) => entry.path), contract.exclusions)).toEqual([]);
    expect(checkExclusions(samples["allowed"] ?? [], contract.exclusions)).toEqual([]);
  });

  // Story v3/002, task 6.1: the two agent folders that Codex uses are excluded as the Claude Code folder is, by whole segment.
  it("excludes the folders named .agents and .codex by segment, and nothing that is merely named like them", () => {
    const rules = contract.exclusions.find((category) => category.id === "repository-methodology-files")?.rules ?? [];
    for (const value of [".claude", ".agents", ".codex"]) expect(rules).toContainEqual({ kind: "segment", value });
    for (const kept of ["lib/agents/dist/codex.js", "lib/agents/dist/index.js", "lib/agents/dist/registry.js", "dist/codex/x.js", "dist/agents/x.js", "dist/.agents-note.js", "dist/.codex-note.js"]) {
      expect(checkExclusions([kept], contract.exclusions), kept).toEqual([]);
    }
  });

  it("excludes no distributed methodology resource and no file of the agents component, Codex's adapter included", () => {
    const paths = inventoryEntries(contract.inventory).map((entry) => entry.path);
    const resources = paths.filter((candidate) => candidate.startsWith("lib/methodology/"));
    const agents = contract.inventory.components.find((component) => component.name === "agents")?.entries.map((entry) => entry.path) ?? [];
    expect(resources.length).toBeGreaterThan(20);
    expect(agents).toContain("lib/agents/dist/codex.js");
    expect(checkExclusions([...resources, ...agents], contract.exclusions)).toEqual([]);
  });

  it("targets the prohibited components and development-only content precisely: no rule rejects a file for its name prefix or for a generic folder name", () => {
    // The approved inventory is the primary allow-list (FR-007); these paths are not excluded by category.
    for (const path of ["dist/studio.js", "dist/sandbox.js", "dist/scripts/run.js", "dist/tools/x.js", "dist/reporter/x.js"]) {
      expect(checkExclusions([path], contract.exclusions), path).toEqual([]);
    }
    const kinds = contract.exclusions.flatMap((category) => category.rules.map((rule) => `${category.id}:${rule.kind}:${rule.value}`));
    expect(kinds).not.toContain("sandbox:basename-prefix:sandbox");
    expect(kinds).not.toContain("studio:basename-prefix:studio");
    for (const value of ["reporter", "tools", "scripts"]) expect(kinds.filter((kind) => kind.endsWith(`:segment:${value}`)), value).toEqual([]);
  });

  it("still rejects such a file because the inventory, the primary allow-list, does not declare it", () => {
    for (const extra of ["package/dist/studio.js", "package/dist/sandbox.js", "package/dist/tools/x.js"]) {
      const report = verifyArchive(archiveOf([...validSpecs(), { path: extra, content: "x" }]));
      expect(report.ok, extra).toBe(false);
      expect(codesOf(report, "inventory"), extra).toContain("unexpected");
      expect(report.notRun, extra).toContain("exclusions-and-policy");
    }
  });

  it("matches without regard to letter case", () => {
    expect(checkExclusions(["Dist/NODE_MODULES/x.js"], contract.exclusions).map((finding) => finding.code)).toEqual(["excluded-node-modules"]);
  });

  it("is checked on a whole archive, even for a file the inventory declares: the category names it", () => {
    const declaresLeak = {
      ...contract,
      inventory: {
        components: contract.inventory.components.map((component) =>
          component.name === "cli" ? { ...component, entries: [...component.entries, { path: "dist/.env", type: "file" as const, executable: false }] } : component,
        ),
      },
    };
    const report = verifyArchive(archiveOf([...validSpecs(), { path: "package/dist/.env", content: "SECRET=1\n" }]), { contract: declaresLeak });
    expect(report.ok).toBe(false);
    expect(codesOf(report, "exclusions-and-policy")).toEqual(["excluded-environment-and-credential-files"]);
    expect(report.notRun).toContain("scan");
  });

  it("is not reached when the inventory already rejects the archive", () => {
    const leaked = replaceSpec(validSpecs(), "dist/help.js", { path: "package/dist/.env" });
    const report = verifyArchive(archiveOf(leaked));
    expect(codesOf(report, "inventory")).toEqual(expect.arrayContaining(["unexpected", "missing"]));
    expect(report.notRun).toContain("exclusions-and-policy");
  });

  it("rejects a contract file that lacks a category, repeats one or adds an unlisted one", () => {
    const text = readFileSync(path.join(import.meta.dirname, "..", "contract", "exclusions.json"), "utf8");
    const parsed = JSON.parse(text) as { categories: { id: string }[] };
    expect(() => parseExclusions(JSON.stringify({ ...parsed, categories: parsed.categories.slice(1) }))).toThrow(/missing/);
    expect(() => parseExclusions(JSON.stringify({ ...parsed, categories: [...parsed.categories, parsed.categories[0]] }))).toThrow(/twice/);
    expect(() => parseExclusions(JSON.stringify({ ...parsed, categories: [...parsed.categories, { id: "extra", description: "x", rules: [{ kind: "segment", value: "x" }] }] }))).toThrow(/not one FR-009 lists/);
  });
});
