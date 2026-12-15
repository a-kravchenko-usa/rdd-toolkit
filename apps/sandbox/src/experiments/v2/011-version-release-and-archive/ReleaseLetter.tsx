// Story v2/011 Sandbox (mock): the release letter. It is the approved Paper Flight sheet of the Story v2/010 case (`PaperFrame`, used as it is) with
// what this Story adds: the version's name already written, the sentence that the command only RECORDS a release, and what the records say about the
// version. Two places for those two sentences are compared: a notice at the head of the letter, or a postscript beside Send.

import { useEffect, useState, type CSSProperties } from "react";
import type { Animator, DocumentStyle, Pt, Theme } from "../../../world.js";
import { cloudStyleOf, paletteOf } from "../../../world.js";
import { PaperFrame } from "../010-visual-command-integration/PaperFrame.js";
import { PAPER_TIMING, paperDuration } from "../010-visual-command-integration/paperTiming.js";

export type LetterVariant = "notice" | "postscript";

const RELEASES_NOTHING = "This command records a release your team has already performed. Studio releases, deploys and publishes nothing.";

interface Props {
  version: string;
  factsLine: string;
  variant: LetterVariant;
  theme: Theme;
  doc: DocumentStyle;
  view: { width: number; height: number };
  origin: Pt;
  animator: Animator;
  slow: number;
  onClosed: () => void;
  onSent: (text: string, effort: string) => void;
}

export function ReleaseLetter({ version, factsLine, variant, theme, doc, view, origin, animator, slow, onClosed, onSent }: Props) {
  const [text, setText] = useState(version);
  const [effort, setEffort] = useState("");
  const [refusal, setRefusal] = useState("");
  const [sending, setSending] = useState(false);
  const [flight, setFlight] = useState<{ phase: "opening" | "open" | "closing" | "sending"; p: number }>({ phase: "opening", p: 0 });
  const fly = (phase: "opening" | "closing" | "sending", done: () => void) => {
    animator.tween("letter", paperDuration(PAPER_TIMING, phase) * slow, (raw) => {
      setFlight({ phase, p: raw });
      if (raw >= 1) done();
    });
  };
  useEffect(() => {
    fly("opening", () => setFlight({ phase: "open", p: 1 }));
    return () => animator.cancel("letter");
  }, []);
  const cancel = () => { if (!sending) fly("closing", onClosed); };
  const send = () => {
    if (text.trim() === "") { setRefusal("Name the version to release first"); return; }
    setSending(true);
    fly("sending", () => onSent(text, effort === "" ? "default" : effort));
  };
  const P = paletteOf(theme);
  const stage = { flight, origin, theme, view, cx: Math.round(view.width * 0.5), target: { x: 0, y: 0, w: 1, h: 1 }, cloud: cloudStyleOf(P.chrome) };
  const ctl: CSSProperties = { font: "13px system-ui, sans-serif", padding: "6px 10px", borderRadius: 2, border: `1px solid ${doc.frameBorder}`, background: doc.bodyBackground, color: doc.bodyText };
  const head: CSSProperties = { font: "italic 13px/1 ui-serif, 'New York', Georgia, serif", color: doc.muted, margin: "10px 0 4px" };
  const warm = theme === "light" ? "#9d4430" : "#ff9f85";
  const records = (
    <div style={variant === "notice"
      ? { border: `1.5px solid ${warm}`, borderRadius: 4, padding: "7px 10px", marginTop: 8, background: theme === "light" ? "#fdf1e8" : "#3a3659" }
      : { borderTop: `1px dashed ${doc.frameBorder}`, paddingTop: 6, marginTop: 8, fontStyle: "italic" }}>
      <p style={{ margin: 0, fontWeight: 700 }}>{variant === "postscript" ? "P.S. " : ""}{RELEASES_NOTHING}</p>
      <p style={{ margin: "4px 0 0" }}>{factsLine}</p>
    </div>
  );
  return (
    <PaperFrame stage={stage} timing={PAPER_TIMING} label="Send /rdd-release-version" style={{ color: doc.bodyText, font: "13px/1.4 system-ui, sans-serif", colorScheme: theme, ["--paper-line" as string]: doc.frameBorder }} onKeyDown={(e) => { if (e.key === "Escape") cancel(); }}>
      <div style={{ padding: "8px 20px 14px" }}>
        <header className="paper-head">
          <div><span>To</span> Claude Code</div>
          <div><span>Re</span> <h2>/rdd-release-version</h2></div>
          <div style={{ color: doc.muted }}><span>At</span> knowledge/ongoing/{version}</div>
        </header>
        {variant === "notice" ? records : null}
        <label style={{ ...head, display: "block" }} htmlFor="v2011-text">Your text</label>
        <textarea id="v2011-text" autoFocus value={text} rows={2} readOnly={sending} onChange={(e) => { setText(e.target.value); setRefusal(""); }} onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
          style={{ ...ctl, width: "100%", boxSizing: "border-box", border: "none", borderLeft: `2px solid ${doc.accent}`, borderRadius: 0, padding: "0 0 0 12px", lineHeight: "24px", resize: "vertical", fontFamily: "ui-monospace, Menlo, monospace" }} />
        <div style={{ fontSize: 11.5, color: doc.muted }}>Story dispositions and other questions are answered in the terminal.</div>
        <div style={head}>Where it runs</div>
        <label style={{ display: "block" }}><input type="radio" defaultChecked /> Start a new Claude Code session</label>
        <label style={{ display: "block", margin: "4px 0 0 22px", fontSize: 12 }}>Reasoning effort{" "}
          <select value={effort} onChange={(e) => setEffort(e.target.value)} style={ctl}><option value="">the agent's default</option><option value="high">High</option><option value="medium">Medium</option></select>
        </label>
        <div style={head}>Exact command sent</div>
        <pre style={{ ...ctl, margin: 0, whiteSpace: "pre-wrap", fontFamily: "ui-monospace, Menlo, monospace" }}>/rdd-release-version{text.trim() === "" ? "" : ` ${text}`}</pre>
        {variant === "postscript" ? records : null}
        <div role="alert" style={{ color: warm, minHeight: 18, marginTop: 4 }}>{refusal}</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" onClick={cancel} disabled={sending} style={{ ...ctl, padding: "7px 24px", cursor: "pointer" }}>Cancel</button>
          <button type="button" onClick={send} disabled={sending} className="paper-send" style={{ ...ctl, padding: "7px 24px", cursor: "pointer", fontWeight: 700, background: doc.activeControlBackground, color: doc.activeControlText }}>{sending ? "Sending…" : "Send"}</button>
        </div>
      </div>
    </PaperFrame>
  );
}
