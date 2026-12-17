import type { WorldSkin } from "../skin.js";
import { billboard } from "./billboard.js";
import { sortItems } from "../../primitives/box.js";
import { building } from "./building.js";
import { environment, foreground } from "./environment.js";
import { label } from "./label.js";
import { chrome } from "./palette.js";
import { background } from "./sky.js";
import { cover, terrain } from "./terrain.js";

// Pastel Isometric = one file per concern, composed here. Replacing the look means replacing this object, nothing else.
export const pastelIsometric: WorldSkin = {
  id: "pastel-isometric",
  title: "Pastel Isometric",
  description: "flat-shaded isometric boxes, blush sky, cut-away grass-and-soil planet, soft pill labels, lit windows for selection, pole-and-panel billboards for Markdown files, a flat cream document window",
  chrome,
  background,
  terrain,
  cover,
  environment,
  foreground,
  building,
  billboard,
  label,
  sortItems,
};
