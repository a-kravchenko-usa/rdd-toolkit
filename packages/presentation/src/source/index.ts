/**
 * The entry `@rdd-toolkit/presentation/source` of the contract `components` 1 (Story v3/005, Slice 15; plan-contracts §5.4): Studio's Source presentation as a read-only view, and the
 * extensions it is made of. It has no write path, no autosave, no session and no persistence.
 *
 * This module is the entry's one implementation and imports no stylesheet, so that Node imports it. Bundlers resolve `browser.ts`, which adds the stylesheets and re-exports it.
 */
export { SourceView } from "./SourceView.js";
export type { SourceViewProps } from "./SourceView.js";
export { readingKeys, refusalExtensions, separatorOf, sourceExtensions } from "./extensions.js";
export type { LineEnding, SourceOptions } from "./extensions.js";
export { LANGUAGES, languageOf, type Language } from "../../../core/src/shared/languages.js";
export { MARKER } from "../windows/marker.js";
