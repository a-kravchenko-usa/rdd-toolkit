import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { DocumentStyle, Theme } from "../foundation/index.js";
import { holdsNothing } from "./carried.js";
import { ANOTHER_STORY, AWAITING_PREVIEW, agentOf, blocker, continuable, conversationWords, currentPreview, draftUnavailableWords, listedConversations, offersSuperstory, shownPreview, targetLine, textWords, visibleText, NOT_CONNECTED } from "./composer.js";
import type { Draft, SendLimit } from "./composer.js";
import type { Commands } from "./types.js";

// THE PARTS OF THE COMPOSER (Story v2/010, FR-010 to FR-014, FR-023; in a module of their own since Story v3.2/002, plan 3.6): what will be sent, to which agent and where, each as a part that a
// presentation puts in its place: the letter on its sheet, the Workbench in the two halves of a window. What is offered, chosen, said and refused is here alone. It sends only by its Send button:
// Enter in the text is a line break, and nothing else here sends. The exact command is the server's answer for the current text; the page composes none.

export interface ComposerFormProps {
  /** The bound of the message the consumer's own Send makes, when it has one; left out, only the text's own rules apply. */
  limit?: SendLimit | undefined;
  draft: Draft;
  commands: Commands | undefined;
  connected: boolean;
  /** Lines that stand at the head of the letter, above the text. */
  notice?: readonly string[] | undefined;
  /** The parts have come to rest where they are read: false while the sheet that holds them still flies. */
  landed: boolean;
  field: RefObject<HTMLTextAreaElement | null>;
  onEdit: (text: string) => void;
  onAgent: (agent: string) => void;
  onModel: (model: string | null) => void;
  onModelId: (modelId: string) => void;
  onEffort: (effort: string | null) => void;
  onDestination: (destination: Draft["destination"]) => void;
  /** "Superstory" instead of "Story" in a version's New Story letter (Story v3.1/005). Left out, the choice is not offered. */
  onSuperstory?: ((superstory: boolean) => void) | undefined;
  /** Which Story a New Story letter of a Superstory starts: a listed part, or another Story. */
  onPart?: ((choice: string) => void) | undefined;
  onCancel: () => void;
  onSend: () => void;
}

export interface ComposerForm {
  /** To whom, what, and for which target. */
  readonly head: ReactNode;
  /** The target alone, in words. */
  readonly target: string | undefined;
  readonly notices: ReactNode;
  /** What to start, and which part of a Superstory. */
  readonly start: ReactNode;
  readonly text: ReactNode;
  readonly hint: ReactNode;
  readonly agents: ReactNode;
  /** Where it runs: a new session with its model and effort, or an earlier conversation. */
  readonly destination: ReactNode;
  readonly command: ReactNode;
  /** What the server says of the command it composed. */
  readonly refusal: ReactNode;
  readonly agentNotice: ReactNode;
  readonly reason: ReactNode;
  readonly actions: ReactNode;
}

/** A letter just opened is written on after whatever it already says: a Story's path, filled in, ends with a line break (`openingText`), so the writing starts on the next line. */
export function startWriting(field: Pick<HTMLTextAreaElement, "value" | "focus" | "setSelectionRange">): void {
  field.focus({ preventScroll: true });
  field.setSelectionRange(field.value.length, field.value.length);
}

/** The colors that the parts read. */
export const letterVars = (doc: DocumentStyle, theme: Theme): CSSProperties =>
  ({
    "--paper-line": doc.frameBorder,
    "--paper-text": doc.bodyText,
    "--paper-muted": doc.muted,
    "--paper-accent": doc.accent,
    "--paper-control": doc.bodyBackground,
    "--paper-send": doc.activeControlBackground,
    "--paper-send-text": doc.activeControlText,
    "--paper-warning": theme === "light" ? "#9d4430" : "#ff9f85",
    colorScheme: theme,
  }) as CSSProperties;

export function useComposerForm(props: ComposerFormProps): ComposerForm {
  const { draft, commands, connected, field } = props;
  // Why Send did nothing is said once the user has pressed it: a letter just opened does not begin with a complaint.
  const [pressed, setPressed] = useState(false);
  useEffect(() => setPressed(false), [draft.text, draft.command, draft.superstory?.choice]);
  useEffect(() => {
    if (field.current !== null) startWriting(field.current);
  }, [field]);
  // Placed once more when the sheet has landed, in case the browser did not keep or draw the caret while the sheet was folded and flying. Not once
  // something was typed, and not if the focus has gone elsewhere since. Leaving the field first makes the browser draw the caret again where it now is.
  const resting = props.landed;
  useEffect(() => {
    const element = field.current;
    if (element === null) return;
    const { activeElement: active, body } = element.ownerDocument;
    if (!resting || draft.revision !== 0 || (active !== null && active !== body && active !== element)) return;
    element.blur();
    startWriting(element);
  }, [resting, field]);
  // Send and Cancel go disabled while sending, and a disabled control drops the focus: the sheet takes it, and the text has it again when
  // the sheet is back. The focus is never taken from anywhere else.
  const before = useRef(draft.phase);
  useEffect(() => {
    const was = before.current;
    before.current = draft.phase;
    if (was === draft.phase) return;
    const sheet = field.current?.closest<HTMLElement>('[role="dialog"]');
    if (!sheet) return;
    const { activeElement: active, body } = sheet.ownerDocument;
    if (active !== null && active !== body && !sheet.contains(active)) return;
    if (draft.phase === "sending") sheet.focus({ preventScroll: true });
    else if (draft.phase === "editing") field.current?.focus({ preventScroll: true });
  }, [draft.phase, field]);
  const offered = commands?.status === "available" ? commands.agents : [];
  const chosenAgent = agentOf(draft, commands);
  const agent = chosenAgent?.displayName;
  const choices = chosenAgent?.choices;
  const conversations = commands?.status === "available" ? commands.conversations.filter((item) => item.agent === draft.agent) : [];
  const past = listedConversations(conversations);
  const chosen = draft.destination === "new" ? undefined : draft.destination.conversation;
  const sending = draft.phase !== "editing";
  const preview = currentPreview(draft);
  const shown = shownPreview(draft, props.limit);
  const blocked = blocker(draft, commands, connected, props.limit);
  // between a letter typed and its preview, Send waits without changing its look
  const waiting = blocked === AWAITING_PREVIEW && shown?.outcome === "composed";
  const unavailable = draftUnavailableWords(draft, commands);
  const notice = shown?.outcome === "composed" ? shown.notice : undefined;
  const invalid = holdsNothing(draft) && draft.superstory === undefined ? undefined : textWords(draft, props.limit);
  const reason = draft.words ?? (!connected ? NOT_CONNECTED : commands !== undefined ? (unavailable ?? (draft.superstory === undefined ? invalid : undefined) ?? (pressed && !sending ? blocked : undefined)) : pressed ? blocked : undefined);
  const at = targetLine(draft.command, draft.target);
  const newPart = draft.superstory;
  return {
    target: at,
    head: (
      <>
        <header className="paper-head">
          <div><span>To</span> {agent ?? "the project's agent"}</div>
          <div><span>Re</span> <h2>/{draft.command}</h2></div>
          {at === undefined ? null : <div className="paper-target"><span>At</span> {at}</div>}
        </header>
      </>
    ),
    notices: (
      <>
        {props.notice === undefined ? null : <div className="paper-notice">{props.notice.map((line) => <p key={line}>{line}</p>)}</div>}
      </>
    ),
    start: (
      <>
        {props.onSuperstory === undefined || !offersSuperstory(draft, commands) ? null : (
          <fieldset className="paper-where paper-start" disabled={sending}>
            <legend>What to start</legend>
            {[false, true].map((superstory) => (
              <label key={String(superstory)} className="paper-option">
                <input type="radio" name="paper-start" checked={(draft.command === "rdd-superstory") === superstory} onChange={() => props.onSuperstory?.(superstory)} /> {superstory ? "Superstory" : "Story"}
              </label>
            ))}
            {draft.command === "rdd-superstory" ? <div className="paper-note paper-start-note">A Superstory groups several Stories under one goal.</div> : null}
          </fieldset>
        )}
        {newPart === undefined ? null : newPart.parts === undefined ? <div className="paper-note">The parts table cannot be read, so its approved parts are not listed here.</div> : newPart.parts.length === 0 ? null : (
          <fieldset className="paper-where paper-start" disabled={sending}>
            <legend>Which Story to start</legend>
            <div className="paper-note">Approved parts that have no folder yet, or another Story.</div>
            {[...newPart.parts, ANOTHER_STORY].map((choice) => (
              <label key={choice} className="paper-option">
                <input type="radio" name="paper-start" checked={newPart.choice === choice} onChange={() => props.onPart?.(choice)} /> {choice === ANOTHER_STORY ? "Another Story" : visibleText(choice.replace("-", " · ").replace(/-/g, " "))}
              </label>
            ))}
          </fieldset>
        )}
      </>
    ),
    text: (
      <>
        <label className="paper-label" htmlFor="paper-text">{newPart === undefined ? "Your text" : newPart.choice === ANOTHER_STORY ? "Describe the Story" : "Your text (optional for a listed part)"}</label>
        <textarea id="paper-text" className="paper-text" ref={field} value={draft.text} rows={newPart === undefined ? 6 : 2} readOnly={sending} onChange={(event) => props.onEdit(event.target.value)} />
      </>
    ),
    hint: <div className="paper-hint">Enter adds a line; only Send sends.</div>,
    agents: (
      <>
        {offered.length < 2 && (draft.agent === null || chosenAgent !== undefined || offered.length === 0) ? null : (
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
    destination: (
      <>
        {(offered.length > 1 || draft.agent !== null) && offered.length > 0 && chosenAgent === undefined ? null : (
        <fieldset className="paper-where" disabled={sending}>
          <legend>Where it runs</legend>
          <label className="paper-option">
            <input type="radio" name="paper-destination" checked={draft.destination === "new"} onChange={() => props.onDestination("new")} /> Start a new {agent ?? "agent"} session
          </label>
          {draft.destination !== "new" || choices === undefined ? null : (
            <div className="paper-choices">
              {chosenAgent?.modelInput === true ? (
                <label>Model
                  <input type="text" value={draft.modelId} placeholder="the agent's default" spellCheck={false} autoComplete="off" autoCapitalize="off" onChange={(event) => props.onModelId(event.target.value)} />
                </label>
              ) : choices.models.length === 0 ? <span className="paper-note">Model: the agent's default; {agent}'s model selection is not supported by this integration</span> : (
                <label>Model
                  <select value={draft.model ?? ""} onChange={(event) => props.onModel(event.target.value === "" ? null : event.target.value)}>
                    <option value="">the agent's default</option>
                    {choices.models.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </label>
              )}
              {choices.efforts.length === 0 ? <span className="paper-note">Reasoning effort: the agent's default; {agent}'s effort selection is not supported by this integration</span> : (
                <label>Reasoning effort
                  <select value={draft.effort ?? ""} onChange={(event) => props.onEffort(event.target.value === "" ? null : event.target.value)}>
                    <option value="">the agent's default</option>
                    {choices.efforts.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}
          {chosenAgent?.continuationHint !== undefined ? <div className="paper-note">{chosenAgent.continuationHint}</div> : null}
          {conversations.length === 0 ? (
            chosenAgent?.continuationHint !== undefined ? null : <div className="paper-note">Continue a conversation: unavailable, Studio has started none that can be continued.</div>
          ) : (
            <>
              <div className="paper-past-head">{chosenAgent?.continuationHint !== undefined ? "Or type into a running session" : "Or carry on an earlier conversation"}</div>
              <ul className="paper-past">
                {past.listed.map((item) => {
                  const can = continuable(item);
                  return (
                    <li key={item.id}>
                      <label className="paper-row" data-on={chosen === item.id} data-off={!can} data-state={item.state}>
                        <input type="radio" name="paper-destination" disabled={!can} checked={chosen === item.id} onChange={() => props.onDestination({ conversation: item.id })} />
                        <span className="paper-row-dot" aria-hidden="true" />
                        <span className="paper-row-text">
                          <span><b>{item.name ?? `/${item.started}`}</b> <small>{item.name === undefined ? item.label : `/${item.started} · ${item.label}`}</small>{past.suggested === item.id ? <em>Suggested</em> : null}</span>
                          <span className={item.state === "ended-forcibly" ? "paper-warning" : undefined}>{conversationWords(item, agent ?? "the agent")}</span>
                        </span>
                        <span className="paper-row-go" aria-hidden="true">{chosen === item.id ? "✓" : can ? (item.state === "running" ? "Send to ›" : "Continue ›") : ""}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {chosen === undefined ? null : <div className="paper-note">A conversation carried on or typed into keeps the agent's own model and effort; change them inside the agent.</div>}
            </>
          )}
        </fieldset>
        )}
      </>
    ),
    command: (
      <>
        <div className="paper-label">Exact command sent</div>
        {/* a command that cannot be sent has no exact text: the reason is said once, below, and never in the place of a command */}
        <pre className="paper-preview" data-current={preview !== undefined} data-empty={shown === undefined || shown.outcome === "refused"}>{shown?.outcome === "composed" ? visibleText(shown.prompt) : unavailable !== undefined ? "…no command can be sent" : shown === undefined ? (draft.agent === null && offered.length > 1 ? "…choose an agent to see the command" : newPart !== undefined && invalid !== undefined ? "…choose what to start to see the command" : "…composing") : shown.reason}</pre>
      </>
    ),
    refusal: (
      <>
        {notice === undefined ? null : <div className="paper-note paper-warning" role="status">{notice}</div>}
      </>
    ),
    agentNotice: (
      <>
        {chosenAgent?.notice === undefined || unavailable !== undefined || draft.destination !== "new" ? null : <div className="paper-note paper-agent-notice">{chosenAgent.notice}</div>}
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
            {sending ? "Sending…" : "Send"}
          </button>
        </div>
      </>
    ),
  };
}
