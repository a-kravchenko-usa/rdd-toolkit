import type { ReactNode } from "react";
import type { Placed, SceneContext } from "./foundation.js";
import { INK, MEANING, countText, mark, onSurface, plate, sans, signs, staleSign, toolsOf } from "./parts.js";
import type { Look, PartStatus } from "./mock.js";

export type VariantId = "A" | "B" | "C";
export interface Variant {
  readonly id: VariantId;
  readonly name: string;
  readonly idea: string;
  readonly draw: (b: Placed, ctx: SceneContext, look: Look) => ReactNode;
  /** Half its width at rest: its name lies beside it, as a Story's does. */
  readonly half: number;
}

/** The parts drawn one by one, and how many more there are. */
function shown(parts: readonly PartStatus[] | undefined, most: number): { cells: readonly PartStatus[]; more: number } {
  if (parts === undefined) return { cells: ["unknown", "unknown", "unknown", "unknown"], more: 0 };
  return parts.length <= most ? { cells: parts, more: 0 } : { cells: parts.slice(0, most - 1), more: parts.length - most + 1 };
}

// ---- A. ONE HOUSE, ONE WINDOW FOR EACH PART ------------------------------------------------------------------------------------------------------------------------------------------------

const A_HALF = 33;

function apartmentHouse(b: Placed, ctx: SceneContext, look: Look): ReactNode {
  const t = toolsOf(b, ctx);
  const { k, tone, dim } = t;
  const { cells, more } = shown(look.parts, 15);
  const slots = cells.length + (more > 0 ? 1 : 0);
  const columns = slots <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(slots / columns));
  const base = 32;
  // the count lies along the house, so its band is as deep as the count is long
  const band = countText(look).length * 8.4 + 17;
  const row = Math.min(columns === 2 ? 36 : 26, Math.max(23, (t.nominal - base - band - 30) / rows));
  const H = base + rows * row + band;
  const D = 30;
  const wall = tone("#8fc1b5", "#b4ddd2", "#669a8e");
  const trim = tone("#fff3dc", "#fffaf0", "#d9c7a4");
  const s = columns === 2 ? 23 : 16.5;
  const across = (2 * A_HALF) / columns;
  return (
    <g transform={k.tf} data-superstory="A">
      {k.box({ x0: 0, x1: 4, y0: -A_HALF - 5, y1: A_HALF + 5, z0: -5, z1: D + 4, tone: tone("#cfc6bd", "#e3dbd2", "#a89e95") })}
      {k.box({ x0: 4, x1: H, y0: -A_HALF, y1: A_HALF, z1: D, tone: wall })}
      {/* the shared ground floor with one door for all; the count stands under the roof, above the trees that grow in front */}
      {k.box({ x0: base - 6, x1: base - 3, y0: -A_HALF - 2, y1: A_HALF + 2, z0: -3, z1: 0, tone: trim })}
      <path d="M4 -9H15A9 9 0 0 1 15 9H4Z" fill={t.lit ? t.P.lit.door : dim("#476f66")} />
      {plate(t, H - band / 2, 0, countText(look), 14)}
      {look.outOfDate ? staleSign(t, H - band / 2, A_HALF - 8) : null}
      {cells.map((status, i) => <g key={i} transform={`translate(${base + (Math.floor(i / columns) + 0.5) * row} ${-A_HALF + ((i % columns) + 0.5) * across})`}>{mark(t, status, s)}</g>)}
      {more === 0 ? null : plate(t, base + (Math.floor((slots - 1) / columns) + 0.5) * row, -A_HALF + (((slots - 1) % columns) + 0.5) * across, `+${more}`, 10, { pad: 4 })}
      {/* the roof over all of them */}
      {k.prism([[H, -A_HALF - 5], [H + 13, -A_HALF + 4], [H + 13, A_HALF - 4], [H, A_HALF + 5]], { z0: -4, z1: D + 4, tone: tone("#d98a6a", "#f0aa8a", "#b3654a") })}
      {signs(t, look, H + 13, [-21, 0, 21], D * 0.4)}
      {k.hit(0, H + 45, -A_HALF - 6, A_HALF + 6, D)}
    </g>
  );
}

// ---- B. A HILLSIDE QUARTER, ONE HOUSE FOR EACH PART ------------------------------------------------------------------------------------------------------------------------------------------

const B_HALF = 36;
const WALLS = [["#ffe2b8", "#fff1d8", "#e0ba86"], ["#ffc9b0", "#ffdfcf", "#dd9c80"], ["#cfe3f2", "#e6f2fa", "#9fbfd6"], ["#e3d3ee", "#f1e7f7", "#b9a3cc"]] as const;

function hillside(b: Placed, ctx: SceneContext, look: Look): ReactNode {
  const t = toolsOf(b, ctx);
  const { k, tone, dim, night } = t;
  const { cells, more } = shown(look.parts, 15);
  const slots = cells.length + (more > 0 ? 1 : 0);
  const columns = slots <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(slots / columns));
  const big = columns === 2;
  const wide = big ? 27 : 19;
  const tall = big ? 24 : 17;
  const roof = big ? 13 : 9;
  const step = tall + roof + 5;
  const gate = 30;
  const back = 9;
  const stone = tone("#c9bfae", "#ded6c8", "#a1957f");
  const grass = tone("#8fbf7f", "#a9d597", "#6b9a5d");
  const teal = tone("#4f9aa0", "#74bcc1", "#357379");
  const at = (i: number) => ({ row: Math.floor(i / columns), y: -B_HALF + ((i % columns) + 0.5) * ((2 * B_HALF) / columns) });

  const house = (status: PartStatus, i: number): ReactNode => {
    const { row, y } = at(i);
    const x = gate + row * step;
    const z = row * back;
    const lo = y - wide / 2;
    const hi = y + wide / 2;
    const sheet: readonly (readonly [number, number])[] = [[x, lo], [x + tall, lo - 2], [x + tall + roof, y], [x + tall, hi + 2], [x, hi]];
    const symbol = (children: ReactNode): ReactNode => { const [mx, my] = k.at(x + tall * 0.5, y, z); return <g key={`${i}s`} transform={`translate(${mx} ${my})`}>{children}</g>; };
    const colours = WALLS[i % WALLS.length]!;
    const s = big ? 17 : 12.5;
    switch (status) {
      case "completed":
        return <g key={i} data-part={status}>{k.box({ x0: x, x1: x + tall, y0: lo, y1: hi, z0: z, z1: z + 13, tone: tone(colours[0], colours[1], colours[2]) })}{k.prism([[x + tall, lo - 2.5], [x + tall + roof, y], [x + tall, hi + 2.5]], { z0: z - 1.5, z1: z + 14, tone: teal })}{symbol(mark(t, status, s))}</g>;
      case "in-progress":
        return <g key={i} data-part={status}>{k.box({ x0: x, x1: x + tall * 0.5, y0: lo, y1: hi, z0: z, z1: z + 13, tone: tone("#e0a35c", "#f2c07f", "#b97c39") })}{k.rods([[[x, lo], [x + tall, lo]], [[x, hi], [x + tall, hi]], [[x + tall, lo], [x + tall, hi]], [[x + tall, lo], [x + tall + roof, y]], [[x + tall, hi], [x + tall + roof, y]]], 2.2, dim("#c98a2b", 0.15), z)}</g>;
      case "paused":
        return <g key={i} data-part={status}>{k.prism(sheet, { z0: z, z1: z + 12, tone: tone("#a99ccf", "#c3b8e2", "#8172b0") })}{symbol(mark(t, status, s))}</g>;
      case "proposed":
        return <path key={i} data-part={status} d={`M${sheet.map(([px, py]) => k.at(px, py, z).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`} fill={night ? "#9cc3f022" : "#ffffff44"} stroke={night ? "#9cc3f0" : MEANING.waiting} strokeWidth="1.8" strokeDasharray="4 3" />;
      case "unknown":
        return <g key={i} data-part={status}>{k.prism(sheet, { z0: z, z1: z + 12, tone: tone("#c3bdc6", "#d8d3da", "#9c95a1") })}{symbol(mark(t, status, s))}</g>;
      default:
        // an empty plot: its foundation and four stakes
        return <g key={i} data-part={status}>{k.box({ x0: x, x1: x + 3, y0: lo, y1: hi, z0: z, z1: z + 12, tone: tone("#b9ab95", "#d3c7b3", "#8f826c") })}{[lo + 1, hi - 1].map((py) => k.rod([x + 3, py, z], [x + 9, py, z], 1.8, dim("#8f6646", 0.2)))}</g>;
    }
  };
  const order = Array.from({ length: rows }, (_, i) => rows - 1 - i);
  const top = gate + (rows - 1) * step + tall + roof;
  const last = at(slots - 1);
  const wall = top + 24;
  const deep = rows * back + 4;
  const board = k.at(top + 11, 0, deep);
  return (
    <g transform={k.tf} data-superstory="B">
      {/* the wall behind the highest terrace carries the count, above the trees that grow in front */}
      {k.box({ x0: 0, x1: wall, y0: -B_HALF - 4, y1: B_HALF + 4, z0: deep, z1: deep + 8, tone: tone("#d8cbb6", "#ebe1d0", "#ad9f86") })}
      {plate(t, board[0], board[1], countText(look), 14)}
      {look.outOfDate ? staleSign(t, board[0], board[1] + 27) : null}
      {signs(t, look, wall, [-24, 0, 24], deep + 2)}
      {/* from the back terrace to the front one: its wall, its strip of grass, its houses */}
      {order.map((row) => (
        <g key={row}>
          {k.box({ x0: 0, x1: gate + row * step - 3, y0: -B_HALF - 4, y1: B_HALF + 4, z0: row * back - 2, z1: (row + 1) * back + 8, tone: stone })}
          {k.box({ x0: gate + row * step - 3, x1: gate + row * step, y0: -B_HALF - 4, y1: B_HALF + 4, z0: row * back - 2, z1: (row + 1) * back + 8, tone: grass })}
          {cells.map((status, i) => (at(i).row === row ? house(status, i) : null))}
          {more > 0 && last.row === row ? (() => { const [mx, my] = k.at(gate + row * step + 11, last.y, row * back); return plate(t, mx, my, `+${more}`, 11, { pad: 5 }); })() : null}
        </g>
      ))}
      {/* the way in, in the lowest wall */}
      <path d="M0 -8H12A8 8 0 0 1 12 8H0Z" fill={t.lit ? t.P.lit.door : dim("#5d5344")} />
      {k.hit(0, wall + 40, -B_HALF - 6, B_HALF + 6, 14)}
    </g>
  );
}

// ---- C. A HALL WITH A ROUND WINDOW, ONE PANE FOR EACH PART ----------------------------------------------------------------------------------------------------------------------------------

const C_HALF = 38;

function roseHall(b: Placed, ctx: SceneContext, look: Look): ReactNode {
  const t = toolsOf(b, ctx);
  const { k, tone, dim, night } = t;
  const parts = look.parts ?? (["unknown", "unknown", "unknown", "unknown"] as const);
  const { cells, more } = shown(parts, 24);
  const n = cells.length;
  const D = 34;
  const eaves = Math.min(150, Math.max(104, t.nominal * 0.5));
  const ridge = eaves + 34;
  const cx = eaves - 24;
  const R = 32;
  const r = 14.5;
  const stone = tone("#f1e4d3", "#fbf3e8", "#cbb79d");
  const lead = night ? "#e9dfcb" : "#fffaf0";
  const empty = night ? "#39355a" : "#65759c";
  const fills: Record<PartStatus, string> = { completed: MEANING.completed, "in-progress": empty, paused: MEANING.paused, "not-started": empty, proposed: night ? "#2f3a5c" : "#dbe8f7", unknown: dim("#b9b3bd"), removed: empty };
  const arc = (from: number, to: number, inner: number, outer: number): string => {
    const p = (a: number, q: number): string => `${(cx + q * Math.cos(a)).toFixed(2)} ${(q * Math.sin(a)).toFixed(2)}`;
    const large = to - from > Math.PI ? 1 : 0;
    return `M${p(from, inner)}L${p(from, outer)}A${outer} ${outer} 0 ${large} 1 ${p(to, outer)}L${p(to, inner)}A${inner} ${inner} 0 ${large} 0 ${p(from, inner)}Z`;
  };
  const slice = (Math.PI * 2) / n;
  // the first part at the top as the name is read, then clockwise
  const from = -Math.PI / 2;
  const face = (
    <g>
      <path d="M4 -11H26A11 11 0 0 1 26 11H4Z" fill={t.lit ? t.P.lit.door : dim("#7a5a48")} />
      <path d="M4 0H36" stroke={stone.front} strokeWidth="1.4" />
      {[-26, 26].map((y) => <path key={y} d={`M12 ${y - 4}H34A4 4 0 0 1 34 ${y + 4}H12Z`} fill={t.lit ? t.P.lit.window : dim("#8fa9c9")} />)}
      <circle cx={cx} cy="0" r={R + 3} fill={dim("#cbb79d")} />
      {cells.map((status, i) => {
        const a = from + i * slice;
        const mid = a + slice / 2;
        const [mx, my] = [cx + ((R + r) / 2) * Math.cos(mid), ((R + r) / 2) * Math.sin(mid)];
        const size = Math.min(13, ((R + r) / 2) * slice * 0.62);
        return (
          <g key={i} data-part={status}>
            <path d={arc(a, a + slice, r, R)} fill={fills[status]} />
            {status === "in-progress" ? <path d={arc(a, a + slice, r, r + (R - r) * 0.55)} fill={MEANING["in-progress"]} /> : null}
            {status === "completed" && size > 6 ? <path d={`M${mx - size * 0.32} ${my}L${mx - size * 0.06} ${my + size * 0.27}L${mx + size * 0.36} ${my - size * 0.28}`} fill="none" stroke="#fff" strokeWidth={size * 0.19} strokeLinecap="round" strokeLinejoin="round" /> : null}
            {status === "paused" ? <path d={`M${mx - size * 0.2} ${my - size * 0.32}v${size * 0.64}M${mx + size * 0.2} ${my - size * 0.32}v${size * 0.64}`} stroke="#fff" strokeWidth={size * 0.2} strokeLinecap="round" /> : null}
            {status === "unknown" ? <path d={`M${mx - size * 0.3} ${my}h${size * 0.6}`} stroke={INK} strokeWidth={size * 0.18} strokeLinecap="round" /> : null}
            {status === "proposed" ? <path d={arc(a + 0.05, a + slice - 0.05, r + 2, R - 1.6)} fill="none" stroke={night ? "#9cc3f0" : MEANING.waiting} strokeWidth="1.5" strokeDasharray="3 2.2" /> : null}
          </g>
        );
      })}
      {/* the lead between the panes, and the count in the middle */}
      {cells.map((_, i) => { const a = from + i * slice; return <path key={i} d={`M${cx + r * Math.cos(a)} ${r * Math.sin(a)}L${cx + R * Math.cos(a)} ${R * Math.sin(a)}`} stroke={lead} strokeWidth={n > 14 ? 1.2 : 2} />; })}
      <circle cx={cx} cy="0" r={R} fill="none" stroke={lead} strokeWidth="2.4" />
      <circle cx={cx} cy="0" r={r} fill={lead} />
      <text x={cx} y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize={countText(look).length > 4 ? 9.5 : countText(look).length > 3 ? 11 : 13} style={{ fill: INK, ...onSurface(lead, INK) }}>{countText(look)}</text>
      {more > 0 ? plate(t, cx - R - 8, C_HALF - 12, `+${more}`, 9, { pad: 4 }) : null}
      {look.outOfDate ? staleSign(t, cx - R + 1, -C_HALF + 8) : null}
    </g>
  );
  return (
    <g transform={k.tf} data-superstory="C">
      {k.box({ x0: 0, x1: 4, y0: -C_HALF - 5, y1: C_HALF + 5, z0: -5, z1: D + 4, tone: tone("#cfc6bd", "#e3dbd2", "#a89e95") })}
      {k.prism([[4, -C_HALF], [eaves, -C_HALF], [ridge, 0], [eaves, C_HALF], [4, C_HALF]], { z1: D, tone: stone, decor: face })}
      {k.prism([[eaves - 4, -C_HALF - 5], [eaves + 1, -C_HALF - 5], [ridge + 5, 0], [eaves + 1, C_HALF + 5], [eaves - 4, C_HALF + 5], [ridge - 1, 0]], { z0: -3, z1: D + 3, tone: tone("#6d7fb0", "#93a4d0", "#4d5d8c") })}
      {signs(t, look, eaves + 22, [-22, 0, 22], -3)}
      {k.hit(0, ridge + 40, -C_HALF - 6, C_HALF + 6, D)}
    </g>
  );
}

export const VARIANTS: readonly Variant[] = [
  { id: "A", name: "One house", idea: "One window for each part, one roof and one door for all", draw: apartmentHouse, half: A_HALF + 5 },
  { id: "B", name: "Hillside", idea: "One small house for each part, on shared terraces", draw: hillside, half: B_HALF + 4 },
  { id: "C", name: "Hall with a round window", idea: "One pane of the window for each part, the count in its middle", draw: roseHall, half: C_HALF + 5 },
];
