import type { Placed } from "../layout/geometry.js";
import { extrasOf, type LaunchExtras } from "../look/extras.js";
import type { SceneContext } from "../look/skin.js";
import { paletteOf, type Palette } from "../look/pastel/palette.js";
import { shortening } from "./sign.js";

// The ROCKET: a version's hub document in development. It stands on a small pad directly on the surface, upright to it like every
// building and billboard, and clicking it opens the document. It carries no name plate: the version on its band is its label.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

/** The rocket on its pad: the current version. `unit` scales it from its 220 px design height. */
export function Rocket({ X, P, unit, name, glow }: { X: LaunchExtras; P: Palette; unit: number; name: string; glow: number }) {
  const R = X.rocket;
  const r = 24;
  return (
    <g transform={`scale(${unit})`}>
      {/* fins behind and beside the body */}
      <path d={`M${-r} -72L${-r - 28} -6L${-r} -32Z`} fill={R.accent} />
      <path d={`M${r} -72L${r + 28} -6L${r} -32Z`} fill={R.accentDark} />
      <path d="M-15 -22L-20 -3L20 -3L15 -22Z" fill={R.engine} />
      {/* body: two tones, with the curved foot of a cylinder */}
      <path d={`M${-r} -150L${-r} -24A${r} 6 0 0 0 0 -18L0 -150Z`} fill={R.body} />
      <path d={`M0 -150L0 -18A${r} 6 0 0 0 ${r} -24L${r} -150Z`} fill={R.shade} />
      {/* the version band */}
      <rect x={-r} y="-114" width={r} height="17" fill={R.accent} />
      <rect x="0" y="-114" width={r} height="17" fill={R.accentDark} />
      <text x="0" y="-105" textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="12" fill="#fff">{name}</text>
      {/* nose */}
      <path d={`M${-r} -150C${-r} -185 -8 -205 0 -218L0 -150Z`} fill={R.accent} />
      <path d={`M0 -218C8 -205 ${r} -185 ${r} -150L0 -150Z`} fill={R.accentDark} />
      {/* porthole */}
      <circle cx="0" cy="-130" r="10.5" fill={R.rim} />
      <circle cx="0" cy="-130" r="7.5" fill={R.glass} />
      <circle cx="0" cy="-130" r="14" fill={P.lit.halo} opacity={0.35 * glow} />
    </g>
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
