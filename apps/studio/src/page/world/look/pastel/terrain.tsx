import { GROUND_MARGIN } from "../../layout/corner.js";
import { longitudes, type Planet } from "../../layout/geometry.js";
import { EXTRUDE } from "../../primitives/box.js";
import { mixValue } from "../mix.js";
import type { SceneContext } from "../skin.js";
import { paletteOf } from "./palette.js";

/**
 * How far the ground reaches into the picture (px): the depth of the deepest building (a building's depth is at most 44 px). The camera looks slightly down, so the planet's grass is not
 * only the thin rim of the cut-away slab but a surface that runs back, up and to the right, beyond it; every building stands on that surface, never on the rim's edge alone.
 */
export const GROUND_DEPTH = 44;

/** The planet as it is drawn: past the circle the objects stand on, by the ground they need under them. */
export const drawnPlanet = (planet: Planet): Planet => ({ ...planet, r: planet.r + GROUND_MARGIN });

/** The grass-ground's circles, as offsets (0..1 of `reach`) along the camera's depth direction. */
const SWEEP = Array.from({ length: 9 }, (_, i) => (i + 1) / 9);

/** How far the hiding body shrinks into the planet (px) as `reach` falls to 0: far enough that nothing of a building that has come round to the limb is hidden any more. */
const SINK = 100;

/**
 * What hides a thing behind the planet: its body and the ground that reaches back from it (none with `surface`). With `reach` 1 it is exactly the terrain's silhouette; as `reach` falls to 0
 * the ground's reach and the body itself shrink away, so a building that comes round to the limb is uncovered a little at a time, all of it, and is whole when it crosses over. Black, for a mask.
 */
export function cover({ planet, surface = 0 }: SceneContext, reach: number) {
  const back = GROUND_DEPTH * (1 - surface) * reach;
  // whole, it is the planet as drawn; sunk, it is as far under the circle the objects stand on as before the ground grew
  const r = planet.r + GROUND_MARGIN * reach - SINK * (1 - reach);
  return (
    <>
      {back < 1 ? null : SWEEP.map((f) => <circle key={f} cx={planet.cx + EXTRUDE.x * back * f} cy={planet.cy + EXTRUDE.y * back * f} r={r} fill="#000" />)}
      <circle cx={planet.cx} cy={planet.cy} r={r} fill="#000" />
    </>
  );
}

// Terrain: the planet as a cut-away island, like the sample's slab. Concentric flat bands (grass, soil, deep, core) read as the
// faces of the slab seen side-on. Pale longitude lines on the near hemisphere are the only thing that moves when the planet
// turns: they sweep left (entering a folder) or right (going back), which is what makes the rotation readable on a plain sphere.
export function terrain({ planet: standing, params, view, spin, longitudeStep, theme, sky, season, surface = 0 }: SceneContext) {
  const planet = drawnPlanet(standing);
  const { ground, meridian, sky: skyColors } = paletteOf(theme, sky, season);
  // With `surface` (Ongoing) the strata sink out of sight: the grass rim thickens until it covers the whole visible part of the planet.
  const sink = (inset: number, depth: number): number => inset + (depth * planet.r - inset) * surface;
  const bands: [number, string][] = [[0, ground.grass], [sink(18, 0.8), ground.soil], [sink(60, 0.86), ground.deep], [sink(150, 0.92), ground.core]];
  const lines = longitudes(params, view, spin, longitudeStep, standing);
  // The grass surface behind the rim: the planet's circle carried back along the camera's depth direction. Drawn first, so the slab's own faces stay in front of it; buildings, drawn
  // later, then grow from this ground. (Not with `surface`, Ongoing's view from above, where the grass already covers everything.)
  const top = String(mixValue(ground.grass, "#ffffff", 0.12));
  const reach = GROUND_DEPTH * (1 - surface);
  const sweep = reach < 1 ? [] : Array.from({ length: 9 }, (_, i) => (i + 1) / 9);
  return (
    <>
      {sweep.map((f) => <circle key={f} cx={planet.cx + EXTRUDE.x * reach * f} cy={planet.cy + EXTRUDE.y * reach * f} r={planet.r} fill={top} />)}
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
