// The ONE form every variant presents. The state lives in the experiment, so switching variants keeps what was typed; the blocks below are
// the same content and behaviour for all nine, and each variant only arranges and styles them. The mock behaviour (preview per text
// revision, refusals, which conversations can be continued) is Story v2/010's Sandbox composer; its data is imported, not copied.

import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { CONVERSATIONS, EFFORTS, MODELS, canContinue, stateWords } from "../v2/010-visual-command-integration/mock.js";

export const COMMAND = "rdd-specify";
export const AGENT = "Claude Code";
export const TARGET = "knowledge/ongoing/v2/stories";
export const SAMPLE =
  "Export the project's reports to CSV with a date range filter, so a team lead can share a monthly summary.\nKeep the change to the Reports screen; scheduled exports are out of scope.";

const HIDDEN = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;

export type Destination = { kind: "new" } | { kind: "continue"; id: string };

export function useComposerForm() {
  const [text, setText] = useState("");
  const [destination, setDestination] = useState<Destination>({ kind: "new" });
  const [model, setModel] = useState("");
  const [effort, setEffort] = useState("");
  const [previewed, setPreviewed] = useState<string | null>(null);
  const [refusal, setRefusal] = useState("");

  // MOCK of the server's adapter answer: the preview arrives a moment after each change of the text
  useEffect(() => {
    const timer = setTimeout(() => setPreviewed(text), 150);
    return () => clearTimeout(timer);
  }, [text]);

  const current = previewed === text;
  const textProblem =
    new TextEncoder().encode(text).length > 16384 ? "The text is longer than 16,384 bytes"
    : CONTROL.test(text) ? "The text holds a control character"
    : text.trim() === "" ? "Describe the Story first"
    : undefined;
  const chosen = destination.kind === "continue" ? CONVERSATIONS.find((c) => c.id === destination.id) : undefined;
  const canSend = current && textProblem === undefined && (destination.kind === "new" || (chosen !== undefined && canContinue(chosen)));
  const why = textProblem ?? (current ? "Choose a conversation that can be continued" : "Waiting for the preview of the current text");

  return {
    text, destination, model, effort, refusal, current, canSend, why, chosen,
    setText: (v: string) => { setText(v); setRefusal(""); },
    setDestination, setModel, setEffort, setRefusal,
    reset: () => { setText(""); setDestination({ kind: "new" }); setModel(""); setEffort(""); setRefusal(""); },
  };
}
export type ComposerForm = ReturnType<typeof useComposerForm>;

export interface Blocks {
  where: ReactNode;
  prompt: ReactNode;
  preview: ReactNode;
  refusal: ReactNode;
  actions: ReactNode;
}

interface Choices { id: string; label: string }

function Pick({ label, value, options, onChange, segmented }: { label: string; value: string; options: readonly Choices[]; onChange: (v: string) => void; segmented: boolean }) {
  const all = [{ id: "", label: segmented ? "default" : "the agent's default" }, ...options];
  if (!segmented) {
    return (
      <label className="cc-pick">
        {label}
        <br />
        <select value={value} onChange={(e) => onChange(e.target.value)} className="cc-ctl">
          {all.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>
    );
  }
  return (
    <fieldset className="cc-pick cc-seg">
      <legend>{label}</legend>
      <span className="cc-seg-row">
        {all.map((o) => (
          <label key={o.id} data-on={value === o.id}>
            <input type="radio" name={`cc-${label}`} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
      </span>
    </fieldset>
  );
}

export function blocksOf(form: ComposerForm, options: { segmented: boolean; field: RefObject<HTMLTextAreaElement | null>; busy: boolean; onSend: () => void; onCancel: () => void }): Blocks {
  const { segmented, field, busy, onSend, onCancel } = options;
  const shown = form.text.replace(HIDDEN, (ch) => `⟨U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}⟩`);
  return {
    where: (
      <fieldset className="cc-where">
        <legend className="cc-h">Where it runs</legend>
        <label className="cc-choice" data-on={form.destination.kind === "new"}>
          <input type="radio" name="cc-dest" checked={form.destination.kind === "new"} onChange={() => form.setDestination({ kind: "new" })} />
          <span>Start a new {AGENT} session</span>
        </label>
        {form.destination.kind === "new" ? (
          <div className="cc-picks">
            <Pick label="Model" value={form.model} options={MODELS} onChange={form.setModel} segmented={segmented} />
            <Pick label="Reasoning effort" value={form.effort} options={EFFORTS} onChange={form.setEffort} segmented={segmented} />
          </div>
        ) : null}
        <div className="cc-note">Continue a conversation Studio started:</div>
        <div className="cc-conversations">
          {CONVERSATIONS.map((c) => {
            const ok = canContinue(c);
            const on = form.destination.kind === "continue" && form.destination.id === c.id;
            return (
              <label key={c.id} className="cc-choice cc-conversation" data-on={on} data-state={c.state} aria-disabled={!ok}>
                <input type="radio" name="cc-dest" disabled={!ok} checked={on} onChange={() => form.setDestination({ kind: "continue", id: c.id })} />
                <span>
                  {c.label}: started with /{c.started} <span className="cc-state">· {stateWords(c)}</span>
                </span>
              </label>
            );
          })}
        </div>
        {form.destination.kind === "continue" ? <div className="cc-note">A continued conversation keeps the agent's own model and effort; change them inside the agent.</div> : null}
      </fieldset>
    ),
    prompt: (
      <div className="cc-prompt">
        <label htmlFor="cc-text" className="cc-h">Your text</label>
        <textarea id="cc-text" ref={field} className="cc-ctl" rows={6} value={form.text} onChange={(e) => form.setText(e.target.value)} />
        <div className="cc-note">Enter adds a line; only Send sends.</div>
      </div>
    ),
    preview: (
      <div className="cc-preview">
        <div className="cc-h">Exact command sent</div>
        <pre className="cc-ctl" style={{ opacity: form.current ? 1 : 0.5 }}>{!form.current ? "…composing" : form.text === "" ? `/${COMMAND}` : `/${COMMAND} ${shown}`}</pre>
      </div>
    ),
    refusal: <div role="alert" className="cc-refusal">{form.refusal}</div>,
    actions: (
      <div className="cc-actions">
        <button type="button" className="cc-ctl cc-cancel" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="button" className="cc-ctl cc-send" onClick={onSend} aria-disabled={!form.canSend || busy}>{busy ? "Sending…" : "Send"}</button>
      </div>
    ),
  };
}
