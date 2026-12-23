import type { ReactNode } from "react";
import { measureText, onSurface, type SceneContext, type kitOf } from "./foundation.js";
import type { Banner, BannerIcon } from "./mock.js";

// What a banner is drawn with, its icons and its print; and the three kinds that were NOT chosen on 2026-12-23 (the fourth, the flag, is in `flag.tsx`):
//   A  hanging cloth    narrow, on a thin crossbar, with a shaped lower end and a slight fold; windows stay visible on both sides
//   B  vertical sign    slim, on brackets at the side of the central tower, above the lowest tower; glows softly at night
//   D  built-in panel   framed, flush with the wall, in the building's own materials
// Every colour already lives in the city: slate blue, sand, cream and the trees' muted green. The print runs outward, like the name label.

export type BannerKind = "A" | "B" | "D";
export const KINDS: readonly { id: BannerKind; name: string }[] = [{ id: "A", name: "Hanging cloth" }, { id: "B", name: "Vertical sign" }, { id: "D", name: "Built-in panel" }];

type Kit = ReturnType<typeof kitOf>;
interface Tone { front: string; top: string; side: string }
/** What a banner is drawn with: the kit, the tower it belongs to and the colours of this hour. */
export interface Place {
  k: Kit;
  ctx: SceneContext;
  storey: number;
  /** Half the central tower's width. */
  middle: number;
  depth: number;
  /** 0..1: how much of the night's soft light there is. */
  ambient: number;
  lit: boolean;
  colours: { slate: Tone; green: Tone; sand: Tone; cream: string; rail: string; shade: string; warm: string; halo: string };
}

const FONT = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const WEIGHT = 700;

/**
 * The icons, one family: a ring in one line weight, and what stands in it with air around. The dot (waits for you), the half (in progress), the empty ring (not started) and the tick are the signs of
 * a Story's own board.
 */
export function icon(kind: BannerIcon, s: number, ink: string): ReactNode {
  const w = s * 0.115;
  const r = s / 2 - w / 2;
  const line = { fill: "none", stroke: ink, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const inside = (): ReactNode => {
    switch (kind) {
      case "waiting": return <circle r={s * 0.135} fill={ink} />;
      case "in-progress": return <path d={`M0 ${-s * 0.25}A${s * 0.25} ${s * 0.25} 0 0 1 0 ${s * 0.25}Z`} fill={ink} />;
      case "paused": return <path d={`M${-s * 0.11} ${-s * 0.15}V${s * 0.15}M${s * 0.11} ${-s * 0.15}V${s * 0.15}`} {...line} />;
      case "finished": return <path d={`M${-s * 0.2} ${s * 0.02}L${-s * 0.05} ${s * 0.16}L${s * 0.21} ${-s * 0.14}`} {...line} />;
      default: return null;
    }
  };
  return <g data-icon={kind}><circle r={r} {...line} />{inside()}</g>;
}

const measure = ({ icon: kind, text }: Banner, s: number): { sign: number; gap: number; wide: number } => ({ sign: kind === undefined ? 0 : s * 1.12, gap: kind === undefined || text === undefined ? 0 : s * 0.4, wide: text === undefined ? 0 : measureText(text, s, WEIGHT, FONT) });
/** How long the print is at a size. */
export const printLength = (banner: Banner, s: number): number => { const { sign, gap, wide } = measure(banner, s); return sign + gap + wide; };

/** The icon and the count about (x, y), at most `room` long, on a surface of colour `plate`. */
export function print(banner: Banner, x: number, y: number, room: number, size: number, ink: string, plate: string): ReactNode {
  const { icon: kind, text } = banner;
  const s = size * Math.min(1, room / printLength(banner, size));
  const { sign, gap, wide } = measure(banner, s);
  const from = x - (sign + gap + wide) / 2;
  return (
    <g data-part="print" pointerEvents="none">
      {kind === undefined ? null : <g transform={`translate(${from + sign / 2} ${y})`}>{icon(kind, sign, ink)}</g>}
      {text === undefined ? null : <text x={from + sign + gap} y={y - s * 0.02} dominantBaseline="central" fontFamily={FONT} fontWeight={WEIGHT} fontSize={s} letterSpacing={s * 0.02} fill={ink} style={onSurface(plate, ink)}>{text}</text>}
    </g>
  );
}

// ---- A. HANGING CLOTH ------------------------------------------------------------------------------------------------------------------------------------------------------------------------

function cloth(p: Place, banner: Banner): ReactNode {
  const { k, storey, middle, colours: c } = p;
  const h = middle * 0.54;
  const top = 5.72 * storey;
  const length = Math.min(2.1 * storey, 82);
  const end = top - length;
  // two soft tails, the sides drawn in a little under the bar, as cloth falls
  const tail = 6;
  const side = (s: 1 | -1, x: number): string => `Q${top - length * 0.35} ${s * (h - 1.1)} ${x} ${s * h}`;
  const outline = `M${top} ${-h}${side(-1, end)}Q${end + tail * 0.75} ${-h * 0.45} ${end + tail} 0Q${end + tail * 0.75} ${h * 0.45} ${end} ${h}Q${top - length * 0.35} ${h - 1.1} ${top} ${h}Z`;
  const hem = `M${end + 3.6} ${-h + 0.2}Q${end + tail * 0.75 + 3.2} ${-h * 0.45} ${end + tail + 3.2} 0Q${end + tail * 0.75 + 3.2} ${h * 0.45} ${end + 3.6} ${h - 0.2}`;
  // folds: they start at the bar and run out
  const fold = (y: number, w: number, reach: number): string => `M${top} ${y - w}Q${top - length * reach * 0.5} ${y - w * 0.5} ${top - length * reach} ${y}Q${top - length * reach * 0.5} ${y + w * 0.5} ${top} ${y + w}Z`;
  const bar = { x: top + 0.2, half: h + 3, z: -3 };
  return (
    <g data-kind="A">
      {/* its soft shadow on the wall */}
      <path d={outline} fill={c.shade} opacity="0.13" transform="translate(-1.2 1)" />
      {k.deep(bar.z, <>
        <path d={outline} fill={c.green.front} />
        <path d={fold(-h * 0.55, 1.3, 0.42)} fill={c.green.side} opacity="0.6" />
        <path d={fold(-h * 0.12, 1, 0.24)} fill={c.green.side} opacity="0.45" />
        <path d={fold(h * 0.42, 1.4, 0.36)} fill={c.green.side} opacity="0.6" />
        <path d={`M${top} ${h - 2}Q${top - length * 0.35} ${h - 3.2} ${end + 1.2} ${h - 2}L${end} ${h}Q${top - length * 0.35} ${h - 1.1} ${top} ${h}Z`} fill={c.green.side} opacity="0.55" />
        <path d={hem} fill="none" stroke={c.sand.front} strokeWidth="0.9" />
        {print(banner, (top + end + tail + 3) / 2 - 1, 0, length - tail - 13, h * 1.6, c.cream, c.green.front)}
      </>)}
      {k.rod([bar.x, -bar.half, bar.z], [bar.x, bar.half, bar.z], 2.2, c.rail)}
      {k.deep(bar.z, [-bar.half, bar.half].map((y) => <circle key={y} cx={bar.x} cy={y} r="1.8" fill={c.rail} />))}
    </g>
  );
}

// ---- B. VERTICAL SIGN ------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** Drawn beside the central tower, before or after it as the view asks. */
function sign(p: Place, banner: Banner): ReactNode {
  const { k, storey, middle, ambient, lit, colours: c } = p;
  const long = Math.min(2.4 * storey, 84);
  const x0 = 4.05 * storey - long / 2;
  const x1 = x0 + long;
  const y0 = middle + 5.5;
  const y1 = y0 + 16;
  const mid = (y0 + y1) / 2;
  const z = 3;
  const glow = lit ? 1 : ambient;
  // rounded shoulders and a small crown, as such signs have
  const board = (i: number): string => {
    const [a, b, l, r, q] = [x0 + i, x1 - i, y0 + i, y1 - i, Math.max(1, 4 - i * 0.6)];
    return `M${a + q} ${l}H${b - q}Q${b} ${l} ${b} ${l + q}V${r - q}Q${b} ${r} ${b - q} ${r}H${a + q}Q${a} ${r} ${a} ${r - q}V${l + q}Q${a} ${l} ${a + q} ${l}Z`;
  };
  const ink = glow > 0.05 ? c.warm : c.cream;
  const arm = (x: number): ReactNode => <g key={x}>{k.box({ x0: x - 2.4, x1: x + 2.4, y0: middle, y1: middle + 1.2, z0: z, z1: z + 5, tone: { front: c.rail, top: c.rail, side: c.rail } })}{k.rod([x, middle, z + 2], [x, y0 + 1, z + 2], 2.2, c.rail)}</g>;
  return (
    <g data-kind="B">
      {[x0 + (x1 - x0) * 0.2, x0 + (x1 - x0) * 0.8].map(arm)}
      {k.deep(z, <>
        <path d={board(-7)} fill={c.halo} opacity={glow * 0.1} />
        <path d={board(-3.5)} fill={c.halo} opacity={glow * 0.16} />
      </>)}
      {/* its thickness, then its face */}
      {[5, 4, 3, 2, 1].map((d) => <g key={d}>{k.deep(z + d, <path d={board(0)} fill={c.slate.side} />)}</g>)}
      {k.deep(z, <>
        <path d={board(0)} fill={c.slate.front} />
        <path d={board(1.5)} fill="none" stroke={glow > 0.05 ? c.warm : c.sand.front} strokeWidth="0.9" opacity={glow > 0.05 ? 0.85 : 1} />
        {print(banner, (x0 + x1) / 2, mid, x1 - x0 - 14, 10.2, ink, c.slate.front)}
      </>)}
    </g>
  );
}

// ---- D. BUILT-IN PANEL -----------------------------------------------------------------------------------------------------------------------------------------------------------------------

function panel(p: Place, banner: Banner): ReactNode {
  const { k, storey, middle, ambient, lit, colours: c } = p;
  const [x0, x1, h] = [4 * storey + 4.4, 6 * storey - 6.2, middle - 2.9];
  const f = 1.7;
  const deep = 2;
  const rect = (a: number, b: number, l: number, r: number, fill: string, opacity = 1): ReactNode => <rect x={a} y={l} width={Math.max(0, b - a)} height={Math.max(0, r - l)} fill={fill} opacity={opacity} />;
  // it lies a little behind the wall: the reveal shows where the view looks into it
  const [dx, dy] = [k.dx * deep, k.dy * deep];
  const inner = { a: x0 + f, b: x1 - f, l: -h + f, r: h - f };
  const face = { a: inner.a + Math.max(0, dx), b: inner.b, l: inner.l + Math.max(0, dy), r: inner.r + Math.min(0, dy) };
  const glow = lit ? 1 : ambient;
  return (
    <g data-kind="D">
      {rect(x0, x1, -h, h, c.sand.front)}
      {rect(inner.a, inner.b, inner.l, inner.r, c.sand.side)}
      {rect(face.a, face.b, face.l, face.r, c.slate.front)}
      {print(banner, (face.a + face.b) / 2, (face.l + face.r) / 2, face.b - face.a - 11, 10.4, glow > 0.05 ? c.warm : c.cream, c.slate.front)}
    </g>
  );
}

const DRAW: Readonly<Record<BannerKind, (p: Place, banner: Banner) => ReactNode>> = { A: cloth, B: sign, D: panel };
export const drawBanner = (kind: BannerKind, p: Place, banner: Banner): ReactNode => DRAW[kind](p, banner);
