// Story v3/010 Sandbox (mock): the compact Rename Version form. It is the approved Paper Flight sheet (`PaperFrame`, used as it is, so the same flight in, fold away and
// paper airplane) with a short body: the source as context, ONE editable field for the new name, Rename and Cancel. In production it is a variant of the letter: the draft's text is
// `<source> to <name>` and the page enforces only that the name is not empty (the command alone judges the name). Nothing here sends anything.

import { useEffect, useState, type CSSProperties } from "react";
import type { Animator, DocumentStyle, Pt, Theme } from "../../../world.js";
import { cloudStyleOf, paletteOf } from "../../../world.js";
import { PaperFrame } from "../../v2/010-visual-command-integration/PaperFrame.js";
import { PAPER_TIMING, paperDuration } from "../../v2/010-visual-command-integration/paperTiming.js";

const BLANK = "Type the new version name first";

interface Props {
  version: string;
  /** Two agents offered and none chosen yet: the one situation in which the form shows a second control. */
  chooseAgent: boolean;
  theme: Theme;
  doc: DocumentStyle;
  view: { width: number; height: number };
  origin: Pt;
  animator: Animator;
  onClosed: () => void;
  onSent: (name: string) => void;
}

export function RenameForm({ version, chooseAgent, theme, doc, view, origin, animator, onClosed, onSent }: Props) {
  const [name, setName] = useState("");
  const [agent, setAgent] = useState<string | null>(null);
  const [refusal, setRefusal] = useState("");
  const [sending, setSending] = useState(false);
  const [flight, setFlight] = useState<{ phase: "opening" | "open" | "closing" | "sending"; p: number }>({ phase: "opening", p: 0 });
  const fly = (phase: "opening" | "closing" | "sending", done: () => void) => {
    animator.tween("rename-form", paperDuration(PAPER_TIMING, phase), (raw) => {
      setFlight({ phase, p: raw });
      if (raw >= 1) done();
    });
  };
  useEffect(() => {
    fly("opening", () => setFlight({ phase: "open", p: 1 }));
    return () => animator.cancel("rename-form");
  }, []);
  const cancel = () => { if (!sending) fly("closing", onClosed); };
  const send = () => {
    if (name.trim() === "") { setRefusal(BLANK); return; }
    if (chooseAgent && agent === null) { setRefusal("Choose an agent"); return; }
    setSending(true);
    fly("sending", () => onSent(name));
  };
  const P = paletteOf(theme);
  const stage = { flight, origin, theme, view, cx: Math.round(view.width * 0.5), target: { x: 0, y: 0, w: 1, h: 1 }, cloud: cloudStyleOf(P.chrome) };
  const ctl: CSSProperties = { font: "13px system-ui, sans-serif", padding: "6px 10px", borderRadius: 2, border: `1px solid ${doc.frameBorder}`, background: doc.bodyBackground, color: doc.bodyText };
  const warm = theme === "light" ? "#9d4430" : "#ff9f85";
  return (
    <PaperFrame stage={stage} timing={PAPER_TIMING} label="Rename Version" style={{ color: doc.bodyText, font: "13px/1.4 system-ui, sans-serif", colorScheme: theme, ["--paper-line" as string]: doc.frameBorder }} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); cancel(); } }}>
      <div style={{ padding: "8px 20px 14px" }}>
        <header className="paper-head">
          <div><span>Re</span> <h2>Rename Version</h2></div>
          <div style={{ color: doc.muted }}><span>Of</span> {version}</div>
        </header>
        <label htmlFor="v3010-name" style={{ display: "block", font: "italic 13px/1 ui-serif, 'New York', Georgia, serif", color: doc.muted, margin: "10px 0 4px" }}>New version name</label>
        <input id="v3010-name" type="text" autoFocus value={name} readOnly={sending} spellCheck={false} autoComplete="off" autoCapitalize="off" placeholder={version}
          onChange={(e) => { setName(e.target.value); setRefusal(""); }}
          style={{ ...ctl, width: "100%", boxSizing: "border-box", border: "none", borderLeft: `2px solid ${doc.accent}`, borderRadius: 0, padding: "0 0 0 12px", lineHeight: "26px", fontFamily: "ui-monospace, Menlo, monospace" }} />
        <div style={{ fontSize: 11.5, color: doc.muted, marginTop: 4 }}>Renames the RDD version only. No product version changes.</div>
        {!chooseAgent ? null : (
          <fieldset disabled={sending} style={{ border: "none", padding: 0, margin: "10px 0 0" }}>
            <legend style={{ font: "italic 13px/1 ui-serif, 'New York', Georgia, serif", color: doc.muted, padding: 0, marginBottom: 4 }}>Who runs it</legend>
            {["Claude Code", "OpenAI Codex"].map((label) => <label key={label} style={{ display: "block" }}><input type="radio" name="v3010-agent" checked={agent === label} onChange={() => { setAgent(label); setRefusal(""); }} /> {label}</label>)}
          </fieldset>
        )}
        <div role="alert" style={{ color: warm, minHeight: 18, marginTop: 6 }}>{refusal}</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" onClick={cancel} disabled={sending} style={{ ...ctl, padding: "7px 24px", cursor: "pointer" }}>Cancel</button>
          <button type="button" onClick={send} disabled={sending} className="paper-send" style={{ ...ctl, padding: "7px 24px", cursor: "pointer", fontWeight: 700, background: doc.activeControlBackground, color: doc.activeControlText }}>{sending ? "Renaming…" : "Rename"}</button>
        </div>
      </div>
    </PaperFrame>
  );
}
