import { longitudes } from "../../geometry.js";
import type { SceneContext } from "../../skin.js";
import { paletteOf } from "./palette.js";

// Scenery for Architectural realism: sky, terrain, and the props between buildings.
//
// Sky: a graded sky that is brightest and warmest at the planet's horizon (left) and deepens toward the right, a sun's glow (a moon
// at night), soft blurred clouds (stars at night). Terrain: the planet as a cut-away of believable strata (paved rim, fill, rock,
// core) with a rim of atmosphere and a faint film grain, so the curvature has some material to it. Props: trees and street lamps.
// Everything shared (gradients, filters) is defined once, in the sky, with fixed ids.

export function background({ view, theme, sky, spin }: SceneContext) {
  const P = paletteOf(theme, sky);
  // with a time of day the glow follows the sun or moon (which the structure draws), and the static moon and stars are not drawn
  const cx = sky === undefined ? view.width * 0.7 : sky.focus.x;
  const cy = sky === undefined ? view.height * 0.4 : sky.focus.y;
  const span = view.width + 260;
  const wrap = (x: number): number => ((((x + 130) % span) + span) % span) - 130;
  const clouds: [number, number, number][] = [[0.5, 0.16, 90], [0.84, 0.6, 70], [0.6, 0.86, 80], [0.92, 0.2, 52]];
  return (
    <>
      <defs>
        <linearGradient id="ar-sky" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={P.sky[0]} />
          <stop offset="0.5" stopColor={P.sky[1]} />
          <stop offset="1" stopColor={P.sky[2]} />
        </linearGradient>
        <radialGradient id="ar-glow">
          <stop offset="0" stopColor={P.glow} />
          <stop offset="1" stopColor={P.glow} stopOpacity="0" />
        </radialGradient>
        {/* the curtain wall's glass: one reflected sky across the whole facade, top to bottom across the building */}
        <linearGradient id="ar-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={P.glass[0]} />
          <stop offset="0.55" stopColor={P.glass[1]} />
          <stop offset="1" stopColor={P.glass[2]} />
        </linearGradient>
        <linearGradient id="ar-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={P.night ? 0.16 : 0.34} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id="ar-soft" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="ar-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="7" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0.9 -0.25" />
        </filter>
      </defs>
      <rect width={view.width} height={view.height} fill="url(#ar-sky)" />
      <circle cx={cx} cy={cy} r={Math.min(view.width, view.height) * 0.55} fill="url(#ar-glow)" />
      {sky === undefined && P.night ? (
        <>
          {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 151 + 40) % view.width} cy={(i * 67 + 13) % (view.height * 0.8)} r={i % 6 === 0 ? 1.2 : 0.7} fill="#fff" opacity={0.25 + (i % 4) * 0.15} />)}
          <circle cx={cx} cy={cy} r="18" fill="#eef2ff" opacity="0.92" />
          <circle cx={cx + 6} cy={cy - 3} r="16" fill={P.sky[2]} opacity="0.12" />
        </>
      ) : (
        <g filter="url(#ar-soft)" opacity={sky === undefined ? 0.7 : 0.7 * (0.25 + 0.75 * sky.daylight)} fill={P.cloud}>
          {clouds.map(([x, y, w], i) => <ellipse key={i} cx={wrap(view.width * x - spin * 60 * (i % 2 === 0 ? 1 : 0.7))} cy={view.height * y} rx={w} ry={w * 0.09} />)}
        </g>
      )}
    </>
  );
}

export function terrain({ planet, params, view, spin, longitudeStep, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const bands: [number, string][] = [[0, P.ground.paving], [10, P.ground.fill], [46, P.ground.rock], [130, P.ground.core]];
  const lines = longitudes(params, view, spin, longitudeStep);
  return (
    <>
      <defs><clipPath id="ar-planet"><circle cx={planet.cx} cy={planet.cy} r={planet.r} /></clipPath></defs>
      {bands.map(([inset, fill]) => <circle key={inset} cx={planet.cx} cy={planet.cy} r={planet.r - inset} fill={fill} />)}
      <g clipPath="url(#ar-planet)">
        <rect x={Math.max(0, planet.cx + planet.r - 260)} y="0" width="270" height={view.height} filter="url(#ar-grain)" opacity={P.grain} style={{ mixBlendMode: "multiply" }} />
      </g>
      <circle cx={planet.cx} cy={planet.cy} r={planet.r + 2.5} fill="none" stroke={P.atmosphere} strokeWidth="5" />
      {lines.map(({ alpha, points }) => (
        <path key={alpha.toFixed(4)} d={`M${points.map((pt) => `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join("L")}`} fill="none" stroke={P.meridian.stroke} strokeOpacity={P.meridian.opacity} strokeWidth="1.6" />
      ))}
    </>
  );
}

/** Between buildings: round-canopied trees and street lamps, alternating. They grow along the radial direction and shrink with the depth cue. */
export function environment({ gaps, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  return (
    <>
      {gaps.map((a) => {
        const s = a.scale;
        const tree = a.index % 2 === 0;
        const r = (5 + ((a.index * 37 + 11) % 3)) * s;
        return (
          <g key={a.id} transform={`translate(${a.x} ${a.y}) rotate(${(a.angle * 180) / Math.PI})`}>
            {tree ? (
              <>
                <line x1="0" y1="0" x2={8 * s} y2="0" stroke={P.prop.trunk} strokeWidth={1.8 * s} />
                <circle cx={8 * s + r} cy="0" r={r} fill={P.prop.canopy} />
                <circle cx={8 * s + r - 1.5 * s} cy={-1.8 * s} r={r * 0.55} fill={P.prop.canopyHigh} opacity="0.55" />
              </>
            ) : (
              <>
                <line x1="0" y1="0" x2={17 * s} y2="0" stroke={P.prop.lamp} strokeWidth={1.4 * s} />
                {P.night ? <circle cx={19 * s} cy="0" r={7 * s} fill={P.prop.lampLight} opacity="0.28" /> : null}
                <rect x={16 * s} y={-2.2 * s} width={4.4 * s} height={4.4 * s} rx={1 * s} fill={P.prop.lampLight} stroke={P.prop.lamp} strokeWidth={0.8 * s} />
              </>
            )}
          </g>
        );
      })}
    </>
  );
}
