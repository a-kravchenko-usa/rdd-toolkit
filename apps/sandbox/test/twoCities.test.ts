import { describe, expect, it } from "vitest";
import { cities, cityOrder, levelEntries, nodeIn, pathWithin, roleOf } from "../src/experiments/04-two-cities/cities.js";
import { citySeparation, framesAt, globalOf, trackOf } from "../src/world.js";
import { defaultParams, maxOffset, place, type LayoutParams } from "../src/world.js";

const views = [{ width: 800, height: 500 }, { width: 1440, height: 900 }, { width: 1920, height: 1200 }, { width: 2560, height: 1600 }];
const variants: Partial<LayoutParams>[] = [{}, { spacing: 30 }, { spacing: 220, thickness: 110 }, { radius: 500 }, { radius: 5000 }, { edge: 520, radius: 800 }];

describe("the two cities as data", () => {
  it("opens with Ongoing first and gives each city a sign before its contents", () => {
    expect(cityOrder).toEqual(["ongoing", "fundamental"]);
    for (const id of cityOrder) {
      const entries = levelEntries(id, []);
      expect(roleOf(entries[0]!)).toBe("sign");
      expect(entries[0]!.name).toBe(cities[id].name);
      expect(entries.slice(1).some((entry) => roleOf(entry) === "sign")).toBe(false);
      expect(entries.filter((entry) => roleOf(entry) !== "action")).toHaveLength(1 + cities[id].root.children.length + cities[id].root.files.length);
    }
  });

  it("makes Ongoing's versions buildings, and stands only the same-named version hub as a rocket", () => {
    const versions = levelEntries("ongoing", []).slice(1).filter((entry) => roleOf(entry) !== "action");
    expect(versions.every((entry) => entry.kind === "folder" && roleOf(entry) === "folder")).toBe(true);
    for (const v of versions) {
      const inside = levelEntries("ongoing", [v.name]);
      expect(inside[0]!.name).toBe(`${v.name}.md`);
      expect(roleOf(inside[0]!)).toBe("rocket");
      expect(inside.filter((entry) => roleOf(entry) === "rocket")).toHaveLength(1);
      // the real layout: hub, registries, stories
      expect(nodeIn("ongoing", [v.name])!.files.map((f) => f.name)).toEqual(expect.arrayContaining([`${v.name}.md`, "ISSUES.md", "RELEASE-BLOCKERS.md"]));
      expect(nodeIn("ongoing", [v.name])!.children.map((c) => c.name)).toContain("stories");
    }
  });

  it("does not stand a rocket anywhere else (not in Fundamental, not in stories, not for a same-named file deeper down)", () => {
    const walk = (city: "ongoing" | "fundamental", path: string[], found: string[]): void => {
      const node = nodeIn(city, path)!;
      for (const entry of levelEntries(city, path)) if (roleOf(entry) === "rocket") found.push(`${path.join("/")}:${entry.name}`);
      for (const child of node.children) walk(city, [...path, child.name], found);
    };
    const ongoing: string[] = [];
    walk("ongoing", [], ongoing);
    expect(ongoing).toHaveLength(cities.ongoing.root.children.length);
    const fundamental: string[] = [];
    walk("fundamental", [], fundamental);
    expect(fundamental).toEqual([]);
  });

  it("sizes Ongoing's buildings by how much is inside them, and resolves ids back to paths", () => {
    const v2 = cities.ongoing.root.children.find((c) => c.name === "v2")!;
    const v3 = cities.ongoing.root.children.find((c) => c.name === "v3")!;
    expect(v2.docs).toBeGreaterThan(v3.docs);
    expect(pathWithin("ongoing", v2.children[0]!.id)).toEqual(["v2", v2.children[0]!.name]);
    expect(pathWithin("fundamental", "architecture/components")).toEqual(["architecture", "components"]);
    expect(nodeIn("ongoing", ["v3", "stories"])).toMatchObject({ children: [], files: [] }); // an empty directory
  });
});

describe("the cities are never in view together", () => {
  it("holds for every scroll position of the whole journey, in any viewport and with any geometry the controls allow", () => {
    for (const view of views) {
      for (const variant of variants) {
        const p = { ...defaultParams, ...variant };
        const o = levelEntries("ongoing", []);
        const f = levelEntries("fundamental", []);
        const track = trackOf(o.length, view, p);
        expect(track.gf - track.lo).toBe(citySeparation(view, p));
        // the whole way from "Ongoing's end" to "Fundamental's start" and a stretch beyond either end
        for (let g = track.lo - 120; g <= track.gf + 120; g += 7) {
          const frames = framesAt(track, g);
          const seenO = place(o, p, view, frames.ongoing).length;
          const seenF = place(f, p, view, frames.fundamental).length;
          expect(seenO > 0 && seenF > 0, `view ${view.width}x${view.height} ${JSON.stringify(variant)} g=${g}`).toBe(false);
        }
      }
    }
  });

  it("really does sweep Ongoing away and bring Fundamental's sign in (there is a moment with neither)", () => {
    const view = views[1]!;
    const o = levelEntries("ongoing", []);
    const f = levelEntries("fundamental", []);
    const track = trackOf(o.length, view, defaultParams);
    expect(place(o, defaultParams, view, track.lo).length).toBeGreaterThan(0); // at Ongoing's end, Ongoing is in view
    expect(place(f, defaultParams, view, track.lo - track.gf).length).toBe(0);
    expect(place(f, defaultParams, view, 0).length).toBeGreaterThan(0); // at Fundamental's start, it is
    const middle = (track.lo + track.gf) / 2;
    expect(place(o, defaultParams, view, middle).length + place(f, defaultParams, view, middle - track.gf).length).toBe(0);
  });

  it("keeps a city's own offsets consistent with the global position", () => {
    const track = trackOf(5, views[1]!, defaultParams);
    expect(globalOf(track, "ongoing", 100)).toBe(100);
    expect(framesAt(track, globalOf(track, "fundamental", 0)).fundamental).toBe(0);
    expect(maxOffset(5, defaultParams)).toBe(track.lo);
  });
});
