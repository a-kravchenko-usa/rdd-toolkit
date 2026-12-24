/**
 * The entry `@rdd-toolkit/presentation/world` of the contract `components` 1 (Story v3/005, Slices 10 and 11; plan-contracts §5.1): Studio's two-city world, drawn from a snapshot.
 *
 * This module is the entry's one implementation and imports no stylesheet, so that Node imports it. Bundlers resolve `browser.ts`, which adds the stylesheets and re-exports it.
 */
export { World, NO_SNAPSHOT_WORDS, invalidSnapshotWords } from "./World.js";
export type { WorldBoard, WorldEnvironment, WorldFind, WorldHandlers, WorldMotion, WorldObservation, WorldProps, WorldReadme, WorldSuperstoryBoard, WorldTime, WorldTree } from "./World.js";
export type { Place, TransitionEvent, WorldEntryRef, WorldHandle, WorldObserve } from "./control.js";
export { OpenCountry, MARKER, FAILED_WORDS } from "./CityWorld.js";
export { displayName } from "./city.js";
export type { ActionRequest } from "./ongoing.js";
export type { Found } from "./target.js";
export { treeLabel, treeName } from "./tree-words.js";
export type { WorldTreeState } from "./tree-words.js";
export { factsOf, initialFacts } from "./facts.js";
export type { Facts, HubProblem, PartDifference, PartFacts, PartStatus, Reason, Recorded, RegistryFacts, StageTerm, StoryFacts, SuperstoryFacts, VersionFacts, VersionStatus } from "./facts.js";
export { startableParts } from "./superstory.js";
export { lifecycleOf, releaseFacts } from "./versions.js";
export type { Count, Lifecycle, ReleaseFacts, UnclosedSuperstory } from "./versions.js";
export { ActivityNotes, ObservationStatusChip } from "./status.js";
export type { ActivityItem, ObservationView } from "./view.js";
export { firstControl, keepFocusInside, wrapTarget } from "./focusWrap.js";
