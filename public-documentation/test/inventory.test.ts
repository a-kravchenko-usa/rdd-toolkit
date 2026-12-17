import { describe, expect, it } from "vitest";
import { assetInventory } from "../src/index.js";
import { complete, input, visual, written } from "./support/fixture.js";

// UT-D3 (Story v3/004, plan §6.2): the asset inventory on fixtures.

describe("asset inventory (UT-D3)", () => {
  it("lists placeholders in reading order with their fields, page, file, line and section", () => {
    const second = complete.map((line) => line.replace("VA-10", "VA-11").replace("screenshot", "diagram"));
    const rows = assetInventory(
      input({
        "content/basics/index.md": `${visual(second)}\n\n${written}\n${visual(complete)}\n`,
        "content/basics/deeper/one.md": `${written}\n${visual(complete.map((line) => line.replace("VA-10", "VA-12")))}\n`,
      }),
    );
    expect(rows.map((row) => [row.id, row.url, row.file, row.line, row.section])).toEqual([
      ["VA-11", "/docs/basics/", "basics/index.md", 1, "Overview"],
      ["VA-10", "/docs/basics/", "basics/index.md", 14, "A section"],
      ["VA-12", "/docs/basics/deeper/one/", "basics/deeper/one.md", 5, "A section"],
    ]);
    expect(rows[1]).toMatchObject({ kind: "screenshot", purpose: "First impression of Studio", caption: "Studio at the root of the Ongoing city.", alt: "Studio's window with a small planet of buildings." });
    expect(rows[0]!.kind).toBe("diagram");
  });

  it("is empty without placeholders, and refuses data that fails the schema", () => {
    expect(assetInventory(input())).toEqual([]);
    expect(() => assetInventory(input({}, { formatVersion: 2 }))).toThrow(/not well formed/);
  });
});
