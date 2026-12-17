import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { CityWorld, OpenCountry } from "../../src/world/CityWorld.js";
import { GROUND_MARGIN, approved, cornerLayout, pastelIsometric, skyAt, type Viewport } from "../../src/foundation/index.js";

// Story v2/010, slice 1 (plan VC-17, UD-8, FR-031, AC-032): the planet in the bottom-left corner, as Studio's composition draws it. Story v3/005 (Slice 6) moved every other
// case of this file, which tests only the foundation, to `test/foundation/corner.test.tsx`; this one renders the composition and came here with it in Slice 10
// (assertion change register: the file is split, no assertion is changed). The helpers below are the ones that case uses, as they were.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const VIEWS: readonly Viewport[] = [{ width: 1024, height: 700 }, { width: 1440, height: 900 }];
const P = approved.layout;
const none = (): void => undefined;
const fromCentre = (planet: { cx: number; cy: number }, p: { x: number; y: number }): number => Math.hypot(p.x - planet.cx, p.y - planet.cy);
const bases = (markup: string): { x: number; y: number }[] => [...markup.matchAll(/translate\(([\d.-]+) ([\d.-]+)\) rotate/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));

describe("the levels on the corner planet", () => {
  it("is how Studio draws both its city world and its open country", () => {
    const view = VIEWS[1]!;
    const planet = cornerLayout.planetOf(P, view);
    const sky = skyAt(12, view, planet);
    const world = renderToStaticMarkup(<CityWorld view={{ status: "Current", possiblyOutOfDate: undefined, showTree: false, areas: [], activity: [] }} theme="light" season="summer" sky={sky} viewport={view} chrome={pastelIsometric.chrome.light} openPath={undefined} onOpen={none} />);
    const open = renderToStaticMarkup(<svg><OpenCountry theme="light" season="summer" sky={sky} viewport={view} /></svg>);
    for (const markup of [world, open]) {
      expect(markup).toContain(`cx="${planet.cx}" cy="${planet.cy}" r="${planet.r + GROUND_MARGIN + 15}"`);
      expect(bases(markup).length).toBeGreaterThan(0);
      for (const base of bases(markup)) expect(fromCentre(planet, base)).toBeLessThanOrEqual(planet.r);
    }
  });
});
