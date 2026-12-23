import { describe, expect, it } from "vitest";
import { targetOf, type Cities } from "../../src/world/target.js";

// Story v2/011 (plan section 2.13; FR-025, EC-12): where choosing a search result leads. Story v3/005 (Slice 10) moved these cases with the module they test, from Studio's
// `test/page/search.test.tsx`, which keeps the search's controller, form and drawing (assertion change register: the file is split, no assertion is changed).

describe("where a result leads", () => {
  const levels: Record<string, string[]> = {
    "ongoing:": ["knowledge/ongoing/v1"],
    "ongoing:v1": ["knowledge/ongoing/v1/stories"],
    "ongoing:v1/stories": ["knowledge/ongoing/v1/stories/export-reports", "knowledge/ongoing/v1/stories/empty"],
    "ongoing:v1/stories/export-reports": ["knowledge/ongoing/v1/stories/export-reports/02-plan.md"],
    "fundamental:": ["knowledge/fundamental/export.md"],
  };
  const cities: Cities = {
    directories: { ongoing: "knowledge/ongoing", fundamental: "knowledge/fundamental" },
    drawn: () => true,
    entriesAt: (city, path) => levels[`${city}:${path.join("/")}`]?.map((id) => ({ id })),
  };
  const to = (path: string, kind: "folder" | "document" | "text") => targetOf({ path, kind }, cities);

  it("enters a folder that holds something, and otherwise stands at the level where the entry is, with it selected", () => {
    expect(to("knowledge/ongoing/v1/stories/export-reports", "folder")).toEqual({ kind: "jump", target: { city: "ongoing", path: ["v1", "stories", "export-reports"], name: "export-reports" } });
    expect(to("knowledge/ongoing/v1/stories/empty", "folder")).toEqual({ kind: "jump", target: { city: "ongoing", path: ["v1", "stories"], name: "empty", select: "knowledge/ongoing/v1/stories/empty" } });
    for (const kind of ["document", "text"] as const) expect(to("knowledge/ongoing/v1/stories/export-reports/02-plan.md", kind)).toEqual({ kind: "jump", target: { city: "ongoing", path: ["v1", "stories", "export-reports"], name: "02-plan.md", select: "knowledge/ongoing/v1/stories/export-reports/02-plan.md" } });
    expect(to("knowledge/fundamental/export.md", "document")).toMatchObject({ target: { city: "fundamental", path: [], select: "knowledge/fundamental/export.md" } });
    expect(to("knowledge/fundamental", "folder")).toMatchObject({ kind: "jump", target: { city: "fundamental", path: [] } });
  });

  it("opens a document that stands in neither city, says so for a folder, and says what has gone", () => {
    expect(to("knowledge/GLOSSARY.md", "document")).toEqual({ kind: "open", path: "knowledge/GLOSSARY.md" });
    expect(to("knowledge/GLOSSARY.md", "text")).toEqual({ kind: "open", path: "knowledge/GLOSSARY.md" });
    expect(to("knowledge/notes", "folder")).toEqual({ kind: "say", words: "It stands in neither city." });
    expect(to("knowledge/ongoing/v1/stories/gone.md", "document")).toEqual({ kind: "say", words: "gone.md is no longer there." });
    expect(to("knowledge/ongoing/v9/stories", "folder")).toEqual({ kind: "say", words: "stories is no longer there." });
    expect(targetOf({ path: "knowledge/ongoing/v1", kind: "folder" }, { ...cities, drawn: () => false })).toMatchObject({ kind: "say" });
  });
});

it("leads into a Superstory and to a nested Story as to any other folder (Story v3.1/005, FR-007)", () => {
  const levels: Record<string, string[]> = { "v1/stories": ["004-game"], "v1/stories/004-game": ["004-game/004-game.md", "004-game/001-moves"], "v1/stories/004-game/001-moves": ["004-game/001-moves/01-spec.md"] };
  const cities: Cities = { directories: { ongoing: "knowledge/ongoing", fundamental: "knowledge/fundamental" }, drawn: () => true, entriesAt: (_city, path) => levels[path.join("/")]?.map((id) => ({ id: `knowledge/ongoing/v1/stories/${id}` })) };
  const GAME = "knowledge/ongoing/v1/stories/004-game";
  expect(targetOf({ path: `${GAME}/001-moves`, kind: "folder" }, cities)).toMatchObject({ kind: "jump", target: { path: ["v1", "stories", "004-game", "001-moves"] } });
  expect(targetOf({ path: `${GAME}/001-moves/01-spec.md`, kind: "document" }, cities)).toMatchObject({ target: { path: ["v1", "stories", "004-game", "001-moves"], select: `${GAME}/001-moves/01-spec.md` } });
});
