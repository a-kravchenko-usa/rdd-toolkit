import { cursorCharLeft, cursorCharRight, cursorDocEnd, cursorDocStart, cursorGroupLeft, cursorGroupRight, cursorLineDown, cursorLineEnd, cursorLineStart, cursorLineUp, cursorPageDown, cursorPageUp, selectAll, selectCharLeft, selectCharRight, selectDocEnd, selectDocStart, selectGroupLeft, selectGroupRight, selectLineDown, selectLineEnd, selectLineStart, selectLineUp, selectPageDown, selectPageUp } from "@codemirror/commands";
import { closeSearchPanel, findNext, findPrevious, openSearchPanel, search } from "@codemirror/search";
import { EditorState } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { EditorView, drawSelection, keymap, type KeyBinding } from "@codemirror/view";
import { syntaxHighlighting } from "@codemirror/language";
import { classHighlighter } from "@lezer/highlight";
import type { Language } from "../../../core/src/shared/languages.js";
import { languageExtension } from "../highlighting/highlight.js";

// THE SOURCE PRESENTATION (Story v2/005, plan §2.3; in the presentation package since Story v3/005, Slice 15, FR-041): how a document's source is shown, for reading and for editing alike:
// its line separator, wrapping, selection, highlighting, find and its accessible name, and the keys that move and search. Nothing here changes text. An application that edits adds its own
// editing extensions to this base; `SourceView` adds only a refusal.

/** How a document's lines end. */
export type LineEnding = "lf" | "crlf" | "none";

/** The separator lines are joined with: the document's own style; a document with no line break uses `\n`. */
export const separatorOf = (lineEnding: LineEnding): string => (lineEnding === "crlf" ? "\r\n" : "\n");

/** The keys of reading a source: movement, selection and find. No key here changes text, and Tab is not among them: the view never traps keyboard focus. */
export const readingKeys: readonly KeyBinding[] = [
  { key: "ArrowLeft", run: cursorCharLeft, shift: selectCharLeft },
  { key: "ArrowRight", run: cursorCharRight, shift: selectCharRight },
  { key: "ArrowUp", run: cursorLineUp, shift: selectLineUp },
  { key: "ArrowDown", run: cursorLineDown, shift: selectLineDown },
  { key: "Alt-ArrowLeft", run: cursorGroupLeft, shift: selectGroupLeft },
  { key: "Alt-ArrowRight", run: cursorGroupRight, shift: selectGroupRight },
  { key: "Home", run: cursorLineStart, shift: selectLineStart },
  { key: "End", run: cursorLineEnd, shift: selectLineEnd },
  { key: "Mod-Home", run: cursorDocStart, shift: selectDocStart },
  { key: "Mod-End", run: cursorDocEnd, shift: selectDocEnd },
  { key: "PageUp", run: cursorPageUp, shift: selectPageUp },
  { key: "PageDown", run: cursorPageDown, shift: selectPageDown },
  { key: "Mod-a", run: selectAll },
  { key: "Mod-f", run: openSearchPanel, scope: "editor search-panel" },
  { key: "Mod-g", run: findNext, shift: findPrevious, scope: "editor search-panel" },
  { key: "Escape", run: closeSearchPanel, scope: "editor search-panel" },
];

export interface SourceOptions {
  readonly language: Language;
  readonly lineEnding: LineEnding;
  /** An accessible name for the text area. */
  readonly label: string;
  /** The key bindings, where an application adds its own to `readingKeys`; left out, the reading keys alone. */
  readonly keys?: readonly KeyBinding[] | undefined;
}

/** The extensions every Source view is made of. They hold no write path: an editor adds its own, and `SourceView` adds a refusal. */
export function sourceExtensions(options: SourceOptions): Extension[] {
  const language = languageExtension(options.language);
  const extensions: Extension[] = [
    EditorState.lineSeparator.of(separatorOf(options.lineEnding)),
    EditorView.lineWrapping,
    drawSelection(),
    syntaxHighlighting(classHighlighter),
    search({ top: true }),
    EditorView.contentAttributes.of({ "aria-label": options.label, "aria-multiline": "true" }),
    keymap.of(options.keys ?? readingKeys),
  ];
  if (language !== undefined) extensions.push(language);
  return extensions;
}

/** What makes a state refuse every change of its text: read-only for the commands that ask, and a filter for those that do not, programmatic ones included. */
export function refusalExtensions(): Extension[] {
  return [EditorState.readOnly.of(true), EditorState.changeFilter.of(() => false)];
}
