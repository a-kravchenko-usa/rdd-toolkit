// Moved unchanged from the Sandbox (Story v2/007, assertion change register): it tests only the foundation.
import { describe, expect, it } from "vitest";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultParams, foreshortening, kitOf, planetOf, type Placed, type SceneContext } from "../../../src/page/world/index.js";

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const ctx = (selectedId: string | null = null, theme: "light" | "dark" = "light"): SceneContext => ({
  theme, view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null,
});
const placed = (over: Partial<Placed>): Placed => ({
  id: "x", kind: "folder", index: 0, name: "x", docs: 3, empty: false, alpha: 0, behind: false, angle: -0.4, length: 250, thickness: 46, scale: 1, opacity: 1,
  base: { x: 320, y: 400 }, tip: { x: 460, y: 330 }, ...over,
});
const html = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));

describe("the geometry kit", () => {
  it("reveals the faces the world's fixed extrusion points at, like the generic building", () => {
    const k = kitOf(placed({ angle: 0 }), 1);
    expect(k.dx).toBeGreaterThan(0); // the roof shows
    expect(k.dy).toBeLessThan(0); // the lit flank shows
    const tilted = kitOf(placed({ angle: -1.2 }), 1);
    expect(tilted.dy).toBeGreaterThan(0); // turned far enough, the far flank shows instead
  });

  it("foreshortens an object's height with the planet's turn, and never below a sliver", () => {
    const p = placed({ base: { x: planet.cx + planet.r, y: planet.cy } });
    expect(foreshortening(p, ctx())).toBeCloseTo(1);
    const turned = placed({ base: { x: planet.cx + planet.r * 0.3, y: planet.cy } });
    expect(foreshortening(turned, ctx())).toBeCloseTo(0.3);
    expect(foreshortening(placed({ base: { x: planet.cx, y: planet.cy } }), ctx())).toBeGreaterThan(0);
  });

  it("draws a box with only the faces it reveals, and a prism with one quad per revealed edge", () => {
    const k = kitOf(placed({ angle: 0 }), 1);
    const box = html(k.box({ x0: 0, x1: 10, y0: -5, y1: 5, z1: 8, tone: { front: "#111111", top: "#222222", side: "#333333" } }));
    expect((box.match(/<polygon/g) ?? []).length).toBe(2); // the roof and the lit flank
    expect(box).toContain("<rect");
    const tri = html(k.prism([[0, -5], [10, 0], [0, 5]], { z1: 8, tone: { front: "#111111", top: "#222222", side: "#333333" } }));
    expect((tri.match(/<polygon/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
