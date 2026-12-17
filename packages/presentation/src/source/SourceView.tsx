import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import type { Language } from "../../../core/src/shared/languages.js";
import { MARKER } from "../windows/marker.js";
import { refusalExtensions, sourceExtensions, type LineEnding } from "./extensions.js";

// THE READ-ONLY SOURCE VIEW (Story v3/005, Slice 15, FR-041): Studio's Source presentation, forced read-only. It has no handler that changes text, no save, no session and no persistence.
// The text area stays focusable, so the caret, find and keyboard reading work. New text from the consumer replaces the whole state: it is not an edit.

export interface SourceViewProps {
  readonly text: string;
  readonly language: Language;
  /** How the text's lines end; left out, `lf`. */
  readonly lineEnding?: LineEnding | undefined;
  /** An accessible name for the text area. */
  readonly label: string;
}

const roots = new WeakMap<Document, Document>();

/**
 * The document as CodeMirror is to see it: itself, without a `head`. CodeMirror's style injector writes a `style` element into a root that has a head, which a strict
 * Content Security Policy refuses, and uses a constructed stylesheet for a root that has none (FR-035). Everything else is the document's own.
 */
function styledRoot(page: Document): Document {
  let root = roots.get(page);
  if (root === undefined) {
    const own = new Map<PropertyKey, unknown>();
    root = new Proxy(page, {
      get(target, key) {
        if (key === "head") return undefined;
        if (own.has(key)) return own.get(key);
        const value: unknown = Reflect.get(target, key, target);
        return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
      set(target, key, value) {
        if (typeof key === "symbol") own.set(key, value);
        else Reflect.set(target, key, value, target);
        return true;
      },
    });
    roots.set(page, root);
  }
  return root;
}

const stateOf = (text: string, language: Language, lineEnding: LineEnding, label: string): EditorState =>
  EditorState.create({ doc: text, extensions: [...sourceExtensions({ language, lineEnding, label }), ...refusalExtensions()] });

export function SourceView({ text, language, lineEnding = "lf", label }: SourceViewProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const view = useRef<EditorView | undefined>(undefined);
  const latest = useRef(text);
  latest.current = text;

  useEffect(() => {
    const element = host.current;
    if (element === null) return;
    const created = new EditorView({ state: stateOf(latest.current, language, lineEnding, label), parent: element, root: styledRoot(element.ownerDocument) });
    view.current = created;
    return () => {
      created.destroy();
      view.current = undefined;
    };
  }, [language, lineEnding, label]);

  useEffect(() => {
    const current = view.current;
    if (current === undefined || current.state.sliceDoc() === text) return;
    current.setState(stateOf(text, language, lineEnding, label));
  }, [text, language, lineEnding, label]);

  return <div className="source-view" data-rdd-presentation={MARKER} ref={host} />;
}
