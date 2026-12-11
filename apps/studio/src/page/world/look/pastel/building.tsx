import { hashId, type Placed } from "../../layout/geometry.js";
import type { SceneContext } from "../skin.js";
import { clamp, frameOf, sidesOf } from "../../primitives/box.js";
import { doorOf, fadeStyle, windowSet } from "../lights.js";
import { paletteOf } from "./palette.js";

// Building: a flat-shaded isometric box. The placed building supplies the FRONT face (a rotated rectangle along its radial
// direction). The camera is fixed, so every building is extruded by the same screen vector (up and to the right, 30 degrees):
// that reveals a lighter top face and a darker end face, with no outlines.
//
// Selection is shown ONLY by the windows. Unselected: dark, unlit panes. Selected: the windows light up warm cream with a faint flat
// halo, in three waves a fraction of a second apart so the building seems to wake up; when the selection moves away they go out
// quickly together. An EMPTY folder (no subfolders, no Markdown files) never lights, even when selected: the dark windows alone say
// "nothing here", with no badge or icon. A folder with something inside has a small door at its base (it can be entered); the
// door glows with the windows.

// A folder whose contents are UNKNOWN (Story v2/008, F-6, DEP-1) is the same box with its colours softened, a dashed outline, no door and windows that stay dark even
// when selected: the baseline's own way of saying "no information" (the beacon's dashed ring, the certificate's dashed place), visibly unlike an empty folder, which is solid.

/** Where (px from the base) a folder's door ends: labels start past it. */
export const doorStart = (thickness: number): number => 4 + clamp(thickness * 0.26, 6, 12);

export function building(b: Placed, { selectedId, theme, sky, season }: SceneContext) {
  const P = paletteOf(theme, sky, season);
  const T = b.thickness;
  const h = hashId(b.id);
  const tone = P.tones[h % P.tones.length]!;
  const unknown = b.unknown === true;
  const alive = selectedId === b.id && !b.empty && !unknown; // an empty folder, and one whose contents are unknown, stay dark even when selected
  const f = frameOf(b, clamp(T * 0.55, 10, 44));
  const door = doorOf(b);
  const win = clamp(T * 0.17, 4, 9);
  const set = windowSet(b, {
    cellAlong: win * 1.15, cellAcross: win, gapAlong: win * 2.3 - win * 1.15, gapAcross: win,
    rows: Math.max(1, Math.floor((T - 10) / (win * 2))), start: 14 + (door ? door.width + 4 : 0), end: 10, haloPad: win * 0.45,
  });
  const faceFill = { top: tone.top, end: tone.side, side: tone.side } as const;

  return (
    <>
      <g opacity={unknown ? 0.5 : undefined}>
        {sidesOf(f, 0, b.length, T / 2).map((s, i) => <polygon key={i} points={s.points} fill={faceFill[s.role]} />)}
      </g>
      <g transform={f.transform}>
        <rect x="0" y={-T / 2} width={b.length} height={T} fill={tone.front} opacity={unknown ? 0.5 : undefined} />
        {unknown ? <rect x="1" y={-T / 2 + 1} width={Math.max(0, b.length - 2)} height={Math.max(0, T - 2)} fill="none" stroke={tone.dim} strokeWidth="2" strokeDasharray="6 4" /> : null}
        <path d={set.dim} fill={tone.dim} />
        {set.lit.map((d, wave) => (
          <g key={wave} style={fadeStyle(alive, wave, b.empty || unknown ? 0 : (sky?.ambientWindows ?? 0))}>
            <path d={set.halo[wave]} fill={P.lit.halo} fillOpacity="0.3" />
            <path d={d} fill={P.lit.window} />
          </g>
        ))}
        {door ? <rect x={door.x} y={-door.height / 2} width={door.width} height={door.height} rx="2" style={{ fill: alive ? P.lit.door : P.lit.doorDark, transition: "fill 420ms ease-out" }} /> : null}
      </g>
    </>
  );
}
