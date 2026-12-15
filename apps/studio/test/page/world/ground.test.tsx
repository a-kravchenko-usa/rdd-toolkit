import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CORNER_DISTANCE, GROUND_MARGIN, approved, cornerLayout, maxOffset, pastelIsometric, renderObject, skyAt,
  type Placed, type SceneContext, type Theme, type Viewport, type WorldEntry,
} from "../../../src/page/world/index.js";

// Story v2/011, slice 10 (plan VC-25, VC-26; FR-030, FR-031, AC-036, AC-037): the ground reaches past the circle the objects stand on far enough to lie under every foot and depth,
// everything that hides behind the planet or rises from its edge uses the planet as drawn, and the specification is a flat round target on two sticks. Static markup and pure geometry;
// how it looks, and a flip in a browser, are the Product Owner's checkpoint.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const VIEWS: readonly Viewport[] = [{ width: 800, height: 600 }, { width: 1280, height: 720 }, { width: 1440, height: 900 }];
const P = approved.layout;
/** The deepest building, and the direction its depth is drawn in: up and to the right. */
const DEPTH = 44;
const EXTRUDE = { x: Math.cos(Math.PI / 6), y: -Math.sin(Math.PI / 6) };
/** Half of the widest thing that stands on a foot (the specification's target, 66 across). */
const WIDEST_HALF = 33;

const entries: WorldEntry[] = Array.from({ length: 14 }, (_, i) => (i % 3 === 2 ? { kind: "file", id: `f${i}.md`, name: `f${i}.md` } : { kind: "folder", id: `d${i}`, name: `d${i}`, docs: 9, children: [{}], files: [] }));

const context = (view: Viewport, theme: Theme = "light", selectedId: string | null = null): SceneContext => ({
  theme, season: "summer", view, planet: cornerLayout.planetOf(P, view), params: P, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null, surface: 1,
});

describe("the ground under every object (FR-030)", () => {
  it("is drawn 52 px past the line the objects stand on, with the planet's centre as much nearer the screen", () => {
    expect(GROUND_MARGIN).toBe(52);
    expect(CORNER_DISTANCE).toBe(1140 - GROUND_MARGIN);
    expect(GROUND_MARGIN).toBeGreaterThan(DEPTH);
  });

  it("holds every foot and its depth, in any window and at any scroll position", () => {
    let looked = 0;
    for (const view of VIEWS) {
      const planet = cornerLayout.planetOf(P, view);
      for (let offset = 0; offset <= maxOffset(entries.length, P); offset += 24) {
        for (const b of cornerLayout.place(entries, P, view, offset)) {
          const half = Math.max(b.thickness / 2, WIDEST_HALF);
          const across = { x: -Math.sin(b.angle), y: Math.cos(b.angle) };
          for (const side of [-1, 1]) {
            for (const depth of [0, DEPTH]) {
              const x = b.base.x + across.x * side * half + EXTRUDE.x * depth;
              const y = b.base.y + across.y * side * half + EXTRUDE.y * depth;
              expect(Math.hypot(x - planet.cx, y - planet.cy), `${b.id} at ${String(offset)}`).toBeLessThanOrEqual(planet.r + GROUND_MARGIN);
              looked += 1;
            }
          }
        }
      }
    }
    expect(looked).toBeGreaterThan(500);
  });

  it("is what the terrain draws and what hides a thing behind the planet", () => {
    const ctx = context(VIEWS[2]!);
    const drawn = String(ctx.planet.r + GROUND_MARGIN);
    for (const part of [pastelIsometric.terrain(ctx), pastelIsometric.cover!(ctx, 1)]) {
      const markup = renderToStaticMarkup(createElement("svg", null, part));
      expect(markup).toContain(`r="${drawn}"`);
      expect(markup).not.toContain(`r="${String(ctx.planet.r)}"`);
    }
  });

  it("is where the sun rises from: the edge that is seen", () => {
    const view = VIEWS[2]!;
    const planet = cornerLayout.planetOf(P, view);
    const { sun } = skyAt(6, view, planet);
    const dy = sun.y - planet.cy;
    expect(sun.x).toBeCloseTo(planet.cx + Math.sqrt((planet.r + GROUND_MARGIN) ** 2 - dy * dy), 6);
  });
});

describe("the specification's target (FR-031)", () => {
  const placed: Placed = { id: "spec", kind: "file", index: 0, name: "01-spec.md", docs: 0, empty: false, alpha: 0, behind: false, angle: -0.4, length: 232, thickness: 34, scale: 1, opacity: 1, base: { x: 320, y: 400 }, tip: { x: 534, y: 310 } };
  const target = (theme: Theme, selected = false): string => renderToStaticMarkup(createElement("svg", null, renderObject({ kind: "target-monument" }, placed, context(VIEWS[2]!, theme, selected ? "spec" : null), pastelIsometric)));

  it("is a flat round disc with an arrow on two thin sticks, with no pedestal, and keeps its name", () => {
    for (const theme of ["light", "dark"] as const) {
      const markup = target(theme);
      expect(markup).toContain('data-target="1"');
      expect(markup).toContain("data-stays");
      const radii = [...markup.matchAll(/<circle(?: data-rim="1")? cx="43" cy="0" r="([^"]*)"/g)].map((m) => Number(m[1]));
      expect(radii).toHaveLength(6);
      expect(Math.max(...radii)).toBe(33);
      expect(markup).not.toMatch(/<ellipse|<polygon/);
      expect(markup).toContain('d="M0 -18H43M0 18H43"');
      expect(markup).toContain('data-arrow="1"');
      expect(markup).toContain(">01-spec.md<");
      expect(markup).not.toMatch(/\bNaN\b|\bundefined\b/);
      expect(target(theme, true)).not.toBe(markup);
    }
  });
});
