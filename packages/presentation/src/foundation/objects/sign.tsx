import type { Placed } from "../layout/geometry.js";
import type { CityId } from "../layout/track.js";
import type { SceneContext } from "../look/skin.js";
import { paletteOf } from "../look/pastel/palette.js";
import { readable } from "../look/mix.js";
import { clamp, frameOf, sidesOf } from "../primitives/box.js";
import { fitLabel, measureText, onPlate } from "../primitives/text.js";

// The CITY ENTRANCE SIGN: a big board on two legs, standing first at the start of each city. Like a real roadside "Welcome to..." sign it
// carries the city's name large and, small beneath it, the directory it is. Its long side runs radially outward, like a billboard's,
// so its lettering reads the way every other name in this world does. The name and the directory are given by the consumer.

/** What the sign says: the city it stands at, its name and the directory it is. */
export interface CitySign { city: CityId; name: string; directory: string }

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

/** The sign's measures along its length (px at rest): the two legs, then the board. */
const LEG = 38;
const BOARD = 238;
/** The sign's width across, which stays inside one carousel slot. */
export const SIGN_WIDTH = 62;

/** How much the placement's radial length is shortened by the planet's turn (1 at rest): relative to a billboard's nominal length. */
export const shortening = (b: Placed, ctx: SceneContext): number => b.length / (ctx.params.poleLength + ctx.params.panelLength);

export function citySign(b: Placed, ctx: SceneContext, sign: CitySign) {
  const { theme, sky, season } = ctx;
  const P = paletteOf(theme, sky, season);
  const city: CityId = sign.city;
  const tone = P.tones[city === "ongoing" ? 0 : 4]!; // Ongoing: terracotta, Fundamental: dusk indigo
  const k = shortening(b, ctx);
  const W = SIGN_WIDTH * b.scale;
  const f = frameOf(b, clamp(W * 0.22, 6, 16));
  const x0 = LEG * k;
  const x1 = (LEG + BOARD) * k;
  const night = sky === undefined ? (theme === "dark" ? 1 : 0) : 1 - sky.daylight;
  const room = BOARD * k - 26;
  const name = fitLabel(sign.name.toUpperCase(), Number.POSITIVE_INFINITY, room, (t) => measureText(t, 22, 800, font));
  const sub = fitLabel(sign.directory, Number.POSITIVE_INFINITY, room, (t) => measureText(t, 9.5, 600, font, 0.6));
  const faceFill = { top: tone.top, end: tone.side, side: tone.side } as const;
  const legW = 5.5;
  const nameInk = readable(P.label.text, P.label.plate, 4.5);
  const subInk = readable(tone.side, P.label.plate, 4.5);
  return (
    <>
      {sidesOf(f, x0, x1, W / 2).map((s, i) => <polygon key={i} points={s.points} fill={faceFill[s.role]} />)}
      <g transform={f.transform}>
        {/* the two legs */}
        {[-1, 1].map((side) => <rect key={side} x="0" y={side * (W / 2 - 11) - legW / 2} width={x0 + 4} height={legW} fill={tone.side} />)}
        <rect x="-3" y={-W / 2 + 4} width="7" height={W - 8} rx="2" fill={tone.side} />
        {/* the board: a heavy coloured frame round a cream face */}
        <rect x={x0} y={-W / 2} width={x1 - x0} height={W} rx="3" fill={tone.front} />
        <rect x={x0 + 4} y={-W / 2 + 4} width={Math.max(0, x1 - x0 - 8)} height={W - 8} rx="2" fill={P.label.plate} />
        <rect x={x0 + 7} y={-W / 2 + 7} width={Math.max(0, x1 - x0 - 14)} height={W - 14} rx="1.5" fill="none" stroke={tone.front} strokeOpacity="0.55" strokeWidth="1.2" />
        <text x={(x0 + x1) / 2} y={-4.5} textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={font} fontWeight="800" fontSize="22" style={{ fill: nameInk, ...onPlate(P.label.plate, nameInk) }}>{name}</text>
        <text x={(x0 + x1) / 2} y={14} textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={font} fontWeight="600" fontSize="9.5" letterSpacing="0.6" style={{ fill: subInk, ...onPlate(P.label.plate, subInk) }}>{sub}</text>
        {/* a lantern on the end of the board, which comes on at night */}
        <circle cx={x1 + 9} cy="0" r="13" fill={P.lit.halo} opacity={0.38 * night} />
        <rect x={x1} y="-1.6" width="9" height="3.2" fill={tone.side} />
        <circle cx={x1 + 10} cy="0" r="4.2" fill={night > 0.05 ? P.lit.window : tone.top} />
      </g>
    </>
  );
}

