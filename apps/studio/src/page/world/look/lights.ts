import { hashId, type Placed } from "../layout/geometry.js";
import { clamp, rectPath } from "../primitives/box.js";

// Shared by the skins: the windows of a building and its door, and the "lights come on" behaviour.
//
// The structure decides WHEN windows light (selected and not empty); this module lays out WHERE they are, in three waves so a
// skin can light them a fraction of a second apart. A skin chooses the cell shape and colours. All cells of a kind are joined
// into ONE path, so a building costs a handful of DOM nodes however many windows it has.

export const WAVES = 3;

export interface WindowSpec {
  /** Cell size along the building and across it (px), and the gaps between cells. */
  cellAlong: number;
  cellAcross: number;
  gapAlong: number;
  gapAcross: number;
  /** Cells across the building's thickness. */
  rows: number;
  /** Free space kept at the base end (after the door) and at the tip end. */
  start: number;
  end: number;
  /** How much a lit cell's halo grows on every side. */
  haloPad: number;
}

export interface WindowSet {
  /** Every cell (the unlit state). A few cells are left out on purpose, so a lit building still has some dark panes. */
  dim: string;
  /** The same cells split into waves, for the lit state. */
  lit: string[];
  halo: string[];
}

export function windowSet(b: Placed, spec: WindowSpec): WindowSet {
  const h = hashId(b.id);
  const total = spec.rows * spec.cellAcross + (spec.rows - 1) * spec.gapAcross;
  const pitch = spec.cellAlong + spec.gapAlong;
  const cols = Math.max(0, Math.floor((b.length - spec.start - spec.end + spec.gapAlong) / pitch));
  let dim = "";
  const lit = Array.from({ length: WAVES }, () => "");
  const halo = Array.from({ length: WAVES }, () => "");
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < spec.rows; r++) {
      if ((h + c * 13 + r * 5) % 7 === 0) continue;
      const x = spec.start + c * pitch;
      const y = -total / 2 + r * (spec.cellAcross + spec.gapAcross);
      const wave = (c + r * 2 + h) % WAVES; // spread across columns, so even a one-row building has windows in every wave
      const cell = rectPath(x, y, spec.cellAlong, spec.cellAcross);
      dim += cell;
      lit[wave] += cell;
      halo[wave] += rectPath(x - spec.haloPad, y - spec.haloPad, spec.cellAlong + 2 * spec.haloPad, spec.cellAcross + 2 * spec.haloPad);
    }
  }
  return { dim, lit, halo };
}

/** How much of the ambient night glow each wave takes: two thirds of the windows glow softly at night, one third stays dark. */
const AMBIENT_SHARE = [1, 0.7, 0] as const;

/**
 * The lit waves fade in a fraction of a second apart when the building comes alive, and go out together and quickly. `ambient` (0..1,
 * time-of-day mode only, and 0 for an empty folder) is the soft glow some windows keep at night without anyone hovering: it eases with
 * the hour, and a selected building still lights fully.
 */
export const fadeStyle = (alive: boolean, wave: number, ambient = 0): { opacity: number; transition: string } => ({
  opacity: alive ? 1 : ambient * AMBIENT_SHARE[wave]!,
  transition: `opacity ${alive ? 560 : 240}ms ease-out ${alive ? wave * 130 : 0}ms`,
});

/** A folder's door: a small mark at the base showing it can be entered. Empty folders have none, and neither do folders whose contents are unknown. */
export function doorOf(b: Placed): { width: number; height: number; x: number; end: number } | null {
  if (b.empty || b.unknown === true) return null;
  const width = clamp(b.thickness * 0.26, 6, 12);
  return { width, height: clamp(b.thickness * 0.52, 12, 28), x: 4, end: 4 + width };
}
