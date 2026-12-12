import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { Breadcrumbs, FloatingWindow, Scene, WorldBoundary, approved, checklistRows, createAnimator, tasksStation, defaultParams, doorOf, paletteOf, pastelIsometric, place, planetOf, useNavigation, type Placed, type SceneContext, type Season, type WorldEntry } from "../../../src/page/world/index.js";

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


// ---- Story v2/009, slice 3 (plan VC-08: F-1 `start`, `reset(city)` and `travelTo`; FR-001, FR-002, FR-026; AC-001, AC-026) ---------------------------------------------------------------------------

describe("F-1 of Story v2/009: the opening city, a reset into a city and a journey by command", () => {
  const both = (city: "ongoing" | "fundamental", path: readonly string[]): readonly WorldEntry[] | undefined =>
    path.length === 0 ? [{ kind: "file", id: `@sign/${city}`, name: city }, folder(`${city}-a`)] : undefined;
  const make = (extra: Record<string, unknown>, act: (nav: ReturnType<typeof useNavigation>) => void = () => undefined) => {
    const scheduled: string[] = [];
    const animator = createAnimator({ now: () => 0, frame: (callback: (now: number) => void) => { scheduled.push("frame"); void callback; return scheduled.length; }, cancelFrame: () => undefined, timeout: () => { scheduled.push("timeout"); return scheduled.length; }, clearTimeout: () => undefined, reducedMotion: () => false });
    const seen: Record<string, unknown> = {};
    let acted = false;
    function Probe() {
      const nav = useNavigation({ levelOf: both, params: approved.layout, turnParams: approved.turn, view, snap: true, travelMs: approved.travelMs, threshold: approved.threshold, animator, ...extra });
      seen["city"] = nav.city;
      seen["travelTo"] = typeof nav.travelTo;
      seen["reset"] = typeof nav.reset;
      // a command is given once (a state change during a static render renders again)
      if (!acted) { acted = true; act(nav); }
      return null;
    }
    renderToStaticMarkup(<Probe />);
    return { seen, scheduled, pending: animator.pending() };
  };

  it("starts in Ongoing as always, in the city it is told to start in, and in the only city when there is one", () => {
    expect(make({}).seen["city"]).toBe("ongoing");
    expect(make({ start: "fundamental" }).seen["city"]).toBe("fundamental");
    expect(make({ start: "ongoing" }).seen["city"]).toBe("ongoing");
    expect(make({ only: "fundamental", start: "ongoing" }).seen["city"]).toBe("fundamental");
  });

  it("offers `reset` (optionally into a city) and `travelTo`, as functions, with nothing scheduled at rest", () => {
    const result = make({});
    expect(result.seen).toMatchObject({ reset: "function", travelTo: "function" });
    expect(result.scheduled).toEqual([]);
    expect(result.pending).toBe(0);
  });

  it("starts the existing journey by command, once, from a root level, and never toward the city in view or when only one city is shown", () => {
    expect(make({}, (nav) => nav.travelTo("fundamental")).pending).toBeGreaterThan(0);
    expect(make({}, (nav) => nav.travelTo("ongoing")).pending).toBe(0);
    expect(make({ only: "ongoing" }, (nav) => nav.travelTo("fundamental")).pending).toBe(0);
    expect(make({ start: "fundamental" }, (nav) => nav.travelTo("ongoing")).pending).toBeGreaterThan(0);
  });
});


// ---- Story v2/009, slice 5 (plan VC-08, the checklist station's dynamic rows; D-8, FR-008, FR-013; AC-008, AC-013, AC-033) -------------------------------------------------------------------------------

describe("the checklist station's rows (D-8)", () => {
  const [station] = placedOf([{ kind: "file", id: "03-tasks.md", name: "03-tasks.md" }]) as [Placed];
  const draw = (slices: readonly boolean[] | undefined, theme: "light" | "dark" = "light", season: Season = "summer"): string =>
    renderToStaticMarkup(<svg>{tasksStation(station, ctx(theme, season, null, [station]), slices)}</svg>);
  const rowsOf = (markup: string): Array<{ index: number; done: boolean; x: number; width: number }> =>
    [...markup.matchAll(/<g data-row="(\d+)" data-done="([01])"><rect x="([\d.-]+)" y="[^"]*" width="([\d.]+)"/g)].map((m) => ({ index: Number(m[1]), done: m[2] === "1", x: Number(m[3]), width: Number(m[4]) }));
  const list = (n: number, done: (i: number) => boolean = () => false): boolean[] => Array.from({ length: n }, (_, i) => done(i));

  it("gives one row per slice up to 15, and above it the first 14 and one row for the rest, done only when all of them are", () => {
    for (const n of [0, 1, 5, 14, 15]) expect(checklistRows(list(n, (i) => i % 2 === 0))).toEqual(list(n, (i) => i % 2 === 0));
    const sixteen = checklistRows(list(16, () => true));
    expect(sixteen).toHaveLength(15);
    expect(sixteen.every(Boolean)).toBe(true);
    const twenty = list(20, (i) => i < 19); // 1 to 19 done, 20 open
    expect(checklistRows(twenty)).toEqual([...list(14, () => true), false]);
    expect(checklistRows(list(20, () => true))[14]).toBe(true);
    expect(checklistRows(list(20, (i) => i !== 16))[14]).toBe(false);
    expect(checklistRows(list(20, (i) => i === 3)).slice(0, 14)).toEqual(list(14, (i) => i === 3));
    const input = list(20, () => true);
    checklistRows(input);
    expect(input).toHaveLength(20);
  });

  it("draws exactly that many rows (15 at most), each ticked only when done, with no row at all when there is no information", () => {
    for (const n of [1, 5, 6, 14, 15]) expect(rowsOf(draw(list(n, (i) => i === 2))).map((r) => r.done), String(n)).toEqual(list(n, (i) => i === 2));
    for (const n of [16, 20, 200]) expect(rowsOf(draw(list(n))), String(n)).toHaveLength(15);
    expect(rowsOf(draw(undefined))).toHaveLength(0);
    // the aggregated row
    expect(rowsOf(draw(list(20, (i) => i < 19))).at(-1)?.done).toBe(false);
    expect(rowsOf(draw(list(20, () => true))).at(-1)?.done).toBe(true);
    // a recorded list of open slices is drawn as rows, and so differs from the neutral board
    expect(draw(list(5))).not.toBe(draw(undefined));
    expect(rowsOf(draw(list(5)))).toHaveLength(5);
  });

  it("keeps the rows apart and in the board at every count, in both themes and four seasons, and draws five rows or fewer exactly as before", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const season of SEASONS) {
        for (const n of [1, 5, 6, 14, 15, 16]) {
          const rows = rowsOf(draw(list(n, (i) => i % 3 === 0), theme, season));
          expect(rows.length, `${theme} ${season} ${n}`).toBe(Math.min(n, 15));
          for (let i = 1; i < rows.length; i++) expect(rows[i]!.x, `${theme} ${season} ${n} row ${i}`).toBeGreaterThanOrEqual(rows[i - 1]!.x + rows[i - 1]!.width);
          for (const row of rows) expect(row.width).toBeGreaterThan(1);
        }
        // up to five rows the marks are the baseline's: the socket is 8 wide
        for (const row of rowsOf(draw(list(5), theme, season))) expect(row.width).toBe(8);
        for (const row of rowsOf(draw(list(1), theme, season))) expect(row.width).toBe(8);
      }
    }
    // the frame, the board, the hard hat and the colors are the same whatever the rows: without its row groups a board of open rows is the neutral board
    const bare = (markup: string): string => markup.replace(/<g data-row="\d+" data-done="0">[\s\S]*?<\/g>/g, "");
    for (const n of [1, 5, 15]) for (const theme of ["light", "dark"] as const) expect(bare(draw(list(n), theme)), `${n} ${theme}`).toBe(draw(undefined, theme));
  });

  it("is deterministic and draws no animation or timer", () => {
    expect(draw(list(15, (i) => i < 7))).toBe(draw(list(15, (i) => i < 7)));
    expect(draw(list(15))).not.toMatch(/<animate|requestAnimationFrame/);
  });
});

describe("a building coming round the limb stays in one layer, uncovered by the ground a little at a time (no jump from under the grass to over it)", () => {
  const sceneOf = (alpha: number): string => {
    const buildings = place([folder("a"), folder("b")], defaultParams, view, 0, { alpha, perspective: approved.turn.perspective, labelFade: 0.25 });
    return renderToStaticMarkup(
      <svg>
        <Scene skin={pastelIsometric} ctx={ctx("light", "summer", null, buildings)} interactive={false} rocketUnit={approved.rocketUnit} objectOf={() => undefined} roleOf={() => "folder"} onOpen={() => undefined} onHover={() => undefined} />
      </svg>,
    );
  };
  const layersOf = (markup: string): string[] => [...markup.matchAll(/data-layer="([a-z-]+)"/g)].map((match) => match[1]!);
  const masksOf = (markup: string): number[] => [...markup.matchAll(/<mask id="[^"]*-(\d+)"/g)].map((match) => Number(match[1]));
  const radiiOf = (markup: string): number[] => [...(/<mask[\s\S]*?<\/mask>/.exec(markup)?.[0] ?? "").matchAll(/<circle[^>]* r="([\d.]+)"/g)].map((match) => Number(match[1]));

  it("draws the far side after the terrain, cut by the ground, and never before it, so that an item never changes layer at the limb", () => {
    const behind = sceneOf(-0.4);
    const layers = layersOf(behind);
    expect(layers.indexOf("terrain")).toBeLessThan(layers.indexOf("buildings"));
    expect(behind).toMatch(/<g mask="url\(#[^)]*\)"><g data-role="folder"/);
    // at rest nothing is behind: no mask at all
    expect(sceneOf(0)).not.toContain("<mask");
  });

  it("covers a far item fully when it is well behind the limb, and less and less as it comes round, with nothing left to hide at the limb", () => {
    const deep = radiiOf(sceneOf(-0.4));
    const nearer = radiiOf(sceneOf(-0.1));
    const almost = radiiOf(sceneOf(-0.005));
    expect(Math.max(...masksOf(sceneOf(-0.4)))).toBe(24);
    expect(Math.max(...deep)).toBe(planet.r); // exactly the terrain's own silhouette
    expect(Math.max(...nearer)).toBeLessThan(Math.max(...deep)); // the cover shrinks away as it comes round
    expect(Math.max(...almost)).toBeLessThan(planet.r - 90); // the body itself has sunk into the planet: none of a building is hidden by it any more
  });

  it("keeps the old order (far side under the terrain) for a skin that cannot say what hides it", () => {
    const plain = { ...pastelIsometric, cover: undefined };
    const buildings = place([folder("a")], defaultParams, view, 0, { alpha: -0.4, perspective: 0.2, labelFade: 0.25 });
    const markup = renderToStaticMarkup(
      <svg>
        <Scene skin={plain} ctx={ctx("light", "summer", null, buildings)} interactive={false} rocketUnit={approved.rocketUnit} objectOf={() => undefined} roleOf={() => "folder"} onOpen={() => undefined} onHover={() => undefined} />
      </svg>,
    );
    const layers = layersOf(markup);
    expect(layers.indexOf("buildings")).toBeLessThan(layers.indexOf("terrain"));
    expect(markup).not.toContain("<mask");
  });
});
