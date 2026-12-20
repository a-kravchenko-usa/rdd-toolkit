import { useEffect, useRef, useState } from "react";

// A name that the user may replace in place: the name with a small pencil, which turns it into a text field holding it, focused and selected; Enter or the tick saves, Escape or the cross
// discards, and what is typed stays in the field (its keys go nowhere else, so neither the window's own keys nor the page's receive them). It is the editing of a terminal's name, which
// `TerminalCloudFrame` uses, and, since Story v3/007, of a session's name in a list. The rule that makes a name is the consumer's (`accept`), as is what saving does (`onSave`); this draws and
// moves the focus. The look is the terminal name's own (`ct-name-*`), in the colours the consumer gives `--ct-muted`, `--ct-surface`, `--ct-accent`, `--ct-screen`, `--ct-ink` and `--ct-hair`.

export interface InlineNameProps {
  /** The name as it stands. */
  readonly shown: string;
  /** The pencil's name for assistive technology, for example "Rename Terminal 2". */
  readonly editLabel: string;
  /** The pencil's tooltip. */
  readonly editTitle: string;
  /** The field's name for assistive technology. */
  readonly fieldLabel: string;
  /** The longest name, in characters. */
  readonly max: number;
  /** What the text stands for as a name, or `undefined` when it is not one (the consumer's rule). */
  readonly accept: (text: string) => string | undefined;
  /** Said under the field when the text is not a name; left out, the field only says it is invalid. */
  readonly rule?: string;
  /** The name carries its own text as a tooltip (a name that is cut short in a list). */
  readonly titled?: boolean;
  /** The pencil is offered. Not when nothing may be renamed now. */
  readonly editable: boolean;
  /** The field is open. The consumer holds it, so that one list has one field at a time. */
  readonly editing: boolean;
  readonly onBegin: () => void;
  /** The user saved `name`: whether it was taken (it is asked for and sent); `false` keeps the field open and marks it invalid. */
  readonly onSave: (name: string) => boolean;
  readonly onLeave: () => void;
}

const PencilMark = () => (
  <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" style={{ display: "block" }}>
    <path d="M7.6 2.1 9.9 4.4 4 10.3 1.5 10.5 1.7 8z" />
    <path d="M6.6 3.1 8.9 5.4" />
  </svg>
);
const TickMark = () => (
  <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <path d="M2.2 6.4 4.8 9 9.8 3.2" />
  </svg>
);
const DiscardMark = () => (
  <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" style={{ display: "block" }}>
    <path d="M2.8 2.8 9.2 9.2M9.2 2.8 2.8 9.2" />
  </svg>
);

export function InlineName({ shown, editLabel, editTitle, fieldLabel, max, accept, rule, titled = false, editable, editing, onBegin, onSave, onLeave }: InlineNameProps) {
  const [draft, setDraft] = useState(shown);
  const [invalid, setInvalid] = useState(false);
  const field = useRef<HTMLInputElement | null>(null);
  const pencil = useRef<HTMLButtonElement | null>(null);
  const back = useRef(false);
  useEffect(() => {
    if (editing) {
      field.current?.focus({ preventScroll: true });
      field.current?.select();
    } else if (back.current && editable) {
      // the focus goes back to the pencil as soon as there is one: at once after a discard, after the answer when the name was sent
      back.current = false;
      pencil.current?.focus({ preventScroll: true });
    }
  }, [editing, editable]);
  const begin = (): void => {
    setDraft(shown);
    setInvalid(false);
    onBegin();
  };
  const leave = (): void => {
    back.current = true;
    onLeave();
  };
  const save = (): void => {
    const name = accept(draft);
    if (name === undefined) return setInvalid(true);
    if (name === shown || onSave(name)) return leave();
    setInvalid(true);
  };
  if (!editing) {
    return (
      <>
        <span className="ct-name-text" {...(titled ? { title: shown } : {})}>{shown}</span>
        {editable ? (
          <button ref={pencil} type="button" className="ct-name-key" aria-label={editLabel} title={editTitle} onPointerDown={(event) => event.stopPropagation()} onClick={begin}><PencilMark /></button>
        ) : null}
      </>
    );
  }
  const keep = (event: { preventDefault(): void }): void => event.preventDefault();
  return (
    <>
      <span className="ct-name-edit" onPointerDown={(event) => event.stopPropagation()} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onLeave(); }}>
        <input
          ref={field}
          className="ct-name-field"
          type="text"
          value={draft}
          maxLength={max}
          spellCheck={false}
          autoComplete="off"
          aria-label={fieldLabel}
          aria-invalid={invalid}
          onChange={(event) => { setDraft(event.target.value); setInvalid(false); }}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") { event.preventDefault(); save(); }
            else if (event.key === "Escape") { event.preventDefault(); leave(); }
          }}
          onKeyUp={(event) => event.stopPropagation()}
        />
        <button type="button" className="ct-name-key" aria-label="Save name" title="Save name" disabled={draft.trim() === ""} onMouseDown={keep} onClick={save}><TickMark /></button>
        <button type="button" className="ct-name-key" aria-label="Discard name change" title="Discard name change" onMouseDown={keep} onClick={leave}><DiscardMark /></button>
      </span>
      {invalid && rule !== undefined ? <span className="ct-name-note" role="alert">{rule}</span> : null}
    </>
  );
}
