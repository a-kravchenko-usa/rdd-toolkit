import { describe, expect, it } from "vitest";
import { activate, boardStory, cityOf, levelOf, lightable, listOf, objectOf, ongoingCity, roleOf, type CityState } from "../../../src/page/city.js";
import type { Entry, ObservationView } from "../../../src/page/observation";

// Story v2/010, slice 5 (VC-08; FR-006, FR-023; AC-006): the board's slot in every recognized Story level.

const file = (name: string): Entry => ({ name, type: "file", size: 10 });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const story = (name: string, ...more: Entry[]): Entry => dir(name, ...[...more, file(`${name}.md`), file("01-spec.md"), file("02-plan.md")].sort((a, b) => (a.name < b.name ? -1 : 1)));
const stories = dir(
  "stories",
  dir("000-migration", file("000-migration.md"), file("charter.md")),
  story("003-early"),
  story("010-late", dir("evidence", file("e.md"))),
  dir("011-no-hub", file("01-spec.md")),
  dir("012-no-spec", file("012-no-spec.md"), file("02-plan.md")),
  dir("scratch", file("idea.md")),
);
const view: ObservationView = {
  status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [],
  areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", dir("ongoing", dir("v2", file("v2.md"), stories))) } }],
};
const city: CityState = cityOf(view, ongoingCity());
const names = (folder: string): string[] => (levelOf(city, ["v2", "stories", folder]) ?? []).map((entry) => (entry.id.startsWith("@board/") ? "BOARD" : entry.id.split("/").at(-1)!));
const listed = (folder: string): string[] => listOf(city, ["v2", "stories", folder], undefined).map((item) => (item.board === undefined ? item.label.split(",")[0]! : "BOARD"));

describe("the board's slot", () => {
  it("is exactly one in every recognized Story level, between the hub's console and the specification, whichever stands first", () => {
    expect(names("003-early")).toEqual(["003-early.md", "BOARD", "01-spec.md", "02-plan.md"]);
    expect(names("010-late")).toEqual(["evidence", "01-spec.md", "BOARD", "010-late.md", "02-plan.md"]);
    expect(names("011-no-hub")).toEqual(["BOARD", "01-spec.md"]);
    expect(names("012-no-spec")).toEqual(["012-no-spec.md", "BOARD", "02-plan.md"]);
  });

  it("is in no other level: not Story 000, not a stray folder, not the stories folder, a version or the root", () => {
    for (const path of [["v2", "stories", "000-migration"], ["v2", "stories", "scratch"], ["v2", "stories", "010-late", "evidence"], ["v2", "stories"], ["v2"], []]) {
      expect((levelOf(city, path) ?? []).filter((entry) => entry.id.startsWith("@board/")), path.join("/")).toEqual([]);
    }
  });

  it("stands right after the console in the entries' list", () => {
    expect(listed("003-early")).toEqual(["003-early.md", "BOARD", "01-spec.md", "02-plan.md"]);
    expect(listed("010-late")).toEqual(["evidence", "01-spec.md", "010-late.md", "BOARD", "02-plan.md"]);
    expect(listed("011-no-hub")).toEqual(["BOARD", "01-spec.md"]);
  });

  it("is no entry of the folder: never entered or opened, never lit as one, with no object of the scene and no volume", () => {
    const id = "@board/v2/stories/003-early";
    expect(activate(city, id)).toEqual({ kind: "board", story: "knowledge/ongoing/v2/stories/003-early" });
    expect(boardStory(city, id)).toBe("knowledge/ongoing/v2/stories/003-early");
    expect(levelOf(city, ["@board", "v2"])).toBeUndefined();
    expect(objectOf(city, id)).toBeUndefined();
    expect(roleOf(city, id)).toBe("action");
    expect(lightable(city, id)).toBe(false);
    const slot = (levelOf(city, ["v2", "stories", "003-early"]) ?? []).find((entry) => entry.id === id);
    expect(slot).toMatchObject({ kind: "folder", docs: 0 });
    const volume = (levelOf(city, ["v2", "stories"]) ?? []).find((entry) => entry.id.endsWith("/003-early"));
    expect(volume).toMatchObject({ docs: 3 });
  });
});
