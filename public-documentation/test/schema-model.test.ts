import { describe, expect, it } from "vitest";
import { modelOf, validate } from "../src/index.js";
import { documentation, input } from "./support/fixture.js";

// UT-D1 (Story v3/004, plan §6.2, PL-9): the schema checks S-01 to S-06, and the derived values.

const withData = (change: (data: Record<string, unknown>) => unknown) => {
  const data = structuredClone(documentation()) as unknown as Record<string, unknown>;
  change(data);
  return validate(input({}, data));
};
const nav = (data: Record<string, unknown>) => data["navigation"] as { siteName?: unknown; groups: Record<string, unknown>[]; home: Record<string, unknown> };

type Change = ((data: Record<string, unknown>) => unknown) | null;

describe("schema checks (UT-D1)", () => {
  it("accepts well-formed navigation data", () => {
    expect(validate(input())).toEqual([]);
  });

  it.each<[string, string, Change]>([
    ["S-01", "a value of the wrong type", (d: Record<string, unknown>) => (d["formatVersion"] = "1")],
    ["S-01", "a page's written state that is not a boolean", (d: Record<string, unknown>) => ((nav(d).groups[0]!["children"] as Record<string, unknown>[])[0]!["written"] = "no")],
    ["S-01", "data that is not an object", null],
    ["S-02", "a missing field", (d: Record<string, unknown>) => delete nav(d).siteName],
    ["S-02", "a page without a title", (d: Record<string, unknown>) => delete (nav(d).groups[1]!["children"] as Record<string, unknown>[])[1]!["title"]],
    ["S-03", "an unknown kind", (d: Record<string, unknown>) => ((nav(d).groups[0]!["children"] as Record<string, unknown>[])[0]!["kind"] = "chapter")],
    ["S-03", "a navigation group that is a page", (d: Record<string, unknown>) => (nav(d).groups[0]!["kind"] = "page")],
    ["S-04", "a slug that does not match the pattern", (d: Record<string, unknown>) => (nav(d).groups[0]!["slug"] = "Bad_Slug")],
    ["S-05", "a files path outside content/", (d: Record<string, unknown>) => ((d["files"] as Record<string, unknown>[])[0]!["path"] = "docs/basics/index.md")],
    ["S-05", "a files path with a parent segment", (d: Record<string, unknown>) => ((d["files"] as Record<string, unknown>[])[0]!["path"] = "content/../x.md")],
    ["S-06", "another format version", (d: Record<string, unknown>) => (d["formatVersion"] = 2)],
  ])("%s: %s", (rule, _, change) => {
    const problems = change === null ? validate(input({}, null)) : withData(change);
    expect(problems.map((problem) => problem.rule)).toEqual([rule]);
    expect(problems[0]!.file).toBe("documentation.json");
  });

  it("S-05 also refuses input paths outside content/ and media/", () => {
    const base = input();
    expect(validate({ ...base, files: { ...base.files, "other/x.md": "" } }).map((p) => `${p.rule} ${p.file}`)).toEqual(["S-05 other/x.md"]);
    expect(validate({ ...base, media: ["public/x.svg"] }).map((p) => `${p.rule} ${p.file}`)).toEqual(["S-05 public/x.svg"]);
  });

  it("runs no content rule on data that fails the schema", () => {
    const data = structuredClone(documentation()) as unknown as Record<string, unknown>;
    data["formatVersion"] = 3;
    expect(validate(input({ "content/basics/index.md": "# No identifier\n<div/>\n" }, data)).map((p) => p.rule)).toEqual(["S-06"]);
  });
});

describe("derived values (UT-D1)", () => {
  const model = modelOf(documentation());
  const byUrl = new Map(model.pages.map((page) => [page.url, page]));

  it("derives URLs for nested sections, overviews, listings and pages", () => {
    expect(model.pages.map((page) => `${page.kind} ${page.url}`)).toEqual([
      "home /docs/",
      "page /docs/basics/",
      "page /docs/basics/first/",
      "index /docs/basics/deeper/",
      "page /docs/basics/deeper/one/",
      "page /docs/basics/deeper/two/",
      "page /docs/basics/last/",
      "index /docs/extras/",
      "page /docs/extras/kits/",
      "page /docs/extras/kits/small/",
      "page /docs/extras/appendix/",
    ]);
  });

  it("derives content files, document titles, reading order and indexability", () => {
    const file = (url: string) => (byUrl.get(url) as { file?: string }).file;
    expect(file("/docs/basics/")).toBe("basics/index.md");
    expect(file("/docs/basics/deeper/one/")).toBe("basics/deeper/one.md");
    expect(byUrl.get("/docs/")!.documentTitle).toBe("Manual · Fixture Site");
    expect(byUrl.get("/docs/basics/")!.documentTitle).toBe("Overview · Basics · Fixture Site");
    expect(byUrl.get("/docs/basics/deeper/")!.documentTitle).toBe("Going deeper · Basics · Fixture Site");
    expect(byUrl.get("/docs/basics/deeper/two/")!.documentTitle).toBe("Deep two · Going deeper · Fixture Site");
    expect(model.order[0]).toBe("/docs/basics/");
    expect(model.order).toHaveLength(8);
    expect(byUrl.get("/docs/basics/deeper/")!.indexable).toBe(true);
    expect(byUrl.get("/docs/extras/")!.indexable).toBe(false);
  });
});
