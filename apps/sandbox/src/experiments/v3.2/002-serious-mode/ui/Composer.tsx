import {
  ANOTHER_STORY, RELEASE_RECORDS_ONLY, agentOf, blocker, chooseAgent, chooseDestination, chooseEffort, chooseModel, choosePart, chooseSuperstory, continuable, conversationWords, edit, listedConversations,
  offersSuperstory, releaseRecorded, shownPreview, targetLine, typeModel, visibleText,
} from "@rdd-toolkit/presentation/commands";
import type { Rect } from "@rdd-toolkit/presentation/windows";
import { releaseFacts } from "@rdd-toolkit/presentation/world";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { nameOf } from "../bench.js";
import { useBench } from "./bits.js";
import { Frame } from "./Frame.js";
import { rowVars } from "./look.js";

// THE COMPOSER as a document window: the letter's content and rules without its paper. The rows of earlier conversations are the letter's own (`.paper-row`, real); fields and buttons are those of
// Studio's launcher window (`studio.css`, `.launcher-input`, `.launcher-actions`, copied). It stands beside the document in front and takes no room from the terminals.

export function Composer({ rect, view, onRect }: { rect: Rect; view: { width: number; height: number }; onRect: (rect: Rect) => void }): ReactNode {
  const { bench, state } = useBench();
  const { draft, commands } = state;
  const field = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    const element = field.current;
    if (element === null) return;
    element.focus({ preventScroll: true });
    element.setSelectionRange(element.value.length, element.value.length);
  }, []);
  useEffect(() => setPressed(false), [draft?.text]);
  if (draft === undefined || commands.status !== "available") return null;
  const agent = agentOf(draft, commands);
  const why = blocker(draft, commands, !state.offline);
  const preview = shownPreview(draft);
  const sending = draft.phase !== "editing";
  const { listed, suggested } = listedConversations(commands.conversations.filter((item) => item.agent === draft.agent));
  const rename = draft.command === "rdd-rename-version";
  const from = nameOf(draft.target.path ?? "");
  const release = draft.command === "rdd-release-version" && draft.target.path !== null ? [RELEASE_RECORDS_ONLY, releaseRecorded(from, releaseFacts(state.facts, draft.target.path))] : [];
  const part = draft.superstory;
  const chosen = draft.destination === "new" ? undefined : draft.destination.conversation;
  return (
    <Frame state={state} rect={rect} view={view} onRect={onRect} parts label={`Send /${draft.command}`} title={`Send /${draft.command}`} closeLabel="Cancel" onClose={() => bench.cancel()} className="d-composer" z={1064}>
      <div className="d-form" role="dialog" aria-label={`Send /${draft.command}`} style={rowVars(state.theme) as CSSProperties} onKeyDown={(event) => { if (event.key === "Escape") bench.cancel(); }}>
        <div className="d-form-in">
          <section>
            {draft.target.path === null ? null : <p className="d-target" title={targetLine(draft.command, draft.target)}>{targetLine(draft.command, draft.target)}</p>}
            {release.map((line) => <p key={line} className="d-summary">{line}</p>)}
            {offersSuperstory(draft, commands) ? <fieldset disabled={sending}><legend>What to start</legend>{[false, true].map((big) => <label key={String(big)} className="d-radio"><input type="radio" name="d-start" checked={(draft.command === "rdd-superstory") === big} onChange={() => bench.draft((one) => chooseSuperstory(one, big))} /> {big ? "Superstory" : "Story"}</label>)}</fieldset> : null}
            {part?.parts === undefined || part.parts.length === 0 ? null : <fieldset disabled={sending}><legend>Which Story to start</legend>{[...part.parts, ANOTHER_STORY].map((one) => <label key={one} className="d-radio"><input type="radio" name="d-part" checked={part.choice === one} onChange={() => bench.draft((now) => choosePart(now, one))} /> {one === ANOTHER_STORY ? "Another Story" : one}</label>)}</fieldset>}
            {rename ? (
              <label className="d-field"><span>New name for {from}</span><input className="d-input" ref={(element) => void (field.current = element)} value={draft.text.replace(`${from} to `, "")} disabled={sending} spellCheck={false} onChange={(event) => bench.draft((one) => edit(one, `${from} to ${event.target.value}`))} onKeyDown={(event) => { if (event.key === "Enter") { setPressed(true); bench.send(); } }} /></label>
            ) : (
              <label className="d-field d-grow"><span>Your text</span><textarea className="d-input" ref={(element) => void (field.current = element)} value={draft.text} readOnly={sending} onChange={(event) => bench.draft((one) => edit(one, event.target.value))} /></label>
            )}
            <div className="d-field"><span>Exact command sent</span><pre className="paper-preview">{preview?.outcome === "composed" ? visibleText(preview.prompt) : preview?.outcome === "refused" ? preview.reason : "…"}</pre></div>
            {preview?.outcome === "composed" && preview.notice !== undefined ? <p className="d-hint">{preview.notice}</p> : null}
          </section>
          <section>
            <fieldset disabled={sending}><legend>Who runs it</legend>{commands.agents.map((one) => <label key={one.id} className="d-radio"><input type="radio" name="d-agent" checked={draft.agent === one.id} onChange={() => bench.draft((now) => chooseAgent(now, one.id))} /> {one.displayName}</label>)}</fieldset>
            {agent === undefined ? null : (
              <fieldset disabled={sending}><legend>Where it runs</legend>
                <label className="paper-row" data-on={chosen === undefined}><input type="radio" name="d-where" checked={chosen === undefined} onChange={() => bench.draft((one) => chooseDestination(one, "new"))} /><span className="paper-row-text"><span><b>New session</b></span><span>in a new terminal</span></span></label>
                {chosen !== undefined ? null : (
                  <div className="d-choices">
                    <label><span>Model</span>{agent.modelInput === true ? <input className="d-input" placeholder="the agent's default" value={draft.modelId} spellCheck={false} onChange={(event) => bench.draft((one) => typeModel(one, event.target.value))} /> : <select className="d-input" value={draft.model ?? ""} onChange={(event) => bench.draft((one) => chooseModel(one, event.target.value === "" ? null : event.target.value))}><option value="">the agent's default</option>{agent.choices.models.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>}</label>
                    <label><span>Effort</span><select className="d-input" value={draft.effort ?? ""} onChange={(event) => bench.draft((one) => chooseEffort(one, event.target.value === "" ? null : event.target.value))}><option value="">the agent's default</option>{agent.choices.efforts.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                  </div>
                )}
                {listed.map((item) => (
                  <label key={item.id} className="paper-row" data-on={chosen === item.id} data-off={!continuable(item)} data-state={item.state}>
                    <input type="radio" name="d-where" disabled={!continuable(item)} checked={chosen === item.id} onChange={() => bench.draft((one) => chooseDestination(one, { conversation: item.id }))} />
                    <span className="paper-row-dot" aria-hidden="true" />
                    <span className="paper-row-text"><span><b>{item.name ?? `/${item.started}`}</b>{suggested === item.id ? <em>Suggested</em> : null}</span><span>{conversationWords(item, agent.displayName)}</span></span>
                    <span className="paper-row-go" aria-hidden="true">{chosen === item.id ? "✓" : ""}</span>
                  </label>
                ))}
                {agent.continuationHint === undefined ? null : <p className="d-hint">{agent.continuationHint}</p>}
                {agent.notice === undefined || chosen !== undefined ? null : <p className="d-hint">{agent.notice}</p>}
              </fieldset>
            )}
          </section>
        </div>
        <footer>
          <span role="alert">{draft.words ?? (state.offline || (pressed && !sending) ? why : undefined) ?? <span className="d-hint">Enter adds a line; only Send sends.</span>}</span>
          <button type="button" className="d-pill" disabled={sending} onClick={() => bench.cancel()}>Cancel</button>
          <button type="button" className="d-pill" data-kind="primary" disabled={sending} aria-disabled={why !== undefined} onClick={() => { setPressed(true); bench.send(); }}>{sending ? "Sending…" : rename ? "Rename" : "Send"}</button>
        </footer>
      </div>
    </Frame>
  );
}
