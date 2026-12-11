import type { Placed } from "../../geometry.js";
import { fitLabel, MIN_LABEL_ROOM } from "../../labelFit.js";
import type { SceneContext } from "../../skin.js";
import { measureText } from "../shared/text.js";
import { fonts, paletteOf } from "./palette.js";
import { doorStart } from "./structures.js";

// Label: a gilded plaque, dark green lettering on brushed gold with a hairline edge: the most legible pairing this style has. It lies
// along the building from its base (past the door) outward, using its whole length; cut with "..." only if still too long.
export function label(b: Placed, { params, theme, sky }: SceneContext, name: string) {
  const Q = paletteOf(theme, sky).plaque;
  const size = params.labelSize;
  const weight = 700;
  const tracking = 0.5;
  const h = size + 9;
  const pad = 18;
  const start = b.empty ? 8 : doorStart(b.thickness) + 6;
  const room = Math.max(MIN_LABEL_ROOM, b.length - start - 8);
  const text = fitLabel(name, Number.POSITIVE_INFINITY, room - pad, (t) => measureText(t, size, weight, fonts.sans, tracking));
  const w = measureText(text, size, weight, fonts.sans, tracking) + pad;
  return (
    <g opacity={b.opacity} transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
      <rect x={start} y={-h / 2 + 2} width={w} height={h} rx="1.5" fill={Q.shadow} />
      <rect x={start} y={-h / 2} width={w} height={h} rx="1.5" fill="url(#dc-gold)" stroke={Q.edge} strokeWidth="0.8" />
      <text x={start + w / 2} y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={fonts.sans} fontWeight={weight} fontSize={size} letterSpacing={tracking} fill={Q.text}>{text}</text>
    </g>
  );
}
