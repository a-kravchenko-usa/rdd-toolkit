import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DeclarationError, impact, verifyPage, VerifyRefusal } from "../src/impact.js";
import { FixtureRepo } from "./support/repo.js";

// UT-R5 (Story v3/004, plan §1.4, FR-015 to FR-017): impact and verify-page.

let repo: FixtureRepo | undefined;
afterEach(() => {
  repo?.cleanup();
  repo = undefined;
});
type Declarations = { basis: string; pages: Record<string, { sources: { path: string; sha256: string }[]; verified?: { record: string; revision: string }; reason?: string }> };
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

/** A fixture whose platforms and agent-integrations pages declare two sources; every other page declares none, with a reason. */
function setup(): FixtureRepo {
  const r = new FixtureRepo();
  r.write("knowledge/fundamental/product/a.md", "A one\n");
  r.write("knowledge/fundamental/product/b.md", "B one\n");
  r.write("records/check.md", "# Checks\n\n## Platforms re-verified\n");
  const pages = (JSON.parse(r.read("public-documentation/documentation.json").toString("utf8")) as { files: { page: string }[] }).files.map((file) => file.page);
  const declarations = {
    basis: "b".repeat(40),
    pages: Object.fromEntries(
      pages.map((page) => [
        page,
        page === "reference/platforms"
          ? { sources: [{ path: "knowledge/fundamental/product/a.md", sha256: sha("A one\n") }, { path: "knowledge/fundamental/product/b.md", sha256: sha("B one\n") }], verified: { record: "records/check.md#checks", revision: "import" } }
          : page === "reference/agent-integrations"
            ? { sources: [{ path: "knowledge/fundamental/product/b.md", sha256: sha("B one\n") }], verified: { record: "records/check.md#checks", revision: "import" } }
            : { sources: [], reason: "fixture page" },
      ]),
    ),
  };
  r.write("public-documentation/sources.json", `${JSON.stringify(declarations, null, 2)}\n`);
  r.commit("declarations");
  return r;
}

const tree = (r: FixtureRepo) => readdirSync(r.root, { recursive: true }).filter((entry) => !String(entry).startsWith(".git") && !String(entry).startsWith("node_modules")).map((entry) => [entry, String(entry).endsWith(".md") || String(entry).endsWith(".json") ? sha(readFileSync(path.join(r.root, String(entry))).toString("binary")) : ""].join(":")).sort();

describe("impact (UT-R5)", () => {
  it("reports no drift when every source equals its digest", () => {
    repo = setup();
    expect(impact(repo.root)).toEqual([]);
  });

  it("lists every page that declares a changed source, and a missing one, and writes nothing", () => {
    repo = setup();
    repo.write("knowledge/fundamental/product/b.md", "B two\n");
    const before = tree(repo);
    const affected = impact(repo.root);
    expect(affected).toHaveLength(2);
    expect(affected).toEqual(expect.arrayContaining([
      { page: "reference/platforms", changed: ["knowledge/fundamental/product/b.md"], missing: [] },
      { page: "reference/agent-integrations", changed: ["knowledge/fundamental/product/b.md"], missing: [] },
    ]));
    rmSync(path.join(repo.root, "knowledge/fundamental/product/a.md"));
    expect(impact(repo.root).find((entry) => entry.page === "reference/platforms")).toEqual({ page: "reference/platforms", changed: ["knowledge/fundamental/product/b.md"], missing: ["knowledge/fundamental/product/a.md"] });
    expect(tree(repo).filter((line) => !line.startsWith("knowledge/fundamental/product/a.md"))).toEqual(before.filter((line) => !line.startsWith("knowledge/fundamental/product/a.md")));
  });

  it.each<[string, (d: Declarations) => void, RegExp]>([
    ["a page without a declaration", (d) => delete d.pages["reference/glossary"], /reference\/glossary: no declaration/],
    ["an unknown page", (d) => (d.pages["reference/nowhere"] = { sources: [], reason: "x" }), /reference\/nowhere: not a page/],
    ["an empty declaration without a reason", (d) => (d.pages["reference/glossary"] = { sources: [] }), /no sources and no reason/],
    ["a malformed digest", (d) => (d.pages["reference/platforms"]!.sources[0]!.sha256 = "abc"), /not 64 hexadecimal/],
    ["a path outside the repository", (d) => (d.pages["reference/platforms"]!.sources[0]!.path = "../x.md"), /not a repository-relative path/],
    ["a missing verification record", (d) => delete d.pages["reference/platforms"]!.verified, /no verification record/],
  ])("refuses invalid declarations: %s", (_, change, message) => {
    repo = setup();
    const data = JSON.parse(repo.read("public-documentation/sources.json").toString("utf8")) as Declarations;
    change(data);
    repo.write("public-documentation/sources.json", JSON.stringify(data));
    expect(() => impact(repo!.root)).toThrow(DeclarationError);
    expect(() => impact(repo!.root)).toThrow(message);
  });
});

describe("verify-page (UT-R5, FR-017)", () => {
  it("refreshes exactly one page with its record and the committed revision", () => {
    repo = setup();
    repo.write("knowledge/fundamental/product/b.md", "B two\n");
    const head = repo.commit("source changed");
    const result = verifyPage(repo.root, "reference/platforms", "records/check.md#platforms-re-verified");
    expect(result).toEqual({ page: "reference/platforms", refreshed: ["knowledge/fundamental/product/b.md"], revision: head });
    const data = JSON.parse(repo.read("public-documentation/sources.json").toString("utf8")) as Declarations;
    expect(data.pages["reference/platforms"]!.verified).toEqual({ record: "records/check.md#platforms-re-verified", revision: head });
    expect(data.pages["reference/agent-integrations"]!.sources[0]!.sha256).toBe(sha("B one\n"));
    expect(impact(repo.root).map((entry) => entry.page)).toEqual(["reference/agent-integrations"]);
  });

  it.each<[string, string, string | undefined, RegExp]>([
    ["without a record", "reference/platforms", undefined, /requires --record/],
    ["with a record that resolves to nothing", "reference/platforms", "records/check.md#nothing", /does not resolve/],
    ["for an unknown page", "reference/nowhere", "records/check.md#checks", /not a declared page/],
    ["for several pages at once", "reference/*", "records/check.md#checks", /would select several pages/],
    ["for a list of pages", "reference/platforms,reference/cli", "records/check.md#checks", /would select several pages/],
  ])("refuses %s, writing nothing", (_, page, record, message) => {
    repo = setup();
    const before = repo.read("public-documentation/sources.json");
    expect(() => verifyPage(repo!.root, page, record)).toThrow(VerifyRefusal);
    expect(() => verifyPage(repo!.root, page, record)).toThrow(message);
    expect(repo.read("public-documentation/sources.json").equals(before)).toBe(true);
  });

  it("refuses while a declared source of the page is uncommitted", () => {
    repo = setup();
    repo.write("knowledge/fundamental/product/a.md", "A uncommitted\n");
    expect(() => verifyPage(repo!.root, "reference/platforms", "records/check.md#checks")).toThrow(/uncommitted changes, which are not evidence/);
  });
});
