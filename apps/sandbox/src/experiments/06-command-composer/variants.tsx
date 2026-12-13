// The nine visual concepts. Each one decides only how the shared form looks and moves: its silhouette, the drawing around it, the order and
// arrangement of the blocks, and how the silhouette leaves for the terminal cloud. None of them holds form state or behaviour.

import type { ReactNode } from "react";
import { paletteOf, type Box, type Pt, type Theme } from "../../world.js";
import { AGENT, COMMAND, TARGET, type Blocks } from "./form.js";
import { billow, commandCloud, constellation, dart, grow, instrument, kite, lantern, pennant, rounded, sheet, starPoints } from "./shapes.js";

export type Doc = ReturnType<typeof paletteOf>["chrome"]["document"];

export interface Decor {
  /** The form's box, in viewport pixels. */
  box: Box;
  /** The silhouette as it is now, at rest or on its way to the terminal. */
  d: string;
  shape: readonly Pt[];
  /** 0 at rest, 1 at the terminal cloud. */
  p: number;
  theme: Theme;
  doc: Doc;
}

export interface Flight { dx: number; dy: number; rotate: number; scale: number }

export interface Variant {
  id: string;
  name: string;
  symbol: string;
  motion: string;
  width: number;
  /** The room the drawing needs beyond the form's box. */
  bleed: { top: number; bottom: number; side: number };
  segmented: boolean;
  /** The silhouette at rest. */
  outline: (box: Box) => Pt[];
  /** A silhouette it passes through on the way to the terminal cloud. */
  via?: (box: Box) => Pt[];
  /** A short movement during the transition; `bump` rises from 0 to 1 and returns to 0. */
  flight?: (bump: number) => Partial<Flight>;
  surface: (theme: Theme, doc: Doc) => { fill: string; stroke: string; strokeWidth: number; opacity?: number };
  /** Drawn under the silhouette, and over it (under the form). Both leave as the transition starts. */
  behind?: (c: Decor) => ReactNode;
  over?: (c: Decor) => ReactNode;
  layout: (b: Blocks, state: { canSend: boolean; busy: boolean; previewed: boolean }) => ReactNode;
}

const lit = (theme: Theme, light: string, dark: string): string => (theme === "light" ? light : dark);

const Title = ({ kicker, children }: { kicker?: string; children?: ReactNode }) => (
  <header className="cc-head">
    {kicker === undefined ? null : <div className="cc-kicker">{kicker}</div>}
    <h2 className="cc-title">/{COMMAND}</h2>
    <div className="cc-identity">{AGENT} · {TARGET}</div>
    {children}
  </header>
);

const Star = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <path d={`M${x} ${y - r * 2}Q${x} ${y} ${x + r * 2} ${y}Q${x} ${y} ${x} ${y + r * 2}Q${x} ${y} ${x - r * 2} ${y}Q${x} ${y} ${x} ${y - r * 2}Z`} />
);

export const variants: readonly Variant[] = [
  {
    id: "neutral",
    name: "Neutral Panel",
    symbol: "The Story v2/010 composer as it is (layout A, one column): the baseline.",
    motion: "The panel closes and the terminal cloud grows from its placeholder, as terminals open today.",
    width: 440,
    bleed: { top: 4, bottom: 8, side: 4 },
    segmented: false,
    outline: (b) => rounded(b, 16),
    surface: (_t, doc) => ({ fill: doc.frameBackground, stroke: doc.frameBorder, strokeWidth: 1 }),
    layout: (b) => (
      <>
        <div className="cc-titlebar">/{COMMAND} <span>· {AGENT} · {TARGET}</span></div>
        <div className="cc-body">{b.where}{b.prompt}{b.preview}{b.refusal}{b.actions}</div>
      </>
    ),
  },
  {
    id: "cloud",
    name: "Command Cloud",
    symbol: "The conversation is prepared in the same air as the terminal it becomes.",
    motion: "The controls melt away, the broad swells break into the terminal cloud's small lobes, and the terminal appears inside.",
    width: 540,
    bleed: { top: 36, bottom: 66, side: 24 },
    segmented: true,
    outline: commandCloud,
    surface: (t) => ({ fill: lit(t, "#fffaf7", "#322f4e"), stroke: lit(t, "#c4aaa2", "#706a9e"), strokeWidth: 1.2 }),
    behind: ({ box: { x, y, h }, theme }) => (
      <g fill={lit(theme, "#fffaf7", "#322f4e")} stroke={lit(theme, "#c4aaa2", "#706a9e")} strokeWidth="1.2">
        <ellipse cx={x + 40} cy={y + h + 32} rx="17" ry="11" />
        <ellipse cx={x + 14} cy={y + h + 48} rx="9" ry="6.5" />
        <circle cx={x - 3} cy={y + h + 60} r="3.5" />
      </g>
    ),
    over: ({ d, theme }) => (
      <>
        <linearGradient id="cc-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={theme === "light" ? 0.85 : 0.08} />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor={lit(theme, "#f4d9d0", "#4a4670")} stopOpacity="0.28" />
        </linearGradient>
        <path d={d} fill="url(#cc-mist)" />
      </>
    ),
    layout: (b) => (
      <div className="cc-body">
        <Title kicker="New Story" />
        {b.prompt}{b.where}{b.preview}{b.refusal}{b.actions}
      </div>
    ),
  },
  {
    id: "pennant",
    name: "Sky Pennant",
    symbol: "A signal raised: the intention is flown from a hoist.",
    motion: "The banner unfurls from its pole on opening; on Send it slackens, the swallow-tail closes and the cloth becomes the cloud.",
    width: 700,
    bleed: { top: 46, bottom: 58, side: 56 },
    segmented: false,
    outline: pennant,
    via: (b) => rounded(grow(b, 16), 54),
    flight: (bump) => ({ dx: 22 * bump }),
    surface: (t) => ({ fill: lit(t, "#fdeade", "#3a324c"), stroke: lit(t, "#c4553f", "#c06a52"), strokeWidth: 1.5 }),
    behind: ({ box: { x, y, h }, theme }) => {
      const pole = lit(theme, "#3d405b", "#8f93c4");
      return (
        <g>
          <rect x={x - 27} y={y - 36} width="5" height={h + 92} rx="2.5" fill={pole} />
          <circle cx={x - 24.5} cy={y - 40} r="7" fill={lit(theme, "#e8c4a0", "#cfa781")} stroke={pole} strokeWidth="1.5" />
          {[y - 6, y + h + 8].map((ty) => <path key={ty} d={`M${x - 25} ${ty - 6}Q${x - 10} ${ty} ${x - 14} ${ty}Q${x - 18} ${ty + 6} ${x - 25} ${ty + 5}`} fill="none" stroke={pole} strokeWidth="1.6" />)}
        </g>
      );
    },
    over: ({ d, box: { x, y, w, h }, theme }) => (
      <>
        <linearGradient id="cc-folds" x1="0" y1="0" x2="1" y2="0">
          {([[0, "#000", 0.1], [0.05, "#000", 0], [0.3, "#fff", 0.3], [0.47, "#000", 0.035], [0.66, "#fff", 0.26], [0.86, "#000", 0.05], [1, "#fff", 0.1]] as const).map(([o, c, a]) => (
            <stop key={o} offset={o} stopColor={c} stopOpacity={theme === "light" ? a : a * 0.35} />
          ))}
        </linearGradient>
        <path d={d} fill="url(#cc-folds)" />
        {/* the hoist: a darker band along the pole, and a stitched hem */}
        <path d={`M${x - 8} ${y - 8}L${x - 8} ${y + h + 9}`} stroke={lit(theme, "#c4553f", "#c06a52")} strokeWidth="7" opacity="0.8" />
        <path d={`M${x + 4} ${y - 3}Q${x + w * 0.5} ${y - 12} ${x + w + 8} ${y - 5}M${x + 4} ${y + h + 5}Q${x + w * 0.5} ${y + h + 14} ${x + w + 8} ${y + h + 3}`} fill="none" stroke={lit(theme, "#c4553f", "#d68c75")} strokeWidth="1" strokeDasharray="5 5" opacity="0.55" />
      </>
    ),
    layout: (b) => (
      <div className="cc-body">
        <Title kicker="Raise a new Story" />
        <div className="cc-columns">
          <div>{b.prompt}{b.preview}</div>
          <div>{b.where}{b.refusal}{b.actions}</div>
        </div>
      </div>
    ),
  },
  {
    id: "kite",
    name: "Kite",
    symbol: "A guided intention, held in tension until it is let go.",
    motion: "Send releases the tension: the edges billow, the kite tilts and lifts, the tail slips away and the sail becomes the cloud.",
    width: 500,
    bleed: { top: 62, bottom: 92, side: 32 },
    segmented: false,
    outline: kite,
    via: billow,
    flight: (bump) => ({ dx: 26 * bump, dy: -34 * bump, rotate: -4.5 * bump }),
    surface: (t) => ({ fill: lit(t, "#fdf7ec", "#2e2f48"), stroke: lit(t, "#58856a", "#76a58a"), strokeWidth: 1.6 }),
    behind: ({ box: { x, y, w, h }, theme }) => {
      const cx = x + w / 2;
      const knot = y + h + 56;
      const line = lit(theme, "#3d405b", "#b0b4de");
      const bows: readonly [number, number, number, string][] = [[cx + 46, knot + 22, 14, "#e07a5f"], [cx + 104, knot + 14, -12, "#e8c4a0"], [cx + 166, knot + 26, 20, "#6f9d7e"]];
      return (
        <g>
          <path d={`M${x - 8} ${y + h + 6}L${cx} ${knot}L${x + w + 8} ${y + h + 6}M${cx} ${y + h + 40}L${cx} ${knot}`} fill="none" stroke={line} strokeWidth="0.9" opacity="0.6" />
          <g className="cc-sway" style={{ transformOrigin: `${cx}px ${knot}px` }}>
            <path d={`M${cx} ${knot}C${cx + 34} ${knot + 36} ${cx + 66} ${knot + 8} ${cx + 104} ${knot + 14}S${cx + 156} ${knot + 36} ${cx + 204} ${knot + 8}`} fill="none" stroke={line} strokeWidth="1.1" />
            {bows.map(([bx, by, turn, color]) => <path key={bx} d="M0 0L-11 -7L-11 7ZM0 0L11 -7L11 7Z" transform={`translate(${bx} ${by}) rotate(${turn})`} fill={color} />)}
          </g>
        </g>
      );
    },
    over: ({ d, box: { x, y, w, h }, theme }) => {
      const cx = x + w / 2;
      const wing = y + h * 0.34;
      return (
        <>
          <clipPath id="cc-sail"><path d={d} /></clipPath>
          <g clipPath="url(#cc-sail)">
            <path d={`M${cx} ${y - 58}L${x + w + 40} ${y - 12}L${x + w + 40} ${wing}L${cx} ${wing}Z`} fill="#e07a5f" opacity={theme === "light" ? 0.09 : 0.12} />
            <path d={`M${cx} ${y - 58}L${x - 40} ${y - 12}L${x - 40} ${wing}L${cx} ${wing}Z`} fill="#6f9d7e" opacity={theme === "light" ? 0.09 : 0.12} />
            <path d={`M${cx} ${y - 58}L${cx} ${y + h + 40}M${x - 30} ${wing}L${x + w + 30} ${wing}`} stroke={lit(theme, "#a57f59", "#cfa781")} strokeWidth="3" opacity="0.28" />
          </g>
          {([[cx, y - 58], [x - 30, wing], [x + w + 30, wing], [cx, y + h + 40]] as const).map(([px, py]) => <circle key={`${px}-${py}`} cx={px} cy={py} r="3.4" fill={lit(theme, "#58856a", "#85b392")} />)}
        </>
      );
    },
    layout: (b) => (
      <div className="cc-body">
        <Title kicker="Launch a new Story" />
        {b.prompt}{b.where}{b.preview}{b.refusal}{b.actions}
      </div>
    ),
  },
  {
    id: "airplane",
    name: "Paper Airplane",
    symbol: "A letter to the agent, ready to be folded and sent.",
    motion: "The sheet folds into a dart, makes one short flight and unfolds as the terminal cloud.",
    width: 520,
    bleed: { top: 14, bottom: 16, side: 14 },
    segmented: false,
    outline: sheet,
    via: dart,
    flight: (bump) => ({ dx: 70 * bump, dy: -60 * bump, rotate: -7 * bump }),
    surface: (t) => ({ fill: lit(t, "#fffdf9", "#34324c"), stroke: lit(t, "#b9a9ae", "#6f6a97"), strokeWidth: 1.1 }),
    over: ({ d, box: { x, y, w, h }, p, theme }) => {
      const cx = x + w / 2;
      const crease = lit(theme, "#8a7680", "#c9c4e6");
      return (
        <>
          <linearGradient id="cc-fold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="0.499" stopColor="#000" stopOpacity={theme === "light" ? 0.05 : 0.14} />
            <stop offset="0.5" stopColor="#fff" stopOpacity={theme === "light" ? 0.5 : 0.05} />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <path d={d} fill="url(#cc-fold)" />
          <path d={`M${cx} ${y - 8}L${cx} ${y + h + 10}M${cx} ${y - 8}L${x - 8} ${y + h * 0.56}M${cx} ${y - 8}L${x + w + 10} ${y + h * 0.56}`} stroke={crease} strokeWidth="1" strokeDasharray="2 6" opacity={0.3 * (1 - p)} />
          <path d={`M${x + w - 26} ${y - 8}L${x + w - 22} ${y + 24}Q${x + w - 20} ${y + 29} ${x + w + 10} ${y + 28}Z`} fill={lit(theme, "#efe2dc", "#4a4670")} stroke={lit(theme, "#b9a9ae", "#6f6a97")} strokeWidth="1" />
        </>
      );
    },
    layout: (b) => (
      <div className="cc-body">
        <header className="cc-head cc-letter">
          <div><span>To</span> {AGENT}</div>
          <div><span>Re</span> <h2 className="cc-title">/{COMMAND}</h2> new Story</div>
          <div><span>At</span> {TARGET}</div>
        </header>
        {b.prompt}{b.where}{b.preview}{b.refusal}{b.actions}
      </div>
    ),
  },
  {
    id: "lantern",
    name: "Sky Lantern",
    symbol: "An intention lit and released.",
    motion: "The light brightens on Send, the lantern rises a little, and its glow dissolves into the cloud.",
    width: 460,
    bleed: { top: 58, bottom: 66, side: 40 },
    segmented: false,
    outline: lantern,
    via: (b) => rounded(grow(b, 34), 120),
    flight: (bump) => ({ dy: -38 * bump, scale: 1 + 0.03 * bump }),
    surface: (t) => ({ fill: lit(t, "#fff3e2", "#3a3046"), stroke: lit(t, "#cfa57a", "#a57f59"), strokeWidth: 1.4 }),
    behind: ({ box: { x, y, w, h }, theme, p }) => {
      const cx = x + w / 2;
      return (
        <g>
          <radialGradient id="cc-flame">
            <stop offset="0" stopColor="#ffc46b" stopOpacity={theme === "light" ? 0.7 : 0.65} />
            <stop offset="1" stopColor="#ffc46b" stopOpacity="0" />
          </radialGradient>
          <ellipse cx={cx} cy={y + h + 40} rx={96 + 120 * p} ry={30 + 40 * p} fill="url(#cc-flame)" />
          <path d={`M${cx - 14} ${y - 42}Q${cx} ${y - 70} ${cx + 14} ${y - 42}`} fill="none" stroke={lit(theme, "#a57f59", "#cfa781")} strokeWidth="1.6" />
          <path className="cc-flicker" style={{ transformOrigin: `${cx}px ${y + h + 48}px` }} d={`M${cx} ${y + h + 36}Q${cx + 9} ${y + h + 48} ${cx} ${y + h + 52}Q${cx - 9} ${y + h + 48} ${cx} ${y + h + 36}Z`} fill="#ffb457" />
        </g>
      );
    },
    over: ({ d, box: { x, y, w, h }, theme, p }) => {
      const cx = x + w / 2;
      const rib = lit(theme, "#cfa57a", "#a57f59");
      return (
        <>
          <radialGradient id="cc-glow" cx="0.5" cy="0.82" r="0.75">
            <stop offset="0" stopColor="#ffc46b" stopOpacity={(theme === "light" ? 0.34 : 0.3) + Math.min(0.5, p * 2.5)} />
            <stop offset="1" stopColor="#ffc46b" stopOpacity="0" />
          </radialGradient>
          <path d={d} fill="url(#cc-glow)" />
          <path d={`M${cx - 40} ${y - 32}C${x + 40} ${y - 30} ${x - 22} ${y + h * 0.24} ${x - 14} ${y + h * 0.5}S${x + 40} ${y + h + 22} ${cx - 56} ${y + h + 25}M${cx + 40} ${y - 32}C${x + w - 40} ${y - 30} ${x + w + 22} ${y + h * 0.24} ${x + w + 14} ${y + h * 0.5}S${x + w - 40} ${y + h + 22} ${cx + 56} ${y + h + 25}`} fill="none" stroke={rib} strokeWidth="1" opacity="0.55" />
          <rect x={cx - 48} y={y - 43} width="96" height="9" rx="4" fill={lit(theme, "#a57f59", "#cfa781")} />
          <rect x={cx - 64} y={y + h + 24} width="128" height="9" rx="4" fill={lit(theme, "#a57f59", "#cfa781")} />
        </>
      );
    },
    layout: (b) => (
      <div className="cc-body">
        <Title kicker="Light a new Story" />
        {b.prompt}{b.where}{b.preview}{b.refusal}{b.actions}
      </div>
    ),
  },
  {
    id: "weather",
    name: "Weather Panel",
    symbol: "An atmospheric event being prepared before it becomes active.",
    motion: "The layers slide together, the boundaries soften and the gathered panel turns into the cloud.",
    width: 700,
    bleed: { top: 30, bottom: 32, side: 30 },
    segmented: true,
    outline: (b) => rounded(b, 30),
    via: (b) => rounded(grow(b, 18), 96),
    surface: (t) => ({ fill: lit(t, "#f8f6f9", "#2b2f4c"), stroke: lit(t, "#bcc6dc", "#535b8a"), strokeWidth: 1 }),
    behind: ({ d, p, theme }) => {
      const k = Math.max(0, 1 - p * 2.6);
      return (
        <g fill={lit(theme, "#e6edf8", "#3a4068")} stroke={lit(theme, "#bcc6dc", "#535b8a")}>
          <path d={d} transform={`translate(${-26 * k} ${-22 * k})`} opacity="0.6" />
          <path d={d} transform={`translate(${24 * k} ${24 * k})`} opacity="0.8" />
        </g>
      );
    },
    over: ({ d, box: { x, y, w }, theme }) => (
      <>
        <linearGradient id="cc-air" x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor={lit(theme, "#cfdef5", "#44508a")} stopOpacity="0.75" />
          <stop offset="0.45" stopColor={lit(theme, "#ffffff", "#2b2f4c")} stopOpacity="0" />
          <stop offset="1" stopColor={lit(theme, "#f8dccd", "#5a3f5e")} stopOpacity="0.55" />
        </linearGradient>
        <path d={d} fill="url(#cc-air)" />
        <clipPath id="cc-air-clip"><path d={d} /></clipPath>
        <g clipPath="url(#cc-air-clip)" fill="none" stroke={lit(theme, "#8fa3c9", "#8d96d0")} strokeWidth="1" opacity="0.4">
          {[34, 62, 92, 126].map((r) => <path key={r} d={`M${x + w - r * 1.7} ${y - 4}C${x + w - r * 1.5} ${y + r * 0.7} ${x + w - r * 0.6} ${y + r * 0.45} ${x + w + 4} ${y + r}`} />)}
        </g>
      </>
    ),
    layout: (b) => (
      <div className="cc-body">
        <Title kicker="Forecast · a new Story" />
        {b.prompt}
        <div className="cc-columns">
          <div>{b.where}</div>
          <div>{b.preview}{b.refusal}{b.actions}</div>
        </div>
      </div>
    ),
  },
  {
    id: "constellation",
    name: "Constellation",
    symbol: "Intention, place and command joined into one figure.",
    motion: "The stars travel along the converging lines, gather on the cloud's edge and fade as the cloud fills.",
    width: 540,
    bleed: { top: 56, bottom: 50, side: 62 },
    segmented: true,
    outline: constellation,
    surface: (t) => ({ fill: lit(t, "#f6f4fc", "#201f39"), stroke: lit(t, "#6b6f9c", "#8d90c8"), strokeWidth: 1.1, opacity: 0.92 }),
    over: ({ box, shape, p, theme }) => {
      const stars = starPoints(box);
      const rest = constellation(box);
      const ink = lit(theme, "#3d405b", "#f6ead2");
      // each star keeps its place along the outline, so it travels with the lines as they converge
      const at = stars.map((s) => rest.reduce((best, q, i) => (Math.hypot(q.x - s.x, q.y - s.y) < Math.hypot(rest[best]!.x - s.x, rest[best]!.y - s.y) ? i : best), 0)).map((i) => shape[i]!);
      const spurs: readonly [number, number, number][] = [[1, -52, -6], [3, 30, -24], [5, 26, 36], [7, 54, 8], [9, -26, 22], [11, -28, -34]];
      return (
        <g opacity={1 - Math.max(0, p - 0.65) / 0.35}>
          {spurs.map(([i, dx, dy]) => (
            <g key={i} opacity={Math.max(0, 1 - p * 3)}>
              <path d={`M${at[i]!.x} ${at[i]!.y}l${dx} ${dy}`} stroke={ink} strokeWidth="0.9" opacity="0.55" />
              <circle cx={at[i]!.x + dx} cy={at[i]!.y + dy} r="2.6" fill={ink} />
            </g>
          ))}
          <g fill={ink}>
            {at.map((q, i) => (
              <g key={i}>
                <circle cx={q.x} cy={q.y} r={i % 3 === 0 ? 13 : 9} opacity={theme === "dark" ? 0.18 : 0.11} />
                {i % 3 === 0 ? <Star x={q.x} y={q.y} r={6.5} /> : <circle cx={q.x} cy={q.y} r="3.8" />}
              </g>
            ))}
          </g>
        </g>
      );
    },
    layout: (b) => (
      <div className="cc-body">
        <Title kicker="Chart a new Story" />
        <div className="cc-chain">
          <div className="cc-node">{b.prompt}</div>
          <div className="cc-node">{b.where}</div>
          <div className="cc-node">{b.preview}</div>
        </div>
        {b.refusal}{b.actions}
      </div>
    ),
  },
  {
    id: "mission",
    name: "Mission Control",
    symbol: "A light instrument, floating, made to prepare one operation.",
    motion: "The lamps turn to go, the controls recede into the body, and the emptied instrument softens into the cloud.",
    width: 720,
    bleed: { top: 46, bottom: 44, side: 16 },
    segmented: true,
    outline: instrument,
    via: (b) => rounded(grow(b, 8), 72),
    flight: (bump) => ({ scale: 1 - 0.025 * bump }),
    surface: (t) => ({ fill: lit(t, "#f7f1ec", "#2b2b43"), stroke: lit(t, "#bda79c", "#625c92"), strokeWidth: 1.3 }),
    behind: ({ box: { x, y, w, h }, theme }) => {
      const metal = lit(theme, "#8a7680", "#8f93c4");
      return (
        <g>
          <path d={`M${x + w - 74} ${y - 6}L${x + w - 56} ${y - 38}`} stroke={metal} strokeWidth="1.6" />
          <circle cx={x + w - 56} cy={y - 40} r="3.5" fill={lit(theme, "#e07a5f", "#ffb08f")} />
          {[x + w * 0.2, x + w * 0.8].map((px) => (
            <g key={px}>
              <rect x={px - 30} y={y + h + 9} width="60" height="8" rx="4" fill={metal} opacity="0.75" />
              <ellipse className="cc-hover" cx={px} cy={y + h + 28} rx="34" ry="6" fill={lit(theme, "#a9c3e8", "#8fa8ff")} opacity="0.45" />
            </g>
          ))}
        </g>
      );
    },
    over: ({ d, box: { x, y, w, h }, theme }) => (
      <>
        <linearGradient id="cc-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={theme === "light" ? 0.9 : 0.09} />
          <stop offset="0.12" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.9" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity={theme === "light" ? 0.07 : 0.2} />
        </linearGradient>
        <path d={d} fill="url(#cc-deck)" />
        {([[x + 2, y + 6], [x + w - 2, y + 6], [x + 2, y + h - 2], [x + w - 2, y + h - 2]] as const).map(([px, py]) => <circle key={`${px}-${py}`} cx={px} cy={py} r="2.4" fill={lit(theme, "#c9b5aa", "#6a659c")} />)}
      </>
    ),
    layout: (b, s) => (
      <div className="cc-body">
        <Title kicker="Operation · new Story">
          <ul className="cc-lamps">
            <li data-lamp={s.busy ? "go" : s.previewed ? "ok" : "wait"}>Command</li>
            <li data-lamp={s.busy ? "go" : s.canSend ? "ok" : "wait"}>{s.canSend || s.busy ? "Ready" : "Not ready"}</li>
          </ul>
        </Title>
        <div className="cc-columns">
          <div className="cc-bay">{b.prompt}{b.preview}</div>
          <div className="cc-bay">{b.where}</div>
        </div>
        <div className="cc-console">{b.refusal}{b.actions}</div>
      </div>
    ),
  },
];
