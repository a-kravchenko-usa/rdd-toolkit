import type { ReactNode } from "react";
import { renderObject, type Placed, type SceneContext, type WorldObject, type WorldSkin } from "../../world.js";
import { cities, signCity } from "./cities.js";
import { blockerStateOf, openIssuesOf, storyStagesOf, taskSlicesOf, versionOfHub, versionStateOf } from "./stages.js";
import { symbolOf } from "./symbolMap.js";
import type { Classification } from "./symbols.js";

// The Sandbox side of the symbolic layer: it turns a classification (symbols.ts, the position-and-name recognition of the mock tree) and the MOCK lifecycle data
// (stages.ts) into a `WorldObject` for the visual foundation, which draws it (`renderObject`, Story v2/007). The foundation recognizes nothing and reads no data: this
// file is the consumer's part of that division. Every lookup keeps the baseline's try-and-fall-back-to-"no information" behavior, so a failing lookup leaves the
// object drawn in its neutral state (the specialized geometry) and never replaces it by the generic building.

const guard = <T,>(read: () => T): T | undefined => {
  try {
    return read();
  } catch {
    return undefined;
  }
};

/** The id of the Story a Story's own document belongs to: its id up to the last `/`. */
const storyOfDoc = (id: string): string => id.slice(0, id.lastIndexOf("/"));

/** Which object a classified entry is, with its mock state. `undefined` for the generic fallbacks and for a kind the symbol map does not know. */
export function worldObjectOf(cls: Classification, b: Placed): WorldObject | undefined {
  const entry = symbolOf(cls.kind);
  switch (entry?.symbol) {
    case "city-sign": {
      const city = signCity(b.id);
      return { kind: "city-sign", sign: { city, name: cities[city].name, directory: cities[city].directory } };
    }
    case "headquarters": return { kind: "headquarters" };
    // in development: the rocket (a mission being prepared); released: the satellite (the craft now in orbit)
    case "version-craft": return { kind: "version-craft", state: guard(() => versionStateOf(versionOfHub(b.id) ?? "")) };
    case "factory": return { kind: "factory" };
    case "construction-site": return { kind: "construction-site", stages: guard(() => storyStagesOf(b.id)) };
    case "cargo-terminal": return { kind: "cargo-terminal" };
    case "control-console": return { kind: "control-console", stages: guard(() => storyStagesOf(storyOfDoc(b.id))) };
    case "target-monument": return { kind: "target-monument" };
    case "drafting-station": return { kind: "drafting-station" };
    case "glass-laboratory": return { kind: "glass-laboratory" };
    case "repair-workshop": return { kind: "repair-workshop" };
    case "repair-bay": return { kind: "repair-bay" };
    case "observation-tower": return { kind: "observation-tower" };
    case "tasks-station": return { kind: "tasks-station", slices: guard(() => taskSlicesOf(storyOfDoc(b.id))) };
    case "implementation-journal": return { kind: "implementation-journal" };
    case "acceptance-certificate": return { kind: "acceptance-certificate", stages: guard(() => storyStagesOf(storyOfDoc(b.id))) };
    case "notice-board": return { kind: "notice-board", open: guard(() => openIssuesOf(versionOfHub(b.id))) };
    case "warning-beacon": return { kind: "warning-beacon", state: guard(() => blockerStateOf(versionOfHub(b.id))) };
    case "ghost-building": return { kind: "ghost-building" };
    case "launchpad": return { kind: "launchpad" };
    case "file-marker": return { kind: "file-marker" };
    default: return undefined; // "skyscraper", "billboard", or a kind the map does not know
  }
}

/**
 * What to draw for a classified entry. Total, as the foundation's `renderObject` is: an unknown kind, or any error while drawing, falls back to the generic building or
 * billboard (after one redraw in the neutral state), so nothing ever disappears.
 */
export function renderSymbol(cls: Classification, b: Placed, ctx: SceneContext, skin: WorldSkin, rocketUnit: number): ReactNode {
  let object: WorldObject | undefined;
  try {
    object = worldObjectOf(cls, b);
  } catch {
    object = undefined;
  }
  return renderObject(object, b, ctx, skin, rocketUnit);
}
