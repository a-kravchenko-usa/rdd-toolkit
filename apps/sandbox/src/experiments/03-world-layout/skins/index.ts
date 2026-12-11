import type { WorldSkin } from "../skin.js";
import { architecturalRealism } from "./architectural-realism/index.js";
import { artDecoGilt } from "./art-deco-gilt/index.js";
import { frostedGlass } from "./frosted-glass/index.js";
import { pastelIsometric } from "./pastel-isometric/index.js";
import { wireframe } from "./wireframe.js";

// The registry of skins the world page can render. Adding a skin = implement WorldSkin and list it here.
export const skins: readonly WorldSkin[] = [pastelIsometric, architecturalRealism, artDecoGilt, frostedGlass, wireframe];
export const defaultSkin = pastelIsometric;
