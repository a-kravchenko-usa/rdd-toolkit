import type { Placed } from "../../layout/geometry.js";
import { fitLabel, MIN_LABEL_ROOM, onPlate } from "../../primitives/text.js";
import type { SceneContext } from "../skin.js";
import { readable } from "../mix.js";
import { measureText } from "../../primitives/text.js";
import { doorStart } from "./building.js";
import { paletteOf } from "./palette.js";

// Label: a soft pill with a flat offset shadow, rounded type. It lies along the building, starting past the door at the base and
// running outward so it uses the building's whole length; it is fitted by real text measurement and cut with "..." only if the name
// is still longer. It fades as the building turns away.
const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

export function label(b: Placed, { params, theme, sky, season }: SceneContext, name: string) {
  const colors = paletteOf(theme, sky, season).label;
  const size = params.labelSize;
  const weight = 600;
  const h = size + 9;
  const pad = 18;
  const start = b.empty || b.unknown === true ? 8 : doorStart(b.thickness) + 6;
  const room = Math.max(MIN_LABEL_ROOM, b.length - start - 8);
  const text = fitLabel(name, Number.POSITIVE_INFINITY, room - pad, (t) => measureText(t, size, weight, font));
  const w = measureText(text, size, weight, font) + pad;
  const ink = readable(colors.text, colors.plate);
  return (
    <g opacity={b.opacity} transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
      <rect x={start} y={-h / 2 + 2.5} width={w} height={h} rx={h / 2} fill={colors.plateShadow} opacity="0.7" />
      <rect x={start} y={-h / 2} width={w} height={h} rx={h / 2} fill={colors.plate} />
      <text x={start + w / 2} y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight={weight} fontSize={size} fill={ink} style={onPlate(colors.plate, ink)}>{text}</text>
    </g>
  );
}
