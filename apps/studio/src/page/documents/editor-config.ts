import { cursorCharLeft, cursorCharRight, cursorDocEnd, cursorDocStart, cursorGroupLeft, cursorGroupRight, cursorLineDown, cursorLineEnd, cursorLineStart, cursorLineUp, cursorPageDown, cursorPageUp, deleteCharBackward, deleteCharForward, deleteGroupBackward, deleteGroupForward, history, insertNewlineKeepIndent, redo, selectAll, selectCharLeft, selectCharRight, selectDocEnd, selectDocStart, selectGroupLeft, selectGroupRight, selectLineDown, selectLineEnd, selectLineStart, selectLineUp, selectPageDown, selectPageUp, undo } from "@codemirror/commands";
import { closeSearchPanel, findNext, findPrevious, openSearchPanel, search } from "@codemirror/search";
import { EditorState, Transaction } from "@codemirror/state";
import type { ChangeSpec, Extension } from "@codemirror/state";
import { EditorView, drawSelection, keymap } from "@codemirror/view";
import { syntaxHighlighting } from "@codemirror/language";
import { classHighlighter } from "@lezer/highlight";
import type { LineEnding } from "../../shared/documents.js";
import type { Language } from "../../shared/languages.js";
import { languageExtension } from "./highlight.js";

// Story v2/005, plan §2.3, E-1 (FR-013, FR-016, FR-031; AC-014, AC-015, AC-038): the CLOSED extension set of the Source editor, built from state-level pieces so
// that it can be tested without a DOM. There is NO automatic transformation of text: no closing of brackets, no list continuation, no indentation beyond keeping
// the current line's leading whitespace, no formatting, no trimming, no final newline. The Tab key is NOT bound (the editor never traps keyboard focus).
// CodeMirror joins lines with the separator configured here, so `lf`, `crlf` and `none` round-trip; a document with mixed or lone-CR endings is opened read-only
// and never reaches an editable state (FR-016). The byte-order mark is held outside the editor by the session.

export interface EditorOptions {
  readonly editable: boolean;
  readonly language: Language;
  readonly lineEnding: LineEnding;
  readonly onSaveNow?: (() => void) | undefined;
  /** Called with each change of the text of an editable editor (the document as a string, lines joined by the separator). */
  readonly onChange?: ((text: string) => void) | undefined;
  /** Called while an input-method composition starts and ends (FR-031). */
  readonly onComposition?: ((composing: boolean) => void) | undefined;
  /** An accessible name for the editor's text area. */
  readonly label: string;
}

/** The separator CodeMirror joins lines with: the document's own style; a document with no line break uses `\n`. */
export const separatorOf = (lineEnding: LineEnding): string => (lineEnding === "crlf" ? "\r\n" : "\n");

const BREAKS = /\r\n|\r|\n/g;

/** Keeps every line break the editor creates the document's own: a pasted or dropped `\n` in a CRLF document becomes `\r\n`, and the reverse (FR-016). */
function normalizeBreaks(separator: string): Extension {
  return EditorState.transactionFilter.of((transaction) => {
    if (!transaction.docChanged) return transaction;
    let foreign = false;
    transaction.changes.iterChanges((_fromA, _toA, _fromB, _toB, inserted) => {
      for (const line of inserted.iterLines()) if (line.includes("\n") || line.includes("\r")) foreign = true;
    });
    if (!foreign) return transaction;
    const specs: ChangeSpec[] = [];
    transaction.changes.iterChanges((fromA, toA, _fromB, _toB, inserted) => {
      // The Text split the insertion on the document's own separator only; joined by it again, every break it holds can be normalized at once.
      specs.push({ from: fromA, to: toA, insert: inserted.sliceString(0, inserted.length, separator).replace(BREAKS, separator) });
    });
    const userEvent = transaction.annotation(Transaction.userEvent);
    return [{ changes: specs, ...(transaction.selection === undefined ? {} : { selection: transaction.selection }), effects: transaction.effects, scrollIntoView: transaction.scrollIntoView, ...(userEvent === undefined ? {} : { userEvent }) }];
  });
}

/**
 * The key bindings of the closed editing set: movement, selection, find; and, for an EDITABLE document only, deletion, undo and redo, Enter keeping the indentation,
 * and Save now. Nothing else; no Tab. A read-only document gets no editing command at all (some commands do not check `readOnly` themselves).
 */
export function editingKeymap(editable: boolean, onSaveNow: (() => void) | undefined) {
  const movement = [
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
  const editing = [
    { key: "Backspace", run: deleteCharBackward, shift: deleteCharBackward },
    { key: "Delete", run: deleteCharForward },
    { key: "Mod-Backspace", run: deleteGroupBackward },
    { key: "Mod-Delete", run: deleteGroupForward },
    { key: "Enter", run: insertNewlineKeepIndent },
    { key: "Mod-z", run: undo },
    { key: "Mod-y", run: redo },
    { key: "Mod-Shift-z", run: redo },
    // The platform's save shortcut saves now and suppresses the browser's own dialog (FR-017).
    { key: "Mod-s", run: () => (onSaveNow?.(), true), preventDefault: true },
  ];
  return keymap.of(editable ? [...movement, ...editing] : movement);
}

/** The editor's extensions for one document. Read-only documents get the same highlighting, find and movement, and `readOnly` state (the text area stays focusable). */
export function editorExtensions(options: EditorOptions): Extension[] {
  const separator = separatorOf(options.lineEnding);
  const language = languageExtension(options.language);
  const extensions: Extension[] = [
    EditorState.lineSeparator.of(separator),
    EditorView.lineWrapping,
    drawSelection(),
    syntaxHighlighting(classHighlighter),
    search({ top: true }),
    EditorView.contentAttributes.of({ "aria-label": options.label, "aria-multiline": "true" }),
    editingKeymap(options.editable, options.onSaveNow),
  ];
  if (language !== undefined) extensions.push(language);
  if (options.editable) {
    extensions.push(history(), normalizeBreaks(separator), EditorView.clipboardInputFilter.of((text) => text.replace(BREAKS, separator)));
    if (options.onChange !== undefined) {
      const notify = options.onChange;
      extensions.push(EditorView.updateListener.of((update) => (update.docChanged ? notify(update.state.sliceDoc()) : undefined)));
    }
    if (options.onComposition !== undefined) {
      const composing = options.onComposition;
      extensions.push(EditorView.domEventHandlers({ compositionstart: () => (composing(true), false), compositionend: () => (composing(false), false) }));
    }
  } else {
    extensions.push(EditorState.readOnly.of(true));
  }
  return extensions;
}

/** A fresh editor state: the document is the text (BOM stripped by the caller). Read it back with `state.sliceDoc()`, which joins lines by the document's separator (`doc.toString()` always uses `\n`). */
export function createEditorState(text: string, options: EditorOptions): EditorState {
  return EditorState.create({ doc: text, extensions: editorExtensions(options) });
}
