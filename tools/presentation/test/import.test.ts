import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildModel, modelOf } from "@rdd-toolkit/public-documentation";
import { compareModels, documentationOf, loadHierarchy, negativeControl, runImport, sha256, targetOf } from "../src/import.js";

// UT-R6 (Story v3/004, plan §6.3): the import's conversion on a fixture `hierarchy.ts`.

const HIERARCHY_SOURCE = `import type { Hierarchy, PageEntry } from "./model.ts";

const page = (slug: string, title: string, description: string, status?: string): PageEntry => ({
  kind: "page", slug, title, description, written: false, ...(status ? { status } : {}),
});

export const hierarchy: Hierarchy = {
  siteName: "Fixture Site",
  home: {
    title: "Documentation",
    description: "The fixture home.",
    methodologyVersion: "9.9.9",
    readers: [{ who: "Reader", what: "Starts here.", href: "/docs/basics/" }],
  },
  groups: [
    {
      kind: "section", slug: "basics", label: "Basics", description: "The basics.",
      overview: { title: "Overview", written: true },
      children: [
        { ...page("first", "First", "The first page."), written: true },
        { kind: "section", slug: "deeper", label: "Deeper", description: "Deeper things.", children: [page("one", "One", "Deeper one.", "Planned")] },
      ],
    },
    { kind: "section", slug: "extras", label: "Extras", description: "Extras.", children: [page("appendix", "Appendix", "The appendix.")] },
  ],
};
`;

const temporary: string[] = [];
afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});
function tempDir(prefix: string): string {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporary.push(directory);
  return directory;
}

describe("the import's navigation conversion (UT-R6)", () => {
  it("transpiles hierarchy.ts and reads its data, dropping the type-only import", async () => {
    const hierarchy = await loadHierarchy(HIERARCHY_SOURCE);
    expect(hierarchy.siteName).toBe("Fixture Site");
    expect(hierarchy.groups.map((group) => group.slug)).toEqual(["basics", "extras"]);
    expect(hierarchy.groups[0]!.children[1]).toMatchObject({ kind: "section", label: "Deeper" });
  });

  it("refuses a hierarchy.ts that imports a value", async () => {
    await expect(loadHierarchy(`import { x } from "./other.ts";\nexport const hierarchy = x;\n`)).rejects.toThrow(/imports a value/);
  });

  it("restates the data mechanically, and both derive equal models", async () => {
    const hierarchy = await loadHierarchy(HIERARCHY_SOURCE);
    const documentation = documentationOf(hierarchy);
    expect(documentation).toEqual({
      formatVersion: 1,
      methodologyVersion: "9.9.9",
      navigation: {
        siteName: "Fixture Site",
        home: { title: "Documentation", description: "The fixture home.", readers: [{ who: "Reader", what: "Starts here.", href: "/docs/basics/" }] },
        groups: [
          {
            kind: "section", slug: "basics", title: "Basics", description: "The basics.", overview: { title: "Overview", written: true },
            children: [
              { kind: "page", slug: "first", title: "First", description: "The first page.", written: true },
              { kind: "section", slug: "deeper", title: "Deeper", description: "Deeper things.", children: [{ kind: "page", slug: "one", title: "One", description: "Deeper one.", written: false, status: "Planned" }] },
            ],
          },
          { kind: "section", slug: "extras", title: "Extras", description: "Extras.", children: [{ kind: "page", slug: "appendix", title: "Appendix", description: "The appendix.", written: false }] },
        ],
      },
      files: [
        { path: "content/basics/index.md", page: "basics" },
        { path: "content/basics/first.md", page: "basics/first" },
        { path: "content/basics/deeper/one.md", page: "basics/deeper/one" },
        { path: "content/extras/appendix.md", page: "extras/appendix" },
      ],
    });
    expect(compareModels(buildModel(hierarchy), modelOf(documentation))).toEqual([]);
    expect(modelOf(documentation)).toEqual(buildModel(hierarchy));
  });

  it("the negative control reports exactly the altered field", async () => {
    const documentation = documentationOf(await loadHierarchy(HIERARCHY_SOURCE));
    const control = negativeControl(documentation);
    expect(control.altered).toBe("/docs/basics/ description");
    expect(control.differences).toEqual(['/docs/basics/ description: "The basics." → "The basics. (altered)"']);
  });

  it("reports a changed written state at its URL", async () => {
    const hierarchy = await loadHierarchy(HIERARCHY_SOURCE);
    const documentation = documentationOf(hierarchy);
    const altered = structuredClone(documentation);
    (altered.navigation.groups[1]!.children[0] as { written: boolean }).written = true;
    const differences = compareModels(buildModel(hierarchy), modelOf(altered));
    expect(differences).toContain("/docs/extras/appendix/ written: false → true");
    expect(differences.every((line) => line.startsWith("/docs/extras/"))).toBe(true);
  });

  it("maps handed-over paths into the workspace", () => {
    expect(targetOf("apps/landing/content/docs/a/b.md")).toBe("content/a/b.md");
    expect(targetOf("apps/landing/public/media/docs/x.svg")).toBe("media/x.svg");
    expect(targetOf("apps/landing/content/README.md")).toBe("README.md");
    expect(targetOf("apps/landing/docs/hierarchy.ts")).toBeNull();
    expect(() => targetOf("apps/landing/other.ts")).toThrow(/no place/);
  });
});

describe("the import command on a fixture evidence directory", () => {
  const pages: Record<string, string> = {
    "apps/landing/content/docs/basics/index.md": "## Hi {#hi}\n",
    "apps/landing/content/docs/basics/first.md": "## First {#first}\n",
    "apps/landing/content/docs/basics/deeper/one.md": "> [!NOTE]\n> Soon.\n",
    "apps/landing/content/docs/extras/appendix.md": "> [!NOTE]\n> Soon.\n",
    "apps/landing/content/README.md": "# Guide\n",
    "apps/landing/public/media/docs/d.svg": "<svg/>",
    "apps/landing/docs/hierarchy.ts": HIERARCHY_SOURCE,
  };

  function evidence(): { root: string; list: string; digest: string } {
    const root = tempDir("rdd-import-evidence-");
    for (const [file, text] of Object.entries(pages)) {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
    }
    const listText = Object.entries(pages).map(([file, text]) => `${sha256(text)}  ${file}\n`).join("");
    const list = path.join(tempDir("rdd-import-list-"), "list.txt");
    writeFileSync(list, listText);
    return { root, list, digest: sha256(listText) };
  }

  const run = (e: { root: string; list: string; digest: string }, into: string, digest = e.digest) =>
    runImport({ evidence: e.root, digests: e.list, digestOfList: digest, into, report: path.join(into, "..", "report.md"), intoName: "ws", now: () => new Date("2026-12-16T00:00:00Z") });

  it("copies byte for byte, writes the navigation data, fixtures and report, and leaves the evidence unchanged", async () => {
    const e = evidence();
    const into = path.join(tempDir("rdd-import-into-"), "ws");
    mkdirSync(into);
    const result = await run(e, into);
    expect(result.files).toHaveLength(6);
    expect(result.urls).toBe(7);
    expect(result.freezeStart).toBe("2026-12-16T00:00:00.000Z");
    expect(readFileSync(path.join(into, "content/basics/deeper/one.md"), "utf8")).toBe(pages["apps/landing/content/docs/basics/deeper/one.md"]);
    expect(readFileSync(path.join(into, "media/d.svg"), "utf8")).toBe("<svg/>");
    expect(readFileSync(path.join(into, "README.md"), "utf8")).toBe("# Guide\n");
    expect(JSON.parse(readFileSync(path.join(into, "documentation.json"), "utf8")).files).toHaveLength(4);
    expect(readFileSync(path.join(into, "test/fixtures/import-sha256.txt"), "utf8").trim().split("\n")).toHaveLength(5);
    const report = readFileSync(path.join(into, "..", "report.md"), "utf8");
    expect(report).toContain("across **7 URLs**");
    expect(report).toContain("2026-12-16T00:00:00.000Z");
    for (const [file, text] of Object.entries(pages)) expect(readFileSync(path.join(e.root, file), "utf8")).toBe(text);
  });

  it("refuses a digest list whose own digest differs, a changed evidence file, and an existing target, writing nothing", async () => {
    const e = evidence();
    const into = path.join(tempDir("rdd-import-into-"), "ws");
    mkdirSync(into);
    await expect(run(e, into, "0".repeat(64))).rejects.toThrow(/digest list has SHA-256/);
    writeFileSync(path.join(e.root, "apps/landing/content/docs/basics/first.md"), "changed\n");
    await expect(run(e, into)).rejects.toThrow(/basics\/first\.md: SHA-256 differs/);
    expect(existsSync(path.join(into, "content"))).toBe(false);
    const fresh = evidence();
    mkdirSync(path.join(into, "content"));
    await expect(run(fresh, into)).rejects.toThrow(/already exists/);
  });
});
