import { describe, expect, it } from "vitest";
import { FUNDAMENTAL_CITY, ONGOING_CITY, buildCity, isPlaceholder } from "../../src/world/city.js";
import type { Entry } from "../../src/world/view.js";

// Issue Q-030: the empty `.gitkeep` that `rdd init` leaves so that Git keeps an empty folder is not content. The world draws nothing for it; one that holds anything is a file like any other.

const file = (name: string, size: number | undefined): Entry => ({ name, type: "file", ...(size === undefined ? {} : { size }) });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const level = (city: ReturnType<typeof buildCity>, base: string, ...path: string[]): string[] => (city.levels.get(path.join("/")) ?? []).map((entry) => entry.id.slice(base.length + 1));

describe("what counts as the placeholder", () => {
  it.each([
    [file(".gitkeep", 0), true],
    [file(".gitkeep", 1), false],
    [file(".gitkeep", undefined), false],
    [file(".gitkeep.md", 0), false],
    [file("gitkeep", 0), false],
    [file(".gitignore", 0), false],
    [dir(".gitkeep"), false],
    [{ name: ".gitkeep", type: "symbolic" as const, size: 0 }, false],
  ])("%j is a placeholder: %s", (entry, expected) => {
    expect(isPlaceholder(entry)).toBe(expected);
  });
});

describe("a folder that holds only the placeholder (Q-030)", () => {
  const ongoing = (...stories: Entry[]) => dir("ongoing", dir("v1", file("v1.md", 10), dir("stories", file(".gitkeep", 0), ...stories)));

  it("reads as empty, as without the file, and is entered only where the action stands", () => {
    const withFile = buildCity(ongoing(), ONGOING_CITY);
    const without = buildCity(dir("ongoing", dir("v1", file("v1.md", 10), dir("stories"))), ONGOING_CITY);
    const info = (city: ReturnType<typeof buildCity>) => city.info.get(`${ONGOING_CITY.path}/v1/stories`);
    expect(info(withFile)).toEqual(info(without));
    expect(info(withFile)).toMatchObject({ kind: "folder", bare: true });
    expect(level(withFile, ONGOING_CITY.path, "v1")).toEqual(level(without, ONGOING_CITY.path, "v1"));
    expect([...withFile.info.keys()].some((id) => id.endsWith(".gitkeep"))).toBe(false);
  });

  it("draws the Stories and not the placeholder beside them", () => {
    const city = buildCity(ongoing(dir("001-a", file("001-a.md", 10))), ONGOING_CITY);
    expect(level(city, ONGOING_CITY.path, "v1", "stories")).toEqual(["v1/stories/001-a"]);
    expect([...city.info.keys()].filter((id) => id.includes(".gitkeep"))).toEqual([]);
  });

  it("draws the Fundamental city empty with only the placeholder in it", () => {
    const city = buildCity(dir("fundamental", file(".gitkeep", 0)), FUNDAMENTAL_CITY);
    expect(city.empty).toBe(true);
  });

  it("draws a `.gitkeep` that holds something, or whose size is not known, as the file it is", () => {
    for (const size of [1, undefined]) {
      const city = buildCity(dir("fundamental", file(".gitkeep", size)), FUNDAMENTAL_CITY);
      expect(city.empty, String(size)).toBe(false);
      expect([...city.info.keys()].some((id) => id.endsWith(".gitkeep")), String(size)).toBe(true);
    }
  });
});
