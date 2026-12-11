import type { Placed } from "../../geometry.js";
import { fitLabel, MIN_LABEL_ROOM } from "../../labelFit.js";
import type { SceneContext } from "../../skin.js";
import { readable } from "../shared/mix.js";
import { measureText } from "../shared/text.js";
import { fonts, paletteOf } from "./palette.js";
import { doorStart } from "./structures.js";

// Label: a frosted plate. A near-opaque rounded pill (white by day, deep violet at night) with soft rounded lettering, so contrast
// stays high however busy the aurora behind is. It lies along the building from its base (past the door) outward, using its whole
// length; cut with "..." only if still too long.
export function label(b: Placed, { params, theme, sky }: SceneContext, name: string) {
  const L = paletteOf(theme, sky).plate;
  const size = params.labelSize;
  const weight = 600;
  const h = size + 9;
  const pad = 18;
  const start = b.empty ? 8 : doorStart(b.thickness) + 6;
  const room = Math.max(MIN_LABEL_ROOM, b.length - start - 8);
  const text = fitLabel(name, Number.POSITIVE_INFINITY, room - pad, (t) => measureText(t, size, weight, fonts.rounded));
  const w = measureText(text, size, weight, fonts.rounded) + pad;
  return (
    <g opacity={b.opacity} transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
      <rect x={start} y={-h / 2 + 2.5} width={w} height={h} rx={h / 2} fill={L.shadow} />
      <rect x={start} y={-h / 2} width={w} height={h} rx={h / 2} fill={L.fill} />
      <text x={start + w / 2} y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={fonts.rounded} fontWeight={weight} fontSize={size} fill={readable(L.text, L.fill)}>{text}</text>
    </g>
  );
}
