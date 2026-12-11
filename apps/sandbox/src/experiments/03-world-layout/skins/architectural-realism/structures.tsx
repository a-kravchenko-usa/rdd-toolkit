import type { Placed } from "../../geometry.js";
import { fitLabel } from "../../labelFit.js";
import type { SceneContext } from "../../skin.js";
import { clamp, frameOf, sidesOf } from "../shared/box.js";
import { readable } from "../shared/mix.js";
import { measureText } from "../shared/text.js";
import { doorOf, fadeStyle, windowSet } from "../shared/windows.js";
import { fonts, paletteOf } from "./palette.js";

// Buildings and billboards for Architectural realism.
//
// A building is a curtain-wall tower lying along its radial axis: an aluminium frame, a grid of glass cells (floors run across the
// building, one cell wide each), a pale concrete top and a darker concrete end, a concrete plinth with a glazed lobby at the base, and
// a plant room and mast at the tip. The glass shows ONE reflected sky across the whole facade plus a soft sheen. Selection lights the
// cells with warm interiors (in three waves), unless the folder is empty. A billboard is a steel pole with a dark-framed screen.

const doorSpan = (b: Placed): number => {
  const door = doorOf(b);
  return door === null ? 8 : door.end + 6;
};

export const doorStart = (thickness: number): number => 4 + clamp(thickness * 0.26, 6, 12);

export function building(b: Placed, { selectedId, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const T = b.thickness;
  const alive = selectedId === b.id && !b.empty;
  const f = frameOf(b, clamp(T * 0.4, 6, 20));
  const door = doorOf(b);
  const plinth = doorSpan(b);
  const pitch = clamp(T * 0.3, 8, 15);
  const rows = Math.max(2, Math.round((T - 8) / (T >= 50 ? 14 : 11)));
  const gap = 2.2;
  const set = windowSet(b, {
    cellAlong: pitch - 2.6, gapAlong: 2.6, cellAcross: (T - 8 - (rows - 1) * gap) / rows, gapAcross: gap,
    rows, start: plinth + 4, end: 16, haloPad: 1.4,
  });
  const faceFill = { top: P.concrete.top, end: P.concrete.end, side: P.concrete.end } as const;
  const crown = clamp(T * 0.5, 8, 22);

  return (
    <>
      {sidesOf(f, 0, b.length, T / 2).map((s, i) => <polygon key={i} points={s.points} fill={faceFill[s.role]} />)}
      <g transform={f.transform}>
        <rect x="0" y={-T / 2} width={b.length} height={T} fill={P.frame} />
        <rect x="0" y={-T / 2} width={plinth} height={T} fill={P.concrete.plinth} />
        <path d={set.dim} fill="url(#ar-glass)" />
        <rect x={plinth} y={-T / 2} width={Math.max(0, b.length - plinth)} height={T / 2} fill="url(#ar-sheen)" />
        {set.lit.map((d, wave) => (
          <g key={wave} style={fadeStyle(alive, wave, b.empty ? 0 : (sky?.ambientWindows ?? 0))}>
            <path d={set.halo[wave]} fill={P.lit.halo} fillOpacity="0.32" />
            <path d={d} fill={P.lit.window} />
          </g>
        ))}
        {door ? <rect x={door.x} y={-door.height / 2} width={door.width} height={door.height} rx="1" style={{ fill: alive ? P.lit.door : P.lit.doorDark, transition: "fill 420ms ease-out" }} /> : null}
        {/* plant room and mast at the tip */}
        <rect x={Math.max(plinth, b.length - crown - 3)} y={-T * 0.26} width={crown} height={T * 0.52} fill={P.concrete.end} />
        <line x1={b.length} y1="0" x2={b.length + 11} y2="0" stroke={P.steel} strokeWidth="1.3" />
      </g>
    </>
  );
}

export function billboard(b: Placed, { params, selectedId, openFileId, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const parts = b.parts ?? { pole: 0, panel: b.length };
  const T = b.thickness;
  const lit = selectedId === b.id || openFileId === b.id;
  const f = frameOf(b, clamp(T * 0.26, 4, 10));
  const x0 = parts.pole;
  const poleW = clamp(T * 0.15, 3, 5.5);
  const inset = clamp(T * 0.09, 2.5, 3.6);
  const size = clamp(params.labelSize, 9, T * 0.42);
  const text = fitLabel(b.name, params.fileMaxChars, parts.panel - 2 * inset - 20, (t) => measureText(t, size, 600, fonts.sans));
  const faceFill = { top: P.concrete.top, end: P.concrete.end, side: P.concrete.end } as const;

  return (
    <>
      {sidesOf(f, x0, x0 + parts.panel, T / 2).map((s, i) => <polygon key={i} points={s.points} fill={faceFill[s.role]} />)}
      <g transform={f.transform}>
        <rect x="0" y={-poleW / 2} width={x0 + 3} height={poleW} fill={P.steel} />
        <rect x="0" y={-poleW * 1.4} width="6" height={poleW * 2.8} fill={P.concrete.plinth} />
        <rect x={x0 - 4} y={-poleW * 1.1} width="6" height={poleW * 2.2} fill={P.steel} />
        <rect x={x0} y={-T / 2} width={parts.panel} height={T} fill={P.sign.frame} />
        <rect x={x0 - 4} y={-T / 2 - 4} width={parts.panel + 8} height={T + 8} rx="3" fill={P.sign.halo} style={{ opacity: lit ? 0.3 : 0, transition: "opacity 420ms ease-out" }} />
        <rect x={x0 + inset} y={-T / 2 + inset} width={Math.max(0, parts.panel - 2 * inset)} height={Math.max(0, T - 2 * inset)} style={{ fill: lit ? P.sign.lit : P.sign.unlit, transition: "fill 420ms ease-out" }} />
        <rect x={x0 + inset} y={-T / 2 + inset} width={Math.max(0, parts.panel - 2 * inset)} height={(T - 2 * inset) / 2} fill="url(#ar-sheen)" />
        <text x={x0 + parts.panel / 2} y="0.5" textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={fonts.sans} fontWeight="600" fontSize={size} style={{ fill: lit ? readable(P.sign.textLit, P.sign.lit) : readable(P.sign.textUnlit, P.sign.unlit), transition: "fill 420ms ease-out" }}>{text}</text>
      </g>
    </>
  );
}
