import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import type { Theme } from "../look/skin.js";
import { mixValue } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { fadeStyle, windowSet } from "../look/lights.js";

// A VERSION'S HEADQUARTERS (Story v2/011, FR-001, FR-027): a rose granite slab with a tall arch at its foot and a notched pediment at its top, in the world's flat faces and window
// rhythm, with no logo. It looks the same whatever the version's recorded status; the status is stamped on its hub document.
// The stone is the building's own, darkened toward the night sky in the dark theme as the world's materials are.
const tintOf = (theme: Theme, colour: string): string => (theme === "dark" ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
const toneOf = (theme: Theme, front: string, top: string, side: string, dim: string) => ({ front: tintOf(theme, front), top: tintOf(theme, top), side: tintOf(theme, side), dim: tintOf(theme, dim) });

/** A rose granite slab: a tall arch at its foot and, at the top, the pediment with a round bite out of it. */
/** How much of the height the pediment takes, and where the arch's room ends. */
export const CROWN = 26;
export const ARCH = 46;
/** The height at rest: what the folder is allotted, within what a headquarters may be, so that it stands out and holds its arch and name. */
export const headquartersHeight = (b: Placed, ctx: SceneContext): number => Math.min(340, Math.max(210, b.length / foreshortening(b, ctx)));

export function headquarters(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const rose = toneOf(ctx.theme, "#d99a8c", "#ecbab0", "#b87769", "#98594d");
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id && !b.empty;
  const T = b.thickness;
  const D = T * 0.55;
  const height = headquartersHeight(b, ctx);
  const top = height - CROWN;
  const bite = 9;
  const win = T * 0.17;
  const set = windowSet({ ...b, length: top }, { cellAlong: win * 1.15, cellAcross: win * 0.8, gapAlong: win * 1.15, gapAcross: win * 0.7, rows: 3, start: 48, end: 8, haloPad: win * 0.45 });
  const arc = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * Math.PI;
    return [height - Math.sin(a) * bite, -Math.cos(a) * bite] as const;
  });
  const doorStyle = { fill: lit ? P.lit.door : P.lit.doorDark, transition: "fill 420ms ease-out" };
  return (
    <g transform={k.tf} data-hq="1">
      {k.box({
        x0: 0, x1: top, y0: -T / 2, y1: T / 2, z1: D, tone: rose,
        decor: (
          <g>
            <path d={set.dim} fill={rose.dim} />
            {set.lit.map((d, wave) => <g key={wave} style={fadeStyle(lit, wave, ctx.sky?.ambientWindows ?? 0)}><path d={d} fill={P.lit.window} /></g>)}
            <path d="M0 -8H28A8 8 0 0 1 28 8H0Z" style={doorStyle} />
            {[-18, 13].map((y) => <rect key={y} x="0" y={y} width="17" height="5" rx="1.5" style={doorStyle} />)}
          </g>
        ),
      })}
      {k.prism([[top, -T / 2], ...arc, [top, T / 2]], { z1: D, tone: rose })}
    </g>
  );
}
