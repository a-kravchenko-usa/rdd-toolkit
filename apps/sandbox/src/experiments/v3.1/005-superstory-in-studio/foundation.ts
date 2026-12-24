import type { CSSProperties } from "react";
// The parts of the visual foundation this case draws with, through the Sandbox's one bridge.
export { GROUND_MARGIN, PAPER_START, RAISE, StageMark, approved, constructionSite, cornerLayout, defaultParams, fadeStyle, fitLabel, foreshortening, ghostBuilding, kitOf, labelSpot, levelKey, makePaletteOf, measureText, mixValue, paletteOf, pastelIsometric, planetOf, readable, releaseTab, siteDims, storyActionsBoard, skyAt, useNavigation, useOrientation, useViewportSize, withLabelSpot, Scene } from "../../../world.js";
export type { Placed, SceneContext, StoryStages, WorldEntry, WorldFolder, WorldObject, WorldSkin } from "../../../world.js";
/** States a text's surface for a reader of the page (the foundation's own rule, which it does not export). */
export const onSurface = (surface: string, ink: string): CSSProperties => ({ backgroundColor: surface, color: ink });
