/**
 * The entry `@rdd-toolkit/presentation/windows` of the contract `components` 1 (Story v3/005, Slice 12; plan-contracts §5.2): Studio's presentational frames and the rules that arrange them.
 * Every body is the consumer's: no terminal emulator and no document body is part of this entry.
 *
 * This module is the entry's one implementation and imports no stylesheet, so that Node imports it. Bundlers resolve `browser.ts`, which adds the stylesheets and re-exports it.
 */
export { FloatingWindow, PlaceholderCloud, WindowRegion } from "./frames.js";
export type { FloatingWindowProps, PlaceholderCloudProps, WindowRegionProps } from "./frames.js";
export { InlineName } from "./InlineName.js";
export type { InlineNameProps } from "./InlineName.js";
export { TerminalCloudFrame } from "./TerminalCloudFrame.js";
export type { BodyHooks, EffortChange, Heading, TerminalActivity, TerminalCloudFrameProps } from "./TerminalCloudFrame.js";
export { CloudPuff, PuffDrawing, PUFF_MS } from "./CloudPuff.js";
export { INK_MS, InkClosing } from "./InkClosing.js";
export { DocumentWindows } from "./DocumentWindows.js";
export type { DocumentPlaces, DocumentView, DocumentWindowsProps } from "./DocumentWindows.js";
export { UNPIN_MS, archivePlace, cloudLimits, cloudPlace, cloudsTop, documentLimits, isNarrow, narrowBelow, pinnedPlace, placeholderPlace, unpinnedPlace } from "./arrangement.js";
export { GAP, placeExpanded, placeMinimized, readBounds, wholeForSmall } from "./placement.js";
export type { Bounds, BoundsRoot, Known, Measurable, Reading } from "./placement.js";
export { MARKER } from "./marker.js";
export { ARRANGE_STEP, Breadcrumbs, SeasonSwitch, TitleBar, arrangeRect, clampRect, moveRect, moveWrapped, resizeRect, useWindowStack, type ArrangeAction, type Box, type DocumentStyle, type Limits, type Rect, type View } from "../foundation/index.js";
