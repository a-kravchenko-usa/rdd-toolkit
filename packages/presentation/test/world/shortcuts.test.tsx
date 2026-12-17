import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { CityWorld } from "../../src/world/CityWorld.js";
import type { Entry, ObservationView } from "../../src/world/view.js";
import { ShortcutButton, SHOWING } from "../../src/world/ShortcutButton.js";
import { resolveJump, stepJump, type JumpNav, type JumpTarget } from "../../src/world/quickJump.js";
import { rocketShortcut, satelliteShortcut, type Shortcut } from "../../src/world/shortcuts.js";
import type { Facts, VersionFacts } from "../../src/world/facts.js";
import { PadRocket, SkySatellite, defaultParams, groundedAt, pastelIsometric, planetOf, satelliteSpot, skyAt, type CityId, type Pad, type Placed, type SceneContext, type Theme } from "../../src/foundation/index.js";

// Story v2/011, slice 4 (VC-07, VC-09, VC-10; FR-012 to FR-017, AC-011 to AC-016): what the two shortcuts stand for in their drawn and spoken words, their drawings and buttons, and the
// one-flip jump with a fake navigation. Where they stand on the screen and how the planet turns are the Product Owner's by-hand scenarios.

const P = (name: string): string => `knowledge/ongoing/${name}`;
const version = (status: "In Development" | "Released", released: VersionFacts["released"] = null): VersionFacts => ({ status, released, issues: { open: 0 }, blockers: { open: 0 } });
const facts = (versions: Record<string, VersionFacts>): Facts => ({ kind: "read", development: false, versions: Object.fromEntries(Object.entries(versions).map(([name, value]) => [P(name), value])), stories: {} });
const observed = (...names: string[]) => names.map((name) => ({ name, path: P(name) }));

describe("the rocket stands for the versions in development (FR-012)", () => {
  it("names one and goes to it; counts several and lists them with none preferred; is not there with none", () => {
    expect(rocketShortcut(facts({ v2: version("In Development") }), observed("v2"))).toEqual({ drawn: "v2", label: "Go to v2 (in development)", versions: observed("v2") });
    expect(rocketShortcut(facts({ v2: version("In Development"), v10: version("In Development") }), observed("v10", "v2"))).toEqual({ drawn: "2 versions", label: "Versions in development", versions: observed("v10", "v2") });
    expect(rocketShortcut(facts({ v1: version("Released") }), observed("v1"))).toBeUndefined();
  });
});

describe("the satellite stands for the latest release (FR-013)", () => {
  it("names it with its date, and every version of a tie", () => {
    expect(satelliteShortcut(facts({ v1: version("Released", "2026-11-02"), v9: version("Released", "2026-12-01") }), observed("v1", "v9")))
      .toEqual({ state: "latest", drawn: "v9 · latest release", label: "Go to v9, the latest release (released on 2026-12-01, recorded)", versions: observed("v9") });
    expect(satelliteShortcut(facts({ v1: version("Released", "2026-12-01"), v2: version("Released", "2026-12-01") }), observed("v1", "v2")))
      .toMatchObject({ drawn: "v1 and v2 · latest release", label: "Latest releases: v1 and v2, released on 2026-12-01, recorded", versions: observed("v1", "v2") });
  });

  it("says when latest may be incomplete, names no version when no date can be read, and is absent with no release", () => {
    expect(satelliteShortcut(facts({ v1: version("Released", "2026-11-02"), v2: version("Released") }), observed("v1", "v2")))
      .toMatchObject({ state: "incomplete", drawn: "v1 · latest release", label: expect.stringContaining("may be incomplete") });
    expect(satelliteShortcut(facts({ v1: version("Released"), v2: version("Released", { no: "invalid" }) }), observed("v1", "v2")))
      .toEqual({ state: "unknown", drawn: "latest release unknown", label: "Go to Ongoing: the latest release cannot be determined", versions: [] });
    expect(satelliteShortcut(facts({ v2: version("In Development") }), observed("v2"))).toBeUndefined();
    expect(satelliteShortcut({ kind: "unsupported" }, observed("v1"))).toBeUndefined();
  });
});

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});
const view = { width: 1440, height: 900 };
const ctx = (theme: Theme = "light"): SceneContext => ({ theme, season: "summer", view, planet: planetOf(defaultParams, view), params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null });
const place: Placed = { id: "@ground/rocket", kind: "file", index: 1, name: "", docs: 0, empty: false, alpha: 0, behind: false, angle: -0.8, length: 232, thickness: 34, scale: 1, opacity: 1, base: { x: 300, y: 500 }, tip: { x: 400, y: 400 } };
const svg = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));

describe("the drawings", () => {
  const at = groundedAt(place, 232)!;
  const rocket = (pad: Pad, name: string | null = "v2", several = false): string => svg(<PadRocket at={at} ctx={ctx()} pad={pad} name={name ?? undefined} several={several} />);

  it("stands the rocket on its pad along the ground, fading behind the planet", () => {
    expect(at.spot).toEqual({ x: 300, y: 500, turn: (place.angle * 180) / Math.PI + 90 });
    expect(at.squash).toBe(1);
    expect(groundedAt({ ...place, alpha: -0.3 }, 232)).toBeNull();
    expect(groundedAt(undefined, 232)).toBeNull();
  });

  it("is alive with one name, or a count beside a second rocket; still, empty or rising with no sign of work; and takes no pointer", () => {
    const alive = rocket({ kind: "alive" });
    for (const sign of ["arm", "steam", "beacon", "porthole"]) expect(alive).toContain(`data-life="${sign}"`);
    expect(alive).toContain(">v2<");
    expect(alive).toContain("pointer-events:none");
    expect(alive).not.toContain('role="button"');
    expect(rocket({ kind: "alive" }, "2 versions", true)).toContain("scale(0.68)");
    for (const pad of [{ kind: "calm", retract: 1 }, { kind: "empty" }, { kind: "rising", up: 0.5 }] as Pad[]) expect(rocket(pad)).not.toContain("data-life=");
    expect(rocket({ kind: "empty" })).not.toContain(">v2<");
    expect(rocket({ kind: "rising", up: 0.5 })).toContain('data-rising="0.50"');
    expect(rocket({ kind: "alive" }, null)).not.toContain(">v2<");
  });

  it("hangs the satellite just under the top of the screen, never past its right edge, with words and a mark for doubt", () => {
    expect(satelliteSpot({ width: 1440 })).toEqual({ x: expect.closeTo(1008, 6), y: 92, turn: 0 });
    expect(satelliteSpot({ width: 200 })).toEqual({ x: 110, y: 92, turn: 0 });
    for (const theme of ["light", "dark"] as const) {
      const drawn = (unknown: boolean, incomplete: boolean): string => svg(<SkySatellite spot={satelliteSpot(view)} text="v9 · latest release" theme={theme} unknown={unknown} incomplete={incomplete} lit={false} />);
      expect(drawn(false, false)).toContain("v9 · latest release");
      expect(drawn(false, false)).not.toContain(">?<");
      expect(drawn(true, false)).toContain(">?<");
      expect(drawn(false, true)).toContain(">?<");
    }
  });
});

describe("the button over a shortcut (FR-015, FR-017)", () => {
  const one: Shortcut = { drawn: "v2", label: "Go to v2 (in development)", versions: observed("v2") };
  const button = (shortcut: Shortcut, unavailable = false): string => renderToStaticMarkup(<ShortcutButton shortcut={shortcut} style={{ left: 1, top: 2, width: 3, height: 4 }} unavailable={unavailable} onGo={() => undefined} onLit={() => undefined} />);

  it("is a native button named as navigation, with a list only behind several, closed at first", () => {
    expect(button(one)).toContain('<button type="button" class="world-shortcut" aria-label="Go to v2 (in development)"');
    expect(button(one)).not.toContain("aria-expanded");
    const several = button({ drawn: "2 versions", label: "Versions in development", versions: observed("v2", "v3") });
    expect(several).toContain('aria-expanded="false"');
    expect(several).not.toContain("Go to v3");
  });

  it("cannot be pressed while its drawing is being changed, and says so in its name", () => {
    const markup = button(one, true);
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain(`Go to v2 (in development) ${SHOWING}`);
    expect(markup).toContain("pointer-events:none");
  });
});

describe("the one-flip jump (FR-014, EC-7, EC-8)", () => {
  const folder = (city: CityId, path: readonly string[]): string => `${city === "ongoing" ? "knowledge/ongoing" : "knowledge/fundamental"}/${path.join("/")}`;
  /** Levels that can be entered, by `city:path`, each with the ids of its entries. */
  const world = (levels: Record<string, string[]>) => (city: CityId, path: readonly string[]) => levels[`${city}:${path.join("/")}`]?.map((id) => ({ id }));
  const LEVELS = { "ongoing:": ["@ground/tree", "@ground/rocket", "@ground/space", "@sign/ongoing", P("v1"), P("v2"), P("v3")], "ongoing:v2": [P("v2/v2.md")], "ongoing:v1": [], "ongoing:v1/stories": [], "fundamental:": [], "fundamental:product": [] };
  const target = (path: string[], city: CityId = "ongoing"): JumpTarget => ({ city, path, name: path.at(-1) ?? "" });
  const run = (from: { city: CityId; path: string[] }, to: JumpTarget): { calls: string[]; said: string[] } => {
    const calls: string[] = [];
    const said: string[] = [];
    const nav = {
      city: from.city,
      path: from.path,
      reset(city: CityId) { this.city = city; this.path = []; calls.push(`reset ${city}`); },
      go(path: string[]) { this.path = path; calls.push(`go ${path.join("/")}`); },
      center(index: number) { calls.push(`center ${index}`); },
      setSelectedId(id: string | null) { calls.push(`select ${String(id)}`); },
    } satisfies JumpNav & { city: CityId; path: string[] };
    const entries = world(LEVELS);
    const resolved = resolveJump(to, entries, folder);
    // at rest once per movement, until it has arrived
    for (let rest = 0; rest < 3; rest += 1) if (stepJump(resolved, nav, entries, (city) => (city === "ongoing" ? 2 : undefined), (words) => said.push(words))) break;
    return { calls, said };
  };

  it("turns once, straight to the target, from any depth, and does nothing when already there", () => {
    expect(run({ city: "ongoing", path: ["v1", "stories"] }, target(["v2"])).calls).toEqual(["go v2"]);
    expect(run({ city: "ongoing", path: [] }, target(["v2"])).calls).toEqual(["go v2"]);
    expect(run({ city: "ongoing", path: ["v2"] }, target(["v2"]))).toEqual({ calls: [], said: [] });
  });

  it("from the other city first sets the planet on Ongoing's root at once, at its opening place, then turns once", () => {
    expect(run({ city: "fundamental", path: ["product"] }, target(["v2"])).calls).toEqual(["reset ongoing", "center 2", "go v2"]);
  });

  it("goes to Ongoing's root with words when the target is gone, or to it with the folder in the middle when it cannot be entered", () => {
    expect(run({ city: "ongoing", path: ["v2"] }, target(["v9"]))).toEqual({ calls: ["go "], said: ["v9 is no longer there."] });
    expect(run({ city: "ongoing", path: ["v2"] }, target(["v3"]))).toEqual({ calls: ["go ", "center 6", `select ${P("v3")}`], said: ["v3 cannot be entered: contents not readable."] });
    expect(run({ city: "fundamental", path: [] }, { city: "ongoing", path: [], name: "", words: "The latest release cannot be determined." })).toEqual({ calls: ["reset ongoing", "center 2"], said: ["The latest release cannot be determined."] });
  });
});

describe("on Ongoing's root (VC-10; AC-011, AC-012, AC-014)", () => {
  const file = (name: string): Entry => ({ name, type: "file", size: 10 });
  const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
  const folder = (name: string): Entry => dir(name, file(`${name}.md`));
  const tree: ObservationView = { status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [], areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", dir("ongoing", folder("v1"), folder("v2")), dir("fundamental", file("a.md"))) } }] };
  const world = (recorded: Facts, review?: Parameters<typeof CityWorld>[0]["tree"]): string => {
    const viewport = { width: 1440, height: 900 };
    const sky = skyAt(12, viewport, planetOf(defaultParams, viewport));
    return renderToStaticMarkup(<CityWorld view={tree} facts={recorded} theme="light" season="summer" sky={sky} viewport={viewport} chrome={pastelIsometric.chrome.light} openPath={undefined} onOpen={() => undefined} tree={review} />);
  };

  it("draws the rocket and the satellite with a button each, named as navigation and never as a document", () => {
    const markup = world(facts({ v1: version("Released", "2026-11-02"), v2: version("In Development") }));
    expect(markup).toContain('aria-label="Go to v2 (in development)"');
    expect(markup).toContain('aria-label="Go to v1, the latest release (released on 2026-11-02, recorded)"');
    expect(markup).toContain('data-pad="alive"');
    expect(markup).toContain('data-sky-satellite="latest"');
    // the ground's places are no rows of the entries' list
    expect(markup).not.toContain("@ground");
  });

  it("stands the fruit tree on the root, with its changes and one button that names them, whatever the records give", () => {
    const review = { state: { kind: "changes" as const, total: 3, files: [] }, at: 0, onOpen: () => undefined, atRoot: () => undefined };
    for (const recorded of [facts({ v2: version("In Development") }), { kind: "unsupported" } as Facts]) {
      const markup = world(recorded, review);
      expect(markup).toContain('data-fruit-tree="changes"');
      expect(markup).toContain(">3 changes</text>");
      expect([...markup.matchAll(/aria-label="Review changes: 3 changes \(read [^"]+\)"/g)]).toHaveLength(1);
    }
    const unread = world(facts({}), { state: undefined, at: undefined, onOpen: () => undefined, atRoot: () => undefined });
    expect(unread).toContain('aria-label="Review changes: working tree not read"');
    expect(unread).toContain('data-fruit-tree="unknown"');
    expect(world(facts({}))).not.toContain("data-fruit-tree");
  });

  it("draws neither where the records give nothing to lead to", () => {
    for (const recorded of [{ kind: "unsupported" } as Facts, { kind: "pending" } as Facts]) {
      const markup = world(recorded);
      expect(markup).not.toContain("world-shortcut");
      expect(markup).not.toContain("data-pad");
      expect(markup).not.toContain("data-sky-satellite");
    }
    expect(world(facts({ v1: version("Released", "2026-11-02"), v2: version("Released", "2026-11-01") }))).not.toContain("data-pad");
  });
});
