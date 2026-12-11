// The ONE place where the Sandbox touches production Studio code, and only to READ it (nothing under apps/studio is changed, and no
// Studio server, protocol or filesystem is involved). These are the pieces of the production document viewer and editor (Story v2/005)
// that do not depend on the Studio server:
//   - renderModel: Markdown -> a safe render model (CommonMark + 4 GitHub extensions; never HTML)
//   - Preview:     the rendered view (React elements built from the model; links shown with their outcome in words)
//   - SourceEditor: the CodeMirror 6 editor adapter, with the production extension set and highlighting
//   - the viewer's own stylesheet rules (preview, code blocks, links, editor, token colours), taken from studio.css as they are
// What stays out on purpose: DocumentWorkspace / controller / session (they speak to the Studio server) and the theme switch.
import studioCss from "../../../../../studio/src/page/studio.css?raw";

export { renderModel } from "../../../../../studio/src/page/documents/markdown.js";
export type { RenderModel } from "../../../../../studio/src/page/documents/markdown.js";
export { Preview } from "../../../../../studio/src/page/documents/Preview.js";
export type { LinkView } from "../../../../../studio/src/page/documents/Preview.js";
export { SourceEditor } from "../../../../../studio/src/page/documents/source-editor.js";

// Only the rules of the viewer and the editor (not the whole Studio page: layout, terminals, tree...). They are nested under a
// container class by the window, so they cannot leak into the Sandbox.
const VIEWER_RULES = /^\.(preview|code-block|literal|image-marker|link|source-editor|cm-|tok-)/;
export const studioViewerCss: string = studioCss
  .split("\n")
  .filter((line) => VIEWER_RULES.test(line))
  .join("\n");
