import { hashId, type Placed } from "../../geometry.js";
import { fitLabel } from "../../labelFit.js";
import type { SceneContext } from "../../skin.js";
import { clamp } from "../shared/box.js";
import { readable } from "../shared/mix.js";
import { measureText } from "../shared/text.js";
import { doorOf, fadeStyle, windowSet } from "../shared/windows.js";
import { fonts, paletteOf } from "./palette.js";

// Buildings and billboards for Frosted glass.
//
// A building is a pane of frosted glass: a rounded translucent slab (milk, a tint chosen by hash, a diagonal sheen) with a bright edge
// and a soft offset shadow, and a row of slender floor slats along it. The aurora shows through. Selection warms the slats to a soft
// glow, in three waves, unless the folder is empty; a small pale door at the base marks a folder that can be entered. A billboard is a
// thin luminous pole with a smaller pane for the filename.

export const doorStart = (thickness: number): number => 4 + clamp(thickness * 0.26, 6, 12);

export function building(b: Placed, { selectedId, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const T = b.thickness;
  const alive = selectedId === b.id && !b.empty;
  const door = doorOf(b);
  const r = Math.min(9, T / 3.2);
  const tint = P.pane.tints[hashId(b.id) % P.pane.tints.length]!;
  const pitch = clamp(T * 0.3, 9, 15);
  const slat = clamp(pitch * 0.4, 3, 6);
  const set = windowSet(b, { cellAlong: slat, cellAcross: Math.max(8, T - 20), gapAlong: pitch - slat, gapAcross: 0, rows: 1, start: (door ? door.end + 8 : 12), end: 10, haloPad: 2 });

  return (
    <g transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
      <rect x="0" y={-T / 2 + 5} width={b.length} height={T} rx={r} fill={P.pane.shadow} />
      <rect x="0" y={-T / 2} width={b.length} height={T} rx={r} fill={P.pane.milk} />
      <rect x="0" y={-T / 2} width={b.length} height={T} rx={r} fill={tint} />
      <rect x="0" y={-T / 2} width={b.length} height={T} rx={r} fill="url(#fg-sheen)" />
      <path d={set.dim} fill={P.win.dim} />
      {set.lit.map((d, wave) => (
        <g key={wave} style={fadeStyle(alive, wave, b.empty ? 0 : (sky?.ambientWindows ?? 0))}>
          <path d={set.halo[wave]} fill={P.win.halo} fillOpacity="0.32" />
          <path d={d} fill={P.win.lit} />
        </g>
      ))}
      {door ? <rect x={door.x} y={-door.height / 2} width={door.width} height={door.height} rx={door.width / 2} style={{ fill: alive ? P.win.door : P.win.doorDark, transition: "fill 420ms ease-out" }} /> : null}
      <rect x="0.5" y={-T / 2 + 0.5} width={Math.max(0, b.length - 1)} height={T - 1} rx={r} fill="none" stroke={P.pane.edge} strokeWidth="1" />
    </g>
  );
}

export function billboard(b: Placed, { params, selectedId, openFileId, theme, sky }: SceneContext) {
  const P = paletteOf(theme, sky);
  const parts = b.parts ?? { pole: 0, panel: b.length };
  const T = b.thickness;
  const lit = selectedId === b.id || openFileId === b.id;
  const x0 = parts.pole;
  const r = Math.min(8, T / 3);
  const tint = P.pane.tints[hashId(b.id) % P.pane.tints.length]!;
  const size = clamp(params.labelSize, 9, T * 0.42);
  const text = fitLabel(b.name, params.fileMaxChars, parts.panel - 24, (t) => measureText(t, size, 600, fonts.rounded));

  return (
    <g transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
      <line x1="2" y1="0" x2={x0 + 2} y2="0" stroke={P.pane.edge} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="3" cy="0" r="3.4" fill={P.pane.edge} />
      <rect x={x0} y={-T / 2 + 4} width={parts.panel} height={T} rx={r} fill={P.pane.shadow} />
      <rect x={x0 - 3} y={-T / 2 - 3} width={parts.panel + 6} height={T + 6} rx={r + 2} fill={P.sign.halo} style={{ opacity: lit ? 0.3 : 0, transition: "opacity 420ms ease-out" }} />
      <rect x={x0} y={-T / 2} width={parts.panel} height={T} rx={r} fill={P.pane.milk} />
      <rect x={x0} y={-T / 2} width={parts.panel} height={T} rx={r} fill={tint} />
      <rect x={x0} y={-T / 2} width={parts.panel} height={T} rx={r} style={{ fill: P.sign.lit, opacity: lit ? 1 : 0, transition: "opacity 420ms ease-out" }} />
      <rect x={x0} y={-T / 2} width={parts.panel} height={T} rx={r} fill="url(#fg-sheen)" />
      <rect x={x0 + 0.5} y={-T / 2 + 0.5} width={Math.max(0, parts.panel - 1)} height={T - 1} rx={r} fill="none" stroke={P.pane.edge} strokeWidth="1" />
      <text x={x0 + parts.panel / 2} y="0.5" textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={fonts.rounded} fontWeight="600" fontSize={size} style={{ fill: lit ? readable(P.sign.litText, P.sign.lit) : readable(P.sign.text, P.plate.fill), transition: "fill 420ms ease-out" }}>{text}</text>
    </g>
  );
}
