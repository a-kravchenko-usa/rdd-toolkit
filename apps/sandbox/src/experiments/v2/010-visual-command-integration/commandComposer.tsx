// Story v2/010 Sandbox (mock): THE command composer, one for every entry point, moved here unchanged from the case's page so that other
// Sandbox cases use this same code and not a copy of it. Nothing is run.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { paletteOf } from "../../../world.js";
import { KiteFrame, type KiteStage } from "./KiteFrame.js";
import { PaperFrame } from "./PaperFrame.js";
import type { PaperTiming } from "./paperTiming.js";
import { EFFORTS, MODELS, canContinue, stateWords, type CommandId, type Conversation } from "./mock.js";

export type ComposerVariant = "kite" | "paper" | "column" | "two-step" | "side";

export interface Composing {
  command: CommandId;
  control: "ghost" | "console" | "workshop" | "launchpad";
  target: string | undefined;
  prefill: string;
}

const font = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const rounded = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;
const HIDDEN = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu;

const compose = (command: CommandId, text: string): string => (text === "" ? `/${command}` : `/${command} ${text}`); // MOCK of the server's adapter answer (PD-4)

function textRefusal(text: string, control: Composing["control"]): string | undefined {
  if (new TextEncoder().encode(text).length > 16384) return "The text is longer than 16,384 bytes";
  if (CONTROL.test(text)) return "The text holds a control character";
  if (control !== "console" && text.trim() === "") return control === "launchpad" ? "Describe the version to register first" : control === "workshop" ? "Describe the defect first" : "Describe the Story first";
  return undefined;
}

// ---- the composer, in three variants --------------------------------------------------------------------------------------------------

export interface ComposerProps {
  composing: Composing;
  variant: ComposerVariant;
  doc: ReturnType<typeof paletteOf>["chrome"]["document"];
  conversations: readonly Conversation[];
  timing: PaperTiming;
  /** The kite's flight and place; used by the Kite variant only. */
  stage: KiteStage;
  onCancel: () => void;
  onSent: (sentence: string, continued: string | undefined, launched: readonly string[]) => void;
}

export function Composer({ composing, variant, doc, conversations, timing, stage, onCancel, onSent }: ComposerProps) {
  const kite = variant === "kite";
  const paper = variant === "paper";
  const flown = kite || paper;
  const short = flown && stage.view.height < 820;
  const [text, setText] = useState(composing.prefill);
  const [revision, setRevision] = useState(0);
  const [preview, setPreview] = useState<{ revision: number; prompt: string } | null>(null);
  const [destination, setDestination] = useState<{ kind: "new" } | { kind: "continue"; id: string }>({ kind: "new" });
  const [model, setModel] = useState<string>("");
  const [effort, setEffort] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { field.current?.focus({ preventScroll: true }); }, []);
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(pending.current), []);
  // PD-4 (revised): the preview is the SERVER's adapter answer for exactly this revision of the text (mocked with a 150 ms round trip here)
  useEffect(() => {
    const r = revision;
    const timer = setTimeout(() => setPreview({ revision: r, prompt: compose(composing.command, text) }), 150);
    return () => clearTimeout(timer);
  }, [text, revision, composing.command]);
  const current = preview !== null && preview.revision === revision;
  const textProblem = textRefusal(text, composing.control);
  const chosen = destination.kind === "continue" ? conversations.find((c) => c.id === destination.id) : undefined;
  const canSend = !sending && current && textProblem === undefined && (destination.kind === "new" || (chosen !== undefined && canContinue(chosen)));
  const send = () => {
    if (!canSend) { setRefusal(textProblem ?? (current ? "Choose a conversation that can be continued" : "Waiting for the preview of the current text")); return; }
    setSending(true);
    pending.current = setTimeout(() => {
      const m = MODELS.find((x) => x.id === model)?.label;
      const e = EFFORTS.find((x) => x.id === effort)?.label;
      const extras = destination.kind === "new" && (m !== undefined || e !== undefined) ? ` (${[m === undefined ? undefined : `model requested: ${m}`, e === undefined ? undefined : `effort requested: ${e}`].filter(Boolean).join(", ")})` : "";
      const s = destination.kind === "new"
        ? `Started Claude Code with /${composing.command} in Terminal ${String(conversations.length + 4)}${extras}. (mock: nothing was run)`
        : `Continued ${chosen!.label}'s conversation in Terminal ${String(conversations.length + 4)} with /${composing.command}. (mock: nothing was run)`;
      // what the arriving mock terminal shows as launched
      const flags = destination.kind === "continue" ? `--resume <${destination.id}>` : [model === "" ? "" : `--model ${model}`, effort === "" ? "" : `--effort ${effort}`].filter(Boolean).join(" ");
      const oneLine = compose(composing.command, text).replace(/\s+/g, " ");
      const launched = [`\x1b[1;32m$\x1b[0m claude ${flags === "" ? "" : `${flags} `}'${oneLine.length > 170 ? `${oneLine.slice(0, 170)}…` : oneLine}'`, "\x1b[2m(mock dispatch: nothing was run and no agent was started)\x1b[0m"];
      onSent(s, destination.kind === "continue" ? destination.id : undefined, launched);
    }, paper ? timing.sendPause : 350);
  };
  const shown = text.replace(HIDDEN, (ch) => `⟨U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}⟩`);
  const ctl: CSSProperties = { font: `13px ${font}`, padding: "6px 8px", borderRadius: kite ? "2px 12px" : paper ? 2 : 8, border: `1px solid ${doc.frameBorder}`, background: doc.bodyBackground, color: doc.bodyText };
  const h: CSSProperties = { font: `700 11px/1 ${rounded}`, textTransform: "uppercase", letterSpacing: 0.5, color: doc.muted, margin: short ? "7px 0 3px" : "12px 0 6px", ...(paper ? { font: "italic 13px/1 ui-serif, 'New York', Georgia, serif", textTransform: "none", letterSpacing: 0 } : {}) };
  // the letter is written on ruled lines
  const ruled: CSSProperties = paper ? { border: "none", borderLeft: `2px solid ${doc.accent}`, borderRadius: 0, padding: "0 0 0 12px", lineHeight: "24px", background: `repeating-linear-gradient(to bottom, transparent 0 23px, ${doc.frameBorder} 23px 24px)`, backgroundAttachment: "local" } : {};

  const promptBlock = (
    <>
      <label htmlFor="v2010-text" style={h}>Your text</label>
      <textarea id="v2010-text" ref={field} value={text} rows={variant === "side" ? 8 : flown && !short ? 6 : 4} onChange={(e) => { setText(e.target.value); setRevision((r) => r + 1); setRefusal(""); }}
        style={{ ...ctl, width: "100%", boxSizing: "border-box", resize: "vertical", fontFamily: "ui-monospace, Menlo, monospace", ...ruled }} />
      <div style={{ font: `11.5px ${font}`, color: doc.muted, marginTop: 4 }}>Enter adds a line; only Send sends.</div>
    </>
  );
  const previewBlock = (
    <>
      <div style={h}>Exact command sent</div>
      <pre aria-live="off" style={{ ...ctl, margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word", ...(flown ? { maxHeight: short ? 44 : 84, overflow: "auto" } : {}), opacity: current ? 1 : 0.5, fontFamily: "ui-monospace, Menlo, monospace" }}>{current ? preview.prompt.replace(text, shown) : "…composing"}</pre>
    </>
  );
  const textBlock = <>{promptBlock}{previewBlock}</>;
  const whereBlock = (
    <fieldset style={{ border: "none", padding: 0, margin: flown ? `${short ? 2 : 6}px 0 0` : 0 }}>
      <legend style={h}>Where it runs</legend>
      <label style={{ display: "block", margin: "4px 0" }}><input type="radio" name="v2010-dest" checked={destination.kind === "new"} onChange={() => setDestination({ kind: "new" })} /> Start a new Claude Code session</label>
      {destination.kind === "new" ? (
        <div style={{ display: "flex", gap: 8, margin: "4px 0 8px 22px" }}>
          <label style={{ font: `12px ${font}` }}>Model<br /><select value={model} onChange={(e) => setModel(e.target.value)} style={ctl}><option value="">the agent's default</option>{MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
          <label style={{ font: `12px ${font}` }}>Reasoning effort<br /><select value={effort} onChange={(e) => setEffort(e.target.value)} style={ctl}><option value="">the agent's default</option>{EFFORTS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
        </div>
      ) : null}
      <div style={{ margin: "6px 0 2px", font: `12px ${font}`, color: doc.muted }}>Continue a conversation Studio started:</div>
      {conversations.map((c) => {
        const ok = canContinue(c);
        return (
          <label key={c.id} style={{ display: "block", margin: short ? "2px 0" : "4px 0", opacity: ok ? 1 : 0.55, cursor: ok ? "pointer" : "not-allowed" }}>
            <input type="radio" name="v2010-dest" disabled={!ok} checked={destination.kind === "continue" && destination.id === c.id} onChange={() => setDestination({ kind: "continue", id: c.id })} />{" "}
            {c.label}: started with /{c.started} <span style={{ color: c.state === "ended-forcibly" ? (flown && stage.theme === "dark" ? "#ff9f85" : "#b5523b") : doc.muted }}>· {stateWords(c)}</span>
          </label>
        );
      })}
      {destination.kind === "continue" ? <div style={{ font: `11.5px ${font}`, color: doc.muted, marginLeft: 22 }}>A continued conversation keeps the agent's own model and effort; change them inside the agent.</div> : null}
    </fieldset>
  );
  const summary = destination.kind === "new" ? `New session · ${MODELS.find((m) => m.id === model)?.label ?? "default model"} · ${EFFORTS.find((m) => m.id === effort)?.label ?? "default effort"}` : `Continue ${chosen?.label ?? ""}`;
  const actions = (
    <div style={{ display: "flex", justifyContent: kite ? "center" : "flex-end", gap: 8, marginTop: flown ? (short ? 4 : 8) : 14 }}>
      <button type="button" onClick={onCancel} disabled={flown && sending} style={{ ...ctl, cursor: "pointer", ...(flown ? { padding: "7px 24px" } : {}) }}>Cancel</button>
      {variant === "two-step" && step === 1 ? (
        <button type="button" onClick={() => setStep(2)} style={{ ...ctl, cursor: "pointer" }}>Next: where it runs</button>
      ) : (
        <button type="button" onClick={send} aria-disabled={!canSend} style={{ ...ctl, cursor: canSend ? "pointer" : "not-allowed", background: canSend ? doc.activeControlBackground : doc.controlBackground, color: canSend ? doc.activeControlText : doc.muted, fontWeight: 700, ...(flown ? { padding: "7px 24px" } : {}) }} className={paper ? "paper-send" : undefined}>{sending ? "Sending…" : "Send"}</button>
      )}
    </div>
  );
  if (paper) {
    return (
      <PaperFrame stage={stage} timing={timing} label={`Send /${composing.command}`} style={{ color: doc.bodyText, font: `13px/1.4 ${font}`, colorScheme: stage.theme, ["--paper-line" as string]: doc.frameBorder }} onKeyDown={(e) => { if (e.key === "Escape" && !sending) onCancel(); }}>
        <div style={{ padding: short ? "4px 16px 10px" : "10px 20px 16px" }}>
          <header className="paper-head">
            <div><span>To</span> Claude Code</div>
            <div><span>Re</span> <h2>/{composing.command}</h2></div>
            {composing.target === undefined ? null : <div style={{ color: doc.muted }}><span>At</span> {composing.target}</div>}
          </header>
          {promptBlock}
          {whereBlock}
          {previewBlock}
          <div role="alert" style={{ color: stage.theme === "light" ? "#b5523b" : "#ff9f85", minHeight: short ? 0 : 18, marginTop: short ? 3 : 8 }}>{refusal}</div>
          {actions}
        </div>
      </PaperFrame>
    );
  }
  if (kite) {
    const kicker = composing.control === "ghost" ? "Launch a new Story" : composing.control === "launchpad" ? "Launch a new version" : composing.control === "workshop" ? "Launch a fix" : "Story command";
    return (
      <KiteFrame stage={stage} label={`Send /${composing.command}`} style={{ color: doc.bodyText, font: `13px/1.4 ${font}`, colorScheme: stage.theme }} onKeyDown={(e) => { if (e.key === "Escape" && !sending) onCancel(); }}>
        <div style={{ padding: short ? "2px 18px 6px" : "8px 18px 12px" }}>
          <header style={{ textAlign: "center" }}>
            <div style={{ font: `700 10.5px/1.5 ${rounded}`, letterSpacing: "0.12em", textTransform: "uppercase", color: doc.accent }}>{kicker}</div>
            <h2 style={{ margin: 0, font: `700 ${short ? 17 : 19}px/1.2 ${rounded}` }}>/{composing.command}</h2>
            <div style={{ fontSize: 11.5, color: doc.muted }}>Claude Code{composing.target === undefined ? "" : ` · ${composing.target}`}</div>
          </header>
          {promptBlock}
          {whereBlock}
          {previewBlock}
          <div role="alert" style={{ color: stage.theme === "light" ? "#b5523b" : "#ff9f85", minHeight: short ? 0 : 18, marginTop: short ? 3 : 8, textAlign: "center" }}>{refusal}</div>
          {actions}
        </div>
      </KiteFrame>
    );
  }
  return (
    <div role="dialog" aria-label={`Send /${composing.command}`} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }}
      style={{ position: "fixed", right: 24, top: 56, width: variant === "side" ? 720 : 440, maxWidth: "calc(100vw - 48px)", maxHeight: "calc(100vh - 100px)", overflow: "auto", background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: doc.frameRadius, boxShadow: doc.frameShadow, color: doc.bodyText, font: `13px/1.4 ${font}`, zIndex: 40 }}>
      <div style={{ background: doc.titleBackground, color: doc.titleText, padding: "9px 14px", font: `700 14px ${rounded}`, borderRadius: `${doc.frameRadius}px ${doc.frameRadius}px 0 0` }}>
        /{composing.command} <span style={{ fontWeight: 500 }}>· Claude Code{composing.target === undefined ? "" : ` · ${composing.target}`}</span>
      </div>
      <div style={{ padding: "4px 14px 14px" }}>
        {variant === "side" ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}><div>{textBlock}</div><div>{whereBlock}</div></div>
        ) : variant === "two-step" ? (
          <>
            {textBlock}
            {step === 2 ? whereBlock : <div style={{ marginTop: 10, font: `12px ${font}`, color: doc.muted }}>Runs in: <b>{summary}</b></div>}
          </>
        ) : (
          <>{whereBlock}{textBlock}</>
        )}
        <div role="alert" style={{ color: "#b5523b", minHeight: 18, marginTop: 8 }}>{refusal}</div>
        {actions}
      </div>
    </div>
  );
}

/** A Story command, from wherever it is started: the Story's path is offered in the editable text. */
export const storyComposing = (command: CommandId, path: string): Composing => ({ command, control: "console", target: path, prefill: command === "rdd-specify" ? `--story ${path}` : path });
