import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 23 (FR-054, AC-050, TD-1): the product inventory differs from its state at Implement's start only as the Story's recorded delta says, and the delta names every added, removed or relocated
// first-party file with its reason. A difference the register does not explain fails here, and so does a row for a difference that is not there. Nothing third-party changes.
// The Story's folder is found by its name under any version of `knowledge/ongoing`, so that a version transition that moves the Story does not break the guard.

const repository = path.resolve(import.meta.dirname, "..", "..", "..");
const STORY = "shared-presentation-package-and-appearance-export";

function verificationFolder(): string {
  const ongoing = path.join(repository, "knowledge", "ongoing");
  const found: string[] = [];
  for (const version of readdirSync(ongoing, { withFileTypes: true })) {
    if (!version.isDirectory()) continue;
    const stories = path.join(ongoing, version.name, "stories");
    if (!existsSync(stories)) continue;
    for (const story of readdirSync(stories, { withFileTypes: true })) if (story.isDirectory() && story.name.endsWith(`-${STORY}`)) found.push(path.join(stories, story.name, "verification"));
  }
  expect(found, "exactly one folder of the Story holds the register").toHaveLength(1);
  return found[0] as string;
}

interface Inventory {
  components: Array<{ name: string; summary?: string; entries: Array<{ path: string }> } & Record<string, unknown>>;
}
const folder = verificationFolder();
const start = JSON.parse(readFileSync(path.join(folder, "baseline", "inventory-start.json"), "utf8")) as Inventory;
const current = JSON.parse(readFileSync(path.join(repository, "tools", "distribution", "contract", "inventory.json"), "utf8")) as Inventory;
const pathsOf = (inventory: Inventory): Set<string> => new Set(inventory.components.flatMap((component) => component.entries.map((entry) => entry.path)));

interface Row {
  slice: string;
  change: string;
  path: string;
  newPath: string;
  module: string;
  reason: string;
}
const rows: Row[] = readFileSync(path.join(folder, "inventory-delta.md"), "utf8")
  .split("\n")
  .filter((line) => /^\| \d+ \| (Added|Removed|Relocated) \|/.test(line))
  .map((line) => {
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    const strip = (cell: string): string => cell.replace(/^`|`$/g, "");
    return { slice: cells[0] as string, change: cells[1] as string, path: strip(cells[2] as string), newPath: strip(cells[3] as string), module: cells[4] as string, reason: cells[5] as string };
  });

describe("the product inventory against its state at Implement's start (AC-050)", () => {
  it("has a register with rows, from the Story's own record of the starting inventory", () => {
    expect(rows.length).toBeGreaterThan(0);
    expect(pathsOf(start).size).toBe(209);
  });

  it("names a reason and an owning module for every first-party file it adds, removes or relocates", () => {
    for (const row of rows) {
      expect(row.module.length, `${row.path} owner`).toBeGreaterThan(5);
      expect(row.reason.length, `${row.path} reason`).toBeGreaterThan(40);
      if (row.change === "Relocated") expect(row.newPath, row.path).toMatch(/^lib\//);
    }
  });

  it("explains the whole difference: the files added, and the files removed, are exactly the register's", () => {
    const before = pathsOf(start);
    const after = pathsOf(current);
    const added = [...after].filter((item) => !before.has(item)).sort();
    const removed = [...before].filter((item) => !after.has(item)).sort();
    const addedByRegister = rows.filter((row) => row.change === "Added" || row.change === "Relocated").map((row) => (row.change === "Added" ? row.path : row.newPath)).sort();
    const removedByRegister = rows.filter((row) => row.change === "Removed" || row.change === "Relocated").map((row) => row.path).sort();
    expect(added).toEqual(addedByRegister);
    expect(removed).toEqual(removedByRegister);
    expect(new Set(rows.map((row) => `${row.change} ${row.path}`)).size, "no file twice").toBe(rows.length);
  });

  it("changes nothing third-party, no presentation path and no entry's attributes: only first-party components gain or lose entries", () => {
    const first = new Set(["core", "agents", "studio", "methodology"]);
    const byName = (inventory: Inventory): Map<string, Inventory["components"][number]> => new Map(inventory.components.map((component) => [component.name, component]));
    const was = byName(start);
    const is = byName(current);
    expect([...is.keys()]).toEqual([...was.keys()]);
    for (const [name, component] of is) {
      const before = was.get(name) as Inventory["components"][number];
      if (!first.has(name)) {
        expect(component, `${name} is unchanged`).toEqual(before);
        continue;
      }
      const kept = new Map(before.entries.map((entry) => [entry.path, entry]));
      for (const entry of component.entries) if (kept.has(entry.path)) expect(entry, entry.path).toEqual(kept.get(entry.path));
      const others = (item: Inventory["components"][number]): Record<string, unknown> => Object.fromEntries(Object.entries(item).filter(([key]) => key !== "entries"));
      expect(others(component), `${name}'s other fields`).toEqual(others(before));
    }
    expect([...pathsOf(current)].filter((item) => /presentation/i.test(item))).toEqual([]);
  });

  it("would report a planted difference the register does not explain", () => {
    const planted = new Set(pathsOf(current));
    planted.add("lib/core/dist/unexplained.js");
    const before = pathsOf(start);
    const explained = new Set(rows.map((row) => (row.change === "Added" ? row.path : row.newPath)));
    expect([...planted].filter((item) => !before.has(item) && !explained.has(item))).toEqual(["lib/core/dist/unexplained.js"]);
  });
});
