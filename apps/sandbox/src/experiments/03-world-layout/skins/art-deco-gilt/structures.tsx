import type { Placed } from "../../geometry.js";
import { fitLabel } from "../../labelFit.js";
import type { SceneContext } from "../../skin.js";
import { clamp, frameOf, sidesOf } from "../shared/box.js";
import { measureText } from "../shared/text.js";
import { doorOf, fadeStyle, windowSet } from "../shared/windows.js";
import { fonts, paletteOf } from "./palette.js";

// Buildings and billboards for Art Deco gilt.
//
// A building is emerald lacquer with a fine gilt border, gilt pilasters across it at an even pitch (the floors), and a narrow window
// slit between each pair; at its tip it steps in three times (a Deco setback crown) and ends in a spire. Selection warms the slits to
// pale gold, in three waves, unless the folder is empty; an arched gilt-edged door at the base marks a folder that can be entered.
// A billboard is a gilt pole and a gold plaque (dark green lettering): the same plaque the labels use.

export const doorStart = (thickness: number): number => 4 + clamp(thickness * 0.26, 6, 12);

export function building(b: Placed, { selectedId, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const T = b.thickness;
  const alive = selectedId === b.id && !b.empty;
  const f = frameOf(b, clamp(T * 0.4, 6, 18));
  const door = doorOf(b);
  const plinth = door ? door.end + 6 : 8;
  const capLen = clamp(T * 0.5, 12, 24);
  const bodyLen = Math.max(0, b.length - capLen);
  const pitch = clamp(T * 0.36, 11, 17);
  const slit = Math.max(3, pitch * 0.34);
  const set = windowSet({ ...b, length: bodyLen }, { cellAlong: slit, cellAcross: T * 0.5, gapAlong: pitch - slit, gapAcross: 0, rows: 1, start: plinth + (pitch - slit) / 2, end: 6, haloPad: 1.3 });
  let pilasters = "";
  for (let x = plinth; x < bodyLen - 4; x += pitch) pilasters += `M${x.toFixed(1)} ${(-T / 2 + 2).toFixed(1)}v${(T - 4).toFixed(1)}`;
  const faceFill = { top: P.face.top, end: P.face.end, side: P.face.end } as const;
  // the stepped crown: three setbacks, each shorter and narrower
  const steps = [[0.4, 0.78], [0.33, 0.5], [0.27, 0.24]] as const;
  let at = bodyLen;
  const crown = steps.map(([lengthShare, thickShare], i) => {
    const x = at;
    const length = capLen * lengthShare;
    at += length;
    return <rect key={i} x={x} y={(-T * thickShare) / 2} width={length} height={T * thickShare} fill="url(#dc-emerald)" stroke="url(#dc-gold)" strokeWidth="0.8" />;
  });

  return (
    <>
      {sidesOf(f, 0, b.length, T / 2).map((s, i) => <polygon key={i} points={s.points} fill={faceFill[s.role]} />)}
      <g transform={f.transform}>
        <rect x="0" y={-T / 2} width={bodyLen} height={T} fill="url(#dc-emerald)" />
        <rect x="1.2" y={-T / 2 + 1.2} width={Math.max(0, bodyLen - 2.4)} height={T - 2.4} fill="none" stroke="url(#dc-gold)" strokeWidth="1" />
        <path d={pilasters} stroke={P.line} strokeWidth="0.7" strokeOpacity="0.8" fill="none" />
        <path d={set.dim} fill={P.win.dim} />
        {set.lit.map((d, wave) => (
          <g key={wave} style={fadeStyle(alive, wave, b.empty ? 0 : (sky?.ambientWindows ?? 0))}>
            <path d={set.halo[wave]} fill={P.win.halo} fillOpacity="0.28" />
            <path d={d} fill={P.win.lit} />
          </g>
        ))}
        {door ? <rect x={door.x} y={-door.height / 2} width={door.width} height={door.height} rx={door.width / 2} stroke="url(#dc-gold)" strokeWidth="0.9" style={{ fill: alive ? P.win.door : P.win.doorDark, transition: "fill 420ms ease-out" }} /> : null}
        {crown}
        <line x1={b.length} y1="0" x2={b.length + 9} y2="0" stroke="url(#dc-gold)" strokeWidth="1.3" />
        <polygon points={`${b.length + 9},0 ${b.length + 12},-2.4 ${b.length + 15},0 ${b.length + 12},2.4`} fill="url(#dc-gold)" />
      </g>
    </>
  );
}

export function billboard(b: Placed, { params, selectedId, openFileId, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const parts = b.parts ?? { pole: 0, panel: b.length };
  const T = b.thickness;
  const lit = selectedId === b.id || openFileId === b.id;
  const f = frameOf(b, clamp(T * 0.28, 4, 11));
  const x0 = parts.pole;
  const poleW = clamp(T * 0.16, 3, 5.5);
  const size = clamp(params.labelSize, 9, T * 0.42);
  const text = fitLabel(b.name, params.fileMaxChars, parts.panel - 22, (t) => measureText(t, size, 700, fonts.sans, 0.4));
  const faceFill = { top: P.plaque.top, end: P.plaque.end, side: P.plaque.end } as const;

  return (
    <>
      {sidesOf(f, x0, x0 + parts.panel, T / 2).map((s, i) => <polygon key={i} points={s.points} fill={faceFill[s.role]} />)}
      <g transform={f.transform}>
        <rect x="0" y={-poleW / 2} width={x0 + 3} height={poleW} fill="url(#dc-gold)" stroke={P.plaque.edge} strokeWidth="0.5" />
        <rect x="0" y={-poleW * 1.2} width="6" height={poleW * 2.4} fill="url(#dc-gold)" stroke={P.plaque.edge} strokeWidth="0.5" />
        <rect x={x0 - 4} y={-poleW * 1.2} width="7" height={poleW * 2.4} fill="url(#dc-gold)" stroke={P.plaque.edge} strokeWidth="0.5" />
        <rect x={x0 - 4} y={-T / 2 - 4} width={parts.panel + 8} height={T + 8} rx="3" fill={P.plaque.glow} style={{ opacity: lit ? 0.3 : 0, transition: "opacity 420ms ease-out" }} />
        <rect x={x0} y={-T / 2} width={parts.panel} height={T} fill="url(#dc-gold)" stroke={P.plaque.edge} strokeWidth="0.8" />
        <rect x={x0 + 2.6} y={-T / 2 + 2.6} width={Math.max(0, parts.panel - 5.2)} height={Math.max(0, T - 5.2)} fill="none" stroke={P.plaque.edge} strokeWidth="0.6" strokeOpacity="0.7" />
        <rect x={x0} y={-T / 2} width={parts.panel} height={T} fill={P.plaque.glow} style={{ opacity: lit ? 0.5 : 0, transition: "opacity 420ms ease-out" }} />
        <text x={x0 + parts.panel / 2} y="0.5" textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={fonts.sans} fontWeight="700" fontSize={size} letterSpacing="0.4" fill={P.plaque.text}>{text}</text>
      </g>
    </>
  );
}
