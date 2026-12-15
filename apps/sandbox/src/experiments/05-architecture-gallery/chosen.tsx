// The designs the Product Owner chose in the architecture gallery (2026-12-13), applied to a world. One place says which of the world's
// objects were redrawn and how, so that every Sandbox case that draws a city shows the same choices. It wraps a skin and the case's own
// "which object is this" function: a redrawn object is drawn by the skin with these drawings instead of by the foundation.

import type { ReactNode } from "react";
import { acceptanceOf, foreshortening, kitOf, type Placed, type SceneContext, type WorldObject, type WorldSkin } from "../../world.js";
import { blockersBoard } from "./blockersBoard.js";
import { certificateBoard } from "./certificateBoard.js";
import { ARCH, CROWN, headquartersBuilding, headquartersHeight } from "./headquartersBuilding.js";
import { issuesBoard } from "./issuesBoard.js";
import { journalBoard } from "./journalBoard.js";
import { DECK, lookoutBuilding, lookoutHeight } from "./lookoutBuilding.js";
import { patchedHouse, patchedHouseLabel } from "./patchedHouse.js";
import { planBoard } from "./planBoard.js";
import { repairShop, repairShopLabel } from "./repairShop.js";
import { sandboxEasel } from "./sandboxEasel.js";
import { storyHubBoard } from "./storyHubBoard.js";
import { tasksBoard } from "./tasksBoard.js";
import { versionHubBoard, type HubState } from "./versionHubBoard.js";

/** What the world does not say and a drawing shows. */
export interface More {
  /** Open Release Blockers of the version a beacon belongs to, when known. */
  blockers?: number | undefined;
}

/** The chosen drawing of an object, or undefined when the gallery left that object as it was. */
export function chosenDrawing(object: WorldObject, b: Placed, ctx: SceneContext, more: More = {}): ReactNode | undefined {
  const stem = b.name.replace(/\.md$/i, "");
  switch (object.kind) {
    case "headquarters": return headquartersBuilding(b, ctx);
    case "version-craft": {
      const state: HubState = object.state === "released" ? "released" : object.state === "in-development" ? "development" : "unknown";
      return versionHubBoard(b, ctx, { name: stem, state });
    }
    case "control-console": return storyHubBoard(b, ctx, { folder: stem, stages: object.stages });
    case "drafting-station": return planBoard(b, ctx);
    case "glass-laboratory": return sandboxEasel(b, ctx);
    case "tasks-station": return tasksBoard(b, ctx, object.slices);
    case "implementation-journal": return journalBoard(b, ctx);
    case "acceptance-certificate": return certificateBoard(b, ctx, acceptanceOf(object.stages));
    case "notice-board": return issuesBoard(b, ctx, object.open);
    case "warning-beacon": return blockersBoard(b, ctx, object.state ?? "unknown", more.blockers);
    case "repair-workshop": return repairShop(b, ctx);
    case "repair-bay": return patchedHouse(b, ctx);
    case "observation-tower": return lookoutBuilding(b, ctx);
    default: return undefined;
  }
}

/** Where a billboard's panel begins is where a framed document should begin too, clear of the trees: how much further out its stays go. */
export const RAISE = 40;

function raised(object: WorldObject, b: Placed, ctx: SceneContext, more: More): ReactNode {
  const k = kitOf(b, foreshortening(b, ctx));
  const up = RAISE * k.sx;
  const lifted = { ...b, base: { x: b.base.x + Math.cos(b.angle) * up, y: b.base.y + Math.sin(b.angle) * up } };
  return (
    <>
      <g transform={k.tf}>
        <path d={`M0 -18H${RAISE}M0 18H${RAISE}`} stroke={ctx.theme === "dark" ? "#6d6890" : "#c9b8b4"} strokeWidth="3" strokeLinecap="round" />
      </g>
      {chosenDrawing(object, lifted, ctx, more)}
    </>
  );
}

/** A redrawn building's name, where the usual spot would lie over what is drawn; undefined to leave the skin's own label. */
function chosenLabel(object: WorldObject, b: Placed, ctx: SceneContext, skin: WorldSkin, name: string): ReactNode | undefined {
  const sx = foreshortening(b, ctx);
  /** The skin's own label, between `from` and `to` of the building's height at rest (the label itself begins about 22 up). */
  const between = (from: number, to: number) => {
    const lift = (from - 22) * sx;
    return skin.label({ ...b, base: { x: b.base.x + Math.cos(b.angle) * lift, y: b.base.y + Math.sin(b.angle) * lift }, length: (to - (from - 22)) * sx }, ctx, name);
  };
  switch (object.kind) {
    case "headquarters": return between(ARCH, headquartersHeight(b, ctx) - CROWN);
    case "observation-tower": return between(22, lookoutHeight(b, ctx) - DECK);
    case "repair-workshop": return repairShopLabel(b, ctx);
    // the problem's number is on the plaster, so the label says only the rest
    case "repair-bay": return patchedHouseLabel(b, ctx);
    default: return undefined;
  }
}

/** The skin and the object lookup of a world with the chosen designs applied. */
export function redrawn(skin: WorldSkin, objectOf: (b: Placed) => WorldObject | undefined, moreOf: (b: Placed) => More = () => ({})): { skin: WorldSkin; objectOf: (b: Placed) => WorldObject | undefined } {
  /** The object, when it is one the gallery redrew. */
  const chosen = (b: Placed): WorldObject | undefined => {
    const object = objectOf(b);
    return object !== undefined && REDRAWN.has(object.kind) ? object : undefined;
  };
  return {
    skin: {
      ...skin,
      building: (b, ctx) => {
        const object = chosen(b);
        return object === undefined ? skin.building(b, ctx) : chosenDrawing(object, b, ctx, moreOf(b));
      },
      billboard: (b, ctx) => {
        const object = chosen(b);
        if (object === undefined) return skin.billboard(b, ctx);
        // the easel stands on its own legs; every other document is raised to where a billboard's panel begins
        return object.kind === "glass-laboratory" ? chosenDrawing(object, b, ctx, moreOf(b)) : raised(object, b, ctx, moreOf(b));
      },
      label: (b, ctx, name) => {
        const object = chosen(b);
        return (object === undefined ? undefined : chosenLabel(object, b, ctx, skin, name)) ?? skin.label(b, ctx, name);
      },
    },
    // the foundation is told nothing of a redrawn object, so it asks the skin for it
    objectOf: (b) => (chosen(b) === undefined ? objectOf(b) : undefined),
  };
}

const REDRAWN: ReadonlySet<string> = new Set<WorldObject["kind"]>([
  "headquarters", "version-craft", "control-console", "drafting-station", "glass-laboratory", "tasks-station", "implementation-journal", "acceptance-certificate", "notice-board", "warning-beacon", "repair-workshop", "repair-bay", "observation-tower",
]);
