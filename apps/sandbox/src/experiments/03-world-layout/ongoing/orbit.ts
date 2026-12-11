import type { WorldEntry } from "../folders.js";
import type { Planet, Viewport } from "../geometry.js";
import { easings, type EasingName } from "../transition.js";
import { pointAt, regionOf, restingPlanet, rotateY, screenOf, type Region } from "./planet.js";

// Pure maths of the Ongoing launch site. No React, no drawing.
//
// The launch pad stands on the planet (planet.ts), and everything else lives on an invisible circular ORBIT round it, measured ALONG the
// planet's surface: a position is (arc length from the pad, direction `phi` round the pad). `rho` scales that arc: rho = 1 is the standard
// orbit, rho < 1 is nearer the rocket, rho > 1 is farther out. Because the surface is a sphere, going far out in the direction of the
// horizon really does take an object over it. Everything is then projected by the planet's current place and size, so the same code serves
// the resting launch site and the moment it rises over the horizon during the roll.
//
// phi = 0 is the point of the orbit nearest the viewer (down and left on the screen: the focus item stands there), phi = pi the far side (up and
// to the right, behind the rocket, toward the horizon: where items appear and disappear).

const TAU = Math.PI * 2;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
export const smooth = (x: number): number => { const c = clamp01(x); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const mod = (a: number, n: number): number => ((a % n) + n) % n;

export interface OngoingParams {
  // composition of the launch site on the planet
  /** Where the rocket points on the screen, degrees up from the right (45 = toward the upper-right corner). */
  surfaceAngle: number;
  /** How far the pad's surface is tipped toward the viewer (deg): the orbit's height is sin(inclination) times its width. */
  inclination: number;
  /** Planet radius at rest (px). Most of the planet stays off-screen, to the lower left. */
  planetRadius: number;
  /** Where the pad stands, as a share of the viewport width and height (%). */
  padX: number;
  padY: number;
  // the railway: an oval in the pad's plane that the objects glide round (invisible)
  /** Half the oval's width, across (px). */
  orbitRadius: number;
  /** Half the oval's length, toward and away from the viewer (px). */
  trackDepth: number;
  /** How far the oval's middle lies toward the viewer from the rocket (px): its near curve swings wide on the viewer's side. */
  trackShift: number;
  /** How far the oval's middle lies to the side of the rocket (px, positive toward the lower right). */
  trackSide: number;
  /** Turn of the oval in the pad's plane (deg). */
  trackRotation: number;
  /** Natural perspective (0 = none): the nearer to the viewer, the larger and more widely spaced; the farther, the smaller and crowded toward the horizon. */
  trackPerspective: number;
  /** How far behind the rocket the railway reaches before the horizon takes it (px; 0 = only the planet's edge hides it). */
  trackHorizon: number;
  /** Angular distance between neighbouring objects along the oval (deg). */
  spacing: number;
  hangarWidth: number;
  hangarHeight: number;
  tankWidth: number;
  tankHeight: number;
  rocketHeight: number;
  labelSize: number;
  // the radial transition between folders
  duration: number;
  travel: number;
  perspective: number;
  stagger: number;
  fadeOut: number;
  fadeIn: number;
  easing: EasingName;
  // the roll of the planet between Fundamental and Ongoing
  /** How far the planet turns about its vertical axis (deg): Fundamental's region goes this far behind the horizon, Ongoing's comes from this far behind. */
  rollRotation: number;
  /** Share of the roll (0..0.6) during which both regions are turning, so one is leaving as the other arrives. */
  rollOverlap: number;
}

export function defaultOngoingParams(view: Viewport): OngoingParams {
  return {
    surfaceAngle: 45,
    inclination: 34,
    planetRadius: 780,
    padX: 34,
    padY: 54,
    orbitRadius: Math.round(Math.min(view.width * 0.2656, view.height * 0.425) / 5) * 5,
    trackDepth: Math.round(Math.min(view.width * 0.1875, view.height * 0.3) / 5) * 5,
    trackShift: Math.round(Math.min(view.width * 0.086, view.height * 0.1375) / 5) * 5,
    trackSide: 0,
    trackRotation: -10,
    trackPerspective: 0.3,
    trackHorizon: Math.round(Math.min(view.width * 0.117, view.height * 0.1875) / 5) * 5,
    spacing: 32,
    hangarWidth: 118,
    hangarHeight: 62,
    tankWidth: 54,
    tankHeight: 72,
    rocketHeight: 200,
    labelSize: 12,
    duration: 1300,
    travel: 1,
    perspective: 1,
    stagger: 0.2,
    fadeOut: 1,
    fadeIn: 0.6,
    easing: "in-out-sine",
    rollRotation: 100,
    rollOverlap: 0.3,
  };
}

// ---- where the launch site stands -----------------------------------------------------------------------------------------

export interface Geo {
  /** The planet's place and size right now (it moves and shrinks during the roll). */
  planet: Planet;
  region: Region;
  /** The turn of the launch site's region about the planet's vertical axis: 0 at rest, negative while it is still coming round from behind. */
  alpha: number;
  /** The planet radius the orbit arcs are measured on (the resting one), so an arc means the same angle throughout the roll. */
  arcRadius: number;
}

export const regionFor = (p: OngoingParams): Region => regionOf(p.surfaceAngle, p.inclination);

/** The planet as the launch site leaves it, for these parameters and this viewport. */
export const restingPlanetFor = (p: OngoingParams, view: Viewport): Planet =>
  restingPlanet(regionFor(p), p.planetRadius, { x: (view.width * p.padX) / 100, y: (view.height * p.padY) / 100 });

export const restingGeo = (p: OngoingParams, view: Viewport): Geo => ({ planet: restingPlanetFor(p, view), region: regionFor(p), alpha: 0, arcRadius: p.planetRadius });

export interface SurfacePoint {
  x: number;
  y: number;
  /** Toward the viewer: larger is nearer. Negative: behind the planet's limb. */
  z: number;
  /** The unit radial vector's screen part: its direction is where "up" points on the screen, its length how much of "up" is foreshortened. */
  ux: number;
  uy: number;
}

/** The point `arc` px from the pad along the surface, in direction `phi`. */
export function surfacePoint(g: Geo, arc: number, phi: number): SurfacePoint {
  const u = rotateY(pointAt(g.region, arc / g.arcRadius, phi), g.alpha);
  const { x, y } = screenOf(g.planet, u);
  return { x, y, z: u.z, ux: u.x, uy: u.y };
}

/** A place on the railway: where its base lands on the screen, how near it is, how far past the horizon, and how things stand there. */
export interface TrackPoint {
  x: number;
  y: number;
  /** Toward the viewer: larger is nearer. Negative: behind the planet's limb. */
  z: number;
  /** Px past the planet's visible edge (negative: inside it, on the planet). Anything well past it is beyond the horizon. */
  beyond: number;
  /** One orientation for everything on the track: the pad's, so the rocket, the tower and the cars all stand parallel. */
  rot: number;
  fy: number;
  /** Perspective scale at this place (1 at the rocket; above 1 nearer the viewer, below 1 farther). */
  w: number;
  /** Distance from the rocket's plane position toward the viewer (px; negative = behind the rocket). */
  v: number;
}

/**
 * A place in the pad's plane (`u` across, `v` toward the viewer, px from the rocket), projected for the planet's current place and size.
 * The plane is FLAT, so what stands on it keeps ONE orientation (the rocket's) and only moves nearer and farther, the way a train on a
 * track does. Perspective is the natural one: scale 1 / (1 - k v / ref) grows toward the viewer and shrinks away from it, and the same factor
 * stretches the spacing, so the near curve opens wide and the far end crowds toward the vanishing point, as a real eye sees a road.
 * During the roll the plane turns with the planet's region and scales with the planet.
 */
export function trackAt(g: Geo, p: OngoingParams, u: number, v: number): TrackPoint {
  const pp = rotateY(g.region.p, g.alpha);
  const f = rotateY(g.region.f, g.alpha);
  const r = rotateY(g.region.r, g.alpha);
  const k = g.planet.r / g.arcRadius;
  const ref = Math.max(40, p.orbitRadius, p.trackDepth);
  const w = 1 / (1 - Math.min(0.85, (p.trackPerspective * v) / ref));
  const x = g.planet.cx + g.planet.r * pp.x + k * w * (u * r.x + v * f.x);
  const y = g.planet.cy + g.planet.r * pp.y + k * w * (u * r.y + v * f.y);
  return {
    x,
    y,
    z: pp.z + (u * r.z + v * f.z) / g.arcRadius,
    beyond: Math.hypot(x - g.planet.cx, y - g.planet.cy) - g.planet.r,
    rot: (Math.atan2(pp.y, pp.x) * 180) / Math.PI + 90,
    fy: Math.max(0.12, Math.hypot(pp.x, pp.y)),
    w,
    v,
  };
}

/** The oval itself: where direction `phi` (0 = the point nearest the viewer) lies in the pad's plane, turned and shifted as the parameters say. */
export function trackPlane(p: OngoingParams, phi: number): { u: number; v: number } {
  const psi = (p.trackRotation * Math.PI) / 180;
  const x = p.orbitRadius * Math.sin(phi);
  const y = p.trackDepth * Math.cos(phi);
  return { u: p.trackSide + x * Math.cos(psi) - y * Math.sin(psi), v: p.trackShift + x * Math.sin(psi) + y * Math.cos(psi) };
}

/** A place on the railway at angle `phi`; with `rho` it is that far from the rocket along the same line (1 = on the railway). */
export function railPoint(g: Geo, p: OngoingParams, phi: number, rho = 1): TrackPoint {
  const { u, v } = trackPlane(p, phi);
  const r = reach(rho);
  return trackAt(g, p, u * r, v * r);
}

/** A point `arc` px from the rocket in direction `phi` (a circle round the pad: for the pad itself, its apron, the tower, the trees). */
export const padPoint = (g: Geo, p: OngoingParams, arc: number, phi: number): TrackPoint => trackAt(g, p, arc * Math.sin(phi), arc * Math.cos(phi));

/** How visible something standing at `beyond` px is: whole on the planet, gone once it has gone well past the limb. */
export const aboveHorizon = (beyond: number): number => 1 - smooth((beyond + 30) / 90);

/** The horizon behind the rocket: something at depth `v` (negative = behind the rocket) fades out between 55% and 100% of `horizon` px. */
export const behindHorizon = (v: number, horizon: number): number => (horizon <= 0 ? 1 : 1 - smooth((-v - 0.55 * horizon) / (0.45 * horizon)));

// ---- the carousel ---------------------------------------------------------------------------------------------------------

export interface Slot {
  index: number;
  /** Angle on the orbit (rad); 0 = the point nearest the viewer. */
  phi: number;
  /** 0..1: fades out toward the far side of the orbit, where objects appear from and disappear into the horizon. */
  seam: number;
}

/**
 * How many slots each side of the focus are fully visible on the railway at rest: the largest m for which every slot from -m to +m is on the
 * screen and above the horizon. Beyond that, slots are past the horizon (or the edge): a list longer than 2m + 1 has items out of sight.
 */
export function visibleReach(p: OngoingParams, view: Viewport): number {
  const g = restingGeo(p, view);
  const step = (Math.max(5, p.spacing) * Math.PI) / 180;
  const visible = (phi: number): boolean => {
    const t = railPoint(g, p, phi);
    return aboveHorizon(t.beyond) * behindHorizon(t.v, p.trackHorizon) > 0.6 && t.x > 24 && t.x < view.width - 24 && t.y > 0 && t.y < view.height - 8;
  };
  let m = 0;
  for (let k = 1; k <= Math.floor((TAU / step - 1) / 2); k++) {
    if (!visible(k * step) || !visible(-k * step)) break;
    m = k;
  }
  return visible(0) ? m : 0;
}

/** Whether a list is longer than the railway shows at once. A list that is all in view has nothing beyond the horizon, so it does not scroll. */
export const isScrollable = (count: number, reach: number): boolean => count > 2 * reach + 1;

/**
 * Which objects are on the railway for a scroll position (in objects; fractional while moving), and where. The scroll position is the item at
 * the front: the middle one, nearest the viewer. The others spread to both sides along the curve, one `spacing` apart, never squeezed, round
 * toward the far side behind the rocket, where the horizon takes them: items appear from it and disappear into it.
 *  - A list that is all in view is centred on the front and stays put.
 *  - A longer list is cyclic: scrolling brings the next item to the front, and items glide round the track, in over the horizon on one side
 *    and out over it on the other, however many there are. `reach` slots each side are fully shown; the next fades.
 */
export function carousel(count: number, scroll: number, spacingDeg: number, reach: number): Slot[] {
  if (count === 0) return [];
  const step = (Math.max(5, spacingDeg) * Math.PI) / 180;
  const full = reach;
  const scrolls = isScrollable(count, reach);
  const focus = scrolls ? scroll : (count - 1) / 2;
  const slots: Slot[] = [];
  for (let index = 0; index < count; index++) {
    let d = index - focus; // slots from the front: negative to one side, positive to the other
    if (scrolls) d = mod(d + count / 2, count) - count / 2; // cyclic: the nearest copy of the item
    const out = Math.abs(d) - full; // how far past the last fully visible slot
    if (out >= 1 || Math.abs(d * step) > Math.PI + 1e-6) continue;
    slots.push({ index, phi: d * step, seam: 1 - smooth(out) });
  }
  return slots;
}

// ---- perspective and the radial transition --------------------------------------------------------------------------------

/** Nearest radial factor: where incoming objects start (at the rocket). */
export const RHO_NEAR = 0.1;
const SQUASH = 0.55; // how far the outward travel can reach (x the orbit radius): it slows as objects recede

/** How far from the rocket an object at a radial factor is, in orbit radii: linear up to the orbit, then slowing. */
export const reach = (rho: number): number => (rho >= 1 ? 1 + SQUASH * (1 - Math.exp(-(rho - 1) / SQUASH)) : rho);

/** The size of an object at a radial factor: full on the orbit, smaller toward the horizon and smaller still tucked in by the rocket. */
export function scaleAt(rho: number, perspective: number): number {
  if (rho >= 1) return 1 / (1 + 2.4 * perspective * (rho - 1));
  const near = 1 - 0.6 * Math.min(1, perspective);
  return lerp(near, 1, smooth((rho - RHO_NEAR) / (1 - RHO_NEAR)));
}

export interface Radial { rho: number; fade: number }

/**
 * The radial state of the OLD level's objects and the NEW level's at moment `t` (0..1) of a transition. Entering a folder (`dir` = 1): the
 * old objects fly outward, shrinking and fading; the new ones emerge at the rocket and move out to the orbit. Going back (-1): the old ones
 * move in to the rocket and vanish; the new ones return from far out to the orbit. The new movement starts a little later (`stagger`), so
 * both overlap in time.
 */
export function radialOf(role: "old" | "new", dir: 1 | -1, t: number, p: OngoingParams): Radial {
  const ease = easings[p.easing];
  const run = 1 - p.stagger;
  const j = role === "old" ? ease(clamp01(t / run)) : ease(clamp01((t - p.stagger) / run));
  const fade = role === "old" ? 1 - smooth(j / p.fadeOut) : smooth(j / p.fadeIn);
  if (dir === 1) return { rho: role === "old" ? 1 + p.travel * j : RHO_NEAR + (1 - RHO_NEAR) * j, fade };
  return { rho: role === "old" ? 1 - (1 - RHO_NEAR) * j : 1 + p.travel * (1 - j), fade };
}

export interface OrbitItem {
  id: string;
  kind: "folder" | "file";
  name: string;
  /** A folder with neither subfolders nor Markdown files: it cannot be entered. */
  empty: boolean;
  /** Screen position of the object's base, and its depth (larger = nearer the viewer). */
  x: number;
  y: number;
  z: number;
  /** Size and opacity right now (perspective, depth cue, seam). */
  s: number;
  a: number;
  phi: number;
  /** The rotation (deg) that stands the object on the surface: the same for every object (the pad's), so nothing tips over as it glides. */
  rot: number;
  /** How much of its height shows (the same for every object). */
  fy: number;
}

/** One level's objects, placed. With `radial` they are somewhere between the track and the rocket or the horizon. */
export function layoutLevel(entries: readonly WorldEntry[], scroll: number, p: OngoingParams, g: Geo, view: Viewport, radial?: Radial): OrbitItem[] {
  const rho = radial?.rho ?? 1;
  const out: OrbitItem[] = [];
  for (const slot of carousel(entries.length, scroll, p.spacing, visibleReach(p, view))) {
    const entry = entries[slot.index]!;
    const tp = railPoint(g, p, slot.phi, rho);
    // the horizon takes whatever goes past the planet's limb, or far enough behind the rocket
    const a = slot.seam * (radial?.fade ?? 1) * aboveHorizon(tp.beyond) * behindHorizon(tp.v, p.trackHorizon);
    // nothing to draw when it is invisible, far off the screen, or deep behind the planet
    if (a < 0.01 || tp.z < -0.85 || tp.x < -320 || tp.x > view.width + 320 || tp.y > view.height + 320 || tp.y < -420) continue;
    out.push({
      id: entry.id,
      kind: entry.kind,
      name: entry.name,
      empty: entry.kind === "folder" && entry.children.length === 0 && entry.files.length === 0,
      x: tp.x,
      y: tp.y,
      z: tp.z,
      // natural perspective: nearer to the viewer, larger; farther, smaller. That is the only thing that changes as an item glides round.
      s: scaleAt(rho, p.perspective) * tp.w,
      a,
      phi: slot.phi,
      rot: tp.rot,
      fy: tp.fy,
    });
  }
  return out;
}
