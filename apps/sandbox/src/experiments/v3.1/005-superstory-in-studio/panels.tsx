import "@rdd-toolkit/presentation/commands";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { pastelIsometric, storyActionsBoard } from "./foundation.js";
import { SKY, type Theme } from "./picture.js";

// THE BOARD with a Superstory's two commands, and the two NEW STORY LETTERS. Both use the look that Studio's own board and letter have (their stylesheet and the board's own drawing), standing still.
// Nothing here is connected: no button sends anything.

const docOf = (theme: Theme) => pastelIsometric.chrome[theme].document;

// ---- the board ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

interface Row { readonly name: string; readonly command: string; readonly what: string; readonly suggested?: string }
const rows = (outOfDate: boolean): readonly Row[] => [
  { name: "Change this Superstory", command: "/rdd-superstory", what: "Its goal and order; add, approve, pause or remove a part." },
  { name: "Refresh the parts table", command: "/rdd-sync-superstory", what: "Copies each part's status from the part's own hub.", ...(outOfDate ? { suggested: "003 reads Not Started, its own hub In Progress." } : {}) },
];

export function Board({ theme, outOfDate }: { theme: Theme; outOfDate: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const doc = docOf(theme);
  const size = { width: 684, height: 410 };
  const { board, face } = storyActionsBoard({ x: 0, y: 0, width: 30, height: 82, angle: 0 }, { view: { width: 640, height: size.height }, theme, p: 1, id });
  const vars = { "--sab-line": doc.frameBorder, "--sab-field": doc.bodyBackground, "--sab-accent": doc.accent, "--sab-go": doc.activeControlBackground, "--sab-on-go": doc.activeControlText, "--sab-warn": theme === "dark" ? "#ffcf6a" : "#8a5606", "--sab-muted": doc.muted, color: doc.bodyText, colorScheme: theme } as CSSProperties;
  return (
    <div className="ss-still" style={{ position: "relative", width: size.width, height: size.height, background: SKY[theme], borderRadius: 10, overflow: "hidden", ...vars }}>
      <svg width={size.width} height={size.height} aria-hidden="true" style={{ position: "absolute", inset: 0 }}>{board}</svg>
      <div className="sab-panel" role="group" aria-label="Superstory actions" style={{ ...face, position: "absolute", zIndex: "auto" }}>
        <div className="sab-kicker">Superstory</div>
        <h2>004 · snake-game</h2>
        <div style={{ color: doc.muted, fontSize: 13, marginTop: 2 }}>2 of 4 parts finished, not closed</div>
        <ul className="sab-stages" style={{ marginTop: 10, gap: 8 }}>
          {rows(outOfDate).map((row) => (
            <li key={row.command} data-access="offered" data-suggested={row.suggested !== undefined} style={{ minHeight: 62 }}>
              <div className="sab-what">
                <div><b>{row.name}</b>{row.suggested === undefined ? null : <span className="sab-next">suggested</span>}</div>
                <div className="sab-why">{row.suggested ?? row.what}</div>
                <div className="sab-why" style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11.5 }}>{row.command}</div>
              </div>
              <button type="button">Run</button>
            </li>
          ))}
        </ul>
        <div className="sab-note">{outOfDate ? "The parts table is out of date." : "Nothing needs to be corrected."}</div>
      </div>
    </div>
  );
}

// ---- the letters ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

const PAPER: Record<Theme, { front: string; rim: string }> = { light: { front: "#fffdf8", rim: "#a58f95" }, dark: { front: "#3a3752", rim: "#8d86bd" } };

function Sheet({ theme, re, at, children, sent, reason, ready, onSend }: { theme: Theme; re: string; at: string; children: ReactNode; sent: string | undefined; reason: string; ready: boolean; onSend?: () => void }) {
  const doc = docOf(theme);
  const vars = { "--paper-line": doc.frameBorder, "--paper-text": doc.bodyText, "--paper-muted": doc.muted, "--paper-accent": doc.accent, "--paper-control": doc.bodyBackground, "--paper-send": doc.activeControlBackground, "--paper-send-text": doc.activeControlText, "--paper-warning": theme === "light" ? "#9d4430" : "#ff9f85", colorScheme: theme } as CSSProperties;
  return (
    <div style={{ width: 684, boxSizing: "border-box", padding: "26px 92px", background: SKY[theme], borderRadius: 10 }}>
      <div className="paper-form" role="group" aria-label={`Letter ${re}`} style={{ ...vars, position: "static", background: PAPER[theme].front, border: `1px solid ${PAPER[theme].rim}` }}>
        <div className="paper-body">
          <header className="paper-head">
            <div><span>To</span> Claude Code</div>
            <div><span>Re</span> <h2>{re}</h2></div>
            <div className="paper-target"><span>At</span> {at}</div>
          </header>
          {children}
          <fieldset className="paper-where"><legend>Where it runs</legend><label className="paper-option"><input type="radio" checked readOnly /> Start a new Claude Code session</label></fieldset>
          <div className="paper-label">Exact command sent</div>
          <pre className="paper-preview" data-empty={sent === undefined}>{sent ?? "…choose what to start to see the command"}</pre>
          <div className="paper-reason">{reason}</div>
          <div className="paper-actions"><button type="button">Cancel</button><button type="button" className="paper-send" aria-disabled={!ready} onClick={onSend}>Send</button></div>
        </div>
      </div>
    </div>
  );
}
const Text = ({ label, value, rows: lines, onEdit }: { label: string; value: string; rows: number; onEdit: (text: string) => void }) => {
  const id = useId();
  return <><label className="paper-label" htmlFor={id}>{label}</label><textarea id={id} className="paper-text" rows={lines} value={value} onChange={(event) => onEdit(event.target.value)} /></>;
};
const Option = ({ name, on, onChoose, children }: { name: string; on: boolean; onChoose: () => void; children: ReactNode }) => <label className="paper-option"><input type="radio" name={name} checked={on} onChange={onChoose} /> {children}</label>;

/** New Story in a version's `stories/`: a Story, as today and selected at first, or a Superstory. */
export function NewStoryLetter({ theme, superstory }: { theme: Theme; superstory: boolean }) {
  const name = useId();
  const [big, setBig] = useState(superstory);
  const [text, setText] = useState(superstory ? "A small snake game that my family can play online" : "A page with the high scores");
  const blank = text.trim() === "";
  const command = big ? "/rdd-superstory" : "/rdd-specify";
  return (
    <Sheet theme={theme} re={command} at="knowledge/ongoing/v1/stories" sent={blank ? undefined : `${command} ${text}`} ready={!blank} reason={blank ? "Write what you want to start." : ""}>
      <fieldset className="paper-where">
        <legend>What to start</legend>
        <Option name={name} on={!big} onChoose={() => setBig(false)}>Story</Option>
        <Option name={name} on={big} onChoose={() => setBig(true)}>Superstory</Option>
        {big ? <div className="paper-note" style={{ marginLeft: 22 }}>A Superstory groups several Stories under one goal.</div> : null}
      </fieldset>
      <Text label="Your text" value={text} rows={3} onEdit={setText} />
    </Sheet>
  );
}

const STARTABLE = ["005-online-play", "006-help-page"] as const;
/** New Story inside a Superstory: the approved parts without a folder, and another Story. Nothing is chosen at first, and Send waits. */
export function NewPartLetter({ theme, chosen }: { theme: Theme; chosen?: string }) {
  const name = useId();
  const [part, setPart] = useState<string | undefined>(chosen);
  const [text, setText] = useState("");
  // as in every letter of Studio: why Send does nothing is said once it was pressed, and never at the start
  const [pressed, setPressed] = useState(false);
  const path = "knowledge/ongoing/v1/stories/004-snake-game";
  const missing = part === undefined ? "Choose which Story to start." : part === "other" && text.trim() === "" ? "Describe the Story." : "";
  return (
    <Sheet theme={theme} re="/rdd-specify" at={`New Story in Superstory 004 · ${path}`} ready={missing === ""} reason={pressed ? missing : ""} onSend={() => setPressed(true)} sent={missing !== "" ? undefined : `/rdd-specify --superstory ${path}${part === "other" ? "" : ` ${part!}`}${text.trim() === "" ? "" : ` ${text}`}`}>
      <fieldset className="paper-where">
        <legend>Which Story to start</legend>
        <div className="paper-note" style={{ marginTop: 0 }}>Approved parts that have no folder yet, or another Story.</div>
        {STARTABLE.map((one) => <Option key={one} name={name} on={part === one} onChoose={() => setPart(one)}>{one.replace("-", " · ").replace(/-/g, " ")}</Option>)}
        <Option name={name} on={part === "other"} onChoose={() => setPart("other")}>Another Story</Option>
      </fieldset>
      <Text label={part === "other" ? "Describe the Story" : "Your text (optional for a listed part)"} value={text} rows={2} onEdit={setText} />
    </Sheet>
  );
}
