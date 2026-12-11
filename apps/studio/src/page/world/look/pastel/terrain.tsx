import { longitudes } from "../../layout/geometry.js";
import type { SceneContext } from "../skin.js";
import { paletteOf } from "./palette.js";

// Terrain: the planet as a cut-away island, like the sample's slab. Concentric flat bands (grass, soil, deep, core) read as the
// faces of the slab seen side-on. Pale longitude lines on the near hemisphere are the only thing that moves when the planet
// turns: they sweep left (entering a folder) or right (going back), which is what makes the rotation readable on a plain sphere.
export function terrain({ planet, params, view, spin, longitudeStep, theme, sky, season, surface = 0 }: SceneContext) {
  const { ground, meridian, sky: skyColors } = paletteOf(theme, sky, season);
  // With `surface` (Ongoing) the strata sink out of sight: the grass rim thickens until it covers the whole visible part of the planet.
  const sink = (inset: number, depth: number): number => inset + (depth * planet.r - inset) * surface;
  const bands: [number, string][] = [[0, ground.grass], [sink(18, 0.8), ground.soil], [sink(60, 0.86), ground.deep], [sink(150, 0.92), ground.core]];
  const lines = longitudes(params, view, spin, longitudeStep, planet);
  return (
    <>
      {surface > 0.01 ? <circle cx={planet.cx} cy={planet.cy} r={planet.r + 15} fill={skyColors.haloInner} opacity={surface} /> : null}
      {bands.map(([inset, fill], i) => <circle key={i} cx={planet.cx} cy={planet.cy} r={planet.r - inset} fill={fill} />)}
      {lines.map(({ alpha, points }) => (
        <path
          key={alpha.toFixed(4)}
          d={`M${points.map((pt) => `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join("L")}`}
          fill="none"
          stroke={meridian.stroke}
          strokeOpacity={meridian.opacity * (1 - surface)}
          strokeWidth="2.4"
        />
      ))}
    </>
  );
}
