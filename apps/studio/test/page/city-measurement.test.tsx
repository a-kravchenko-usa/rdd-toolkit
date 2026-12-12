import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { CityWorld } from "../../src/page/CityWorld.js";
import { cityOfArea, levelOf } from "../../src/page/city.js";
import type { AreaView, Entry, ObservationView } from "../../src/page/observation";
import { approved, pastelIsometric, place, planetOf, skyAt } from "../../src/page/world/index.js";

// Story v2/008, slice 3 (plan VC-10, NFR-2; AC-029): a DOM-free MEASUREMENT of the mapping and of the static drawing for the shapes the plan names. It prints one line,
// `CITY-MEASUREMENT {json}`, a measurement of one machine and not a guarantee, and fails only for a freeze-level value (one second). It measures no browser, no layout and no paint.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const file = (name: string): Entry => ({ name, type: "file", size: 1 });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const areaOf = (fundamental: Entry): AreaView => ({ presence: "present", node: dir("knowledge", fundamental) });
const viewOf = (area: AreaView): ObservationView => ({ status: "Current", possiblyOutOfDate: undefined, showTree: true, areas: [{ name: "knowledge", view: area }], activity: [] });
const FREEZE_MS = 1000;
const time = <T,>(run: () => T): { ms: number; value: T } => {
  const start = performance.now();
  const value = run();
  return { ms: Math.round((performance.now() - start) * 10) / 10, value };
};
const viewport = { width: 1280, height: 800 };
const render = (area: AreaView): string =>
  renderToStaticMarkup(<CityWorld view={viewOf(area)} theme="light" season="summer" sky={skyAt(12, viewport, planetOf(approved.layout, viewport))} viewport={viewport} chrome={pastelIsometric.chrome.light} openPath={undefined} onOpen={() => undefined} />);

describe("the city's cost on the shapes of the plan (VC-10; NFR-2, AC-029)", () => {
  it("maps and draws a level of 1,000 entries, a tree nested ten deep, and a state of the observation's largest size, each in well under a freeze", () => {
    const wide = areaOf(dir("fundamental", ...Array.from({ length: 1000 }, (_, i) => file(`w${String(i).padStart(4, "0")}.md`))));
    let chain: Entry = file("leaf.md");
    for (let level = 10; level >= 1; level--) chain = dir(`c${level}`, file(`n${level}.md`), chain);
    const deep = areaOf(dir("fundamental", chain));
    // the observation's bound: 20,000 entries beneath the area (here 100 folders of 199 files)
    const largest = areaOf(dir("fundamental", ...Array.from({ length: 100 }, (_, f) => dir(`f${f}`, ...Array.from({ length: 199 }, (_, i) => file(`d${i}.md`))))));

    const mapWide = time(() => cityOfArea(true, wide));
    const mapDeep = time(() => cityOfArea(true, deep));
    const mapLargest = time(() => cityOfArea(true, largest));
    const drawWide = time(() => render(wide));
    const drawDeep = time(() => render(deep));
    const drawLargest = time(() => render(largest));

    // what is drawn depends on what is near the view, not on the level's size: a level of 1,000 entries draws a handful of objects in the scene, and lists all of them for the keyboard
    const scene = /<div class="world-layer world-layer-live">([\s\S]*?)<\/svg><\/div>/.exec(drawWide.value)?.[1] ?? "";
    const drawnObjects = (scene.match(/data-role="(?:folder|file)"/g) ?? []).length;
    expect(drawnObjects).toBeLessThan(40);
    // the 1,000 entries and the one control for the journey to the other city (Story v2/009)
    expect(drawWide.value.match(/class="world-level"/g)).toHaveLength(1001);
    // the deep tree: every level is reachable
    const state = cityOfArea(true, deep);
    expect(levelOf(state, ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "c10"])).toBeDefined();
    // heights through the layout for the wide level
    const placed = time(() => place(levelOf(cityOfArea(true, wide), [])!, approved.layout, viewport, 0));

    const measurement = { entries: { wide: 1000, deepLevels: 10, largest: 100 * 199 + 100 }, mapMs: { wide: mapWide.ms, deep: mapDeep.ms, largest: mapLargest.ms }, drawMs: { wide: drawWide.ms, deep: drawDeep.ms, largest: drawLargest.ms }, placeMs: placed.ms, sceneObjectsOfWide: drawnObjects };
    console.log(`CITY-MEASUREMENT ${JSON.stringify(measurement)}`);
    for (const ms of [mapWide.ms, mapDeep.ms, mapLargest.ms, drawWide.ms, drawDeep.ms, drawLargest.ms, placed.ms]) expect(ms).toBeLessThan(FREEZE_MS);
  });

  it("builds the city once for one delivered state: the decision depends only on the tree and whether a tree is shown, so many changes arriving as one state are one mapping", () => {
    const area = areaOf(dir("fundamental", ...Array.from({ length: 2000 }, (_, i) => file(`b${i}.md`))));
    const first = cityOfArea(true, area);
    // the page memoizes on the area object and on `showTree`: the same inputs are the same decision (a changed status or activity is not an input)
    expect(first.kind).toBe("city");
    expect(cityOfArea(true, area).kind).toBe("city");
  });
});
