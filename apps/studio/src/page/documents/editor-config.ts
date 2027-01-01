import { deleteCharBackward, deleteCharForward, deleteGroupBackward, deleteGroupForward, history, historyField, insertNewlineKeepIndent, redo, undo } from "@codemirror/commands";
import { EditorState, Transaction } from "@codemirror/state";
import type { ChangeSpec, Extension } from "@codemirror/state";
import { EditorView, keymap, type KeyBinding } from "@codemirror/view";
import { readingKeys, separatorOf, sourceExtensions } from "@rdd-toolkit/presentation/source";
import type { Language } from "@rdd-toolkit/presentation/source";
import type { LineEnding } from "../../shared/documents.js";

export { separatorOf };

// Story v2/005, plan §2.3, E-1 (FR-013, FR-016, FR-031; AC-014, AC-015, AC-038): the CLOSED extension set of the Source editor, built from state-level pieces so
// that it can be tested without a DOM. There is NO automatic transformation of text: no closing of brackets, no list continuation, no indentation beyond keeping
// the current line's leading whitespace, no formatting, no trimming, no final newline. The Tab key is NOT bound (the editor never traps keyboard focus).
// CodeMirror joins lines with the separator configured here, so `lf`, `crlf` and `none` round-trip; a document with mixed or lone-CR endings is opened read-only
// and never reaches an editable state (FR-016). The byte-order mark is held outside the editor by the session.
// Since Story v3/005 (Slice 15) what a Source view is made of for reading (separator, wrapping, highlighting, find, movement) is the presentation package's `sourceExtensions`; this module
// adds what is Studio's: the editing keys and extensions, and nothing for a read-only document but `readOnly`.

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
 * The key bindings of the closed editing set: the reading keys (movement, selection, find); and, for an EDITABLE document only, deletion, undo and redo, Enter keeping the indentation,
 * and Save now. Nothing else; no Tab. A read-only document gets no editing command at all (some commands do not check `readOnly` themselves).
 */
function editingBindings(editable: boolean, onSaveNow: (() => void) | undefined): readonly KeyBinding[] {
  const editing: KeyBinding[] = [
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
  return editable ? [...readingKeys, ...editing] : readingKeys;
}

export function editingKeymap(editable: boolean, onSaveNow: (() => void) | undefined) {
  return keymap.of(editingBindings(editable, onSaveNow));
}

/** The editor's extensions for one document. Read-only documents get the same highlighting, find and movement, and `readOnly` state (the text area stays focusable). */
export function editorExtensions(options: EditorOptions): Extension[] {
  const separator = separatorOf(options.lineEnding);
  const extensions: Extension[] = sourceExtensions({ language: options.language, lineEnding: options.lineEnding, label: options.label, keys: editingBindings(options.editable, options.onSaveNow) });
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

/** An editor that is not drawn now (Story v3.2/002): its text, selection and undo history, and how far it was scrolled. */
export interface KeptEditor {
  readonly text: string;
  readonly state: unknown;
  readonly top: number;
}

export const keepEditor = (state: EditorState, top: number): KeptEditor => ({ text: state.sliceDoc(), state: state.toJSON({ history: historyField }), top });

/** The editor's state for `text`: the kept one while it holds that very text, with the extensions of the new view; else a fresh one. */
export function resumeEditor(kept: KeptEditor | undefined, text: string, options: EditorOptions): { readonly state: EditorState; readonly resumed: boolean } {
  if (kept === undefined || kept.text !== text || !options.editable) return { state: createEditorState(text, options), resumed: false };
  return { state: EditorState.fromJSON(kept.state, { extensions: editorExtensions(options) }, { history: historyField }), resumed: true };
}
