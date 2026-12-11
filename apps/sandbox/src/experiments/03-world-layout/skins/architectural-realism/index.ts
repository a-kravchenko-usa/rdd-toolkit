import type { WorldSkin } from "../../skin.js";
import { sortItems } from "../shared/box.js";
import { label } from "./label.js";
import { chrome } from "./palette.js";
import { background, environment, terrain } from "./scenery.js";
import { billboard, building } from "./structures.js";

// Architectural realism (art direction #5) as a world skin: scenery (sky, terrain, props), structures (buildings, billboards) and labels.
export const architecturalRealism: WorldSkin = {
  id: "architectural-realism",
  title: "Architectural realism",
  description: "curtain-wall glass towers reflecting one sky, concrete, strata under a paved rim; sober fascia labels; day and night",
  chrome,
  background,
  terrain,
  environment,
  building,
  billboard,
  label,
  sortItems,
};
