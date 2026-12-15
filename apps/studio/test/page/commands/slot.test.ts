import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { activate, boardAt, boardStory, cityOf, levelOf, lightable, listOf, objectOf, ongoingCity, type CityState } from "../../../src/page/city.js";
import type { Entry, ObservationView } from "../../../src/page/observation";
import { PAPER_WIDTH, approved, cornerLayout, releaseTab, releaseTabFrame, storyCardWidth, type SceneContext } from "../../../src/page/world/index.js";

// Story v2/010, slice 5 (VC-08; FR-006, FR-023; AC-006), as Story v2/011, slice 11 changed it (VC-27; FR-032, AC-038, EC-23): every recognized Story's level has one board that stands
// nowhere in it; its button is on one of the Story's documents.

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
  dir("013-plan-only", file("02-plan.md")),
  dir("014-empty", dir("evidence")),
  dir("scratch", file("idea.md")),
);
const view: ObservationView = {
  status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [],
  areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", dir("ongoing", dir("v2", file("v2.md"), stories))) } }],
};
const city: CityState = cityOf(view, ongoingCity());
const level = (folder: string): string[] => ["v2", "stories", folder];
const carrier = (folder: string): string | undefined => boardAt(city, level(folder))?.on.split("/").at(-1);
const listed = (folder: string): string[] => listOf(city, level(folder), undefined).map((item) => (item.board === undefined ? item.label.split(",")[0]! : "BOARD"));

describe("the Story's board and its button", () => {
  it("is offered in every recognized Story level, on the hub, or on the specification or first document when there is no hub", () => {
    expect(carrier("003-early")).toBe("003-early.md");
    expect(carrier("010-late")).toBe("010-late.md");
    expect(carrier("011-no-hub")).toBe("01-spec.md");
    expect(carrier("012-no-spec")).toBe("012-no-spec.md");
    expect(carrier("013-plan-only")).toBe("02-plan.md");
    expect(boardAt(city, level("014-empty"))).toBeUndefined();
  });

  it("stands in no level, and is offered in no other: not Story 000, not a stray folder, the stories folder, a version or the root", () => {
    for (const path of [level("003-early"), level("011-no-hub"), level("000-migration"), level("scratch"), ["v2", "stories"], ["v2"], []]) {
      expect((levelOf(city, path) ?? []).filter((entry) => entry.id.startsWith("@board/")), path.join("/")).toEqual([]);
    }
    for (const path of [level("000-migration"), level("scratch"), [...level("010-late"), "evidence"], ["v2", "stories"], ["v2"], []]) expect(boardAt(city, path), path.join("/")).toBeUndefined();
  });

  it("has its row in the entries' list right after the document that carries the button", () => {
    expect(listed("003-early")).toEqual(["003-early.md", "BOARD", "01-spec.md", "02-plan.md"]);
    expect(listed("010-late")).toEqual(["evidence", "01-spec.md", "010-late.md", "BOARD", "02-plan.md"]);
    expect(listed("011-no-hub")).toEqual(["01-spec.md", "BOARD"]);
  });

  it("has no row when there is no board to open, as without terminals (EC-23)", () => {
    expect(listOf(city, level("003-early"), undefined, false).filter((item) => item.board !== undefined)).toEqual([]);
    expect(listOf(city, level("003-early"), undefined, false)).toHaveLength(3);
  });

  it("is no entry of the folder: never entered or opened, never lit, with no object of the scene and no volume", () => {
    const id = "@board/v2/stories/003-early";
    expect(activate(city, id)).toEqual({ kind: "board", story: "knowledge/ongoing/v2/stories/003-early" });
    expect(boardStory(city, id)).toBe("knowledge/ongoing/v2/stories/003-early");
    expect(objectOf(city, id)).toBeUndefined();
    expect(lightable(city, id)).toBe(false);
    const volume = (levelOf(city, ["v2", "stories"]) ?? []).find((entry) => entry.id.endsWith("/003-early"));
    expect(volume).toMatchObject({ docs: 3 });
  });
});

describe("the Actions pill on the hub card (VC-27)", () => {
  beforeAll(() => {
    (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
  });
  const window_ = { width: 1440, height: 900 };
  const planet = cornerLayout.planetOf(approved.layout, window_);
  const ctx: SceneContext = { theme: "light", season: "summer", view: window_, planet, params: approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null };
  const hub = cornerLayout.place([{ kind: "file", id: "h", name: "003-early.md" }], approved.layout, window_, 0)[0]!;
  const distance = (width: number): number => {
    const at = releaseTabFrame(hub, ctx, width);
    return Math.hypot(at.x - hub.base.x, at.y - hub.base.y);
  };

  it("says actions, takes no pointer of its own, and stands as much further out as the card is wide", () => {
    const short = storyCardWidth("003-early.md", undefined);
    const long = storyCardWidth("003-early.md", "a very long name for a story that needs a much wider card than usual");
    expect(short).toBeGreaterThanOrEqual(PAPER_WIDTH);
    expect(long).toBeGreaterThan(short);
    expect(distance(long) - distance(short)).toBeCloseTo(long - short, 6);
    const markup = renderToStaticMarkup(createElement("svg", null, releaseTab(hub, ctx, false, "actions", short)));
    expect(markup).toContain(">actions</text>");
    expect(markup).toContain('data-actions="1"');
    expect(markup).not.toContain("data-release");
    expect(markup).toContain('aria-hidden="true"');
  });
});
