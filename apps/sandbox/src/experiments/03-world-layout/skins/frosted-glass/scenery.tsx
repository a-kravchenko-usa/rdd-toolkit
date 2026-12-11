import { longitudes } from "../../geometry.js";
import type { SceneContext } from "../../skin.js";
import { paletteOf } from "./palette.js";

// Scenery for Frosted glass: sky, terrain, and the props between buildings.
//
// Sky: a soft aurora (blurred colour fields) with a pair of thin luminous rings drifting across it and a pale sun, or a moon and stars
// at night. Terrain: the planet is a smooth sphere that is brightest at its rim (a luminous edge line), with luminous longitude lines.
// Props: small floating orbs between the buildings. Panes are translucent, so the aurora shows through them; a live blur behind each
// pane was left out on purpose (it would be re-rendered per pane on every frame of a scroll or a turn).

export function background({ view, theme, sky, spin }: SceneContext) {
  const P = paletteOf(theme, sky);
  const { width: W, height: H } = view;
  const blur = Math.max(26, W * 0.03);
  const shift = spin * 40;
  // with a time of day the luminous rings are centred on the sun or moon, and the static sun disc and stars are not drawn
  const cx = sky === undefined ? W * 0.6 + shift : sky.focus.x;
  const cy = sky === undefined ? H * 0.4 : sky.focus.y;
  return (
    <>
      <defs>
        <filter id="fg-aurora" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={blur} /></filter>
        <linearGradient id="fg-sheen" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={P.pane.sheenTop} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={P.base} />
      <g filter="url(#fg-aurora)" opacity={P.blobOpacity}>
        {P.blobs.map((b, i) => <ellipse key={i} cx={W * b.x} cy={H * b.y} rx={W * b.rx} ry={H * b.ry} fill={b.fill} />)}
      </g>
      {sky === undefined && P.night ? Array.from({ length: 44 }, (_, i) => <circle key={i} cx={((i * 151 + 40 + shift * (i % 3)) % W + W) % W} cy={(i * 67 + 13) % (H * 0.85)} r={i % 6 === 0 ? 1.2 : 0.7} fill="#fff" opacity={0.2 + (i % 4) * 0.14} />) : null}
      <ellipse cx={cx} cy={cy} rx={W * 0.34} ry={H * 0.1} fill="none" stroke={P.ring.white} strokeWidth="2.4" strokeOpacity={P.ring.opacity} />
      <ellipse cx={cx + W * 0.02} cy={cy} rx={W * 0.38} ry={H * 0.14} fill="none" stroke={P.ring.pink} strokeWidth="1.2" strokeOpacity={P.ring.opacity * 0.85} transform={`rotate(-8 ${cx} ${cy})`} />
      {sky === undefined ? <circle cx={W * 0.8 + shift * 0.5} cy={H * 0.17} r={Math.max(18, H * 0.05)} fill={P.night ? "#eceaff" : "#ffffff"} opacity="0.9" /> : null}
    </>
  );
}

export function terrain({ planet, params, view, spin, longitudeStep, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const rim = planet.cx + planet.r;
  const lines = longitudes(params, view, spin, longitudeStep);
  return (
    <>
      <defs>
        <linearGradient id="fg-planet" gradientUnits="userSpaceOnUse" x1={rim - 190} y1="0" x2={rim} y2="0">
          <stop offset="0" stopColor={P.planet[0]} />
          <stop offset="0.6" stopColor={P.planet[1]} />
          <stop offset="0.9" stopColor={P.planet[2]} />
          <stop offset="1" stopColor={P.planet[3]} />
        </linearGradient>
      </defs>
      <circle cx={planet.cx} cy={planet.cy} r={planet.r} fill="url(#fg-planet)" />
      <circle cx={planet.cx} cy={planet.cy} r={planet.r} fill="none" stroke={P.rim.stroke} strokeOpacity={P.rim.opacity} strokeWidth="2.4" />
      {lines.map(({ alpha, points }) => (
        <path key={alpha.toFixed(4)} d={`M${points.map((pt) => `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join("L")}`} fill="none" stroke={P.meridian.stroke} strokeOpacity={P.meridian.opacity} strokeWidth="2" />
      ))}
    </>
  );
}

/** Between buildings: small luminous orbs floating a little way out from the surface. */
export function environment({ gaps, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  return (
    <>
      {gaps.map((a) => {
        const s = a.scale;
        const r = (3.4 + ((a.index * 37 + 3) % 4)) * s;
        const lift = (10 + ((a.index * 17) % 9)) * s;
        return (
          <g key={a.id} transform={`translate(${a.x} ${a.y}) rotate(${(a.angle * 180) / Math.PI})`}>
            <circle cx={lift} cy="0" r={r} fill={P.orb.fill} opacity={P.orb.opacity} />
            <circle cx={lift - r * 0.3} cy={-r * 0.3} r={r * 0.35} fill="#ffffff" opacity="0.8" />
          </g>
        );
      })}
    </>
  );
}
