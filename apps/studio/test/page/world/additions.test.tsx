import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { Breadcrumbs, FloatingWindow, Scene, WorldBoundary, approved, createAnimator, defaultParams, doorOf, paletteOf, pastelIsometric, place, planetOf, useNavigation, type Placed, type SceneContext, type Season, type WorldEntry } from "../../../src/page/world/index.js";

// Story v2/008, slice 1 (plan VC-07, the foundation's additions F-1, F-3, F-4, F-6 and F-7; FR-006, FR-013, FR-023, FR-024, FR-027; AC-015, AC-024, AC-025, AC-028):
// each addition is optional and its absence changes nothing; static markup and pure logic, no browser (the hook's behavior in a browser is SC-001 and SC-002).

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const ctx = (theme: "light" | "dark", season: Season, selectedId: string | null, buildings: readonly Placed[] = []): SceneContext => ({
  theme, season, view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings, gaps: [], selectedId, openFileId: null,
});
const folder = (name: string, over: Partial<Extract<WorldEntry, { kind: "folder" }>> = {}): WorldEntry => ({ kind: "folder", id: name, name, docs: 3, children: [{}], files: [], ...over });
const placedOf = (entries: readonly WorldEntry[]): Placed[] => place(entries, defaultParams, view, 0);
const drawn = (b: Placed, theme: "light" | "dark", season: Season, selected: boolean): string => renderToStaticMarkup(<svg>{pastelIsometric.building(b, ctx(theme, season, selected ? b.id : null))}</svg>);
const SEASONS: readonly Season[] = ["winter", "spring", "summer", "autumn"];

describe("F-6: a folder whose contents are unknown is drawn apart from an empty one (DEP-1; FR-024, AC-025)", () => {
  const [normal, empty, unknown] = placedOf([folder("a"), folder("b", { children: [], files: [] }), folder("c", { children: [], files: [], unknown: true })]) as [Placed, Placed, Placed];

  it("sets `unknown` and never `empty` for it, and leaves every other entry as it was", () => {
    expect(unknown).toMatchObject({ unknown: true, empty: false });
    expect(empty).toMatchObject({ empty: true });
    expect(empty.unknown).toBeUndefined();
    expect(normal.unknown).toBeUndefined();
    expect(normal.empty).toBe(false);
  });

  it("has no door, as an empty folder has none, and a normal one has", () => {
    expect(doorOf(unknown)).toBeNull();
    expect(doorOf(empty)).toBeNull();
    expect(doorOf(normal)).not.toBeNull();
  });

  it("draws the dashed outline and softened colours only for the unknown folder, in both themes and four seasons, and never lights its windows, selected or not", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const season of SEASONS) {
        const label = `${theme} ${season}`;
        expect(drawn(unknown, theme, season, false), label).toContain('stroke-dasharray="6 4"');
        expect(drawn(unknown, theme, season, true), label).toContain('stroke-dasharray="6 4"');
        expect(drawn(empty, theme, season, true), label).not.toContain("stroke-dasharray");
        expect(drawn(normal, theme, season, true), label).not.toContain("stroke-dasharray");
        // the lit waves are groups with an opacity: 1 when lit, 0 when not
        expect(drawn(normal, theme, season, true), label).toMatch(/opacity:1;/);
        expect(drawn(unknown, theme, season, true), label).not.toMatch(/opacity:1;/);
        expect(drawn(empty, theme, season, true), label).not.toMatch(/opacity:1;/);
      }
    }
  });
});

describe("F-7: every interactive item names itself (FR-006)", () => {
  it("puts the item's name in a <title> in its group, folders, files and all", () => {
    const entries: WorldEntry[] = [folder("product"), { kind: "file", id: "knowledge/a.md", name: "a.md" }, { kind: "file", id: "@sign/x", name: "Fundamental" }];
    const buildings = placedOf(entries);
    const markup = renderToStaticMarkup(
      <svg>
        <Scene
          skin={pastelIsometric}
          ctx={ctx("light", "summer", null, buildings)}
          interactive
          rocketUnit={approved.rocketUnit}
          objectOf={() => undefined}
          roleOf={(item) => (item.id.startsWith("@sign") ? "sign" : item.kind === "folder" ? "folder" : "file")}
          onOpen={() => undefined}
          onHover={() => undefined}
        />
      </svg>,
    );
    expect(markup).toMatch(/data-role="folder"[^>]*data-name="product"[\s\S]*?<title>product<\/title>/);
    expect(markup).toMatch(/data-role="file"[^>]*data-name="a\.md"[\s\S]*?<title>a\.md<\/title>/);
    // the sign is scenery: it reacts to nothing and has no group of its own with a title
    expect(markup).toMatch(/data-role="sign"/);
  });
});

describe("F-4: a collapsed window shows only its title bar (D-4; FR-027, AC-028)", () => {
  const frame = paletteOf("light", undefined, "summer").chrome.document;
  const rect = { x: 16, y: 84, w: 400, h: 500 };
  const markup = (collapsed: boolean | undefined) =>
    renderToStaticMarkup(
      <FloatingWindow rect={rect} onRect={() => undefined} view={view} limits={approved.windows.documentLimits} z={1} onRaise={() => undefined} frame={frame} label="Knowledge" {...(collapsed === undefined ? {} : { collapsed })}>
        <header>title</header>
        <div hidden={collapsed === true}>body text</div>
      </FloatingWindow>,
    );

  it("has no resize handles and no fixed height when collapsed, keeps the rectangle's place and width, and still holds its children", () => {
    const collapsed = markup(true);
    expect(collapsed).toContain('data-collapsed="true"');
    expect(collapsed).not.toContain("data-edge");
    expect(collapsed).toMatch(/left:16px;top:84px;width:400px;z-index:1/);
    expect(collapsed).not.toMatch(/height:500px|height:100%/);
    expect(collapsed).toContain("body text");
  });

  it("is exactly as before when the option is left out or false: eight handles and the rectangle's height", () => {
    for (const given of [undefined, false]) {
      const plain = markup(given);
      expect(plain).not.toContain("data-collapsed");
      expect(plain.match(/data-edge=/g)).toHaveLength(8);
      expect(plain).toMatch(/height:500px/);
    }
  });
});

describe("F-3: the breadcrumbs can be placed by their container", () => {
  const chrome = paletteOf("light", undefined, "summer").chrome;
  it("keeps its fixed place unless `inline`", () => {
    const plain = renderToStaticMarkup(<Breadcrumbs chrome={chrome} names={["Fundamental"]} disabled={false} onNavigate={() => undefined} />);
    const inline = renderToStaticMarkup(<Breadcrumbs chrome={chrome} names={["Fundamental"]} disabled={false} onNavigate={() => undefined} inline />);
    expect(plain).toContain("position:fixed");
    expect(inline).not.toContain("position:fixed");
    expect(inline).toContain('aria-label="Folder path"');
  });
});

describe("F-1: a single city, with no journey (D-1; FR-013, AC-015)", () => {
  const entries: WorldEntry[] = [{ kind: "file", id: "@sign/x", name: "Fundamental" }, folder("a")];
  const probe = (only: "fundamental" | undefined): string => {
    function Probe() {
      const nav = useNavigation({ levelOf: (city, path) => (city === "fundamental" && path.length === 0 ? entries : undefined), params: approved.layout, turnParams: approved.turn, view, snap: true, travelMs: approved.travelMs, threshold: approved.threshold, ...(only === undefined ? {} : { only }) });
      return <p data-city={nav.city} data-items={nav.frame.buildings.length} />;
    }
    return renderToStaticMarkup(<Probe />);
  };

  it("starts in that city, and without the option still starts in Ongoing as always", () => {
    expect(probe("fundamental")).toContain('data-city="fundamental"');
    expect(probe("fundamental")).toContain('data-items="2"');
    expect(probe(undefined)).toContain('data-city="ongoing"');
  });
});


// ---- Story v2/008, slice 2 (plan VC-07: F-2 `atRest`, `reset`, `shiftBy` and F-5; FR-019, FR-022, FR-026, NFR-4, NFR-6; AC-027) ----------------------------------------------------------

describe("F-2: the world reports whether it is at rest, and can be reset and shifted (FR-019, FR-022, NFR-6)", () => {
  it("is at rest on first drawing with nothing scheduled, and offers the way back to the root and the shift of the scroll position", () => {
    const scheduled: number[] = [];
    const animator = createAnimator({ now: () => 0, frame: (callback) => { scheduled.push(1); void callback; return scheduled.length; }, cancelFrame: () => undefined, timeout: () => { scheduled.push(1); return scheduled.length; }, clearTimeout: () => undefined, reducedMotion: () => false });
    const seen: Record<string, unknown> = {};
    function Probe() {
      const nav = useNavigation({ levelOf: (city, path) => (city === "fundamental" && path.length === 0 ? [{ kind: "file", id: "@sign/x", name: "F" }] : undefined), params: approved.layout, turnParams: approved.turn, view, snap: true, travelMs: approved.travelMs, threshold: approved.threshold, only: "fundamental", animator });
      seen["atRest"] = nav.atRest;
      seen["reset"] = typeof nav.reset;
      seen["shiftBy"] = typeof nav.shiftBy;
      return null;
    }
    renderToStaticMarkup(<Probe />);
    expect(seen).toEqual({ atRest: true, reset: "function", shiftBy: "function" });
    expect(animator.pending()).toBe(0);
    expect(scheduled).toEqual([]);
  });
});

describe("F-5: the world boundary can draw a fallback and try again (FR-026, NFR-4, AC-027)", () => {
  it("draws nothing in the failed state when it has no fallback, exactly as before, and its children otherwise", () => {
    expect(WorldBoundary.getDerivedStateFromError()).toEqual({ failed: true });
    const failed = new WorldBoundary({ children: "world" });
    failed.state = { failed: true };
    expect(failed.render()).toBeNull();
    expect(new WorldBoundary({ children: "world" }).render()).toBe("world");
  });

  it("draws the fallback in the failed state, the children when it is not failed", () => {
    const boundary = new WorldBoundary({ children: "city", fallback: "open country" });
    expect(boundary.render()).toBe("city");
    boundary.state = { failed: true };
    expect(boundary.render()).toBe("open country");
  });

  it("clears a failed state when the reset key changes, and leaves it when the key is the same", () => {
    expect(WorldBoundary.getDerivedStateFromProps({ resetKey: "b" }, { failed: true, key: "a" })).toEqual({ failed: false, key: "b" });
    expect(WorldBoundary.getDerivedStateFromProps({ resetKey: "a" }, { failed: true, key: "a" })).toBeNull();
    expect(WorldBoundary.getDerivedStateFromProps({}, { failed: true })).toBeNull();
    const first = {};
    expect(WorldBoundary.getDerivedStateFromProps({ resetKey: first }, { failed: false, key: first })).toBeNull();
  });
});
