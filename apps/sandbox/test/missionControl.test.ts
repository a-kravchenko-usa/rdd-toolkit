import { describe, expect, it } from "vitest";
import { ongoingNodeAt, ongoingRoot } from "../src/experiments/03-world-layout/ongoing/data.js";
import { MIN_CENTER, MIN_RIBBON, MIN_WINDOW, defaultLayout, moduleHeightIn, moduleRoom, regionsOf } from "../src/experiments/03-world-layout/mission/layout.js";
import { isStoryDirectory, modulesOf, stageSummary, storyStages } from "../src/experiments/03-world-layout/mission/modules.js";
import { panoramaSky } from "../src/experiments/03-world-layout/mission/panoramaSky.js";
import { closeDoc, closeTerminal, emptyWorkspace, isEmptyWorkspace, isSplit, openDoc, openTerminal, setMode, setRatio, swapSides, toggleTerminal } from "../src/experiments/03-world-layout/mission/workspaceState.js";
import { planetOf, defaultParams } from "../src/experiments/03-world-layout/geometry.js";
import { skyAt } from "../src/experiments/03-world-layout/sky.js";

const view = { width: 1440, height: 900 };
const stories = ongoingNodeAt(["stories"])!;
const story = (prefix: string) => stories.children.find((child) => child.name.startsWith(prefix))!;

describe("mission control regions", () => {
  it("starts at 15 / 70 / 15 percent of the viewport", () => {
    const r = regionsOf(900, defaultLayout);
    expect(r.window).toBe(135);
    expect(r.ribbon).toBe(135);
    expect(r.center).toBe(630);
    expect(r.center / 900).toBeCloseTo(0.7, 5);
  });

  it("gives the central display whatever the other two leave", () => {
    for (const [windowPct, ribbonPct] of [[8, 10], [20, 25], [35, 35]] as const) {
      const r = regionsOf(1000, { ...defaultLayout, windowPct, ribbonPct });
      expect(r.window + r.ribbon + r.center).toBe(1000);
    }
    expect(regionsOf(1000, { ...defaultLayout, windowPct: 10 }).window).toBe(100);
  });

  it("never lets a region fall under its minimum, nor starves the display on a short viewport", () => {
    const tiny = regionsOf(1000, { ...defaultLayout, windowPct: 1, ribbonPct: 1 });
    expect(tiny.window).toBe(MIN_WINDOW);
    expect(tiny.ribbon).toBe(MIN_RIBBON);
    const short = regionsOf(420, { ...defaultLayout, windowPct: 35, ribbonPct: 35 });
    expect(short.center).toBeGreaterThanOrEqual(MIN_CENTER - 2);
    expect(short.window + short.ribbon + short.center).toBe(420);
  });

  it("keeps a module inside the ribbon", () => {
    expect(moduleHeightIn(80, 135)).toBe(80); // the default fits the default ribbon
    expect(moduleHeightIn(200, 135)).toBe(moduleRoom(135));
    expect(moduleRoom(135)).toBeLessThan(135);
  });
});

describe("ribbon modules", () => {
  it("lists directories first, then Markdown files, and nothing else", () => {
    const modules = modulesOf(ongoingRoot);
    const firstDoc = modules.findIndex((m) => m.kind === "doc");
    expect(firstDoc).toBeGreaterThan(0);
    expect(modules.slice(0, firstDoc).every((m) => m.kind === "dir")).toBe(true);
    expect(modules.slice(firstDoc).every((m) => m.kind === "doc")).toBe(true);
    expect(modules).toHaveLength(ongoingRoot.children.length + ongoingRoot.files.length);
    expect(modules.filter((m) => m.kind === "dir").map((m) => m.name)).toEqual(ongoingRoot.children.map((c) => c.name));
  });

  it("gives stage indicators to Story directories only, never to ordinary ones", () => {
    const storyModules = modulesOf(stories);
    expect(storyModules.filter((m) => m.kind === "dir").every((m) => m.kind === "dir" && m.stages?.length === 5)).toBe(true);
    for (const m of modulesOf(ongoingRoot)) expect(m.kind === "dir" && m.stages !== undefined).toBe(false);
    const inside = modulesOf(story("003"));
    expect(inside.every((m) => m.kind === "doc" || m.stages === undefined)).toBe(true);
    expect(isStoryDirectory("stories", "012-skin-system")).toBe(true);
    expect(isStoryDirectory("stories", "notes")).toBe(false);
    expect(isStoryDirectory("decisions", "001-x")).toBe(false);
  });

  it("derives mock stages from the phase documents", () => {
    expect(storyStages(story("002"))).toEqual(["done", "done", "done", "done", "done"]); // all five documents: closed
    expect(storyStages(story("006"))).toEqual(["done", "done", "done", "active", "pending"]); // four documents: implementing
    expect(storyStages(story("014"))).toEqual(["active", "pending", "pending", "pending", "pending"]);
    expect(storyStages(story("020"))).toEqual(["pending", "pending", "pending", "pending", "pending"]); // none
    expect(stageSummary(storyStages(story("002")))).toBe("closed");
    expect(stageSummary(storyStages(story("006")))).toBe("implement");
    expect(stageSummary(storyStages(story("020")))).toBe("not started");
  });

  it("marks a directory with nothing in it as empty (it cannot be entered)", () => {
    const empty = modulesOf(story("007")).find((m) => m.kind === "dir" && m.name === "reviews");
    expect(empty).toMatchObject({ kind: "dir", empty: true, folders: 0, files: 0 });
    const full = modulesOf(ongoingRoot).find((m) => m.kind === "dir" && m.name === "stories");
    expect(full).toMatchObject({ kind: "dir", empty: false });
  });
});

describe("working display state", () => {
  it("opens a document and a terminal side by side, and closing either returns to one pane", () => {
    let s = emptyWorkspace;
    expect(isEmptyWorkspace(s)).toBe(true);
    s = openDoc(s, "a.md");
    expect(isSplit(s)).toBe(false);
    s = openTerminal(s);
    expect(isSplit(s)).toBe(true);
    s = closeDoc(s);
    expect(isSplit(s)).toBe(false);
    expect(s.terminal).toBe(true);
    s = closeTerminal(s);
    expect(isEmptyWorkspace(s)).toBe(true);
  });

  it("replaces the document in place and keeps the chosen mode", () => {
    let s = openDoc(emptyWorkspace, "a.md");
    s = setMode(s, "source");
    s = openDoc(s, "b.md");
    expect(s.doc).toEqual({ fileId: "b.md", mode: "source" });
    expect(setMode(emptyWorkspace, "source")).toBe(emptyWorkspace);
  });

  it("toggles the terminal, swaps the sides and keeps the splitter in range", () => {
    expect(toggleTerminal(toggleTerminal(emptyWorkspace)).terminal).toBe(false);
    expect(swapSides(emptyWorkspace).docSide).toBe("right");
    expect(setRatio(emptyWorkspace, 0.01).ratio).toBe(0.25);
    expect(setRatio(emptyWorkspace, 3).ratio).toBe(0.75);
    expect(setRatio(emptyWorkspace, 0.4).ratio).toBe(0.4);
  });
});

describe("panoramic window sky", () => {
  const planet = planetOf(defaultParams, view);
  const at = (hour: number) => panoramaSky(skyAt(hour, view, planet), 1440, 135, 88);

  it("keeps the world's light and only moves the bodies", () => {
    const base = skyAt(12, view, planet);
    const p = at(12);
    expect(p.daylight).toBe(base.daylight);
    expect(p.stars).toBe(base.stars);
    expect(p.ambientWindows).toBe(base.ambientWindows);
  });

  it("rises the sun at the left, peaks it in the middle, sets it at the right, and hides it by night", () => {
    expect(at(6).sun.x).toBeCloseTo(1440 * 0.08, 0);
    expect(at(12).sun.x).toBeCloseTo(720, 0);
    expect(at(18).sun.x).toBeCloseTo(1440 * 0.92, 0);
    expect(at(12).sun.y).toBeLessThan(at(7).sun.y);
    expect(at(0).sun.h).toBeLessThan(-0.9);
    expect(at(0).moon.h).toBeGreaterThan(0.9); // the moon is half a day behind the sun
    for (let hour = 0; hour <= 24; hour++) {
      const { sun, moon } = at(hour);
      for (const body of [sun, moon]) {
        expect(body.x).toBeGreaterThanOrEqual(0);
        expect(body.x).toBeLessThanOrEqual(1440);
        if (body.h >= 0) expect(body.y).toBeLessThanOrEqual(88 + 1e-6); // above the horizon line while up
      }
    }
  });
});
