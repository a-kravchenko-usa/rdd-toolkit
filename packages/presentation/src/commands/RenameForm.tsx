import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { DocumentStyle } from "../foundation/index.js";
import { AWAITING_PREVIEW, NOT_CONNECTED, blocker, draftUnavailableWords, textWords } from "./composer.js";
import { letterVars } from "./ComposerForm.js";
import { renameName, versionOf } from "./rename.js";
import type { Draft, SendLimit } from "./composer.js";
import { PaperFrame, type Stage } from "./PaperFrame.js";
import type { Commands } from "./types.js";

// Story v3/010 (FR-022 to FR-025; plan sections 1.9 and 11; the approved Sandbox case `v3/010-rename-in-development-version`): the compact Rename Version form. It is the letter's own draft, preview,
// blockers, agent choice and refusal words on the letter's own sheet, with a short body: the source as context, ONE editable field for the new name, **Rename** and **Cancel**. The destination is
// always a new session with the agent's defaults, so nothing of "Where it runs", conversations, model, effort or the exact command is shown; the preview is still asked for and awaited, unseen.
// The text of the draft is `<source> to <name>`: the field shows and edits only the name. The page judges only that the name is not empty; the command alone judges the name.

export interface RenamePartsProps {
  limit?: SendLimit | undefined;
  draft: Draft;
  commands: Commands | undefined;
  connected: boolean;
  /** Given the input as it mounts, so that the consumer can move the focus into it. */
  field: RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  /** The name as typed; the consumer of the letter is given the whole text (`<source> to <name>`). */
  onEditName: (name: string) => void;
  onAgent: (agent: string) => void;
  onCancel: () => void;
  onSend: () => void;
}

export interface RenameFormProps extends RenamePartsProps {
  doc: DocumentStyle;
  stage: Stage;
}

/** The form as parts, for the presentation to put in their places (Story v3.2/002, plan 3.6). */
export function useRenameForm(props: RenamePartsProps): { readonly head: ReactNode; readonly name: ReactNode; readonly agents: ReactNode; readonly reason: ReactNode; readonly actions: ReactNode } {
  const { draft, commands, connected, field } = props;
  const source = versionOf(draft.target.path);
  const [pressed, setPressed] = useState(false);
  useEffect(() => setPressed(false), [draft.text]);
  // the agent choice is shown only when the form opened with none chosen among several offered; once shown it stays while the form is out, so that it does not vanish under the pointer
  const asked = useRef(draft.agent === null);
  const input = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  // Send and Cancel go disabled while sending, and a disabled control drops the focus: the sheet takes it, and the field has it again when the sheet is back.
  const before = useRef(draft.phase);
  useEffect(() => {
    const was = before.current;
    before.current = draft.phase;
    if (was === draft.phase) return;
    const sheet = input.current?.closest<HTMLElement>('[role="dialog"]');
    if (!sheet) return;
    const { activeElement: active, body } = sheet.ownerDocument;
    if (active !== null && active !== body && !sheet.contains(active)) return;
    if (draft.phase === "sending") sheet.focus({ preventScroll: true });
    else if (draft.phase === "editing") input.current?.focus({ preventScroll: true });
  }, [draft.phase]);
  const offered = commands?.status === "available" ? commands.agents : [];
  const sending = draft.phase !== "editing";
  const blocked = blocker(draft, commands, connected, props.limit);
  const waiting = blocked === AWAITING_PREVIEW;
  const unavailable = draftUnavailableWords(draft, commands);
  const name = renameName(draft);
  const invalid = name === "" ? undefined : textWords(draft, props.limit);
  const reason = draft.words ?? (!connected ? NOT_CONNECTED : commands !== undefined ? (unavailable ?? invalid ?? (pressed && !sending ? blocked : undefined)) : pressed ? blocked : undefined);
  return {
    head: (
      <>
        <header className="paper-head">
          <div><span>Re</span> <h2>Rename Version</h2></div>
          <div className="paper-target"><span>Of</span> {source}</div>
        </header>
      </>
    ),
    name: (
      <>
        <label className="paper-label" htmlFor="paper-name">New version name</label>
        <input
          id="paper-name" className="paper-name" type="text" value={name} placeholder={source} readOnly={sending} spellCheck={false} autoComplete="off" autoCapitalize="off"
          ref={(element) => { input.current = element; (field as { current: HTMLTextAreaElement | HTMLInputElement | null }).current = element; }}
          onChange={(event) => props.onEditName(event.target.value)}
        />
        <div className="paper-hint">Renames the RDD version only. No product version changes.</div>
      </>
    ),
    agents: (
      <>
        {offered.length < 2 || !asked.current ? null : (
          <fieldset className="paper-where paper-agents" disabled={sending}>
            <legend>Who runs it</legend>
            {offered.map((item) => (
              <label key={item.id} className="paper-option">
                <input type="radio" name="paper-agent" checked={draft.agent === item.id} onChange={() => props.onAgent(item.id)} /> {item.displayName}
              </label>
            ))}
          </fieldset>
        )}
      </>
    ),
    reason: (
      <>
        <div className="paper-reason" role="alert">{reason}</div>
      </>
    ),
    actions: (
      <>
        <div className="paper-actions">
          <button type="button" onClick={props.onCancel} disabled={sending}>Cancel</button>
          <button type="button" className="paper-send" aria-disabled={blocked !== undefined} data-waiting={waiting} disabled={sending} onClick={() => { setPressed(true); props.onSend(); }}>
            {sending ? "Renaming…" : "Rename"}
          </button>
        </div>
      </>
    ),
  };
}

export function RenameForm(props: RenameFormProps) {
  const { doc, stage } = props;
  const parts = useRenameForm(props);
  return (
    <PaperFrame stage={stage} label="Rename Version" style={letterVars(doc, stage.theme)} onKeyDown={(event) => { if (event.key === "Escape" && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.stopPropagation(); props.onCancel(); } }}>
      <div className="paper-body">
        {parts.head}
        {parts.name}
        {parts.agents}
        {parts.reason}
        {parts.actions}
      </div>
    </PaperFrame>
  );
}
