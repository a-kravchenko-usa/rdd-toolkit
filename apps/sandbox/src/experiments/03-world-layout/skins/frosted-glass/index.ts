import { sortItems, type WorldSkin } from "../../../../world.js";
import { label } from "./label.js";
import { chrome } from "./palette.js";
import { background, environment, terrain } from "./scenery.js";
import { billboard, building } from "./structures.js";

// Frosted glass (art direction #9) as a world skin: scenery (sky, terrain, props), structures (buildings, billboards) and labels.
export const frostedGlass: WorldSkin = {
  id: "frosted-glass",
  title: "Frosted glass",
  description: "translucent panes over a soft aurora, luminous rim and rings, frosted name plates, a blurred document window; pastel day and deep violet night",
  chrome,
  background,
  terrain,
  environment,
  building,
  billboard,
  label,
  sortItems,
};
