import { longitudes } from "../../geometry.js";
import type { SceneContext } from "../../skin.js";
import { goldStops, paletteOf } from "./palette.js";

// Scenery for Art Deco gilt: sky, terrain, and the props between buildings.
//
// Sky: a graded field (emerald-black at night, champagne by day) with a gold glow and three concentric gilt arcs, the Deco fan motif,
// where the other skins have a halo; stars at night. Terrain: the planet as emerald (or sandstone) strata with fine gilt lines inset
// from the rim. Props: slim gilt finials. The gradients every building and plaque uses are defined once here, with fixed ids.

export function background({ view, theme, sky, spin }: SceneContext) {
  const P = paletteOf(theme, sky);
  const r = Math.min(view.width * 0.3, view.height * 0.62);
  const cx = sky === undefined ? view.width * 0.7 : sky.focus.x; // with a time of day the gilt arcs are centred on the sun or moon
  const cy = sky === undefined ? view.height * 0.42 : sky.focus.y;
  const shift = spin * 24;
  return (
    <>
      <defs>
        <linearGradient id="dc-gold" x1="0" y1="0" x2="1" y2="1">
          {goldStops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
        </linearGradient>
        <linearGradient id="dc-emerald" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={P.emerald.top} />
          <stop offset="1" stopColor={P.emerald.bottom} />
        </linearGradient>
        <linearGradient id="dc-sky" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={P.sky[0]} />
          <stop offset="0.5" stopColor={P.sky[1]} />
          <stop offset="1" stopColor={P.sky[2]} />
        </linearGradient>
        <radialGradient id="dc-glow">
          <stop offset="0" stopColor={P.glow} />
          <stop offset="1" stopColor={P.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={view.width} height={view.height} fill="url(#dc-sky)" />
      <circle cx={cx} cy={cy} r={r * 1.5} fill="url(#dc-glow)" />
      {[1, 0.74, 0.48].map((k) => <circle key={k} cx={cx + shift * k} cy={cy} r={r * k} fill="none" stroke={P.arc.stroke} strokeOpacity={P.arc.opacity} strokeWidth="1.4" />)}
      {sky === undefined && P.stars ? Array.from({ length: 40 }, (_, i) => <circle key={i} cx={((i * 151 + 40 + shift * (i % 3)) % view.width + view.width) % view.width} cy={(i * 67 + 13) % (view.height * 0.85)} r={i % 6 === 0 ? 1.2 : 0.7} fill="#f3d98a" opacity={0.25 + (i % 4) * 0.18} />) : null}
    </>
  );
}

export function terrain({ planet, params, view, spin, longitudeStep, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const bands: [number, string][] = [[0, P.ground[0]], [14, P.ground[1]], [52, P.ground[2]], [130, P.ground[3]]];
  const lines = longitudes(params, view, spin, longitudeStep);
  return (
    <>
      {bands.map(([inset, fill]) => <circle key={inset} cx={planet.cx} cy={planet.cy} r={planet.r - inset} fill={fill} />)}
      {[[0, 1.8, 0.95], [7, 0.8, 0.6], [26, 0.8, 0.4], [66, 0.7, 0.28]].map(([inset, w, o]) => <circle key={inset} cx={planet.cx} cy={planet.cy} r={planet.r - inset!} fill="none" stroke={P.gilt} strokeWidth={w} strokeOpacity={o} />)}
      {lines.map(({ alpha, points }) => (
        <path key={alpha.toFixed(4)} d={`M${points.map((pt) => `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join("L")}`} fill="none" stroke={P.meridian.stroke} strokeOpacity={P.meridian.opacity} strokeWidth="1.4" />
      ))}
    </>
  );
}

/** Between buildings: slim gilt finials (a stem with a diamond), growing along the radial direction. */
export function environment({ gaps, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  return (
    <>
      {gaps.map((a) => {
        const s = a.scale;
        const len = (12 + ((a.index * 37 + 5) % 7)) * s;
        return (
          <g key={a.id} transform={`translate(${a.x} ${a.y}) rotate(${(a.angle * 180) / Math.PI})`}>
            <line x1="0" y1="0" x2={len} y2="0" stroke={P.gilt} strokeWidth={1.2 * s} />
            <polygon points={`${len},0 ${len + 3 * s},${-2.6 * s} ${len + 6 * s},0 ${len + 3 * s},${2.6 * s}`} fill="url(#dc-gold)" />
          </g>
        );
      })}
    </>
  );
}
