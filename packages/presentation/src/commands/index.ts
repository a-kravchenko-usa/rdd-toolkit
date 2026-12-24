/**
 * The entry `@rdd-toolkit/presentation/commands` of the contract `components` 1 (Story v3/005, Slice 13; plan-contracts §5.3): Studio's Story Actions Board and Paper letter, the rules behind
 * them, and the agents package's browser-safe composition. It sends nothing and holds no connection: every effect is a handler of the consumer's.
 *
 * This module is the entry's one implementation and imports no stylesheet, so that Node imports it. Bundlers resolve `browser.ts`, which adds the stylesheets and re-exports it.
 */
export { StoryBoard, BoardPanel, boardLabel, guidanceFor, runName } from "./StoryBoard.js";
export type { PanelProps, StoryBoardProps } from "./StoryBoard.js";
export { SuperstoryBoard, SuperstoryPanel, superstoryBoardLabel, superstoryRunName } from "./SuperstoryBoard.js";
export type { SuperstoryBoardProps } from "./SuperstoryBoard.js";
export { superstoryGuidance } from "./superstoryGuide.js";
export type { SuperstoryAccess, SuperstoryGuidance, SuperstoryRow } from "./superstoryGuide.js";
export { BoardController, FOLDED, FOLD_MS, UNFOLD_MS } from "./board.js";
export type { BoardState } from "./board.js";
export { STAGES, STAGE_COMMANDS, UNREADABLE, UNRECOGNIZABLE, guide, guidedInput, unrecognizable } from "./guided.js";
export type { Access, Guidance, GuidedInput, GuidedRow, Stage as GuidedStage } from "./guided.js";
export { Letter } from "./Letter.js";
export type { LetterProps } from "./Letter.js";
export { PaperComposer, startWriting } from "./PaperComposer.js";
export type { PaperComposerProps } from "./PaperComposer.js";
export type { Stage as PaperStage } from "./PaperFrame.js";
export * from "./composer.js";
export type * from "./types.js";
export { AT_REST, FlightController, useFlight } from "./flight.js";
export type { Flight } from "./flight.js";
export { PAPER_TIMING, SEND, composerMiddle, paperDuration, vanishingPoint } from "./paperTiming.js";
export type { Movement } from "./paperTiming.js";
// drawing helpers of the letter's folding paper
export { crumpleOf, dartOf, draw, heading, quartersOf } from "./paper.js";
export { MARKER } from "../windows/marker.js";
// the agents package's browser-safe composition and command contract (D-4)
export { AGENT_DESCRIPTORS, COMMAND_IDS, COMMAND_TARGETS, DISPATCH_MESSAGE_BYTES, TEXT_BYTES, TYPED_MODEL, composeCommand, isBlank, isCommandId, needsText, offeredAgent, textProblem, utf8Bytes } from "@rdd-toolkit/agents/invocation";
export type { CommandId, ComposedCommand, OfferedAgent, OfferedCommand, TextProblem } from "@rdd-toolkit/agents/invocation";
// where a command applies: the shapes of Core's targets
export { isNestedPath, targetSegments, targetWords, versionOfPath } from "../../../core/src/shared/targets.js";
export type { TargetKind } from "../../../core/src/shared/targets.js";
