import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { CityWorld } from "../../src/world/CityWorld.js";
import { ShortcutList } from "../../src/world/ShortcutButton.js";
import { renamePlateCentre } from "../../src/foundation/objects/padRocket.js";
import { renameRequestOf, rocketShortcut } from "../../src/world/shortcuts.js";
import type { Entry, ObservationView } from "../../src/world/view.js";
import type { Facts, VersionFacts } from "../../src/world/facts.js";
import { PadRocket, above, defaultParams, groundedAt, pastelIsometric, planetOf, skyAt, type Placed, type SceneContext, type Theme } from "../../src/foundation/index.js";

// Story v3/010, slice 3 (FR-021, FR-022, FR-027, FR-028; AC-028, AC-029, AC-034, AC-035; plan sections 1.9 and 6.1; the approved Sandbox): the Rename Version pencil as markup. It stands next to the
// version's name as a plate of the name's own kind (colours, depth, angle), only where the consumer supplies the action handler, for exactly one version in development, and on each entry of the
// rocket's list when there are several. Pointer and focus, the flights and the sheet are the browser scenarios SC-001 to SC-005.

const P = (name: string): string => `knowledge/ongoing/${name}`;
const version = (status: "In Development" | "Released", released: VersionFacts["released"] = null): VersionFacts => ({ status, released, issues: { open: 0 }, blockers: { open: 0 } });
const facts = (versions: Record<string, VersionFacts>): Facts => ({ kind: "read", development: false, versions: Object.fromEntries(Object.entries(versions).map(([name, value]) => [P(name), value])), stories: {} });
const observed = (...names: string[]) => names.map((name) => ({ name, path: P(name) }));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const file = (name: string): Entry => ({ name, type: "file", size: 10 });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const folder = (name: string): Entry => dir(name, file(`${name}.md`));
const tree: ObservationView = { status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [], areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", dir("ongoing", folder("v1"), folder("v2"), folder("v3")), dir("fundamental", file("a.md"))) } }] };
const viewport = { width: 1440, height: 900 };
const world = (recorded: Facts, over: Partial<Parameters<typeof CityWorld>[0]> = {}, theme: Theme = "light"): string => {
  const sky = skyAt(12, viewport, planetOf(defaultParams, viewport));
  return renderToStaticMarkup(<CityWorld view={tree} facts={recorded} theme={theme} season="summer" sky={sky} viewport={viewport} chrome={pastelIsometric.chrome[theme]} openPath={undefined} onOpen={() => undefined} onAction={() => undefined} {...over} />);
};
const pencils = (markup: string): string[] => [...markup.matchAll(/<button[^>]*class="world-rename[^"]*"[^>]*>/g)].map((m) => m[0]);

describe("the pencil beside the name of the one version in development", () => {
  const one = facts({ v1: version("Released", "2026-11-02"), v2: version("In Development") });

  it("is one native button named and titled \"Rename Version\", describing the version, with the plate drawn beside the name", () => {
    const markup = world(one);
    const [button, ...rest] = pencils(markup);
    expect(rest).toEqual([]);
    expect(button).toContain('aria-label="Rename Version"');
    expect(button).toContain('title="Rename Version"');
    expect(button).toContain('aria-description="v2, in development"');
    expect(button).toContain('aria-disabled="false"');
    expect([...markup.matchAll(/data-rename-plate/g)]).toHaveLength(1);
    // the rocket's own button, its name and the release interaction are as they were
    expect(markup).toContain('aria-label="Go to v2 (in development)"');
    expect(markup).toContain('data-pad="alive"');
  });

  it("is drawn in light and dark themes", () => {
    for (const theme of ["light", "dark"] as const) {
      const markup = world(one, {}, theme);
      expect(pencils(markup)).toHaveLength(1);
      expect(markup).toContain("data-rename-plate");
    }
  });

  it("is not there without the consumer's action handler, with actions off, for a released version, or with records that give nothing", () => {
    expect(pencils(world(one, { onAction: undefined }))).toEqual([]);
    expect(world(one, { onAction: undefined })).not.toContain("data-rename-plate");
    expect(pencils(world(one, { actions: false }))).toEqual([]);
    expect(pencils(world(facts({ v1: version("Released", "2026-11-02"), v2: version("Released", "2026-11-03") })))).toEqual([]);
    for (const recorded of [{ kind: "unsupported" } as Facts, { kind: "pending" } as Facts]) expect(pencils(world(recorded))).toEqual([]);
  });

  it("is disabled and says why, without changing its tooltip, when the command cannot be sent here", () => {
    const markup = world(one, { unavailable: (command) => (command === "rdd-rename-version" ? "/rdd-rename-version is not installed in this project" : undefined) });
    const [button] = pencils(markup);
    expect(button).toContain('title="Rename Version"');
    expect(button).toContain('aria-disabled="true"');
    expect(button).toContain("unavailable: /rdd-rename-version is not installed in this project");
  });

  it("asks for the command with the version's folder as its target", () => {
    expect(renameRequestOf(observed("v2")[0]!)).toEqual({ command: "rdd-rename-version", target: { kind: "version", path: "knowledge/ongoing/v2" } });
  });
});

describe("several versions in development: a pencil on each entry of the rocket's list, none beside the name", () => {
  const several = facts({ v1: version("Released", "2026-11-02"), v2: version("In Development"), v3: version("In Development") });

  it("draws no pencil and no plate on the pad, because its name reads \"2 versions\"", () => {
    const markup = world(several);
    expect(pencils(markup)).toEqual([]);
    expect(markup).not.toContain("data-rename-plate");
    expect(markup).toContain('aria-label="Versions in development"');
  });

  it("lists \"Go to <v>\" with a pencil on each entry, and a disabled pencil says why", () => {
    const shortcut = rocketShortcut(several, observed("v1", "v2", "v3"))!;
    const list = (unavailable?: string): string => renderToStaticMarkup(<ShortcutList shortcut={shortcut} style={{ left: 10, top: 20, width: 68, height: 100 }} rename={{ onRename: () => undefined, unavailable }} onGo={() => undefined} onRenamed={() => undefined} />);
    const markup = list();
    expect([...markup.matchAll(/>Go to v[23]</g)]).toHaveLength(2);
    expect(pencils(markup)).toHaveLength(2);
    expect(pencils(markup)[0]).toContain('aria-description="v2, in development"');
    expect(pencils(markup)[1]).toContain('aria-description="v3, in development"');
    expect(pencils(markup).every((button) => button.includes('aria-label="Rename Version"') && button.includes('title="Rename Version"'))).toBe(true);
    expect(pencils(list("not installed"))[0]).toContain('aria-disabled="true"');
    // without the consumer's pencils the list is what it was
    const plain = renderToStaticMarkup(<ShortcutList shortcut={shortcut} style={{ left: 10, top: 20, width: 68, height: 100 }} onGo={() => undefined} onRenamed={() => undefined} />);
    expect(plain).not.toContain("world-rename");
    expect(plain).toContain('<button type="button">Go to v2</button>');
  });
});

describe("the plate is a plate of the name's own kind", () => {
  const view = { width: 1440, height: 900 };
  const ctx = (theme: Theme): SceneContext => ({ theme, season: "summer", view, planet: planetOf(defaultParams, view), params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null });
  const place: Placed = { id: "@ground/rocket", kind: "file", index: 1, name: "", docs: 0, empty: false, alpha: 0, behind: false, angle: -0.8, length: 232, thickness: 34, scale: 1, opacity: 1, base: { x: 300, y: 500 }, tip: { x: 400, y: 400 } };
  const at = groundedAt(place, 232)!;
  const svg = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));
  const rocket = (theme: Theme, name: string, rename?: { lit: boolean }): string => svg(<PadRocket at={at} ctx={ctx(theme)} pad={{ kind: "alive" }} name={name} several={false} rename={rename} />);
  const angles = (markup: string): number[] => [...markup.matchAll(/translate\([^)]*\) rotate\((-?[\d.]+)\)"/g)].map((m) => Number(m[1]));

  it("has the label's plate colour and shadow in both themes, and lies at the label's angle", () => {
    for (const [theme, plate, shadow] of [["light", "#fdf1e8", "#d9b8ad"], ["dark", "#3b3758", "#1f1c33"]] as const) {
      const markup = rocket(theme, "v2", { lit: false });
      const count = (value: string): number => markup.split(`fill="${value}"`).length - 1;
      // the label's rectangle and the pencil's circle, each a plate and a shadow
      expect(count(plate), `${theme} plate`).toBe(2);
      expect(count(shadow), `${theme} shadow`).toBe(2);
      const labelAngle = angles(markup).find((angle) => Math.abs(angle - (at.spot.turn - 90)) < 1e-6);
      expect(labelAngle).toBeCloseTo(at.spot.turn - 90, 6);
      const plateAngle = Number(/data-rename-plate="" transform="translate\([^)]*\) rotate\((-?[\d.]+)\)"/.exec(markup.replace(/(<g)([^>]*)(data-rename-plate="")/, "$1$2$3"))?.[1] ?? /transform="translate\([^)]*\) rotate\((-?[\d.]+)\)" data-rename-plate/.exec(markup)?.[1]);
      expect(plateAngle).toBeCloseTo(at.spot.turn - 90, 6);
    }
  });

  it("is drawn only with the rename option, never for several versions or an empty pad, and lights with an accent", () => {
    expect(rocket("light", "v2")).not.toContain("data-rename-plate");
    expect(svg(<PadRocket at={at} ctx={ctx("light")} pad={{ kind: "alive" }} name="2 versions" several={true} rename={{ lit: false }} />)).not.toContain("data-rename-plate");
    expect(svg(<PadRocket at={at} ctx={ctx("light")} pad={{ kind: "empty" }} name="v2" several={false} rename={{ lit: false }} />)).not.toContain("data-rename-plate");
    expect(rocket("light", "v2", { lit: false })).not.toContain("#b4472f");
    expect(rocket("light", "v2", { lit: true })).toContain("#b4472f");
  });

  it("stands a fixed gap beyond the name's far end whatever the name's length, and clear of the rocket's button", () => {
    const short = renamePlateCentre(at, ctx("light"), "v2");
    const long = renamePlateCentre(at, ctx("light"), "v2.1-hotfix");
    const foot = (point: { x: number; y: number }): number => Math.hypot(point.x - at.spot.x, point.y - at.spot.y);
    expect(foot(long)).toBeGreaterThan(foot(short));
    // the label's own width grows by the measured width of the longer text; the plate moves outward by exactly that much
    const grown = foot(long) - foot(short);
    expect(grown).toBeGreaterThan(20);
    // clear of the rocket's button (a 68 by 100 box centred 46 above the foot): farther than its half width plus the pencil's radius
    const middle = above(at.spot, 46 * at.squash);
    expect(Math.hypot(short.x - middle.x, short.y - middle.y)).toBeGreaterThan(34 + 14);
  });
});
