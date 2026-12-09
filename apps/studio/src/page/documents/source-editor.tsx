import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { useEffect, useRef } from "react";
import type { EditorOptions } from "./editor-config.js";
import { editorExtensions } from "./editor-config.js";

// Story v2/005, plan §2.3 (FR-013, FR-014, FR-031): the ONLY module that imports CodeMirror's view, as `xterm-view.tsx` is the only importer of xterm.js. A thin
// adapter: it creates the view, keeps the document equal to the `text` it is given (an update from disk is applied as one replacement), reports edits and the
// start and end of an input-method composition, and gives the mode switch the top visible line. Everything it is made of is in `editor-config.ts`, which is
// tested at the state level.

export interface SourceEditorProps extends Omit<EditorOptions, "onChange"> {
  readonly text: string;
  readonly onChange: (text: string) => void;
  /** A line (1-based) to scroll to when the view is created or the line changes. */
  readonly line?: number | undefined;
  /** Receives a function that reports the top visible line (1-based). */
  readonly register?: ((topLine: () => number) => void) | undefined;
}

export function SourceEditor(props: SourceEditorProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const view = useRef<EditorView | undefined>(undefined);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    if (host.current === null) return;
    const options: EditorOptions = {
      editable: props.editable,
      language: props.language,
      lineEnding: props.lineEnding,
      label: props.label,
      onSaveNow: () => latest.current.onSaveNow?.(),
      onChange: (text) => latest.current.onChange(text),
      onComposition: (composing) => latest.current.onComposition?.(composing),
    };
    const created = new EditorView({ state: EditorState.create({ doc: props.text, extensions: editorExtensions(options) }), parent: host.current });
    view.current = created;
    props.register?.(() => created.state.doc.lineAt(created.lineBlockAtHeight(created.scrollDOM.scrollTop).from).number);
    if (props.line !== undefined && props.line > 1) {
      const target = created.state.doc.line(Math.min(props.line, created.state.doc.lines));
      created.dispatch({ effects: EditorView.scrollIntoView(target.from, { y: "start" }) });
    }
    return () => {
      created.destroy();
      view.current = undefined;
    };
    // The editor is created once per document (its identity is the path, the language and the line ending); the text prop is applied below.
  }, [props.editable, props.language, props.lineEnding, props.label]);

  useEffect(() => {
    const current = view.current;
    if (current === undefined) return;
    const doc = current.state.sliceDoc();
    if (doc !== props.text) current.dispatch({ changes: { from: 0, to: current.state.doc.length, insert: props.text } });
  }, [props.text]);

  return <div className="source-editor" ref={host} />;
}
