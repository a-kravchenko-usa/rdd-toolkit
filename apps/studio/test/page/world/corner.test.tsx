import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { CityWorld, OpenCountry } from "../../../src/page/CityWorld.js";
import {
  BackSigns, CORNER_DISTANCE, CORNER_TURN, Scene, approved, citySign, ghostBuilding, launchpad, unbuiltWorkshop, cornerLayout, createAnimator, defaultParams, gapsOf, maxOffset, paletteOf, pastelIsometric, placePoses, planetOf, posesAt, diffEntries, sideLayout, skyAt,
  startOffset, still, trackOf, useNavigation, wilderness, type Anchor, type Placed, type Rotation, type SceneContext, type Season, type Theme, type Viewport, type WorldEntry, type WorldObject,
} from "../../../src/page/world/index.js";
import { environment, foreground, treesAt } from "../../../src/page/world/look/pastel/environment.js";

// Story v2/010, slice 1 (plan VC-17, the planet and the ground; UD-8, FR-031, AC-032): the planet in the bottom-left corner, everything the navigation computes carried onto its visible arc, the
// two cities never in view together, the all-grass ground with every tree standing on it, and the way back carried with the planet. Static markup and pure geometry; the movements themselves in a
// browser are not covered here (the Product Owner's visual checkpoint of this slice looks at them).

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const VIEWS: readonly Viewport[] = [{ width: 1024, height: 700 }, { width: 1440, height: 900 }];
const P = approved.layout;
const SEASONS: readonly Season[] = ["winter", "spring", "summer", "autumn"];
const EXTRUDE = { x: Math.cos(Math.PI / 6), y: -Math.sin(Math.PI / 6) };
const none = (): void => undefined;

const folder = (id: string, docs = 6): WorldEntry => ({ kind: "folder", id, name: id, docs, children: [{}], files: [] });
const file = (id: string): WorldEntry => ({ kind: "file", id, name: id });
const level = (n: number, tag = "e"): WorldEntry[] => Array.from({ length: n }, (_, i) => (i % 3 === 2 ? file(`${tag}${i}.md`) : folder(`${tag}${i}`, 9)));
const fromCentre = (planet: { cx: number; cy: number }, p: { x: number; y: number }): number => Math.hypot(p.x - planet.cx, p.y - planet.cy);
const radialAt = (planet: { cx: number; cy: number }, p: { x: number; y: number }): number => Math.atan2(p.y - planet.cy, p.x - planet.cx);
/** The angle, seen from the planet's centre, at the middle of the arc that is on the screen: between where the rim leaves the left side and the bottom, computed from the two crossings. */
function middleOfArc(view: Viewport): number {
  const { cx, cy, r } = cornerLayout.planetOf(P, view);
  const left = Math.atan2(-Math.sqrt(r * r - cx * cx), -cx);
  const bottom = Math.atan2(view.height - cy, Math.sqrt(r * r - (view.height - cy) ** 2));
  return (left + bottom) / 2;
}
/** Whether any of the stretch from a building's base to its tip is on the screen. */
const onScreen = (b: Pick<Placed, "base" | "tip">, view: Viewport): boolean =>
  Array.from({ length: 21 }, (_, i) => i / 20).some((t) => {
    const x = b.base.x + (b.tip.x - b.base.x) * t;
    const y = b.base.y + (b.tip.y - b.base.y) * t;
    return x >= 0 && x <= view.width && y >= 0 && y <= view.height;
  });

describe("the planet stands in the bottom-left corner", () => {
  it("has its centre 1,140 px outside the corner, turned 13.6 degrees above level into the screen, at its unchanged radius", () => {
    expect(CORNER_DISTANCE).toBe(1140);
    expect((CORNER_TURN * 180) / Math.PI).toBeCloseTo(-13.6, 9);
    for (const view of VIEWS) {
      const planet = cornerLayout.planetOf(P, view);
      const corner = { x: 0, y: view.height };
      expect(fromCentre(planet, corner)).toBeCloseTo(1140, 6);
      expect(radialAt(planet, corner)).toBeCloseTo(CORNER_TURN, 9);
      expect(planet.r).toBe(P.radius);
    }
  });

  it("stands a level's middle entry at the middle of the visible arc, on the screen", () => {
    for (const view of VIEWS) {
      for (const n of [1, 3, 5, 9]) {
        const entries = level(n);
        const placed = cornerLayout.place(entries, P, view, startOffset(n, P));
        const middle = placed.find((b) => b.index === Math.floor((n - 1) / 2))!;
        expect(radialAt(cornerLayout.planetOf(P, view), middle.base)).toBeCloseTo(middleOfArc(view), 6);
        expect(onScreen(middle, view)).toBe(true);
        expect(middle.base.x).toBeGreaterThan(0);
        expect(middle.base.y).toBeLessThan(view.height);
      }
    }
  });

  it("keeps every base on the rim and every object growing straight out of it, at every scroll position, and moves entries along the arc", () => {
    for (const view of VIEWS) {
      const planet = cornerLayout.planetOf(P, view);
      const entries = level(14);
      for (let offset = 0; offset <= maxOffset(entries.length, P); offset += 36) {
        for (const b of cornerLayout.place(entries, P, view, offset)) {
          expect(fromCentre(planet, b.base)).toBeCloseTo(planet.r, 6);
          expect(radialAt(planet, b.base)).toBeCloseTo(b.angle, 9);
          expect(radialAt(planet, b.tip)).toBeCloseTo(b.angle, 9);
          expect(b.length).toBeGreaterThan(0);
        }
      }
      // one step of the carousel: the next entry takes the place of the one before, and every entry has moved up the arc
      const at = (offset: number) => cornerLayout.place(entries, P, view, offset);
      const before = at(5 * P.spacing).find((b) => b.index === 5)!;
      const after = at(6 * P.spacing).find((b) => b.index === 6)!;
      expect(after.base.x).toBeCloseTo(before.base.x, 6);
      expect(after.base.y).toBeCloseTo(before.base.y, 6);
      expect(at(6 * P.spacing).find((b) => b.index === 5)!.base.y).toBeLessThan(before.base.y);
    }
  });

  it("holds the drawing to what reaches the screen, and loses nothing that does", () => {
    for (const view of VIEWS) {
      const entries = level(60);
      const offset = 30 * P.spacing;
      const placed = cornerLayout.place(entries, P, view, offset);
      expect(placed.length).toBeLessThan(30);
      const kept = new Set(placed.map((b) => b.index));
      for (const b of cornerLayout.place(entries, P, view, offset)) if (onScreen(b, view)) expect(kept.has(b.index)).toBe(true);
      // both ends of what is drawn are off the screen: entries scroll in and out of view rather than appearing on it
      expect(onScreen(placed[0]!, view)).toBe(false);
      expect(onScreen(placed[placed.length - 1]!, view)).toBe(false);
    }
  });

  it("turns between levels on the same planet: nothing leaves its disc, and what turns away is behind it", () => {
    const rot = (alpha: number): Rotation => ({ alpha, perspective: approved.turn.perspective, labelFade: 0.25 });
    for (const view of VIEWS) {
      const planet = cornerLayout.planetOf(P, view);
      for (const alpha of [-1.3, -0.6, -0.1, 0.1, 0.6, 1.3]) {
        for (const b of cornerLayout.place(level(5), P, view, startOffset(5, P), rot(alpha))) {
          expect(fromCentre(planet, b.base)).toBeLessThanOrEqual(planet.r + 1e-6);
          expect(b.behind).toBe(alpha < 0);
        }
      }
    }
  });

  it("never has the two cities in view together on the journey between them, and has each in view at its end", () => {
    for (const view of VIEWS) {
      const n = 6;
      const entries = Array.from({ length: n }, (_, i) => folder(`c${i}`, 9));
      const track = trackOf(n, view, P, cornerLayout.citySeparation);
      const seen = (offset: number): boolean => cornerLayout.place(entries, P, view, offset).some((b) => onScreen(b, view));
      // Ongoing at both ends of its level (Fundamental, of the same shape here, stands the same way at offset 0 when the journey arrives)
      expect(seen(0)).toBe(true);
      expect(seen(track.lo)).toBe(true);
      for (let g = 0; g <= track.gf; g += 4) expect(seen(g) && seen(g - track.gf), `at ${g}`).toBe(false);
    }
  });

  it("plants the open country's spots on the rim, in view halfway between the cities", () => {
    for (const view of VIEWS) {
      const planet = cornerLayout.planetOf(P, view);
      const track = trackOf(0, view, P, cornerLayout.citySeparation);
      const spots = wilderness(track, (track.lo + track.gf) / 2, P, view, still, cornerLayout.placeGaps);
      expect(spots.length).toBeGreaterThan(3);
      for (const spot of spots) {
        expect(fromCentre(planet, spot)).toBeCloseTo(planet.r, 6);
        expect(radialAt(planet, spot)).toBeCloseTo(spot.angle, 9);
      }
    }
  });

  it("carries the poses of a live change: the buildings and the spots between them stay on the rim", () => {
    const view = VIEWS[1]!;
    const planet = cornerLayout.planetOf(P, view);
    const from = level(4);
    const to = [...from.slice(0, 2), folder("new"), ...from.slice(2)];
    const poses = posesAt(diffEntries(from, to)!, 0.5, 420);
    const placed = placePoses(poses, P, view, startOffset(5, P), still, cornerLayout);
    expect(placed.length).toBeGreaterThan(3);
    for (const b of placed) {
      expect(fromCentre(planet, b.base)).toBeCloseTo(planet.r, 6);
      expect(radialAt(planet, b.base)).toBeCloseTo(b.angle, 9);
    }
    const spots = gapsOf(poses, P, view, startOffset(5, P), still, "ongoing:", cornerLayout);
    expect(spots.length).toBeGreaterThan(2);
    for (const spot of spots) expect(fromCentre(planet, spot)).toBeCloseTo(planet.r, 6);
  });

  it("is what the navigation draws when it is given the corner, and nothing changes where it is not", () => {
    const view = VIEWS[1]!;
    const entries = level(5);
    const probe = (layout: typeof cornerLayout | undefined) => {
      const seen: { planet?: unknown; bases?: { x: number; y: number }[] } = {};
      const animator = createAnimator({ now: () => 0, frame: () => 1, cancelFrame: none, timeout: () => 1, clearTimeout: none, reducedMotion: () => false });
      function Probe() {
        const nav = useNavigation({ levelOf: (_city, path) => (path.length === 0 ? entries : undefined), params: P, turnParams: approved.turn, view, snap: true, travelMs: approved.travelMs, threshold: approved.threshold, animator, ...(layout === undefined ? {} : { layout }) });
        seen.planet = nav.frame.planet;
        seen.bases = nav.frame.buildings.map((b) => b.base);
        return null;
      }
      renderToStaticMarkup(<Probe />);
      return seen;
    };
    const corner = probe(cornerLayout);
    expect(corner.planet).toEqual(cornerLayout.planetOf(P, view));
    expect(corner.bases).toEqual(cornerLayout.place(entries, P, view, 0).map((b) => b.base));
    const side = probe(undefined);
    expect(side.planet).toEqual(planetOf(P, view));
    expect(side.bases).toEqual(sideLayout.place(entries, P, view, 0).map((b) => b.base));
  });
});

// ---- the ground and the trees -------------------------------------------------------------------------------------------------------------------------

const ctxOf = (view: Viewport, gaps: readonly Anchor[], surface: number | undefined, theme: Theme = "light", season: Season = "summer"): SceneContext => ({
  theme, season, view, planet: cornerLayout.planetOf(P, view), params: P, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [...gaps], selectedId: null, openFileId: null,
  ...(surface === undefined ? {} : { surface }),
});
const trees = (ctx: SceneContext): string => renderToStaticMarkup(<svg>{environment(ctx)}{foreground(ctx)}</svg>);
/** Where every drawn tree's trunk starts. */
const bases = (markup: string): { x: number; y: number }[] => [...markup.matchAll(/translate\(([\d.-]+) ([\d.-]+)\) rotate/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));

describe("the ground is grass all over and every tree stands on it", () => {
  const spots = (view: Viewport): Anchor[] => [
    ...["ongoing:", "ongoing:v2", "ongoing:v2/stories", "fundamental:", "fundamental:product"].flatMap((tag) =>
      [0, 2, 5].flatMap((at) => cornerLayout.placeGaps(12, P, view, at * P.spacing, still, tag).map((g) => ({ ...g, id: `${g.id}@${at}` })))),
    ...[-0.9, 0.7].flatMap((alpha) => cornerLayout.placeGaps(8, P, view, 0, { alpha, perspective: 0.2, labelFade: 0.25 }, `turn${alpha}`)),
  ];

  it("plants every tree's base within the planet, at every level, season and density, also while the planet turns", () => {
    for (const view of VIEWS) {
      const planet = cornerLayout.planetOf(P, view);
      const gaps = spots(view);
      expect(new Set(gaps.map((g) => treesAt(g.id, P.spacing).length))).toEqual(new Set([0, 2, 3, 4]));
      for (const season of SEASONS) {
        const drawn = bases(trees(ctxOf(view, gaps, 1, "light", season)));
        expect(drawn).toHaveLength(gaps.reduce((sum, g) => sum + treesAt(g.id, P.spacing).length, 0));
        for (const base of drawn) expect(fromCentre(planet, base)).toBeLessThanOrEqual(planet.r);
      }
    }
  });

  it("changes nothing with the side view: the same spots, up to the depth of the strip back beyond the rim", () => {
    const view = VIEWS[1]!;
    const planet = cornerLayout.planetOf(P, view);
    const gaps = spots(view);
    const markup = trees(ctxOf(view, gaps, 0));
    expect(markup).toBe(trees(ctxOf(view, gaps, undefined)));
    const expected = [false, true].flatMap((front) => gaps.flatMap((a) => treesAt(a.id, P.spacing).filter((t) => (t.back < 0.4) === front).map((t) => ({
      x: a.x - Math.sin(a.angle) * t.along * a.scale + EXTRUDE.x * 44 * t.back * a.scale,
      y: a.y + Math.cos(a.angle) * t.along * a.scale + EXTRUDE.y * 44 * t.back * a.scale,
    }))));
    expect(bases(markup)).toEqual(expected.map((p) => ({ x: Number(p.x.toFixed(1)), y: Number(p.y.toFixed(1)) })));
    // which is where they hung in the air once the strip was not drawn
    expect(bases(markup).some((base) => fromCentre(planet, base) > planet.r + 5)).toBe(true);
  });
});

// ---- the whole drawing ----------------------------------------------------------------------------------------------------------------------------------

const ONGOING_ROOT: readonly WorldObject[] = [{ kind: "city-sign", sign: { city: "ongoing", name: "ONGOING", directory: "knowledge/ongoing" } }, { kind: "headquarters" }, { kind: "headquarters" }];
const STORIES: readonly WorldObject[] = [{ kind: "construction-site", stages: undefined }, { kind: "construction-site", stages: undefined }, { kind: "cargo-terminal" }];
const STORY: readonly WorldObject[] = [{ kind: "control-console", stages: undefined }, { kind: "target-monument" }, { kind: "drafting-station" }, { kind: "glass-laboratory" }, { kind: "tasks-station", slices: [true, false] }, { kind: "acceptance-certificate", stages: undefined }];
const FUNDAMENTAL_ROOT: readonly WorldObject[] = [{ kind: "city-sign", sign: { city: "fundamental", name: "FUNDAMENTAL", directory: "knowledge/fundamental" } }, { kind: "observation-tower" }, { kind: "file-marker" }];

describe("the levels on the corner planet", () => {
  for (const [name, objects] of [["Ongoing's root", ONGOING_ROOT], ["a stories level", STORIES], ["a Story level", STORY], ["Fundamental's root", FUNDAMENTAL_ROOT]] as const) {
    it(`draws ${name} in both themes: every object, the grass-covered planet at the corner and its trees`, () => {
      const view = VIEWS[1]!;
      const planet = cornerLayout.planetOf(P, view);
      const entries = objects.map((_, i) => folder(`o${i}`));
      const offset = startOffset(entries.length, P);
      const placed = cornerLayout.place(entries, P, view, offset);
      expect(placed).toHaveLength(objects.length);
      for (const theme of ["light", "dark"] as const) {
        const ctx: SceneContext = { ...ctxOf(view, cornerLayout.placeGaps(entries.length, P, view, offset, still, "t"), 1, theme), buildings: placed };
        const markup = renderToStaticMarkup(<svg><Scene skin={pastelIsometric} ctx={ctx} interactive rocketUnit={approved.rocketUnit} objectOf={(item) => objects[item.index]} roleOf={() => "folder"} onOpen={none} onHover={none} /></svg>);
        for (const object of objects) expect(markup).toContain(`data-object="${object.kind}"`);
        const P_ = paletteOf(theme, undefined, "summer");
        expect(markup).toContain(`<circle cx="${planet.cx}" cy="${planet.cy}" r="${planet.r}" fill="${P_.ground.grass}"`);
        expect(markup).toContain(`r="${planet.r + 15}"`);
        expect(bases(markup).length).toBeGreaterThan(0);
      }
    });
  }

  it("is how Studio draws both its city world and its open country", () => {
    const view = VIEWS[1]!;
    const planet = cornerLayout.planetOf(P, view);
    const sky = skyAt(12, view, planet);
    const world = renderToStaticMarkup(<CityWorld view={{ status: "Current", possiblyOutOfDate: undefined, showTree: false, areas: [], activity: [] }} theme="light" season="summer" sky={sky} viewport={view} chrome={pastelIsometric.chrome.light} openPath={undefined} onOpen={none} />);
    const open = renderToStaticMarkup(<svg><OpenCountry theme="light" season="summer" sky={sky} viewport={view} /></svg>);
    for (const markup of [world, open]) {
      expect(markup).toContain(`cx="${planet.cx}" cy="${planet.cy}" r="${planet.r + 15}"`);
      expect(bases(markup).length).toBeGreaterThan(0);
      for (const base of bases(markup)) expect(fromCentre(planet, base)).toBeLessThanOrEqual(planet.r);
    }
  });
});

describe("the way back stands on the corner planet", () => {
  const signs = (view: Viewport, carried: boolean, az = 0): string => renderToStaticMarkup(
    <svg><BackSigns ctx={{ theme: "light" }} planet={cornerLayout.planetOf(P, view)} standing={carried ? cornerLayout.standing!(P, view) : undefined} levels={[{ key: "ongoing:v2", az, name: "Ongoing", active: true }]} disabled={false} onBack={none} /></svg>,
  );

  it("is carried with the planet, upright, onto the ground near the corner, with its name and its button unchanged", () => {
    for (const view of VIEWS) {
      const planet = cornerLayout.planetOf(P, view);
      const standing = cornerLayout.standing!(P, view);
      const markup = signs(view, true);
      expect(markup).toContain('role="button"');
      expect(markup).toContain('aria-label="Back to Ongoing"');
      // the post's foot: a point of the left-standing planet, carried; on the screen and on the planet's ground
      const y = standing.planet.cy - 22;
      const moved = /translate\((-?[\d.]+) (-?[\d.]+)\) translate\((-?[\d.]+) 0\)/.exec(markup)!;
      const post = { x: Number(moved[3]), y };
      const foot = standing.carry(post);
      // as far from the screen's left side as from its bottom: the board's left edge, and the footing's lowest point
      const left = foot.x - (0.765 * 150) / 2;
      const bottom = view.height - (foot.y + 4.4 * 0.765);
      expect(left).toBeCloseTo(bottom, 6);
      expect(left).toBeGreaterThan(30);
      expect(left).toBeLessThan(60);
      expect(foot.x).toBeLessThan(180);
      expect(foot.y).toBeLessThan(view.height);
      expect(foot.y).toBeGreaterThan(view.height - 120);
      expect(fromCentre(planet, foot)).toBeGreaterThan(CORNER_DISTANCE);
      expect(fromCentre(planet, foot)).toBeLessThan(planet.r);
      expect(markup).toContain(`translate(${(foot.x - post.x).toFixed(2)} ${(foot.y - post.y).toFixed(2)})`);
      expect(markup).toContain(`transform="${standing.matrix}"`);
      expect(markup).not.toMatch(/rotate\(/);
    }
  });

  it("goes behind the planet with the turn, and stands where it did where no carry is given", () => {
    const view = VIEWS[1]!;
    expect(signs(view, true, -1.6)).not.toContain('role="button"');
    const side = renderToStaticMarkup(<svg><BackSigns ctx={{ theme: "light" }} planet={planetOf(defaultParams, view)} levels={[{ key: "k", az: 0, name: "v2", active: true }]} disabled={false} onBack={none} /></svg>);
    expect(side).toContain('transform="translate(0.00 0)');
    expect(side).not.toContain("matrix(");
  });
});

describe("the city sign's name can be read at every time of day", () => {
  const luminance = (hex: string): number => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  it("stands apart from the board's own tone, at dawn and dusk included, where the two themes' colours meet", () => {
    const view = VIEWS[1]!;
    const planet = cornerLayout.planetOf(P, view);
    const sign = cornerLayout.place(level(5), P, view, 0)[0]!;
    for (const season of SEASONS) {
      for (let hour = 0; hour < 24; hour += 0.25) {
        const sky = skyAt(hour, view, planet);
        const ctx = { theme: "light", sky, season, params: P } as unknown as SceneContext;
        const markup = renderToStaticMarkup(<svg>{citySign(sign, ctx, { city: "ongoing", name: "ONGOING", directory: "knowledge/ongoing" })}</svg>);
        const ink = /style="fill:(#[0-9a-f]{6})">ONGOING</.exec(markup)?.[1];
        expect(ink, `${season} ${hour}`).toBeDefined();
        expect(contrast(ink!, paletteOf("light", sky, season).label.plate), `${season} ${hour}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("an action's name stays with its building", () => {
  /** How many times the object is carried to a place on the way down to its name: every `translate` of the groups that hold the text. */
  const carries = (markup: string, name: string): number => {
    const stack: number[] = [];
    for (const tag of markup.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>([^<]*)/g)) {
      const [, closing, , attributes, self, text] = tag;
      if (closing !== "") {
        stack.pop();
        continue;
      }
      const own = /transform="[^"]*translate\(/.test(attributes!) ? 1 : 0;
      if (self !== "") continue;
      stack.push(own);
      if (text === name) return stack.reduce((sum, one) => sum + one, 0);
    }
    return -1;
  };

  it("is carried to its place once, wherever the planet has taken it", () => {
    const view = VIEWS[1]!;
    const planet = cornerLayout.planetOf(P, view);
    const sky = skyAt(8, view, planet);
    const ctx = { theme: "light", sky, season: "winter", params: P, planet, selectedId: null } as unknown as SceneContext;
    for (const [draw, name] of [[ghostBuilding, "New Story"], [launchpad, "New Version"], [unbuiltWorkshop, "Report a defect"]] as const) {
      const item = { ...cornerLayout.place(level(5), P, view, 0)[0]!, name };
      const markup = renderToStaticMarkup(<svg>{draw(item, ctx)}</svg>);
      expect(carries(markup, name), name).toBe(1);
    }
  });
});

describe("the trees stand over the buildings", () => {
  it("draws every tree after the buildings and before the names, the farther ones first, and lets the pointer through them", () => {
    const view = VIEWS[1]!;
    const planet = cornerLayout.planetOf(P, view);
    const sky = skyAt(12, view, planet);
    const buildings = cornerLayout.place(level(5), P, view, 0);
    const gaps = cornerLayout.placeGaps(5, P, view, 0, still, "trees");
    const markup = renderToStaticMarkup(
      <svg>
        <Scene skin={pastelIsometric} ctx={{ theme: "light", season: "summer", sky, surface: 1, view, planet, params: P, offset: 0, spin: 0, longitudeStep: 0.1, buildings, gaps, selectedId: null, openFileId: null }}
          interactive rocketUnit={approved.rocketUnit} objectOf={() => undefined} roleOf={() => "folder"} onOpen={none} onHover={none} />
      </svg>,
    );
    const at = (layer: string): number => markup.indexOf(`data-layer="${layer}"`);
    expect(at("buildings")).toBeGreaterThan(-1);
    expect(at("environment")).toBeGreaterThan(at("buildings"));
    expect(at("foreground")).toBeGreaterThan(at("environment"));
    expect(at("labels")).toBeGreaterThan(at("foreground"));
    for (const layer of ["environment", "foreground"]) expect(markup).toMatch(new RegExp(`<g data-layer="${layer}" style="pointer-events:none">`));
  });
});

