import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import { fadeStyle } from "../look/lights.js";
import { materialsOf } from "../look/materials.js";
import { makePaletteOf, mixValue } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import type { SceneContext } from "../look/skin.js";
import { foreshortening, kitOf, type Kit, type Pane, type Tone } from "../primitives/kit.js";
import { measureText, onPlate } from "../primitives/text.js";
import { siteDims } from "./site.js";

// A SUPERSTORY'S BUILDING (Story v3.1/005, FR-003, FR-004): a stepped high-rise, three towers grown into one, with a flag on its roof. The drawing is the one the Product Owner approved in the
// Sandbox, carried over measure by measure.
//
// It is measured in a finished Story's own units (`siteDims`), so that it always stays its relative:
//   whole width     1.5 of a Story's width; the central tower takes 0.46 of it and the side towers share the rest
//   central tower   six storeys, one more than a Story's five; in front
//   left tower      four storeys (two thirds of the central one), slightly behind, walls slightly darker
//   right tower     two storeys (one third), slightly behind, walls slightly darker
// Storey height, windows, the lines between storeys and the flat roofs are a Story's. The three towers are a fixed silhouette and stand for nothing; the flag alone says something.

export const FLAG_ICONS = ["waiting", "in-progress", "paused", "not-started", "finished"] as const;
export type FlagIcon = (typeof FLAG_ICONS)[number];
/** What the flag carries: one icon or none, and a short text or none. */
export interface SuperstoryFlag {
  readonly icon?: FlagIcon | undefined;
  readonly text?: string | undefined;
}

const SHAPE = { width: 1.5, central: 0.46, storeys: { left: 4, central: 6, right: 2 }, door: 1.25, back: 0.27, darker: 0.4 } as const;
/** The print keeps the day's cream at night, so that it reads at 4.5:1 or more at every hour (decision of the Product Owner, 2026-12-23; the Sandbox's night cream gave 4.29:1). */
const PRINT = "#fff8ec";
const coloursOf = makePaletteOf<{ green: string; rail: string; print: string }>({ light: { green: "#4f7c66", rail: "#6f6a80", print: PRINT }, dark: { green: "#4d7865", rail: "#8d88a3", print: PRINT } });

const rects = (list: readonly Pane[], pad = 0): string => list.map(([x, y, w, h]) => `M${x - pad} ${y - pad}h${w + 2 * pad}v${h + 2 * pad}h${-w - 2 * pad}z`).join("");

/** The building's measures at rest, for a folder of this size. */
function shapeOf(nominal: number, thickness: number) {
  const story = siteDims(nominal, thickness);
  const width = story.width * SHAPE.width;
  return { story, storey: story.floor, width, central: width * SHAPE.central, depth: story.depth, back: story.depth * SHAPE.back };
}

/** How far beside the building's middle its name lies: as a Story's does, and a little further out, because the left tower stands behind. */
export const superstoryNameSpot = (b: Placed, ctx: SceneContext): number => -(shapeOf(b.length / foreshortening(b, ctx), b.thickness).width / 2 + 18);

// ---- the flag: a plain flat rectangle in one even green with one thin straight cream stripe near each end. It never moves, and only becomes longer with the number ----------------------------------

const FONT = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const WEIGHT = 700;
/** Across, from the mast to the free edge. */
const WIDTH = 30;
/** The shortest flag, and what is free beside its print, both ends together. */
const LENGTH = 50;
const FREE = 15;
/** How far a stripe lies from its end. */
const STRIPE = 2.2;
/** From the roof to the flag: just enough that the flag covers nothing of the roof behind it. */
const LIFT = 17;

/** One family of icons: a ring in one line weight, and what stands in it. The dot, the half, the empty ring and the tick are the signs of a Story's own board. */
function icon(kind: FlagIcon, s: number, ink: string): ReactNode {
  const w = s * 0.115;
  const line = { fill: "none", stroke: ink, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const inside = {
    waiting: <circle r={s * 0.135} fill={ink} />,
    "in-progress": <path d={`M0 ${-s * 0.25}A${s * 0.25} ${s * 0.25} 0 0 1 0 ${s * 0.25}Z`} fill={ink} />,
    paused: <path d={`M${-s * 0.11} ${-s * 0.15}V${s * 0.15}M${s * 0.11} ${-s * 0.15}V${s * 0.15}`} {...line} />,
    "not-started": null,
    finished: <path d={`M${-s * 0.2} ${s * 0.02}L${-s * 0.05} ${s * 0.16}L${s * 0.21} ${-s * 0.14}`} {...line} />,
  }[kind];
  return <g data-icon={kind}><circle r={s / 2 - w / 2} {...line} />{inside}</g>;
}

const measure = ({ icon: kind, text }: SuperstoryFlag, s: number) => ({ sign: kind === undefined ? 0 : s * 1.12, gap: kind === undefined || text === undefined ? 0 : s * 0.4, wide: text === undefined ? 0 : measureText(text, s, WEIGHT, FONT) });
const printLength = (flag: SuperstoryFlag, s: number): number => { const { sign, gap, wide } = measure(flag, s); return sign + gap + wide; };
/** The print's size, the same for every count. */
const printSize = (): number => 12 * Math.min(1, (LENGTH - FREE) / printLength({ icon: "waiting", text: "2/4" }, 12));
/** The space between letters, which the print's own measure does not count: only what goes beyond "2/4" is added. */
const spacing = (flag: SuperstoryFlag): number => Math.max(0, (flag.text?.length ?? 0) - 3) * printSize() * 0.02;
export const flagLength = (flag: SuperstoryFlag): number => Math.max(LENGTH, (printLength(flag, 12) / 12) * printSize() + spacing(flag) + FREE);

/** The icon and the count about (x, y). */
function print(flag: SuperstoryFlag, x: number, y: number, room: number, ink: string, plate: string): ReactNode {
  const s = printSize() * Math.min(1, room / printLength(flag, printSize()));
  const { sign, gap, wide } = measure(flag, s);
  const from = x - (sign + gap + wide) / 2;
  return (
    <g data-part="print" pointerEvents="none">
      {flag.icon === undefined ? null : <g transform={`translate(${from + sign / 2} ${y})`}>{icon(flag.icon, sign, ink)}</g>}
      {flag.text === undefined ? null : <text x={from + sign + gap} y={y - s * 0.02} dominantBaseline="central" fontFamily={FONT} fontWeight={WEIGHT} fontSize={s} letterSpacing={s * 0.02} fill={ink} style={onPlate(plate, ink)}>{flag.text}</text>}
    </g>
  );
}

function flagOn(k: Kit, roof: number, depth: number, flag: SuperstoryFlag, c: { green: string; rail: string; print: string }, knob: string): ReactNode {
  const z = depth / 2;
  const length = flagLength(flag);
  const [x0, x1] = [roof + LIFT, roof + LIFT + length];
  // the cloth begins at the mast's edge
  const [y0, y1] = [1, 1 + WIDTH];
  return (
    <g data-flag={flag.icon ?? "none"} data-length={length.toFixed(1)}>
      {k.box({ x0: roof, x1: roof + 2.4, y0: -2.4, y1: 2.4, z0: z - 2.4, z1: z + 2.4, tone: { front: c.rail, top: c.rail, side: c.rail } })}
      {k.rod([roof + 3, 0, z], [x1 + 6, 0, z], 2, c.rail)}
      {k.deep(z, <>
        <path data-part="cloth" d={`M${x0} ${y0}H${x1}V${y1}H${x0}Z`} fill={c.green} />
        <path data-part="stripes" d={`M${x0 + STRIPE} ${y0}V${y1}M${x1 - STRIPE} ${y0}V${y1}`} fill="none" stroke={c.print} opacity={0.8} />
        {print(flag, (x0 + x1 - spacing(flag)) / 2, (y0 + y1) / 2, length, c.print, c.green)}
        <circle cx={x1 + 7} cy="0" r="2.3" fill={knob} />
      </>)}
    </g>
  );
}

// ---- the building ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

export function superstoryBuilding(b: Placed, ctx: SceneContext, flag: SuperstoryFlag): ReactNode {
  const sx = foreshortening(b, ctx);
  const k = kitOf(b, sx);
  const M = materialsOf(ctx.theme, ctx.sky);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const { story, storey, width, central, depth, back } = shapeOf(b.length / sx, b.thickness);
  const lit = ctx.selectedId === b.id && !b.empty;
  const ambient = b.empty ? 0 : (ctx.sky?.ambientWindows ?? 0);
  const half = width / 2;
  const middle = central / 2;
  // a Story's window: as wide as on its ground floor, two along each storey
  const pane = { across: (story.width - 14) / 3, along: (storey - 10) / 2, gap: 3 };
  const darker = (from: string, by: number, to = M.white.side): string => mixValue(from, to, by) as string;
  const behind: Tone = { front: darker(M.white.front, SHAPE.darker), top: darker(M.white.top, SHAPE.darker), side: darker(M.white.side, 0.1, M.ink) };

  const tower = (name: "left" | "central" | "right"): ReactNode => {
    const [y0, y1] = name === "left" ? [-half, -middle] : name === "right" ? [middle, half] : [-middle, middle];
    const storeys = SHAPE.storeys[name];
    const z0 = name === "central" ? 0 : back;
    // a line between storeys juts out past a wall only where no other tower stands against it
    const jut = (side: "left" | "right", i: number): number => {
      const against = name === "central" ? side : side === name ? undefined : "central";
      return against === undefined || i >= SHAPE.storeys[against] ? 1.6 : 0;
    };
    const columns = name === "central" ? 2 : 1;
    const start = (y0 + y1) / 2 - (columns * pane.across + (columns - 1) * pane.gap) / 2;
    // lit in columns, as a Story's are: at night one column stays dark, and it is never a whole tower
    const waves: readonly [Pane[], Pane[], Pane[]] = [[], [], []];
    for (let i = 0; i < storeys; i++) for (let row = 0; row < 2; row++) {
      if (name === "central" && i === 0 && row === 0) continue; // the door's place
      for (let j = 0; j < columns; j++) waves[name === "central" ? j + 1 : 0]!.push([i * storey + 4 + row * (pane.along + 2), start + j * (pane.across + pane.gap), pane.along, pane.across]);
    }
    return (
      <g key={name} data-tower={name}>
        {/* storey by storey from the ground up, so that each storey stands on the line below it */}
        {Array.from({ length: storeys }, (_, i) => (
          <g key={i}>
            {k.box({ x0: i * storey, x1: (i + 1) * storey, y0, y1, z0, z1: depth, tone: name === "central" ? M.white : behind })}
            {k.box({ x0: (i + 1) * storey - 2.6, x1: (i + 1) * storey + 0.8, y0: y0 - jut("left", i), y1: y1 + jut("right", i), z0: z0 - 1.6, z1: depth + 1.6, tone: M.stoneDeep })}
          </g>
        ))}
        {k.deep(z0, <>
          <path d={rects(waves.flat())} fill={M.glass.dim} />
          {waves.map((cells, wave) => <g key={wave} style={fadeStyle(lit, wave, ambient)}><path d={rects(cells, 1.6)} fill={P.lit.halo} fillOpacity="0.3" /><path d={rects(cells)} fill={P.lit.window} /></g>)}
        </>)}
      </g>
    );
  };
  const door = { height: storey * 0.3 * SHAPE.door, width: story.width * 0.24 * SHAPE.door };
  const top = SHAPE.storeys.central * storey;
  // the tower on the side the viewer sees is drawn last
  const [first, last] = k.dy < 0 ? (["right", "left"] as const) : (["left", "right"] as const);
  return (
    <g transform={k.tf} data-superstory="">
      {k.box({ x0: 0, x1: 3.4, y0: -half - 3, y1: half + 3, z0: -2, z1: depth + 2, tone: M.concrete })}
      {tower(first)}
      {tower("central")}
      {tower(last)}
      <rect x="3.4" y={-door.width / 2} width={door.height} height={door.width} fill={lit ? P.lit.window : M.ink} style={{ transition: "fill 420ms ease-out" }} />
      {flagOn(k, top + 0.8, depth, flag, coloursOf(ctx.theme, ctx.sky), M.stoneDeep.front)}
      {k.hit(0, top + flagLength(flag) + 28, -half - 6, half + 6, depth)}
    </g>
  );
}
