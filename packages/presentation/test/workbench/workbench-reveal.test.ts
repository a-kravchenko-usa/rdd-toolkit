import { describe, expect, it } from "vitest";
import { worldOfArea, type WorldState } from "../../src/world/city.js";
import { factsOf } from "../../src/world/facts.js";
import type { AreaView } from "../../src/world/view.js";
import { leadOf, outlineOf, rowOf, wayTo } from "../../src/workbench/index.js";
import { V, everything, file, folder, generated, snapshot } from "./project.js";

// Story v3.2/002, slice 8 (VC-03 in part; FR-041; AC-038): where a search result leads in the Knowledge tree. The rule is the world's (`target.test.ts`); here are its words and that its row is there.

const worldOf = (project: ReturnType<typeof everything>): WorldState => worldOfArea(true, project.knowledge as AreaView, factsOf(project.records), false);
const world = worldOf(everything());

describe("a chosen result", () => {
  it("is shown in the tree, and a document is opened too", () => {
    expect(leadOf(world, { path: `${V}/stories`, kind: "folder" })).toEqual({ kind: "show", path: `${V}/stories`, document: false });
    expect(leadOf(world, { path: `${V}/stories/002-bare`, kind: "folder" })).toEqual({ kind: "show", path: `${V}/stories/002-bare`, document: false });
    for (const kind of ["document", "text"]) expect(leadOf(world, { path: `${V}/stories/001-lantern/02-plan.md`, kind })).toEqual({ kind: "show", path: `${V}/stories/001-lantern/02-plan.md`, document: true });
    expect(leadOf(world, { path: "knowledge/fundamental", kind: "folder" })).toMatchObject({ kind: "show", path: "knowledge/fundamental" });
  });
  it("outside both areas opens, or is explained, and one that is gone is said to be gone: in words that name nothing of the world", () => {
    expect(leadOf(world, { path: "knowledge/GLOSSARY.md", kind: "document" })).toEqual({ kind: "open", path: "knowledge/GLOSSARY.md" });
    expect(leadOf(world, { path: "knowledge/notes", kind: "folder" })).toEqual({ kind: "say", words: "It stands outside Ongoing and Fundamental." });
    expect(leadOf(world, { path: `${V}/stories/009-gone.md`, kind: "document" })).toEqual({ kind: "say", words: "009-gone.md is no longer there." });
    const half = worldOf(snapshot([folder("v1", [file("v1.md")])], undefined, {}));
    expect(leadOf(half, { path: "knowledge/fundamental/a.md", kind: "document" })).toEqual({ kind: "say", words: "a.md cannot be shown: its area cannot be read now." });
  });
  it("has its row once its way is unfolded, for every entry of 100 generated projects", () => {
    let found = 0;
    for (let seed = 0; seed < 100; seed++) {
      const project = generated(seed);
      const now = worldOf(project);
      for (const state of [now.ongoing, now.fundamental]) {
        if (state.kind !== "city") continue;
        for (const [path, info] of state.city.info) {
          if (info.kind !== "folder" && info.kind !== "markdown") continue;
          const lead = leadOf(now, { path, kind: info.kind === "folder" ? "folder" : "document" });
          const way = wayTo(path);
          if (lead.kind !== "show" || way === undefined) { expect([seed, path, lead.kind]).toEqual([seed, path, "show"]); continue; }
          expect(rowOf(outlineOf(now, { area: project.knowledge as AreaView, unfolded: new Set(way.unfold), readme: false }), path)?.path, `${String(seed)} ${path}`).toBe(path);
          found++;
        }
      }
    }
    expect(found).toBeGreaterThan(500);
  });
});
