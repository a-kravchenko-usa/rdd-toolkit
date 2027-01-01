import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { worldOfArea } from "../../src/world/city.js";
import { factsOf } from "../../src/world/facts.js";
import type { AreaView } from "../../src/world/view.js";
import { outlineOf } from "../../src/workbench/index.js";
import { INCOMPLETE, areaMissing, documentWords, hiddenWords, noEntries } from "../../src/workbench/words.js";
import { everything, generated } from "./project.js";

// Story v3.2/002, slice 5 (VC-03 in part; FR-012; AC-011): no sentence of the Workbench names a thing of the world.

const WORLD = /\b(planet|city|cities|building|cloud|kite|tree|rocket|satellite|letter|world|height|heights)s?\b/i;
const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "workbench");

describe("the words", () => {
  it("say how much was read and what is missing", () => {
    expect(documentWords({ count: 1, atLeast: false })).toBe("1 document");
    expect(documentWords({ count: 1, atLeast: true })).toBe("At least 1 document");
    expect(documentWords({ count: 0, atLeast: false })).toBe("0 documents");
    expect([hiddenWords(1), hiddenWords(3)]).toEqual(["1 entry cannot be shown.", "3 entries cannot be shown."]);
    expect(noEntries("knowledge/ongoing")).toBe("knowledge/ongoing has no entries.");
    expect(areaMissing("Ongoing", "knowledge is absent")).toBe("Ongoing cannot be shown: knowledge is absent.");
  });

  it("name nothing of the world, in any row of any project, nor in a sentence written here", () => {
    expect([INCOMPLETE, areaMissing("Ongoing", "x")].join(" ")).not.toMatch(WORLD);
    for (const project of [everything(), ...Array.from({ length: 200 }, (_, seed) => generated(seed))]) {
      const world = worldOfArea(true, project.knowledge as AreaView, factsOf(project.records), false);
      const all = new Set<string>();
      const add = (): void => { for (const row of outlineOf(world, { area: project.knowledge as AreaView, unfolded: all, readme: true })) if (row.unfolded !== undefined) all.add(row.path); };
      for (let depth = 0; depth < 6; depth++) add();
      const said = outlineOf(world, { area: project.knowledge as AreaView, unfolded: all, readme: true }).flatMap(({ words, notes, unknown }) => [words, ...(notes ?? []), unknown ?? ""]).join("\n");
      expect(said).not.toMatch(WORLD);
    }
    for (const name of readdirSync(source)) {
      const code = readFileSync(path.join(source, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").replace(/^import .*$/gm, "").replace(/^export .* from .*$/gm, "");
      // every string in its order, so that what stands between two of them is not taken for one; a sentence has a space
      for (const [, text = ""] of code.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) if (text.includes(" ")) expect(text, name).not.toMatch(WORLD);
    }
  });
});
