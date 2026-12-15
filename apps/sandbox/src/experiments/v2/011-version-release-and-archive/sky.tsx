// Story v2/011 Sandbox (mock): the PERSISTENT objects, which belong to no city and no level (rocket shortcut, latest-release satellite, fruit
// tree, search kite), where they stand, how the tree and the rocket flip with the planet, and the release sequence that plays over everything.
// Drawings only: each has a native button laid over it by the page, which carries its name.

import type { ReactNode } from "react";
import { CORNER_TURN, approved, cornerLayout, type Theme, type Turn } from "../../../world.js";
import { EDGE, INK, PLATE, Plate, SatelliteShape, font, onSpot, type Spot } from "../../05-architecture-gallery/rocket.js";
import { PANELS } from "./KiteSearch.js";
import { fruitOf, type TreeState } from "./mock.js";

// the rocket, its launch and what they share with the other objects live in the gallery, where they are polished
export { ReleaseSequence, RocketShortcut, SEQUENCE_MS, horizonOf, launchAt, liftOff, type Spot } from "../../05-architecture-gallery/rocket.js";
export interface Spots { rocket: Spot; satellite: Spot; tree: Spot; kite: Spot }
type View = { width: number; height: number };

/**
 * Where the persistent objects stand (Product Owner corrections of 2026-12-13). Down the left side, as tools stand in an editor: the kite, then the
 * fruit tree and the rocket upright on the meadow like the way-back sign, measured from the bottom-left corner. The satellite is high in the sky.
 */
export function spotsOf(view: View): Spots {
  return {
    kite: { x: 84, y: Math.max(130, Math.min(view.height * 0.25, view.height - 600)), turn: 0 },
    tree: { x: 100, y: view.height - 385, turn: 0 },
    rocket: { x: 105, y: view.height - 190, turn: 0 },
    satellite: { x: Math.min(view.width * 0.7, view.width - 90), y: 62, turn: 0 },
  };
}

/**
 * How far the planet has turned the ROOT level away (radians, 0 = facing), or `undefined` when the root is not there at all. The tree and the rocket
 * belong to the root levels of both cities: they leave with a flip into a folder and come back with the flip out of it, by the same azimuth as the
 * buildings and as the way-back sign.
 */
export function rootAzimuth(turn: Turn | null, path: readonly string[]): number | undefined {
  if (turn === null) return path.length === 0 ? 0 : undefined;
  const u = turn.p * turn.phi;
  if (turn.from.length === 0) return turn.dir * u;
  if (turn.to.length === 0) return turn.dir * (u - turn.phi);
  return undefined;
}

/** Where an upright object of the meadow is when the planet has turned by `az`: its foot rides the sphere, it stays upright and narrows. */
export function ride(spot: Spot, az: number, view: View): { spot: Spot; narrow: number } {
  if (az === 0) return { spot, narrow: 1 };
  const planet = cornerLayout.planetOf(approved.layout, view);
  const c = Math.cos(CORNER_TURN);
  const s = Math.sin(CORNER_TURN);
  // into the frame of the left-standing planet, round its axis, and back
  const dx = spot.x - planet.cx;
  const dy = spot.y - planet.cy;
  const flat = { x: c * dx + s * dy, y: c * dy - s * dx };
  const across = planet.r * Math.sqrt(Math.max(0, 1 - (flat.y / planet.r) ** 2));
  const x = across * Math.cos(Math.acos(Math.min(1, Math.max(-1, flat.x / across))) + az);
  return { spot: { x: planet.cx + c * x - s * flat.y, y: planet.cy + s * x + c * flat.y, turn: spot.turn }, narrow: Math.max(0.12, Math.cos(az)) };
}

export function SatelliteShortcut({ spot, text, theme, unknown, incomplete, lit, hidden }: { spot: Spot; text: string; theme: Theme; unknown: boolean; incomplete: boolean; lit: boolean; hidden: boolean }) {
  if (hidden) return null;
  return (
    <g>
      <g transform={onSpot(spot)}>
        {lit ? <circle cx="0" cy="0" r="54" fill="#ffe29a" opacity="0.45" /> : null}
        <path d="M-62 16Q0 -26 62 16" fill="none" stroke={EDGE[theme]} strokeWidth="1.3" strokeDasharray="3 6" />
        <SatelliteShape dim={unknown} />
        {unknown || incomplete ? (
          <g transform="translate(24 -24)">
            <circle r="9" fill={PLATE[theme]} stroke={EDGE[theme]} />
            <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="12" fill={INK[theme]}>?</text>
          </g>
        ) : null}
      </g>
      <Plate x={spot.x} y={spot.y + 32} text={text} theme={theme} dim={unknown} />
    </g>
  );
}

// ---- the fruit tree (Working Tree Review, mock) -----------------------------------------------------------------------------------------

/** Fruit places in the crown, fixed, so that a tree with more changes keeps the fruit it had. */
const FRUIT: readonly (readonly [number, number])[] = [
  [-20, -70], [14, -88], [26, -66], [-6, -96], [-30, -84], [4, -62], [34, -82], [-16, -56], [-2, -80],
  [22, -102], [-22, -98], [38, -64], [-38, -68], [12, -74], [-12, -108], [8, -110], [30, -94], [-34, -56],
];
export type FruitRule = "each" | "sizes";

export function FruitTree({ spot, tree, count, theme, lit, rule, label }: { spot: Spot; tree: TreeState; count: number; theme: Theme; lit: boolean; rule: FruitRule; label?: ((text: string) => ReactNode) | undefined }) {
  const unknown = tree === "unknown";
  const crown = theme === "light" ? ["#7fae6a", "#95c17c", "#6d9a5c"] : ["#3f6a52", "#4c7a5e", "#345a47"];
  const { fruit, more } = rule === "each" ? fruitOf(count) : { fruit: count === 0 ? 0 : count <= 5 ? 3 : count <= 40 ? 9 : 18, more: 0 };
  const text = unknown ? "changes unknown" : count === 0 ? "clean" : `${String(count)} changes`;
  return (
    <g>
      <g transform={onSpot(spot)}>
        {lit ? <ellipse cx="0" cy="-70" rx="62" ry="66" fill="#ffe29a" opacity="0.4" /> : null}
        {/* a tended tree in its own stone bed, which no scenery tree has */}
        <ellipse cx="0" cy="2" rx="38" ry="8" fill={theme === "light" ? "#c9b8a2" : "#6b6173"} />
        <ellipse cx="0" cy="-1" rx="31" ry="5.5" fill={theme === "light" ? "#9a7b5c" : "#574538"} />
        <path d="M-7 -1C-4 -16 -5 -30 -10 -48L-22 -62M-10 -48L-2 -62M4 -1C3 -20 5 -36 12 -48L26 -60M2 -30L2 -62" stroke={theme === "light" ? "#8f6646" : "#77594a"} strokeWidth="7" fill="none" strokeLinecap="round" />
        {unknown ? (
          <>
            <path d="M-40 -60C-56 -70 -44 -96 -26 -94C-28 -116 8 -126 16 -108C38 -116 52 -92 38 -80C56 -68 40 -44 20 -54C10 -40 -16 -40 -20 -52C-30 -46 -44 -50 -40 -60Z" fill={theme === "light" ? "#e8e4ee" : "#4b4766"} opacity="0.85" stroke={EDGE[theme]} strokeWidth="2" strokeDasharray="6 5" />
            <text x="0" y="-78" textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="28" fill={INK[theme]}>?</text>
          </>
        ) : (
          <>
            <circle cx="-22" cy="-72" r="25" fill={crown[2]} />
            <circle cx="22" cy="-74" r="26" fill={crown[0]} />
            <circle cx="0" cy="-92" r="29" fill={crown[1]} />
            <circle cx="0" cy="-66" r="22" fill={crown[0]} />
            {FRUIT.slice(0, fruit).map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={rule === "sizes" && count > 40 ? 6.6 : 5.6} fill="#e2503c" />
                <circle cx={x - 1.8} cy={y - 1.8} r="1.6" fill="#ffd1c4" />
                <path d={`M${String(x)} ${String(y - 5)}q2 -4 5 -3`} stroke="#5c7a3f" strokeWidth="1.3" fill="none" />
              </g>
            ))}
          </>
        )}
        {more > 0 ? (
          <g transform="translate(34 -4)">
            {[[-7, -13], [3, -15], [10, -11]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5.4" fill="#e2503c" />)}
            <path d="M-15 -12H17L13 4H-11Z" fill="#b98a62" />
            <path d="M-13 -6H15M-12 -1H14" stroke="#8f6646" strokeWidth="1.2" />
          </g>
        ) : null}
      </g>
      {label === undefined ? <Plate x={spot.x + 10} y={spot.y + 24} text={text} theme={theme} /> : label(text)}
    </g>
  );
}

// ---- the search kite ---------------------------------------------------------------------------------------------------------------------

export function SearchKite({ spot, theme, lit }: { spot: Spot; theme: Theme; lit: boolean }) {
  const { x, y } = spot;
  return (
    <g>
      <g transform={`translate(${String(x)} ${String(y)})`}>
        <g className="rel-bob">
          {lit ? <circle r="52" fill="#ffe29a" opacity="0.45" /> : null}
          <path d="M0 -40L-30 -6L0 -6Z" fill={PANELS.upperLeft} />
          <path d="M0 -40L30 -6L0 -6Z" fill={PANELS.upperRight} />
          <path d="M-30 -6L0 40L0 -6Z" fill={PANELS.lowerLeft} />
          <path d="M30 -6L0 40L0 -6Z" fill={PANELS.lowerRight} />
          <circle cx="-3" cy="-9" r="11.5" fill="#fffaf5" stroke="#3d405b" strokeWidth="3.4" />
          <path d="M5 -1L14 9" stroke="#3d405b" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M0 40q10 10 0 20t2 20" fill="none" stroke={theme === "light" ? "#8a7680" : "#9b95c4"} strokeWidth="1.2" />
          {[[3, 50], [-1, 66]].map(([bx, by]) => <path key={by} d={`M${String(bx! - 8)} ${String(by! - 4)}L${String(bx)} ${String(by)}L${String(bx! - 8)} ${String(by! + 4)}ZM${String(bx! + 8)} ${String(by! - 4)}L${String(bx)} ${String(by)}L${String(bx! + 8)} ${String(by! + 4)}Z`} fill={PANELS.bow} />)}
        </g>
      </g>
    </g>
  );
}
