import type { ReactNode } from "react";
import { fadeStyle, foreshortening, kitOf, makePaletteOf, mixValue, paletteOf, siteDims, type Placed, type SceneContext } from "./foundation.js";
import { drawBanner, type BannerKind } from "./banners.js";
import { flag, flagHeight } from "./flag.js";
import type { Banner } from "./mock.js";

// THE SUPERSTORY'S BUILDING, the shape the Product Owner chose on 2026-12-23: a stepped high-rise, three towers grown into one, with a flag on its roof. The side towers keep their light walls and the
// building its width: a colour of their own and a wider building were tried and dropped.
//
// It is measured in a finished Story's own units (`siteDims`), so that it always stays its relative:
//   whole width     1.5 of a Story's width; the central tower takes 0.46 of it and the side towers share the rest
//   central tower   six storeys, one more than a Story's five; in front
//   left tower      four storeys (two thirds of the central one), slightly behind, walls slightly darker
//   right tower     two storeys (one third), slightly behind, walls slightly darker
// Storey height, windows, the lines between storeys and the flat roofs are a Story's. The three towers are a fixed silhouette and stand for nothing.

export const SHAPE = { width: 1.5, central: 0.46, storeys: { left: 4, central: 6, right: 2 }, door: 1.25, back: 0.27, darker: 0.4 } as const;

interface Tone { front: string; top: string; side: string }
const tone = (front: string, top: string, side: string): Tone => ({ front, top, side });

// The foundation's own materials of a finished Story, which it does not export: the same values, by day and pulled toward the night sky.
const DAY = { wall: tone("#fbf2e8", "#ffffff", "#d9c9bb"), line: tone("#e3c8a2", "#f3dcbd", "#c2a078"), podium: tone("#d0c8c2", "#e6dfd9", "#a79f99"), pane: "#8db5d2", door: "#3d405b", slate: tone("#4c5b7e", "#66769c", "#38445f"), green: tone("#4f7c66", "#6f9d7e", "#3b6150"), rail: "#6f6a80", print: "#fff8ec" };
const dusk = (colour: string): string => mixValue(colour, "#2a2740", 0.4) as string;
const duskTone = (t: Tone): Tone => tone(dusk(t.front), dusk(t.top), dusk(t.side));
const NIGHT: typeof DAY = { wall: duskTone(DAY.wall), line: duskTone(DAY.line), podium: duskTone(DAY.podium), pane: "#4f7396", door: "#1f2038", slate: tone("#46557d", "#5f6f98", "#364262"), green: tone("#4d7865", "#6f9d7e", "#39594b"), rail: "#8d88a3", print: "#f6ecdf" };
const materialsOf = makePaletteOf<typeof DAY>({ light: DAY, dark: NIGHT });

type Pane = readonly [x: number, y: number, w: number, h: number];
const rects = (list: readonly Pane[], pad = 0): string => list.map(([x, y, w, h]) => `M${x - pad} ${y - pad}h${w + 2 * pad}v${h + 2 * pad}h${-w - 2 * pad}z`).join("");

export interface ShapeSize { storey: number; width: number; central: number; side: number; depth: number; back: number; heights: { left: number; central: number; right: number } }

/** The building's measures at rest, for a folder of this size. */
export function shapeOf(nominal: number, thickness: number): ShapeSize {
  const story = siteDims(nominal, thickness);
  const width = story.width * SHAPE.width;
  const central = width * SHAPE.central;
  const { left, central: middle, right } = SHAPE.storeys;
  return { storey: story.floor, width, central, side: (width - central) / 2, depth: story.depth, back: story.depth * SHAPE.back, heights: { left: left * story.floor, central: middle * story.floor, right: right * story.floor } };
}

/** `flag` is the building's own; the others were not chosen. */
export type Kind = "flag" | BannerKind;

export function superstoryBuilding(b: Placed, ctx: SceneContext, kind: Kind, banner: Banner): ReactNode {
  const sx = foreshortening(b, ctx);
  const k = kitOf(b, sx);
  const M = materialsOf(ctx.theme, ctx.sky);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const nominal = b.length / sx;
  const story = siteDims(nominal, b.thickness);
  const size = shapeOf(nominal, b.thickness);
  const lit = ctx.selectedId === b.id && !b.empty;
  const ambient = b.empty ? 0 : (ctx.sky?.ambientWindows ?? 0);
  const { storey, depth } = size;
  const half = size.width / 2;
  const middle = size.central / 2;
  // a Story's window: as wide as on its ground floor, two along each storey
  const pane = { across: (story.width - 14) / 3, along: (storey - 10) / 2, gap: 3 };
  // behind the hanging cloth the windows stand further apart, so that they stay visible on both of its sides
  const apart = kind === "A" ? size.central - 2 * pane.across - 4 : pane.gap;
  const behind: Tone = { front: mixValue(M.wall.front, M.wall.side, SHAPE.darker) as string, top: mixValue(M.wall.top, M.wall.side, SHAPE.darker) as string, side: mixValue(M.wall.side, M.door, 0.1) as string };

  const tower = (name: "left" | "central" | "right"): ReactNode => {
    const [y0, y1] = name === "left" ? [-half, -middle] : name === "right" ? [middle, half] : [-middle, middle];
    const storeys = SHAPE.storeys[name];
    const z0 = name === "central" ? 0 : size.back;
    // a line between storeys juts out past a wall only where no other tower stands against it
    const jut = (side: "left" | "right", i: number): number => {
      const against = name === "central" ? side : side === name ? undefined : "central";
      return against === undefined || i >= SHAPE.storeys[against] ? 1.6 : 0;
    };
    const columns = name === "central" ? 2 : 1;
    const between = name === "central" ? apart : pane.gap;
    const start = (y0 + y1) / 2 - (columns * pane.across + (columns - 1) * between) / 2;
    // lit in columns, as a Story's are: at night one column stays dark, and it is never a whole tower
    const waves: readonly [Pane[], Pane[], Pane[]] = [[], [], []];
    for (let i = 0; i < storeys; i++) for (let row = 0; row < 2; row++) {
      if (name === "central" && ((i === 0 && row === 0) || (kind === "D" && i >= 4))) continue; // the door's place, and the built-in panel's
      for (let j = 0; j < columns; j++) waves[name === "central" ? j + 1 : 0]!.push([i * storey + 4 + row * (pane.along + 2), start + j * (pane.across + between), pane.along, pane.across]);
    }
    return (
      <g key={name} data-tower={name}>
        {/* storey by storey from the ground up, so that each storey stands on the line below it */}
        {Array.from({ length: storeys }, (_, i) => (
          <g key={i}>
            {k.box({ x0: i * storey, x1: (i + 1) * storey, y0, y1, z0, z1: depth, tone: name === "central" ? M.wall : behind })}
            {k.box({ x0: (i + 1) * storey - 2.6, x1: (i + 1) * storey + 0.8, y0: y0 - jut("left", i), y1: y1 + jut("right", i), z0: z0 - 1.6, z1: depth + 1.6, tone: M.line })}
          </g>
        ))}
        {k.deep(z0, <>
          <path d={rects(waves.flat())} fill={M.pane} />
          {waves.map((cells, wave) => <g key={wave} style={fadeStyle(lit, wave, ambient)}><path d={rects(cells, 1.6)} fill={P.lit.halo} fillOpacity="0.3" /><path d={rects(cells)} fill={P.lit.window} /></g>)}
        </>)}
      </g>
    );
  };
  const door = { height: storey * 0.3 * SHAPE.door, width: story.width * 0.24 * SHAPE.door };
  const colours = { slate: M.slate, green: M.green, sand: M.line, cream: M.print, rail: M.rail, shade: M.door, warm: P.lit.window, halo: P.lit.halo };
  const place = { k, ctx, storey, middle, depth, ambient, lit, colours };
  const shown = <g key="banner">{kind === "flag" ? flag(place, banner) : drawBanner(kind, place, banner)}</g>;
  // the vertical sign stands beside the central tower: behind it where the view looks from the other side
  const [first, last] = k.dy < 0 ? (["right", "left"] as const) : (["left", "right"] as const);
  return (
    <g transform={k.tf} data-superstory="" data-banner={kind}>
      {k.box({ x0: 0, x1: 3.4, y0: -half - 3, y1: half + 3, z0: -2, z1: depth + 2, tone: M.podium })}
      {/* the tower on the side the viewer sees is drawn last */}
      {tower(first)}
      {kind === "B" && k.dy < 0 ? shown : null}
      {tower("central")}
      {tower(last)}
      <rect x="3.4" y={-door.width / 2} width={door.height} height={door.width} fill={lit ? P.lit.window : M.door} style={{ transition: "fill 420ms ease-out" }} />
      {kind === "B" && k.dy < 0 ? null : shown}
      {k.hit(0, size.heights.central + (kind === "flag" ? flagHeight(banner) : 6), -half - 6, half + 6, depth)}
    </g>
  );
}

/** Where its name lies: beside it, as a Story's does, and a little further out, because the left tower stands behind. */
export const nameSpot = (b: Placed, ctx: SceneContext): { across: number; along: number } => ({ across: -(shapeOf(b.length / foreshortening(b, ctx), b.thickness).width / 2 + 18), along: 0 });
