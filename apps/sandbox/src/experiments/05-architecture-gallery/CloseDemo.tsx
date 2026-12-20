// How a terminal goes when the user closes it: four melting and dissolving animations beside the one the page has now (the puff of circles, `PuffDrawing`). The terminal is a mock of the
// Porthole's silhouette (the real `slimOutline`) with a header, a screen and rows. "Close" plays all five together from the same moment so they can be compared; the slider scrubs them.
// All four animate the terminal itself, so the page would keep the cloud on screen for the length of the animation instead of removing it at once. Mock only: nothing is closed.
// (Option 4, "Ink in water", is the Product Owner's choice of 2026-12-18 and is also in the two-cities case, applied to the live terminal; the others are kept here for comparison.)

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { PuffDrawing } from "@rdd-toolkit/presentation/windows";
import { outlinePath, slimOutline, useAnimator, type Box, type Theme } from "../../world.js";
import { sans } from "./paper.js";

const VIEW = { w: 360, h: 250 };
const BOX: Box = { x: 50, y: 40, w: 260, h: 170 };
const CENTER = { x: BOX.x + BOX.w / 2, y: BOX.y + BOX.h / 2 };
/** The whole comparison runs this long at normal speed; each option uses what it needs of it. */
const TOTAL_MS = 1100;

const ease = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const part = (p: number, from: number, to: number): number => ease((p - from) / (to - from));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const tones = (theme: Theme) =>
  theme === "light"
    ? { top: "#fffdfb", bottom: "#f7e2d6", line: "#93786f", screen: "#fffefd", ink: "#2f3150", muted: "#6f6370", close: "#f4bcae", closeEdge: "#d98d7b", dot: "#6aa56f", back: "#dde3b9" }
    : { top: "#3a3659", bottom: "#27243d", line: "#7b75ad", screen: "#1f1c34", ink: "#ece4f0", muted: "#a9a2bd", close: "#874552", closeEdge: "#4e222c", dot: "#7fc185", back: "#2a2d44" };

/** The terminal: the cloud's real silhouette, a header (state, close key) and a screen with rows. `rows` is how much of the text still shows. */
function Terminal({ theme, rows = 1 }: { theme: Theme; rows?: number }): ReactNode {
  const t = tones(theme);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const outline = outlinePath(slimOutline(BOX));
  const lines = [0.8, 0.55, 0.9, 0.4, 0.7, 0.3];
  return (
    <g>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.top} /><stop offset="1" stopColor={t.bottom} /></linearGradient>
      </defs>
      <path d={outline} fill={`url(#g${id})`} stroke={t.line} strokeOpacity="0.45" />
      <circle cx={BOX.x + 52} cy={BOX.y + 46} r="5" fill={t.dot} />
      <text x={BOX.x + 62} y={BOX.y + 46} dominantBaseline="central" fontFamily={sans} fontWeight="700" fontSize="11" fill={t.ink}>Running</text>
      <circle cx={BOX.x + BOX.w - 50} cy={BOX.y + 46} r="11" fill={t.close} stroke={t.closeEdge} />
      <path d={`M${String(BOX.x + BOX.w - 54)} ${String(BOX.y + 42)}l8 8m0 -8l-8 8`} stroke={t.ink} strokeWidth="2" strokeLinecap="round" />
      <rect x={BOX.x + 40} y={BOX.y + 66} width={BOX.w - 80} height={BOX.h - 100} rx="14" fill={t.screen} stroke={t.line} strokeOpacity="0.3" />
      <g opacity={rows} stroke={t.muted} strokeLinecap="round" strokeWidth="3">
        {lines.map((w, i) => <path key={i} d={`M${String(BOX.x + 56)} ${String(BOX.y + 84 + i * 12)}h${String((BOX.w - 112) * w)}`} opacity={i === 0 ? 1 : 0.7} />)}
      </g>
    </g>
  );
}

/** A falling drop and a puddle, in the cloud's own colours. */
const Drop = ({ x, y, r, opacity, t }: { x: number; y: number; r: number; opacity: number; t: ReturnType<typeof tones> }): ReactNode =>
  opacity <= 0.01 ? null : <g opacity={opacity}><path d={`M${String(x)} ${String(y - r * 2.1)}C${String(x + r * 0.2)} ${String(y - r * 1.2)} ${String(x + r)} ${String(y - r * 0.6)} ${String(x + r)} ${String(y)}A${String(r)} ${String(r)} 0 0 1 ${String(x - r)} ${String(y)}C${String(x - r)} ${String(y - r * 0.6)} ${String(x - r * 0.2)} ${String(y - r * 1.2)} ${String(x)} ${String(y - r * 2.1)}Z`} fill={t.bottom} stroke={t.line} strokeWidth="1.4" /></g>;
const Puddle = ({ rx, opacity, t }: { rx: number; opacity: number; t: ReturnType<typeof tones> }): ReactNode =>
  rx <= 0.5 || opacity <= 0.01 ? null : <ellipse cx={CENTER.x} cy={BOX.y + BOX.h - 2} rx={rx} ry={Math.max(1.5, rx * 0.1)} fill={t.bottom} stroke={t.line} strokeWidth="1.4" opacity={opacity} />;

/** 1. Melting down: the writing goes, the cloud sags under its own weight, spreads at the foot, and drips run off the lower edge into a puddle that dries up. */
function MeltDown({ p, theme }: { p: number; theme: Theme }): ReactNode {
  const t = tones(theme);
  const s = ease(p / 0.85);
  const bottom = BOX.y + BOX.h;
  const sag = `translate(${String(CENTER.x)} ${String(bottom)}) scale(${String(1 + 0.32 * s)} ${String(1 - 0.93 * s)}) translate(${String(-CENTER.x)} ${String(-bottom)})`;
  const drips = [0.2, 0.34, 0.5, 0.66, 0.8].map((at, i) => {
    const k = Math.max(0, Math.min(1, (p - 0.18 - i * 0.07) / 0.4));
    return { x: BOX.x + BOX.w * at + (i % 2) * 6, y: bottom - 6 + 44 * k * k, r: 5 + (i % 3), opacity: k <= 0 ? 0 : 1 - ease((k - 0.7) / 0.3) };
  });
  return (
    <g>
      {p < 0.97 ? <g transform={sag} opacity={1 - part(p, 0.6, 0.97)}><Terminal theme={theme} rows={1 - part(p, 0, 0.3)} /></g> : null}
      <Puddle rx={lerp(0, BOX.w * 0.42, ease(p / 0.7))} opacity={1 - part(p, 0.72, 1)} t={t} />
      {drips.map((d, i) => <Drop key={i} {...d} t={t} />)}
    </g>
  );
}

/** A repeatable pseudo-random number for the cell `i`. */
const rnd = (i: number): number => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** 2. Dissolving into grains: the cloud breaks up cell by cell in no order, and each cell leaves a few grains that drift off and thin out. */
function Grains({ p, theme }: { p: number; theme: Theme }): ReactNode {
  const t = tones(theme);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const cols = 22;
  const rows = 15;
  const cw = (BOX.w + 20) / cols;
  const ch = (BOX.h + 20) / rows;
  const cells = Array.from({ length: cols * rows }, (_, n) => {
    const c = n % cols;
    const r = Math.floor(n / cols);
    return { n, x: BOX.x - 10 + c * cw, y: BOX.y - 10 + r * ch, at: 0.06 + 0.7 * (0.75 * rnd(n) + 0.25 * (c / cols)) };
  });
  return (
    <g>
      <defs>
        <mask id={`d${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW.w} height={VIEW.h}>
          <rect x="0" y="0" width={VIEW.w} height={VIEW.h} fill="#fff" />
          {cells.filter((cell) => p > cell.at).map((cell) => <rect key={cell.n} x={cell.x - 0.4} y={cell.y - 0.4} width={cw + 0.8} height={ch + 0.8} fill="#000" />)}
        </mask>
      </defs>
      {p < 0.98 ? <g mask={`url(#d${id})`} opacity={1 - part(p, 0.9, 1)}><Terminal theme={theme} rows={1 - part(p, 0, 0.35)} /></g> : null}
      {cells.filter((cell) => cell.n % 2 === 0 && p > cell.at).map((cell) => {
        const k = Math.min(1, (p - cell.at) / 0.3);
        return <circle key={cell.n} cx={cell.x + cw / 2 + 14 * k * (rnd(cell.n + 9) - 0.3)} cy={cell.y + ch / 2 + 22 * k + 6 * k * k} r={lerp(2.6, 0.6, k)} fill={t.top} stroke={t.line} strokeWidth="0.8" opacity={1 - k} />;
      })}
    </g>
  );
}

/** 3. Melting from the top, as wax or ice does: a wavy edge works down through the cloud, the part above it is gone, drips run from the edge, and a puddle gathers below. */
function WaxMelt({ p, theme }: { p: number; theme: Theme }): ReactNode {
  const t = tones(theme);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bottom = BOX.y + BOX.h;
  const edge = lerp(BOX.y - 14, bottom + 6, ease(p / 0.9));
  const wave = (x: number): number => edge + 7 * Math.sin(x / 13 + p * 7) + 4 * Math.sin(x / 5.3 + 1.7);
  const line = Array.from({ length: Math.ceil(VIEW.w / 4) + 1 }, (_, i) => `L${String(i * 4)} ${wave(i * 4).toFixed(1)}`).join("");
  const drips = [0.18, 0.3, 0.45, 0.58, 0.72, 0.85].map((at, i) => {
    const x = BOX.x + BOX.w * at;
    const k = Math.max(0, Math.min(1, (p - 0.1 - i * 0.07) / 0.35));
    const from = Math.min(bottom - 4, wave(x));
    return { x, y: from + (bottom - from) * k * k, r: 4.5 + (i % 3) * 0.8, opacity: k <= 0 || from >= bottom - 6 ? 0 : 1 - ease((k - 0.8) / 0.2) };
  });
  return (
    <g>
      <defs>
        <mask id={`w${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW.w} height={VIEW.h}>
          <rect x="0" y="0" width={VIEW.w} height={VIEW.h} fill="#000" />
          <path d={`M0 ${String(VIEW.h)}${line}L${String(VIEW.w)} ${String(VIEW.h)}Z`} fill="#fff" />
        </mask>
      </defs>
      {p < 0.95 ? <g mask={`url(#w${id})`}><Terminal theme={theme} /></g> : null}
      <Puddle rx={lerp(0, BOX.w * 0.4, ease((p - 0.2) / 0.6))} opacity={1 - part(p, 0.82, 1)} t={t} />
      {drips.map((d, i) => <Drop key={i} {...d} t={t} />)}
    </g>
  );
}

/** 4. Ink in water: the cloud blurs and loosens, and its colours bloom outward in soft patches that thin out until the water is clear. */
function Bloom({ p, theme }: { p: number; theme: Theme }): ReactNode {
  const t = tones(theme);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const loose = part(p, 0, 0.7);
  const blobs = [[-70, -22, 62], [64, -30, 58], [-38, 36, 66], [48, 34, 60], [0, -4, 74], [-90, 14, 46], [92, 8, 48]].map(([dx, dy, r], i) => {
    const k = Math.max(0, Math.min(1, (p - 0.05 - i * 0.015) / 0.9));
    return { cx: CENTER.x + dx! * (0.3 + 0.9 * ease(k)), cy: CENTER.y + dy! * (0.3 + 0.9 * ease(k)) - 14 * k, r: r! * (0.55 + 0.6 * ease(k)), opacity: 0.8 * (1 - k) * Math.min(1, k * 6) };
  });
  return (
    <g>
      <defs>
        <filter id={`i${id}`} x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation={lerp(0, 14, loose)} /></filter>
        <filter id={`o${id}`} x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      {p < 0.9 ? <g filter={loose > 0.02 ? `url(#i${id})` : undefined} opacity={1 - part(p, 0.15, 0.85)}><Terminal theme={theme} rows={1 - part(p, 0, 0.25)} /></g> : null}
      <g filter={`url(#o${id})`}>
        {blobs.map((blob, i) => <circle key={i} cx={blob.cx} cy={blob.cy} r={blob.r} fill={i % 2 === 0 ? t.line : t.bottom} opacity={blob.opacity * (i % 2 === 0 ? 0.55 : 1)} />)}
      </g>
    </g>
  );
}

/** The page's current puff, for comparison (the real `PuffDrawing`). */
function Current({ p, theme }: { p: number; theme: Theme }): ReactNode {
  return (
    <g>
      {p <= 0 ? <Terminal theme={theme} /> : null}
      {p > 0 && p < 1 ? <g className="cloud-puff" data-porthole="" data-scheme={theme}><PuffDrawing box={BOX} p={p} /></g> : null}
    </g>
  );
}

const OPTIONS: readonly { key: string; name: string; ms: number; note: string; draw: (p: number, theme: Theme) => ReactNode }[] = [
  { key: "Now", name: "Current puff", ms: 420, note: "the page's own: the cloud is gone at once and its colours burst outward as circles", draw: (p, theme) => <Current p={p} theme={theme} /> },
  { key: "1", name: "Melt down", ms: 1100, note: "the writing goes, the cloud sags and spreads at its foot, drips run off into a puddle that dries up", draw: (p, theme) => <MeltDown p={p} theme={theme} /> },
  { key: "2", name: "Dissolve to grains", ms: 1000, note: "the cloud breaks up cell by cell in no order, each leaving grains that drift down and thin out", draw: (p, theme) => <Grains p={p} theme={theme} /> },
  { key: "3", name: "Melt from the top", ms: 1100, note: "a wavy edge works down through the cloud like wax or ice, drips run from it, a puddle gathers", draw: (p, theme) => <WaxMelt p={p} theme={theme} /> },
  { key: "4", name: "Ink in water", ms: 1100, note: "the cloud blurs and loosens, its colours bloom outward in soft patches until the water is clear (the Product Owner's choice; also in the two-cities case)", draw: (p, theme) => <Bloom p={p} theme={theme} /> },
];

export function CloseDemo({ theme }: { theme: Theme }): ReactNode {
  const animator = useAnimator();
  const [t, setT] = useState(0);
  const [slow, setSlow] = useState(false);
  const play = () => {
    setT(0);
    animator.tween("close-demo", TOTAL_MS * (slow ? 4 : 1), (raw) => setT(raw * TOTAL_MS));
  };
  const hold = (value: number) => {
    animator.cancel("close-demo");
    setT(value);
  };
  const t0 = tones(theme);
  const button: CSSProperties = { font: "600 12.5px system-ui, sans-serif", padding: "6px 14px", borderRadius: 999, border: "1.5px solid #a57f59", background: "#fdf7ec", color: "#3d405b", cursor: "pointer" };
  return (
    <section aria-label="Closing a terminal: four melting and dissolving animations" style={{ padding: "0 16px 16px" }}>
      <h2 style={{ font: "700 16px system-ui, sans-serif", margin: "8px 8px 4px" }}>Closing a terminal: four melting and dissolving animations beside the current one</h2>
      <p style={{ margin: "0 8px 10px", maxWidth: 760 }}>
        &quot;Close&quot; plays all five from the same moment; the slider scrubs them; each lasts what its caption says. The terminal is a mock of the Porthole&apos;s real silhouette. Switch the theme above.
        Under the reduced-motion preference every one would be over at once.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", margin: "0 8px 10px" }}>
        <button type="button" style={button} onClick={play}>▶ Close</button>
        <button type="button" style={button} onClick={() => hold(0)}>Reopen</button>
        <button type="button" style={button} aria-pressed={slow} onClick={() => setSlow(!slow)}>Slow (4×): {slow ? "on" : "off"}</button>
        <label style={{ display: "flex", gap: 6, alignItems: "center", flex: "1 1 260px" }}>
          Moment <input type="range" min={0} max={TOTAL_MS} step={5} value={t} onChange={(e) => hold(Number(e.target.value))} style={{ flex: 1 }} /> <span style={{ width: 60, textAlign: "right" }}>{Math.round(t)} ms</span>
        </label>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {OPTIONS.map((option) => {
          const p = Math.max(0, Math.min(1, t / option.ms));
          return (
            <figure key={option.key} style={{ margin: 0, flex: "1 1 330px", maxWidth: VIEW.w + 10 }}>
              <svg viewBox={`0 0 ${String(VIEW.w)} ${String(VIEW.h)}`} width="100%" data-close-option={option.key} data-p={p.toFixed(2)} style={{ display: "block", borderRadius: 14, background: t0.back, cursor: "pointer" }} onClick={play}>
                {p === 0 && option.key !== "Now" ? <Terminal theme={theme} /> : option.draw(p, theme)}
                <text x="14" y="26" fontFamily={sans} fontWeight="800" fontSize="18" fill={t0.ink}>{option.key}</text>
              </svg>
              <figcaption style={{ margin: "6px 4px 0" }}><b>{option.key === "Now" ? "" : `${option.key}. `}{option.name}</b> ({option.ms} ms) — {option.note}.</figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
