import { hashId, type Placed } from "../../layout/geometry.js";
import { fitLabel, onPlate } from "../../primitives/text.js";
import type { SceneContext } from "../skin.js";
import { clamp, frameOf, sidesOf } from "../../primitives/box.js";
import { readable } from "../mix.js";
import { measureText } from "../../primitives/text.js";
import { paletteOf } from "./palette.js";

// Billboard (a Markdown file): a thin pole and a landscape panel, flat-shaded like the buildings. Because the world is seen from the
// side, "up" is radially outward, so the panel is attached to the pole by its SHORTER side and its long side runs radially outward,
// leaving horizontal room for the filename. The same fixed extrusion as the buildings gives the panel a lighter top face and a darker
// end face. The filename is painted on the screen along the panel; it is fitted to the panel by measurement, ending in "...".
//
// The screen is dim, and warms up (with a faint flat halo) when the billboard is selected or its document is open.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

export function billboard(b: Placed, { params, selectedId, openFileId, theme, sky, season }: SceneContext) {
  const P = paletteOf(theme, sky, season);
  const parts = b.parts ?? { pole: 0, panel: b.length };
  const T = b.thickness; // the panel's short side
  const sign = P.signs[hashId(b.id) % P.signs.length]!;
  const lit = selectedId === b.id || openFileId === b.id;
  const f = frameOf(b, clamp(T * 0.3, 4, 12));
  const x0 = parts.pole; // where the panel's short side meets the pole
  const faceFill = { top: sign.top, end: sign.side, side: sign.side } as const;
  const poleW = clamp(T * 0.17, 3, 6);
  const inset = clamp(T * 0.1, 2.5, 4);
  const pad = 10;
  const size = clamp(params.labelSize, 9, T * 0.42);
  const text = fitLabel(b.name, params.fileMaxChars, parts.panel - 2 * inset - 2 * pad, (t) => measureText(t, size, 600, font));

  const screen = lit ? P.screen.lit : P.screen.unlit;
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : readable(P.screen.textUnlit, P.screen.unlit);

  return (
    <>
      {sidesOf(f, x0, x0 + parts.panel, T / 2).map((s, i) => <polygon key={i} points={s.points} fill={faceFill[s.role]} />)}
      <g transform={f.transform}>
        {/* pole, with a footing at the surface and a collar where the panel's short side meets it */}
        <rect x="0" y={-poleW / 2} width={x0 + 3} height={poleW} fill={sign.pole} />
        <rect x="0" y={-poleW * 1.1} width="5" height={poleW * 2.2} fill={sign.pole} />
        <rect x={x0 - 4} y={-poleW * 1.1} width="6" height={poleW * 2.2} fill={sign.pole} />
        {/* the panel: frame, then the screen */}
        <rect x={x0} y={-T / 2} width={parts.panel} height={T} fill={sign.frame} />
        <rect x={x0 + inset} y={-T / 2 + inset} width={Math.max(0, parts.panel - 2 * inset)} height={Math.max(0, T - 2 * inset)} rx="1.5" style={{ fill: lit ? P.screen.lit : P.screen.unlit, transition: "fill 420ms ease-out" }} />
        <rect x={x0 - 4} y={-T / 2 - 4} width={parts.panel + 8} height={T + 8} rx="4" fill={P.screen.halo} style={{ opacity: lit ? 0.28 : 0, transition: "opacity 420ms ease-out" }} />
        <text x={x0 + parts.panel / 2} y="0.5" textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={font} fontWeight="600" fontSize={size} style={{ fill: ink, transition: "fill 420ms ease-out", ...onPlate(screen, ink) }}>{text}</text>
      </g>
    </>
  );
}
