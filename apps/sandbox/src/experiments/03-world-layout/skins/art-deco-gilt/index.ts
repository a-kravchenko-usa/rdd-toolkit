import type { WorldSkin } from "../../skin.js";
import { sortItems } from "../shared/box.js";
import { label } from "./label.js";
import { chrome } from "./palette.js";
import { background, environment, terrain } from "./scenery.js";
import { billboard, building } from "./structures.js";

// Art Deco gilt (art direction #8) as a world skin: scenery (sky, terrain, props), structures (buildings, billboards) and labels.
export const artDecoGilt: WorldSkin = {
  id: "art-deco-gilt",
  title: "Art Deco gilt",
  description: "emerald lacquer towers with gilt pilasters and stepped crowns, gold plaques for names, gilt arcs in the sky; emerald night and champagne day",
  chrome,
  background,
  terrain,
  environment,
  building,
  billboard,
  label,
  sortItems,
};
