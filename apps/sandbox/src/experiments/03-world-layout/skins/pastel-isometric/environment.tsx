import type { SceneContext } from "../../skin.js";
import { paletteOf } from "./palette.js";

// Accents / environment: flat two-tone cones (the sample's trees) planted at the structure's gap anchors, between buildings.
// They grow along the radial direction at their spot, so they follow the curvature, and shrink with the depth cue as the
// planet turns. Anchors only exist where the gap is wide enough.
//
// Seasons: about a third of the trees are of the palette's SECOND kind (blossom in spring, gold in autumn, frosted in winter), so a
// season is a mix of trees and not one colour; in winter every tree also wears a small cap of snow.
const third = (n: number): boolean => (((n * 5 + 2) % 3) + 3) % 3 === 0;

export function environment({ gaps, params, theme, sky, season }: SceneContext) {
  const { tree, treeAlt, snow } = paletteOf(theme, sky, season);
  const w = Math.min(14, (params.spacing - params.thickness) * 0.55);
  return (
    <>
      {gaps.map((a) => {
        const h = (18 + ((a.index * 37 + 55) % 11)) * a.scale;
        const half = (w * a.scale) / 2;
        const t = third(a.index) ? treeAlt : tree;
        return (
          <g key={a.id} transform={`translate(${a.x} ${a.y}) rotate(${(a.angle * 180) / Math.PI})`}>
            <polygon points={`0,${-half} ${h},0 0,0`} fill={a.index % 2 === 0 ? t.light : t.mid} />
            <polygon points={`0,0 ${h},0 0,${half}`} fill={a.index % 2 === 0 ? t.mid : t.dark} />
            {snow > 0.02 ? <polygon points={`${h * 0.52},${-half * 0.48} ${h},0 ${h * 0.52},${half * 0.48}`} fill="#f7fbfe" opacity={snow * 0.95} /> : null}
          </g>
        );
      })}
    </>
  );
}
