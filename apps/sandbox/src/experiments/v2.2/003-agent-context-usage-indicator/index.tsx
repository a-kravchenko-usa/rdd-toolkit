// Story v3/006 Sandbox (mock only): the APPROVED look of the context bar in a terminal's header (Product Owner, 2026-12-17: plain 44 x 6 px bar after the name, one
// header rule that hides it below 22 rem, no effort control, which production Studio removed). Limited to the bar's dimensions, placement, colors, narrow-header behavior and tooltip wording. The reporting side is not part of it. The header below is drawn with the presentation package's own header
// rules (`.ct-head`, `.ct-pill`, `.ct-name`, `.ct-keys`), so the bar sits among the real neighbours; the bar itself is this case's sketch of the future `ContextBar`.
import { useId, useState, type CSSProperties } from "react";
import "@rdd-toolkit/presentation/windows";
import type { ExperimentMeta } from "../../../shell/types.js";
import "./case.css";

export const meta: ExperimentMeta = { title: "v3/006 Agent context usage indicator", description: "the context bar in the terminal header: size, place, colors, narrow header, tooltip (mock)" };

type Variant = "plain";
type Scheme = "light" | "dark";



interface Usage { percent: number; tokens?: number; window?: number }

const level = (percent: number): "normal" | "elevated" | "high" => (percent >= 80 ? "high" : percent >= 60 ? "elevated" : "normal");
const fmt = (n: number): string => n.toLocaleString("en-US");

/** The tooltip and accessible name (Plan, section 4). With a percentage only, just the first line. */
function wording(usage: Usage): string {
  const shown = Math.min(100, Math.max(0, Math.round(usage.percent)));
  const first = `Context: ${String(shown)}% used, as reported by the agent.`;
  if (usage.tokens === undefined || usage.window === undefined || usage.tokens > usage.window) return first;
  return `${first}\n${fmt(usage.tokens)} tokens in use. The model's full window is ${fmt(usage.window)} tokens.\nThe agent may measure its percentage against a smaller working limit, so it can differ from tokens divided by the window.`;
}

function Bar({ usage, variant }: { usage: Usage; variant: Variant }) {
  const percent = Math.min(100, Math.max(0, usage.percent));
  const text = wording(usage);
  return (
    <span className="cx-bar" data-variant={variant} data-level={level(percent)} role="img" aria-label={text.replace(/\n/g, " ")} title={text}>
      <b style={{ width: `${String(percent)}%` }} />
    </span>
  );
}

const Wrap = () => <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M2.5 6h7" /></svg>;
const Cross = () => <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M2.8 2.8 9.2 9.2M9.2 2.8 2.8 9.2" /></svg>;

function Header({ usage, variant, scheme, width, title }: { usage: Usage | undefined; variant: Variant; scheme: Scheme; width: number; title: string }) {
  const bar = usage === undefined ? null : <Bar usage={usage} variant={variant} />;
  return (
    <div className="cx-cloud" data-porthole="" data-scheme={scheme} style={{ width }}>
      <div className="ct-head cx-head">
        <span className="ct-head-words">
          <span className="ct-pill" data-state="running"><i aria-hidden />Running</span>
          <span className="ct-name"><b className="ct-title">{title}</b><span className="ct-where">v3 · Terminal 2</span></span>
          {bar}
        </span>
        <span className="ct-keys">
          <button type="button" className="ct-key-wrap" aria-label="Wrap" title="Wrap"><Wrap /></button>
          <button type="button" className="ct-close" aria-label="Close terminal" title="Close"><Cross /></button>
        </span>
      </div>
      <div className="cx-screen" aria-hidden>
        <span>&gt; /rdd-implement 006 …</span><span>● Working on Slice 3</span>
      </div>
    </div>
  );
}

const PRESETS: { label: string; usage: Usage | undefined }[] = [
  { label: "none yet", usage: undefined },
  { label: "5 %", usage: { percent: 5, tokens: 21000, window: 1000000 } },
  { label: "38 %", usage: { percent: 38, tokens: 150000, window: 1000000 } },
  { label: "59 %", usage: { percent: 59, tokens: 236000, window: 1000000 } },
  { label: "60 %", usage: { percent: 60, tokens: 240000, window: 1000000 } },
  { label: "79 %", usage: { percent: 79, tokens: 316000, window: 1000000 } },
  { label: "80 %", usage: { percent: 80, tokens: 320000, window: 1000000 } },
  { label: "95 %", usage: { percent: 95, tokens: 380000, window: 1000000 } },
  { label: "100 %+", usage: { percent: 112, tokens: 450000, window: 1000000 } },
];

const WIDTHS = [
  { label: "Wide 720", width: 720 },
  { label: "Medium 560", width: 560 },
  { label: "Medium-narrow 440", width: 440 },
    { label: "At the 22 rem step 388", width: 388 },
  { label: "Smallest 320", width: 320 },
];

export default function ContextBarCase() {
  const variant: Variant = "plain";
  const [scheme, setScheme] = useState<Scheme>("light");
  const [percent, setPercent] = useState(95);
  const [withTokens, setWithTokens] = useState(true);
  const [none, setNone] = useState(false);
  const [width, setWidth] = useState(560);
  const [long, setLong] = useState(false);
  const id = useId();
  const usage: Usage | undefined = none ? undefined : withTokens ? { percent, tokens: Math.round(percent * 4000), window: 1000000 } : { percent };
  const title = long ? "/rdd-implement 006-agent-context-usage-indicator" : "/rdd-implement";
  const tipOf = usage === undefined ? "(no bar: nothing is reported yet, and no space is kept for one)" : wording(usage);
  const dark = scheme === "dark";
  const page: CSSProperties = { background: dark ? "#161427" : "#f6f4f2", color: dark ? "#ece4f0" : "#24222b" };

  return (
    <div className="cx-root" style={page} data-scheme={scheme}>
      <div className="cx-controls">
        <fieldset><legend>Theme</legend>
          <button type="button" aria-pressed={!dark} onClick={() => setScheme("light")}>Light</button>
          <button type="button" aria-pressed={dark} onClick={() => setScheme("dark")}>Dark</button>
        </fieldset>
      </div>
      <p className="cx-note">Approved: a plain 44 × 6 px bar after the name, hidden below the header's 22 rem step. Production Studio's header has no effort control, so none is drawn.</p>

      <div className="cx-controls">
        <fieldset><legend>Value</legend>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" aria-pressed={p.usage === undefined ? none : !none && Math.round(percent) === p.usage.percent} onClick={() => { if (p.usage === undefined) setNone(true); else { setNone(false); setPercent(p.usage.percent); } }}>{p.label}</button>
          ))}
        </fieldset>
        <label>Percentage <output>{percent}</output><input type="range" min={0} max={110} value={percent} onChange={(e) => { setNone(false); setPercent(Number(e.target.value)); }} /></label>
        <label><input type="checkbox" checked={withTokens} onChange={(e) => setWithTokens(e.target.checked)} /> Agent also reports tokens and window</label>
      </div>

      <div className="cx-controls">
        <fieldset><legend>Header width</legend>
          {WIDTHS.map((w) => <button key={w.label} type="button" aria-pressed={width === w.width} onClick={() => setWidth(w.width)}>{w.label}</button>)}
        </fieldset>
        <label htmlFor={`${id}-w`}>Width <output>{width}</output> px<input id={`${id}-w`} type="range" min={300} max={760} step={4} value={width} onChange={(e) => setWidth(Number(e.target.value))} /></label>
        <label><input type="checkbox" checked={long} onChange={(e) => setLong(e.target.checked)} /> Long command name</label>
      </div>

      <div className="cx-stage">
        <Header usage={usage} variant={variant} scheme={scheme} width={width} title={title} />
        <div className="cx-tip"><b>Tooltip and accessible name</b><pre>{tipOf}</pre><small>Hover the bar for the real, delayed tooltip. The text is the same.</small></div>
      </div>

      <h3 className="cx-h">The levels, side by side</h3>
      <div className="cx-grid">
        {[30, 59, 60, 79, 80, 100].map((p) => (
          <div key={p} className="cx-cell" data-porthole="" data-scheme={scheme}><span>{p}%</span><Bar usage={{ percent: p }} variant={variant} /></div>
        ))}
      </div>

      <h3 className="cx-h">Contrast (computed from the colors in use)</h3>
      <Contrast scheme={scheme} />
      <p className="cx-note">Rule of the plan: the bar hides below the header's 22 rem step; the state, the name and the keys always keep their space. Narrow the header above to watch the bar give way. The header's height stays 34 px with or without a bar.</p>
    </div>
  );
}

const COLORS = {
  light: { header: "#fffdfb", track: "#fffefd", outline: "#93786f", fills: { normal: "#2f8a55", elevated: "#a86a00", high: "#c0392b" } },
  dark: { header: "#3a3659", track: "#1f1c34", outline: "#a39dd4", fills: { normal: "#5fcf8a", elevated: "#e0a93a", high: "#ff8a7a" } },
} as const;

const lum = (hex: string): number => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const ratio = (a: string, b: string): number => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

function Contrast({ scheme }: { scheme: Scheme }) {
  const c = COLORS[scheme];
  const rows: [string, number][] = [["outline against header", ratio(c.outline, c.header)], ...(["normal", "elevated", "high"] as const).map((k): [string, number] => [`${k} fill against track`, ratio(c.fills[k], c.track)])];
  return (
    <table className="cx-table"><tbody>{rows.map(([name, r]) => <tr key={name}><td>{name}</td><td>{r.toFixed(2)} : 1</td><td>{r >= 3 ? "passes 3 : 1" : "fails 3 : 1"}</td></tr>)}</tbody></table>
  );
}
