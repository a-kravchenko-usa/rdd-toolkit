import type { Placed } from "../03-world-layout/geometry.js";
import { fitLabel } from "../03-world-layout/labelFit.js";
import { extrasOf } from "../03-world-layout/ongoing/palette.js";
import { Rocket } from "../03-world-layout/ongoing/shapes.js";
import type { SceneContext } from "../03-world-layout/skin.js";
import { paletteOf } from "../03-world-layout/skins/pastel-isometric/palette.js";
import { clamp, frameOf, sidesOf } from "../03-world-layout/skins/shared/box.js";
import { readable } from "../03-world-layout/skins/shared/mix.js";
import { measureText } from "../03-world-layout/skins/shared/text.js";
import { cities, signCity, type CityId } from "./cities.js";

// The two objects this concept adds to the world's vocabulary, in the same Pastel Isometric manner (flat shading, one fixed extrusion,
// soft pill type, no outlines):
//
//  - the CITY ENTRANCE SIGN: a big board on two legs, standing first at the start of each city. Like a real roadside "Welcome to..." sign it
//    carries the city's name large and, small beneath it, the directory it is. Its long side runs radially outward, like a billboard's,
//    so its lettering reads the way every other name in this world does.
//  - the ROCKET: a version's hub document (`<version>.md`). It stands on a small pad directly on the surface, upright to it like every
//    building and billboard, and clicking it opens the document. It carries no name plate: the version on its band is its label.
//
// Both are placed by the same carousel as everything else; they only decide how their own placement is drawn.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

/** The sign's measures along its length (px at rest): the two legs, then the board. */
const LEG = 38;
const BOARD = 238;
/** The sign's width across, which stays inside one carousel slot. */
export const SIGN_WIDTH = 62;

/** How much the placement's radial length is shortened by the planet's turn (1 at rest): relative to a billboard's nominal length. */
const shortening = (b: Placed, ctx: SceneContext): number => b.length / (ctx.params.poleLength + ctx.params.panelLength);

export function citySign(b: Placed, ctx: SceneContext) {
  const { theme, sky, season } = ctx;
  const P = paletteOf(theme, sky, season);
  const city: CityId = signCity(b.id);
  const tone = P.tones[city === "ongoing" ? 0 : 4]!; // Ongoing: terracotta, Fundamental: dusk indigo
  const k = shortening(b, ctx);
  const W = SIGN_WIDTH * b.scale;
  const f = frameOf(b, clamp(W * 0.22, 6, 16));
  const x0 = LEG * k;
  const x1 = (LEG + BOARD) * k;
  const night = sky === undefined ? (theme === "dark" ? 1 : 0) : 1 - sky.daylight;
  const room = BOARD * k - 26;
  const name = fitLabel(cities[city].name.toUpperCase(), Number.POSITIVE_INFINITY, room, (t) => measureText(t, 22, 800, font));
  const sub = fitLabel(cities[city].directory, Number.POSITIVE_INFINITY, room, (t) => measureText(t, 9.5, 600, font, 0.6));
  const faceFill = { top: tone.top, end: tone.side, side: tone.side } as const;
  const legW = 5.5;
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
        <text x={(x0 + x1) / 2} y={-4.5} textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={font} fontWeight="800" fontSize="22" style={{ fill: P.label.text }}>{name}</text>
        <text x={(x0 + x1) / 2} y={14} textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={font} fontWeight="600" fontSize="9.5" letterSpacing="0.6" style={{ fill: readable(tone.side, P.label.plate, 4.5) }}>{sub}</text>
        {/* a lantern on the end of the board, which comes on at night */}
        <circle cx={x1 + 9} cy="0" r="13" fill={P.lit.halo} opacity={0.38 * night} />
        <rect x={x1} y="-1.6" width="9" height="3.2" fill={tone.side} />
        <circle cx={x1 + 10} cy="0" r="4.2" fill={night > 0.05 ? P.lit.window : tone.top} />
      </g>
    </>
  );
}

export function versionRocket(b: Placed, ctx: SceneContext, unit: number) {
  const { theme, sky, season, selectedId, openFileId } = ctx;
  const P = paletteOf(theme, sky, season);
  const X = extrasOf(theme, sky);
  const k = shortening(b, ctx);
  const lit = selectedId === b.id || openFileId === b.id;
  const night = sky === undefined ? (theme === "dark" ? 1 : 0) : 1 - sky.daylight;
  const label = b.name.replace(/\.md$/i, "");
  const deg = (b.angle * 180) / Math.PI + 90; // "up" in the rocket's own frame is the radial direction here
  return (
    <>
      <g transform={`translate(${b.base.x.toFixed(1)} ${b.base.y.toFixed(1)}) rotate(${deg.toFixed(2)}) scale(${(unit * b.scale).toFixed(3)} ${(unit * k).toFixed(3)})`}>
        {/* the pad it stands on, flat on the surface */}
        <ellipse cx="0" cy="5" rx="46" ry="9" fill={X.pad.side} />
        <ellipse cx="0" cy="0" rx="46" ry="9" fill={X.pad.top} />
        <ellipse cx="0" cy="0" rx="30" ry="5.5" fill={X.pad.inner} />
        {/* selection warms the whole rocket with a soft halo, as a building's windows light up */}
        <ellipse cx="0" cy="-108" rx="56" ry="132" fill={P.screen.halo} style={{ opacity: lit ? 0.26 : 0, transition: "opacity 420ms ease-out" }} pointerEvents="none" />
        <Rocket X={X} P={P} unit={1} name={label.length > 4 ? label.slice(0, 4) : label} glow={Math.max(night, lit ? 1 : 0)} />
        {/* the command hall in front of the rocket's foot: a low hall with a dome and a dish, the version's coordination centre */}
        <CommandHall X={X} P={P} glow={Math.max(night, lit ? 1 : 0.2)} />
        {/* an easy target: the whole column */}
        <rect x="-30" y="-218" width="60" height="224" fill="transparent" />
      </g>
    </>
  );
}

/**
 * The version's command hall, standing on the pad in front of the rocket's foot: a low wide hall with a row of windows, a dome on one side and a radar dish
 * on a mast on the other. The rocket stays the iconic shape rising behind it; the hall says "this is where the version is coordinated".
 */
function CommandHall({ X, P, glow }: { X: ReturnType<typeof extrasOf>; P: ReturnType<typeof paletteOf>; glow: number }) {
  return (
    <g pointerEvents="none" transform="scale(1.25)">
      <rect x="-48" y="-30" width="96" height="30" fill={X.pad.top} />
      <rect x="-48" y="-33" width="96" height="6" fill={X.tower.dark} />
      <rect x="-48" y="-30" width="96" height="3" fill={X.pad.side} opacity="0.5" />
      {[-40, -29, 29, 40].map((x) => <rect key={x} x={x - 3.5} y="-22" width="7" height="9" rx="1.5" fill={glow > 0.5 ? P.lit.window : X.rocket.glass} opacity={glow > 0.5 ? 1 : 0.85} />)}
      {/* the dome */}
      <path d="M-46 -33A16 16 0 0 1 -14 -33Z" fill={X.tower.frame} />
      <circle cx="-30" cy="-44" r="2.2" fill={X.tower.beacon} opacity={0.5 + 0.5 * glow} />
      {/* the dish on its mast */}
      <rect x="30" y="-62" width="3" height="30" fill={X.tower.dark} />
      <path d="M24 -64A13 13 0 0 0 42 -52" fill="none" stroke={X.tower.frame} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="35" cy="-60" r="2" fill={X.tower.beacon} opacity={0.5 + 0.5 * glow} />
    </g>
  );
}
