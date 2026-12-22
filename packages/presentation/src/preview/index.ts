/**
 * The entry `@rdd-toolkit/presentation/preview` of the contract `components` 1 (Story v3/005, Slice 14; plan-contracts §5.4): Studio's Markdown Preview and its render model. It has no editor,
 * no document session and no file access: the text is the consumer's, and so is what a link does.
 *
 * This module is the entry's one implementation and imports no stylesheet, so that Node imports it. Bundlers resolve `browser.ts`, which adds the stylesheets and re-exports it.
 */
export { Preview, internalLinkProps } from "./Preview.js";
export type { LinkView, PreviewProps } from "./Preview.js";
export { renderModel } from "./markdown.js";
export type { Align, Block, ImageInline, Inline, RenderModel, RenderOptions } from "./markdown.js";
export type { ImageView } from "./PreviewImage.js";
export { anchorsFor, slugOf } from "./slug.js";
export { highlightLines, languageOfFence } from "../highlighting/highlight.js";
export type { HighlightedPiece } from "../highlighting/highlight.js";
export { MARKER } from "../windows/marker.js";
