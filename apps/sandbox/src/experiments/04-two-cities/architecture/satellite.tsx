import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import { fitLabel } from "../../03-world-layout/labelFit.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { measureText } from "../../03-world-layout/skins/shared/text.js";
import { envOf, font } from "./env.js";
import { kitOf, type XY } from "./kit.js";

// A RELEASED VERSION'S SATELLITE: where an in-development version's hub is a rocket (a mission being prepared), a released version's hub is the
// craft that is now in orbit. Its silhouette is the opposite of the rocket's tall, narrow needle:
//
//   a gold-foil BODY box, squat, with an instrument window
//   TWO SOLAR WINGS, one out of each flank: arms carrying two gridded blue panels apiece, in a gold frame
//   a small COMMUNICATION DISH on a boom, and a whip antenna
//   held on a short cradle (a pad, a mast and a tripod) so it stands on the planet like every other object, upright to the surface
//
// It stays the version's hub document: hovering lights its instrument window, and clicking opens the Markdown.

/** The satellite's own height at rest (px) before the rocket-size slider scales it. */
export const SATELLITE_HEIGHT = 112;

export function versionSatellite(b: Placed, ctx: SceneContext, unit: number): ReactNode {
  const base = envOf(b, ctx);
  const { M, P, lit, night } = base;
  // anisotropic scale like the rocket's: the height follows the surface's foreshortening, the width the depth cue
  const sx = base.sx * unit;
  const k = kitOf({ ...b }, sx);
  const w = unit * b.scale; // across and into the picture
  const glow = Math.max(night, lit ? 1 : 0.15);
  const label = b.name.replace(/\.md$/i, "");
  const text = fitLabel(label, 6, 40, (t) => measureText(t, 8.5, 700, font));
  // everything below is in design px; `s(...)` applies the width scale to y and z
  const s = (v: number): number => v * w;
  const body = { x0: 30, x1: 72, y: 13, z0: 2, z1: 30 };
  const wing = (side: -1 | 1): ReactNode => {
    const arm = k.rod([52, side * s(body.y), s(16)], [52, side * s(body.y + 3), s(16)], 2.4, M.steelGrey.side);
    const panels = [0, 1].map((n) => {
      const y0 = s(body.y + 3 + n * 12);
      const y1 = y0 + s(11);
      const lo = side < 0 ? -y1 : y0;
      const hi = side < 0 ? -y0 : y1;
      const grid: Array<readonly [XY, XY]> = [
        ...[44, 52, 60].map((x): readonly [XY, XY] => [[x, lo + 0.6], [x, hi - 0.6]]),
        [[40, (lo + hi) / 2], [68, (lo + hi) / 2]],
      ];
      return (
        <g key={n}>
          {k.box({ x0: 36, x1: 70, y0: lo - 0.8, y1: hi + 0.8, z0: s(13.2), z1: s(17.4), tone: M.gold })}
          {k.box({ x0: 37.6, x1: 68.4, y0: lo + 0.8, y1: hi - 0.8, z0: s(12.4), z1: s(14), tone: M.blue })}
          {k.rods(grid, 0.7, M.blue.top, s(12.2), 0.95)}
        </g>
      );
    });
    return <g>{arm}{panels}</g>;
  };
  return (
    <g data-satellite="1">
      <g transform={k.tf}>
      {/* the pad and cradle: a round pad, a mast, a tripod */}
      {k.tubeX({ a0: 0, a1: 3, c: 0, zc: s(16), r: s(25), tone: M.concrete })}
      {k.rod([3, -s(19), s(16)], [30, -s(7), s(16)], 3, M.steelGrey.side)}
      {k.rod([3, s(19), s(16)], [30, s(7), s(16)], 3, M.steelGrey.side)}
      {k.tubeX({ a0: 3, a1: 31, c: 0, zc: s(16), r: s(4.4), tone: M.steelGrey })}
      {/* the whip antenna and the boom of the dish, behind the body */}
      {k.rod([72, s(9), s(10)], [96, s(9), s(10)], 1.2, M.ink)}
      {k.rod([72, 0, s(16)], [92, 0, s(16)], 2.2, M.steelGrey.side)}
      {/* the wings */}
      {wing(-1)}
      {wing(1)}
      {/* the body: an adapter ring above the cradle, then the gold-foil bus with its instrument window */}
      {k.box({ x0: 30, x1: 36, y0: -s(10), y1: s(10), z0: s(7), z1: s(25), tone: M.steelGrey })}
      {k.box({ x0: 36, x1: body.x1, y0: -s(body.y), y1: s(body.y), z0: s(body.z0), z1: s(body.z1), tone: M.gold,
        decor: (
          <g>
            <rect x="36" y={-s(body.y)} width="4" height={s(body.y) * 2} fill={M.gold.side} />
            <path d={`M44 ${-s(body.y)}V${s(body.y)}M52 ${-s(body.y)}V${s(body.y)}`} stroke={M.gold.side} strokeWidth="0.9" opacity="0.8" vectorEffect="non-scaling-stroke" />
            <circle cx="62" cy={-s(5)} r={s(4.6)} fill={M.glass.deep} />
            <circle cx="62" cy={-s(5)} r={s(2.6)} fill={P.lit.window} opacity={glow} style={{ transition: "opacity 420ms ease-out" }} />
          </g>
        ),
      })}
      {/* the dish: a shallow bowl facing the viewer, on the end of its boom */}
      {k.disc({ x: 98, y: 0, r: s(9), z0: s(13), z1: s(16.5), tone: M.steelGrey, rings: [{ r: s(9), fill: M.steelGrey.front }, { r: s(6), fill: M.cream }, { r: s(2.2), fill: M.steelGrey.side }] })}
      {k.hit(0, 112, -s(42), s(42), s(32))}
      </g>
      {/* the version on the body, lying along it like the rocket's band */}
      <g transform={k.plain} pointerEvents="none" opacity={Math.max(b.opacity, 0.0001)}>
        <text x={58 * sx + sx * k.dx * s(2)} y={s(8) + k.dy * s(2)} textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="8.5" style={{ fill: M.ink }}>{text}</text>
      </g>
    </g>
  );
}
