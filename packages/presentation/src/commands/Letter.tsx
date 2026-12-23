import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import type { DocumentStyle, Theme } from "../foundation/index.js";
import type { Draft, SendLimit } from "./composer.js";
import { RENAME, renamePrefix, versionOf } from "./rename.js";
import { useFlight } from "./flight.js";
import { PaperComposer } from "./PaperComposer.js";
import { RenameForm } from "./RenameForm.js";
import { composerMiddle } from "./paperTiming.js";
import type { Commands } from "./types.js";

// THE LETTER WITH ITS MOVEMENTS (Story v2/010; a component of the presentation package since Story v3/005, Slice 13, FR-038): the sheet flies in when a draft is given, folds away when it is
// cancelled and flies off when the draft says its command has started. It holds no connection and sends nothing: Send and Cancel are the consumer's handlers, and so is what a draft becomes.

export interface LetterProps {
  /** The letter that is out; left out, none is. */
  readonly draft: Draft | undefined;
  /** Another number for each letter: the sheet flies in anew. */
  readonly serial: number;
  readonly commands: Commands | undefined;
  /** False: Send says that nothing can be sent now. */
  readonly connected: boolean;
  readonly limit?: SendLimit | undefined;
  /** Sentences shown with the letter, above its text. */
  readonly notice?: readonly string[] | undefined;
  readonly doc: DocumentStyle;
  readonly theme: Theme;
  /** The size of the region the letter is laid out in. */
  readonly view: { readonly width: number; readonly height: number };
  /** Where the letter comes from, in the region's coordinates. */
  readonly origin: { readonly x: number; readonly y: number };
  readonly field: RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  /** Gives the focus back to what opened the letter. Called as a cancelled letter starts to leave. */
  readonly returnFocus: () => void;
  /** What is said once a command has started, in one polite place that is there with or without a letter. */
  readonly sentence?: string | undefined;
  /** Variables for that sentence's chip. */
  readonly chips?: CSSProperties | undefined;
  readonly onEdit: (text: string) => void;
  readonly onAgent: (agent: string) => void;
  readonly onModelId: (id: string) => void;
  readonly onModel: (value: string | null) => void;
  readonly onEffort: (value: string | null) => void;
  readonly onDestination: (value: Draft["destination"]) => void;
  /** "Superstory" was chosen, or "Story" again, in a version's New Story letter (Story v3.1/005). Left out, the letter does not offer the choice. */
  readonly onSuperstory?: ((superstory: boolean) => void) | undefined;
  /** A part, or another Story, was chosen in a Superstory's New Story letter. */
  readonly onPart?: ((choice: string) => void) | undefined;
  /** The user asked to send. Nothing moves until the draft's phase says `started`. */
  readonly onSend: () => void;
  /** A cancelled letter has folded away. */
  readonly onCancel: () => void;
  /** A started letter has flown off. */
  readonly onSent: () => void;
}

export function Letter(props: LetterProps) {
  const { draft, serial, view } = props;
  const out = draft !== undefined;
  const { flight, controller: movement } = useFlight(out);
  const shown = out ? serial : undefined;
  useLayoutEffect(() => {
    if (shown === undefined) movement.reset();
    else movement.play("opening");
  }, [shown, movement]);
  // No movement starts before the consumer's answer: the sheet folds and flies only once the start is confirmed.
  const started = draft?.phase === "started";
  const sent = useRef(props.onSent);
  sent.current = props.onSent;
  useEffect(() => {
    if (started) movement.play("sending", () => sent.current());
  }, [started, movement]);
  const closing = useRef(false);
  const cancel = (): void => {
    if (closing.current || draft?.phase !== "editing") return;
    closing.current = true;
    props.returnFocus();
    movement.play("closing", () => {
      closing.current = false;
      props.onCancel();
    });
  };
  return (
    <>
      {draft === undefined ? null : draft.command === RENAME ? (
        // Story v3/010: the compact Rename Version form, on the same sheet, with the same draft, flight and handlers
        <RenameForm
          key={serial}
          draft={draft}
          commands={props.commands}
          connected={props.connected}
          limit={props.limit}
          doc={props.doc}
          stage={{ flight, origin: props.origin, theme: props.theme, view, cx: composerMiddle(view.width) }}
          field={props.field}
          onEditName={(name) => props.onEdit(`${renamePrefix(versionOf(draft.target.path))}${name}`)}
          onAgent={props.onAgent}
          onCancel={cancel}
          onSend={() => { if (!closing.current) props.onSend(); }}
        />
      ) : (
        <PaperComposer
          key={serial}
          draft={draft}
          commands={props.commands}
          connected={props.connected}
          limit={props.limit}
          notice={props.notice}
          doc={props.doc}
          stage={{ flight, origin: props.origin, theme: props.theme, view, cx: composerMiddle(view.width) }}
          field={props.field as RefObject<HTMLTextAreaElement | null>}
          onEdit={props.onEdit}
          onAgent={props.onAgent} onModelId={props.onModelId} onModel={props.onModel}
          onEffort={props.onEffort}
          onDestination={props.onDestination}
          onSuperstory={props.onSuperstory} onPart={props.onPart}
          onCancel={cancel}
          onSend={() => { if (!closing.current) props.onSend(); }}
        />
      )}
      <div className="paper-sentence" style={props.chips} role="status" aria-live="polite">{props.sentence === undefined ? null : <p>{props.sentence}</p>}</div>
    </>
  );
}
