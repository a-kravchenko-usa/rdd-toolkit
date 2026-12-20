import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { README_NAME, approved, cornerLayout, readmeScroll, type Placed, type SceneContext, type Theme } from "../../src/foundation/index.js";
import { GROUND_PLACES, OPENING_PLACE, README_PLACE, ROCKET_PLACE, TREE_PLACE, groundPlacesOf } from "../../src/world/ongoing.js";

// Story v3/008 (Project README Scroll; SC-001, SC-002, FR-001, FR-002, FR-003, FR-009 to FR-011): the drawing, in both themes and lit or not, and the places of Ongoing's root with and
// without the scroll. Static markup and pure data; how it looks was approved in the Sandbox.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const view = { width: 1280, height: 720 };
const place: Placed = { id: README_PLACE, kind: "file", index: 0, name: "", docs: 0, empty: false, alpha: 0, behind: false, angle: -0.4, length: 232, thickness: 34, scale: 1, opacity: 1, base: { x: 320, y: 400 }, tip: { x: 534, y: 310 } };
const context = (theme: Theme, selectedId: string | null = null): SceneContext => ({
  theme, season: "summer", view, planet: cornerLayout.planetOf(approved.layout, view), params: approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null, surface: 1,
});
const scroll = (theme: Theme, lit = false): string => renderToStaticMarkup(createElement("svg", null, readmeScroll(place, context(theme), lit)));

describe("the scroll's drawing", () => {
  it("is a document on two short stays, with a roll at each end, the name README.md and no pointer, in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      const markup = scroll(theme);
      expect(markup, theme).toContain('data-readme-scroll="rest"');
      expect(markup, theme).toContain('d="M0 -18H10M0 18H10"');
      expect(markup, theme).toContain(`>${README_NAME}<`);
      expect(markup, theme).toContain('aria-hidden="true"');
      expect(markup, theme).not.toMatch(/<ellipse|\bNaN\b|\bundefined\b/);
    }
    expect(README_NAME).toBe("README.md");
  });

  it("lights while pointed at or focused (the `lit` flag), and when its place is the selected one", () => {
    expect(scroll("light", true)).toContain('data-readme-scroll="lit"');
    expect(scroll("light")).toContain('data-readme-scroll="rest"');
    expect(renderToStaticMarkup(createElement("svg", null, readmeScroll(place, context("dark", README_PLACE))))).toContain('data-readme-scroll="lit"');
    expect(scroll("dark", true)).not.toBe(scroll("dark"));
  });
});

describe("the places before Ongoing's sign (FR-002, FR-003, BR-4)", () => {
  it("are the tree's, the rocket's and the empty one without a README, so that nothing is reserved", () => {
    expect(groundPlacesOf(false)).toEqual(GROUND_PLACES);
    expect(groundPlacesOf(false)).toHaveLength(3);
  });

  it("put the scroll's place before the tree's with a README, and leave the others in their order", () => {
    const places = groundPlacesOf(true);
    expect(places).toEqual([README_PLACE, TREE_PLACE, ROCKET_PLACE, "@ground/space"]);
    expect(places.indexOf(README_PLACE)).toBeLessThan(places.indexOf(TREE_PLACE));
    // the opening place keeps its number: the empty place without a README, the rocket's with one
    expect(OPENING_PLACE).toBe(2);
    expect(groundPlacesOf(false)[OPENING_PLACE]).toBe("@ground/space");
    expect(places[OPENING_PLACE]).toBe(ROCKET_PLACE);
  });
});
