/**
 * What stands on the planet: a folder (a building) or a Markdown file (a billboard). Only what the layout reads is named here, so a
 * consumer's richer nodes (the Sandbox's mock tree, later the observed project) fit without conversion.
 */
export interface WorldFolder {
  kind: "folder";
  id: string;
  name: string;
  /** Document volume: drives the building's length within its level. */
  docs: number;
  children: readonly unknown[];
  files: readonly unknown[];
  /** The consumer does not know what is inside (it could not be read, or was not read): the folder is neither empty nor enterable, and is drawn as such (Story v2/008, F-6). */
  unknown?: boolean;
}
export interface WorldFile { kind: "file"; id: string; name: string }
export type WorldEntry = WorldFolder | WorldFile;

// Pure layout maths for the world study. No React, no drawing: it only answers "where does each building or billboard stand, at what
// angle, and how big does it look". Buildings (folders) and billboards (Markdown files) stand on the same meridian, spaced by the same
// carousel step, so they scroll and turn together.
//
// Frame: screen pixels, x to the right, y down. The planet is a sphere whose centre lies far to the LEFT of the viewport, so only a
// shallow arc (`edge` pixels deep at the vertical middle) is visible. Buildings of a folder stand on one MERIDIAN (a half circle
// through the poles). A building at latitude `lat` (radians along that meridian, 0 = facing right, positive = below the middle) grows
// along the radial direction.
//
// The meridian has an azimuth `alpha` about the planet's vertical axis. With alpha = 0 it lies on the visible limb and everything
// is exactly the flat side view (the building at lat 0 is horizontal, the others fan with the curvature). Turning the planet changes
// alpha: the unit radial vector is u = (cos lat cos alpha, sin lat, cos lat sin alpha), z toward the viewer. Projection is
// orthographic (so the planet's silhouette never moves); depth is read from foreshortening, draw order and `scale`.

/** The tallest building of a level is always this share of the viewport's width; every other one is in proportion to its folder's size. */
export const TALLEST_SHARE = 0.25;
/** A folder with next to nothing in it still needs to be a visible stub (px). It is the only place the proportion gives way. */
export const MIN_BUILDING = 44;

/** The length of a folder's building: its size relative to the level's largest folder, that one being a quarter of the width. */
export const buildingLength = (docs: number, largest: number, viewWidth: number): number =>
  largest <= 0 ? MIN_BUILDING : Math.max(MIN_BUILDING, (docs / largest) * viewWidth * TALLEST_SHARE);

export interface LayoutParams {
  /** How far the planet protrudes into the viewport at the vertical middle (px). */
  edge: number;
  /** Planet radius (px). Larger = flatter edge. */
  radius: number;
  /** Building thickness, measured along the surface (px). */
  thickness: number;
  /** Distance between neighbouring buildings along the surface (px). */
  spacing: number;
  /** Folder labels always lie along their building, starting at its base and running outward; only their size is adjustable. */
  labelSize: number;
  /** Billboard (Markdown file): the supporting pole's length (px). */
  poleLength: number;
  /**
   * Billboard panel size. The panel is attached to the pole by its SHORTER side, so its longer dimension (`panelLength`) runs radially
   * outward and gives the filename room; `panelThickness` is the short side, measured along the surface.
   */
  panelLength: number;
  panelThickness: number;
  /** Cap on filename characters on a billboard (ellipsis included). */
  fileMaxChars: number;
}

export const defaultParams: LayoutParams = {
  edge: 150,
  radius: 1500,
  thickness: 46,
  spacing: 72,
  labelSize: 13,
  poleLength: 36,
  panelLength: 196,
  panelThickness: 34,
  fileMaxChars: 28,
};

export interface Viewport {
  width: number;
  height: number;
}

/** How a meridian is turned: azimuth (rad), depth-cue strength, and the label fade distance (rad). */
export interface Rotation {
  alpha: number;
  perspective: number;
  labelFade: number;
}
export const still: Rotation = { alpha: 0, perspective: 0, labelFade: 0.25 };

export interface Placed {
  /** Unique across the scene (the folder's or file's path). */
  id: string;
  /** "folder" is a building; "file" is a Markdown billboard. */
  kind: "folder" | "file";
  index: number;
  name: string;
  docs: number;
  /** True for a folder with neither subfolders nor Markdown files: it cannot be entered and its windows never light. Always false for a file, and for a folder whose contents are unknown. */
  empty: boolean;
  /** Present and true only for a folder whose contents are unknown (F-6): it is drawn apart from an empty folder, has no door and its windows never light. */
  unknown?: true;
  /** Billboards only: the projected lengths (px) of the pole and of the panel, which together make up `length`. */
  parts?: { pole: number; panel: number };
  /** Azimuth of its meridian (rad): 0 on the limb, > 0 toward the viewer, < 0 behind the horizon. */
  alpha: number;
  /** True while the building is on the far side of the planet (the planet body hides its base). */
  behind: boolean;
  /** How far in front of (> 0) or behind (< 0) the limb it stands, -1..1 (the depth component of its direction). Absent: 0, or -1 when `behind`. */
  depth?: number;
  /** Screen angle (rad) and length (px) of the projected building. */
  angle: number;
  length: number;
  /** Thickness after the depth cue (px): the building's, or the billboard panel's. */
  thickness: number;
  /** Depth-cue scale applied to the thickness (1 = none). */
  scale: number;
  /** Label visibility 0..1: labels fade as a building turns away from the limb. */
  opacity: number;
  /** How much of its height stands, when it is being built or taken down (live changes): the scene draws it grown from its base by this much. Absent = whole. */
  grow?: number;
  base: { x: number; y: number };
  tip: { x: number; y: number };
}

/** A spot on the surface in the gap between two buildings, where a skin may plant a prop (a tree, a rock). */
export interface Anchor {
  id: string;
  index: number;
  x: number;
  y: number;
  /** Screen angle (rad) of the radial direction at that spot. */
  angle: number;
  scale: number;
  behind: boolean;
  /** As on `Placed`: how far in front of (> 0) or behind (< 0) the limb, -1..1. */
  depth?: number;
}

/** How far behind the limb (-1..1) a placed item or anchor is: what it says, else -1 when `behind` and 0 when not. */
export const depthOf = (item: { behind: boolean; depth?: number }): number => item.depth ?? (item.behind ? -1 : 0);

export interface Planet {
  cx: number;
  cy: number;
  r: number;
}

export function planetOf(p: LayoutParams, view: Viewport): Planet {
  return { cx: p.edge - p.radius, cy: view.height / 2, r: p.radius };
}

/** Stable small hash of an id, for appearances that must not change between visits. */
export function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Scroll offset (px along the surface) that puts building `index` exactly at the middle. */
export const offsetOf = (index: number, p: LayoutParams): number => index * p.spacing;

export function maxOffset(count: number, p: LayoutParams): number {
  return Math.max(0, (count - 1) * p.spacing);
}

/** Where a level first appears: the middle of its list, so the fan shows on both sides. */
export const startOffset = (count: number, p: LayoutParams): number => offsetOf(Math.floor((count - 1) / 2), p);

/**
 * Where each entry of a level stands. `planetOverride` is for the roll to Ongoing, when the planet moves and changes size: then `p.radius`
 * must be the override's radius too (the arc along the surface is divided by it).
 */
export function place(entries: readonly WorldEntry[], p: LayoutParams, view: Viewport, offset: number, rot: Rotation = still, planetOverride?: Planet): Placed[] {
  if (entries.length === 0) return [];
  const planet = planetOverride ?? planetOf(p, view);
  const docs = entries.flatMap((entry) => (entry.kind === "folder" ? [entry.docs] : []));
  const hi = docs.length === 0 ? 0 : Math.max(...docs);
  const ca = Math.cos(rot.alpha);
  const sa = Math.sin(rot.alpha);
  const placed: Placed[] = [];
  entries.forEach((entry, index) => {
    const lat = (index * p.spacing - offset) / p.radius;
    if (Math.abs(lat) > Math.PI / 2.2) return;
    const ux = Math.cos(lat) * ca;
    const uy = Math.sin(lat);
    const uz = Math.cos(lat) * sa;
    const base = { x: planet.cx + planet.r * ux, y: planet.cy + planet.r * uy };
    if (base.y < -p.thickness * 2 || base.y > view.height + p.thickness * 2) return;
    // A building's length is in proportion to its folder's size (the level's largest is a quarter of the viewport's width); a billboard is
    // a pole plus a panel of fixed size.
    let full: number;
    let girth: number;
    if (entry.kind === "folder") {
      full = buildingLength(entry.docs, hi, view.width);
      girth = p.thickness;
    } else {
      full = p.poleLength + p.panelLength;
      girth = p.panelThickness;
    }
    const tip = { x: planet.cx + (planet.r + full) * ux, y: planet.cy + (planet.r + full) * uy };
    if (Math.max(base.x, tip.x) < -girth * 3) return; // swung fully out of sight to the left
    const scale = 1 / (1 - rot.perspective * uz);
    const foreshortening = Math.hypot(ux, uy);
    const length = full * foreshortening;
    const item: Placed = {
      id: entry.id,
      kind: entry.kind,
      index,
      name: entry.name,
      docs: entry.kind === "folder" ? entry.docs : 0,
      empty: entry.kind === "folder" && entry.unknown !== true && entry.children.length === 0 && entry.files.length === 0,
      alpha: rot.alpha,
      behind: uz < 0,
      depth: uz,
      angle: Math.atan2(uy, ux),
      length,
      thickness: girth * scale,
      scale,
      opacity: Math.max(0, 1 - Math.abs(rot.alpha) / Math.max(0.01, rot.labelFade)),
      base,
      tip,
    };
    if (entry.kind === "file") item.parts = { pole: p.poleLength * foreshortening, panel: p.panelLength * foreshortening };
    if (entry.kind === "folder" && entry.unknown === true) item.unknown = true;
    placed.push(item);
  });
  return placed;
}

/** Surface spots between neighbouring buildings (and one before the first), projected like the buildings. */
export function placeGaps(count: number, p: LayoutParams, view: Viewport, offset: number, rot: Rotation, tag: string, planetOverride?: Planet): Anchor[] {
  if (count === 0 || p.spacing - p.thickness < 14) return [];
  const planet = planetOverride ?? planetOf(p, view);
  const ca = Math.cos(rot.alpha);
  const sa = Math.sin(rot.alpha);
  const anchors: Anchor[] = [];
  for (let i = -1; i < count; i++) {
    const lat = ((i + 0.5) * p.spacing - offset) / p.radius;
    if (Math.abs(lat) > Math.PI / 2.2) continue;
    const ux = Math.cos(lat) * ca;
    const uy = Math.sin(lat);
    const uz = Math.cos(lat) * sa;
    const x = planet.cx + planet.r * ux;
    const y = planet.cy + planet.r * uy;
    if (y < -20 || y > view.height + 20 || x < -40) continue;
    anchors.push({ id: `${tag}#${i}`, index: i, x, y, angle: Math.atan2(uy, ux), scale: 1 / (1 - rot.perspective * uz), behind: uz < 0, depth: uz });
  }
  return anchors;
}

/**
 * Longitude lines of the planet as screen polylines, so a skin can draw something that visibly sweeps as the planet turns.
 * Only the near hemisphere (0 < azimuth < 90 degrees) is returned; the limb itself is the planet's edge.
 */
export function longitudes(p: LayoutParams, view: Viewport, spin: number, stepRad: number, planetOverride?: Planet): { alpha: number; points: { x: number; y: number }[] }[] {
  if (stepRad < 0.02) return [];
  const planet = planetOverride ?? planetOf(p, view);
  const clampSin = (v: number): number => Math.asin(Math.min(1, Math.max(-1, v)));
  const latMin = clampSin((-10 - planet.cy) / planet.r);
  const latMax = clampSin((view.height + 10 - planet.cy) / planet.r);
  const lines: { alpha: number; points: { x: number; y: number }[] }[] = [];
  const first = Math.ceil((0.02 - spin) / stepRad);
  for (let k = first; ; k++) {
    const alpha = k * stepRad + spin;
    if (alpha >= Math.PI / 2 - 0.02) break;
    const points: { x: number; y: number }[] = [];
    for (let s = 0; s <= 28; s++) {
      const lat = latMin + ((latMax - latMin) * s) / 28;
      points.push({ x: planet.cx + planet.r * Math.cos(lat) * Math.cos(alpha), y: planet.cy + planet.r * Math.sin(lat) });
    }
    lines.push({ alpha, points });
  }
  return lines;
}
