/**
 * The entry `@rdd-toolkit/presentation/workbench` (Story v3.2/002, plan 3.8): INTERNAL, outside every contract, like `./foundation`. What Studio's second presentation says about a project, from the same
 * observation, facts and rules as the world, with nothing of the world's drawing in its words.
 */
export { MinimizedTerminal } from "./MinimizedTerminal.js";
export type { MinimizedTerminalProps } from "./MinimizedTerminal.js";
export { TERMINAL_SCREEN, TerminalTile } from "./TerminalTile.js";
export type { TerminalTileProps } from "./TerminalTile.js";
export { WindowTile, windowVars } from "./WindowTile.js";
export type { WindowTileProps } from "./WindowTile.js";
export { Copy, Pin } from "../windows/DocumentControls.js";
export { actionsOf, usualOf } from "./actions.js";
export type { ActionRules, RowAction, RowActions } from "./actions.js";
// the parts of the composer and of the Rename Version form, which the letter puts on its sheet
export { letterVars, useComposerForm } from "../commands/ComposerForm.js";
export type { ComposerForm, ComposerFormProps } from "../commands/ComposerForm.js";
export { useRenameForm } from "../commands/RenameForm.js";
export { RENAME, renameText } from "../commands/rename.js";
export { README, firstUnfolded, outlineOf } from "./outline.js";
export type { CountOfDocuments, OutlineOptions, Row, RowKind } from "./outline.js";
export { ReleaseNotices } from "./released.js";
export { leadOf, placeOf, rowOf, samePlace, vanished, wayTo, wayToPlace } from "./reveal.js";
export type { Lead, Way } from "./reveal.js";
export { stagesOf, standingOf, superstoryStateOf, versionStateOf } from "./states.js";
export type { CountState, Mark, StageState, Standing, VersionStateWords } from "./states.js";
export { documentWords } from "./words.js";
export { treeState } from "../world/tree-words.js";
export type { WorldTreeState } from "../world/tree-words.js";
export { useWorld } from "./useWorld.js";
export type { ProjectWorld } from "./useWorld.js";
export { versionsOf } from "../world/city.js";
export { versionsNow } from "./versions.js";
export type { LatestRelease, VersionsNow } from "./versions.js";
