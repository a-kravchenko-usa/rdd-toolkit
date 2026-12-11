import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { STAGES, isFinished, type StageStatus, type StoryStages } from "../stages.js";
import { envOf, type Env } from "./env.js";
import { clamp, panes, type Kit, type Pane, type XY } from "./kit.js";

// A STORY: a skyscraper of five floors, built as its stages are completed. The physical building IS the progress indicator.
//
//   floor 1  Specify          the five MANDATORY lifecycle stages, bottom (the ground) to top. Optional Sandbox is not a floor.
//   floor 2  Plan
//   floor 3  Tasks
//   floor 4  Implement
//   floor 5  Reconcile
//
// Every floor is built to the state of ITS OWN stage, read from the mock data, never inferred from the stage after it:
//   completed          a finished floor: painted walls, glazed windows that light when the Story is selected, a cornice
//   awaiting approval  fully walled in raw concrete, openings still unglazed, scaffolding up and a blue pennant: built, awaiting inspection
//   in progress        slab and frame, a brick wall only part-built (stepped courses), rebar standing, bricks stacked ready
//   not started        exposed steel only: four corner columns, perimeter beams and cross-bracing, no slab, no walls
// The building keeps its final height whatever the state, so a Story with two floors done has two solid floors under three open frames.
// While any floor is unfinished a tower crane stands beside it, lifting a beam; a finished Story has no crane and a crown on its roof.
// With no stage data the whole tower is a neutral, tarp-wrapped scaffold: five levels of covered frame, no floor claimed as built.

/** The floors narrow a little as they rise, so the final building is a stepped, attractive tower; unfinished floors keep the same plan. */
const TAPER = [1, 0.95, 0.9, 0.85, 0.8] as const;

export interface Dims {
  /** Height of one floor, and of the whole five-floor body. */
  floor: number;
  body: number;
  /** Width across and depth of the lowest floor. */
  width: number;
  depth: number;
}

export function siteDims(nominal: number, thickness: number): Dims {
  const height = clamp(nominal, 170, 300);
  const body = height * 0.82;
  return { floor: body / 5, body, width: clamp(thickness * 0.76, 26, 50), depth: clamp(thickness * 0.56, 16, 30) };
}

const floorHalf = (dims: Dims, i: number): number => (dims.width * TAPER[i]!) / 2;
const floorDepth = (dims: Dims, i: number): number => dims.depth * (0.55 + 0.45 * TAPER[i]!);

const path = (segments: ReadonlyArray<readonly [XY, XY]>): string => segments.map(([a, b]) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`).join("");

// ---- the five kinds of floor -----------------------------------------------------------------------------------------------------

/** The steel of one floor: four corner columns, the beams round its top and bottom, and (when asked) X-bracing across its front and flank. */
function steelFrame(k: Kit, env: Env, x0: number, x1: number, h: number, d: number, braces: boolean, w = 2.8): ReactNode {
  const { steel } = env.M;
  const back: Array<readonly [XY, XY]> = [[k.at(x0, -h, d), k.at(x1, -h, d)], [k.at(x0, h, d), k.at(x1, h, d)], [k.at(x0, -h, d), k.at(x0, h, d)], [k.at(x1, -h, d), k.at(x1, h, d)]];
  const depth: Array<readonly [XY, XY]> = [[k.at(x0, -h, 0), k.at(x0, -h, d)], [k.at(x1, -h, 0), k.at(x1, -h, d)], [k.at(x0, h, 0), k.at(x0, h, d)], [k.at(x1, h, 0), k.at(x1, h, d)]];
  const front: Array<readonly [XY, XY]> = [[k.at(x0, -h, 0), k.at(x1, -h, 0)], [k.at(x0, h, 0), k.at(x1, h, 0)], [k.at(x0, -h, 0), k.at(x0, h, 0)], [k.at(x1, -h, 0), k.at(x1, h, 0)]];
  const cross: Array<readonly [XY, XY]> = braces
    ? [[k.at(x0, -h, 0), k.at(x1, h, 0)], [k.at(x0, h, 0), k.at(x1, -h, 0)], [k.at(x0, -h, 0), k.at(x1, -h, d)], [k.at(x0, -h, d), k.at(x1, -h, 0)]]
    : [];
  return (
    <g fill="none" strokeLinecap="square">
      <path d={path(back)} stroke={steel.side} strokeWidth={w * 0.8} vectorEffect="non-scaling-stroke" />
      <path d={path(depth)} stroke={steel.top} strokeWidth={w * 0.75} vectorEffect="non-scaling-stroke" />
      {cross.length > 0 ? <path d={path(cross)} stroke={steel.top} strokeWidth={w * 0.5} opacity="0.85" vectorEffect="non-scaling-stroke" /> : null}
      <path d={path(front)} stroke={steel.front} strokeWidth={w} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

interface FloorCtx {
  k: Kit;
  env: Env;
  dims: Dims;
  windows: Pane[];
}

/** Two windows along the floor by three across, the way a finished facade is glazed. */
const facade = (x0: number, floor: number, h: number): Pane[] => {
  const out: Pane[] = [];
  const along = (floor - 10) / 2;
  const across = (2 * h - 8 - 2 * 3) / 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) out.push([x0 + 4 + i * (along + 2), -h + 4 + j * (across + 3), along, across]);
  return out;
};

function floorOf(c: FloorCtx, i: number, status: StageStatus | "unknown"): ReactNode {
  const { k, env, dims, windows } = c;
  const { M } = env;
  const x0 = i * dims.floor;
  const x1 = x0 + dims.floor;
  const h = floorHalf(dims, i);
  const d = floorDepth(dims, i);

  switch (status) {
    case "completed": {
      windows.push(...facade(x0, dims.floor, h));
      return (
        <g key={i} data-floor={i} data-state="completed">
          {k.box({ x0, x1, y0: -h, y1: h, z1: d, tone: M.white })}
          {/* the cornice closing the floor, jutting a little past the walls */}
          {k.box({ x0: x1 - 2.6, x1: x1 + 0.8, y0: -h - 1.6, y1: h + 1.6, z0: -1.6, z1: d + 1.6, tone: M.stoneDeep })}
        </g>
      );
    }
    case "awaiting-approval": {
      const open = facade(x0, dims.floor, h);
      const lines: Array<readonly [XY, XY]> = [
        ...Array.from({ length: 4 }, (_, j): readonly [XY, XY] => [[x0, -h + (j * 2 * h) / 3], [x1, -h + (j * 2 * h) / 3]]),
        ...[0.25, 0.5, 0.75].map((t): readonly [XY, XY] => [[x0 + dims.floor * t, -h], [x0 + dims.floor * t, h]]),
      ];
      const px = x1 + dims.floor * 0.46;
      return (
        <g key={i} data-floor={i} data-state="awaiting-approval">
          {k.box({ x0, x1, y0: -h, y1: h, z1: d, tone: M.concrete, decor: <path d={open.map(([x, y, w, hh]) => `M${x} ${y}h${w}v${hh}h${-w}z`).join("")} fill={M.glass.deep} /> })}
          {k.box({ x0: x1 - 2.4, x1: x1 + 0.6, y0: -h - 1.2, y1: h + 1.2, z0: -1.2, z1: d + 1.2, tone: M.steelGrey })}
          {/* scaffolding standing off the front: planks and uprights */}
          {k.rods(lines, 1.2, M.yellow.front, -3.2, 0.95)}
          {k.rods([[[x0, -h], [x0, -h]]], 0, M.yellow.front, -3.2)}
          {/* the inspector's pennant, on a pole at the roof edge */}
          {k.rod([x1, -h + 3, d * 0.5], [px, -h + 3, d * 0.5], 1.4, M.ink)}
          {k.flat([[px, -h + 3], [px - dims.floor * 0.2, -h + 7.5], [px, -h + 11.5]], M.blue.front, d * 0.5)}
        </g>
      );
    }
    case "in-progress": {
      // a slab, the steel, and a wall going up course by course from one side; rebar standing out of the unfinished stretch, bricks stacked ready
      const step = dims.floor / 5;
      const reach = 2 * h * 0.62;
      const wall: XY[] = [[x0 + 3, -h], [x0 + step * 3.7, -h], [x0 + step * 3.7, -h + reach * 0.3], [x0 + step * 2.7, -h + reach * 0.3], [x0 + step * 2.7, -h + reach * 0.62], [x0 + step * 1.8, -h + reach * 0.62], [x0 + step * 1.8, -h + reach], [x0 + 3, -h + reach]];
      const courses: Array<readonly [XY, XY]> = [];
      for (let x = x0 + 3 + step * 0.45; x < x0 + step * 3.7; x += step * 0.45) courses.push([[x, -h], [x, -h + reach * (x < x0 + step * 1.8 ? 1 : x < x0 + step * 2.7 ? 0.62 : 0.3)]]);
      const rebar: Array<readonly [XY, XY]> = [0, 1, 2, 3].map((j): readonly [XY, XY] => [[x0 + step * 3.7, -h + reach * 0.3 + j * (2 * h - reach * 0.3 - 2) / 3.6], [x1, -h + reach * 0.3 + j * (2 * h - reach * 0.3 - 2) / 3.6]]);
      return (
        <g key={i} data-floor={i} data-state="in-progress">
          {steelFrame(k, env, x0 + 3, x1, h, d, false)}
          {k.box({ x0, x1: x0 + 3, y0: -h - 1, y1: h + 1, z0: -1, z1: d + 1, tone: M.concrete })}
          {k.prism(wall, { z1: 3, tone: M.brick })}
          {k.rods(courses, 0.8, M.brickDeep.front, 0)}
          {k.rods(rebar, 0.9, M.steelGrey.front, 1)}
          {k.box({ x0: x0 + 3, x1: x0 + 9, y0: h * 0.25, y1: h * 0.85, z0: d * 0.25, z1: d * 0.75, tone: M.brickDeep })}
        </g>
      );
    }
    case "not-started":
      return <g key={i} data-floor={i} data-state="not-started">{steelFrame(k, env, x0, x1, h, d, true)}</g>;
    default:
      // no stage information: a neutral, tarp-covered scaffold, the same plan at every level, claiming nothing is built
      return (
        <g key={i} data-floor={i} data-state="unknown">
          {steelFrame(k, env, x0, x1, h, d, false, 2.2)}
          {k.box({ x0: x0 + 1, x1: x1 - 1, y0: -h + 1, y1: h - 1, z0: 0, z1: d, tone: M.sky, opacity: 0.36 })}
        </g>
      );
  }
}

// ---- the crane -------------------------------------------------------------------------------------------------------------------

/** A tower crane beside the building: a lattice mast, a jib reaching over the roof with a beam on its hook, a counter-jib with weights, a cab. */
function towerCrane(k: Kit, env: Env, dims: Dims): ReactNode {
  const { M } = env;
  const y = dims.width / 2 + 10;
  const z = dims.depth * 0.45;
  const mast = dims.body * 1.12;
  const w = 6;
  const jibEnd = -(dims.width / 2 + 7);
  const counter = y + 17;
  const rungs = 10;
  const lattice: Array<readonly [XY, XY]> = Array.from({ length: rungs }, (_, i): readonly [XY, XY] => {
    const a = (mast * i) / rungs;
    const b = (mast * (i + 1)) / rungs;
    return i % 2 === 0 ? [[a, y - w / 2], [b, y + w / 2]] : [[a, y + w / 2], [b, y - w / 2]];
  });
  const sections = 7;
  const jib: Array<readonly [XY, XY]> = Array.from({ length: sections }, (_, i): readonly [XY, XY] => {
    const a = y + (jibEnd - y) * (i / sections);
    const b = y + (jibEnd - y) * ((i + 1) / sections);
    return i % 2 === 0 ? [[mast, a], [mast + 6, b]] : [[mast + 6, a], [mast, b]];
  });
  const apex = mast + 18;
  const hookY = -dims.width * 0.1;
  const hookX = dims.body + 4;
  return (
    <g data-part="crane">
      {k.box({ x0: 0, x1: 4, y0: y - 7, y1: y + 7, z0: z - 7, z1: z + 7, tone: M.concrete })}
      {k.rods([[[0, y - w / 2], [mast, y - w / 2]], [[0, y + w / 2], [mast, y + w / 2]]], 2.2, M.yellow.side, z)}
      {k.rods(lattice, 1.3, M.yellow.front, z)}
      {/* counter-jib with its stacked weights, and the jib with its truss */}
      {k.rods([[[mast, counter], [mast, jibEnd]], [[mast + 6, counter], [mast + 6, jibEnd]]], 2.2, M.yellow.side, z)}
      {k.rods(jib, 1.2, M.yellow.front, z)}
      {k.box({ x0: mast - 9, x1: mast + 7, y0: counter - 9, y1: counter, z0: z - 4, z1: z + 4, tone: M.concrete })}
      {/* the cab at the turntable, the apex and the tie rods */}
      {k.box({ x0: mast - 8, x1: mast, y0: y - 6, y1: y + 3, z0: z - 4.5, z1: z + 4.5, tone: M.yellow, decor: <rect x={mast - 6} y={y - 4.4} width="4" height="4" fill={M.glass.tint} /> })}
      {k.rod([mast + 6, y, z], [apex, y, z], 2.4, M.yellow.side)}
      {k.rod([apex, y, z], [mast + 6, jibEnd, z], 1, M.ink, 0.85)}
      {k.rod([apex, y, z], [mast + 6, counter, z], 1, M.ink, 0.85)}
      {/* the hook line, and a steel beam on its way up to the roof */}
      {k.rod([mast, hookY, z], [hookX + 3, hookY, z], 1, M.ink)}
      {k.box({ x0: hookX - 3, x1: hookX + 3, y0: hookY - 10, y1: hookY + 10, z0: z - 2, z1: z + 2, tone: M.steel })}
    </g>
  );
}

// ---- the whole site --------------------------------------------------------------------------------------------------------------

/** What the Story's building looks like, as data: used by the drawing and by the tests. */
export interface FloorPlan {
  /** One entry per mandatory stage, bottom first: each floor's own state, or "unknown" when there is no stage information. */
  floors: ReadonlyArray<StageStatus | "unknown">;
  crane: boolean;
  crown: boolean;
}

export function planOf(stages: StoryStages | undefined): FloorPlan {
  if (stages === undefined) return { floors: STAGES.map(() => "unknown" as const), crane: true, crown: false };
  const finished = isFinished(stages);
  return { floors: stages.floors, crane: !finished, crown: finished };
}

export function constructionSite(b: Placed, ctx: SceneContext, stages: StoryStages | undefined): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, glow } = env;
  const dims = siteDims(env.nominal, b.thickness);
  const plan = planOf(stages);
  const windows: Pane[] = [];
  const fc: FloorCtx = { k, env, dims, windows };
  const floors = plan.floors.map((status, i) => floorOf(fc, i, status));
  const topH = floorHalf(dims, 4);
  const topD = floorDepth(dims, 4);
  const roof = dims.body;
  return (
    <g transform={k.tf} data-site={plan.crane ? "building" : "finished"}>
      {/* the crane stands beside the building (on its far flank), so the tower is in front of its foot */}
      {plan.crane ? towerCrane(k, env, dims) : null}
      {/* a concrete podium under the whole tower: the site's foundation */}
      {k.box({ x0: 0, x1: 3.4, y0: -dims.width / 2 - 3, y1: dims.width / 2 + 3, z0: -2, z1: dims.depth + 2, tone: M.concrete })}
      {floors}
      {panes(k, windows, glow)}
      {plan.crown ? (
        <g data-part="crown">
          {k.box({ x0: roof, x1: roof + 2.4, y0: -topH - 1.4, y1: topH + 1.4, z0: -1.4, z1: topD + 1.4, tone: M.gold })}
          {k.box({ x0: roof + 2.4, x1: roof + 10, y0: -topH * 0.46, y1: topH * 0.46, z0: topD * 0.22, z1: topD * 0.78, tone: M.steelGrey })}
          {k.rod([roof + 12, 0, topD * 0.5], [roof + 34, 0, topD * 0.5], 1.8, M.ink)}
          <circle cx={roof + 34} cy={k.dy * topD * 0.5} r="2.6" fill={M.red.front} />
        </g>
      ) : null}
      {/* the door at the foot, which is what lets a Story be entered (it stays dark for an empty Story) */}
      <rect x="3.4" y={-dims.width * 0.12} width={dims.floor * 0.3} height={dims.width * 0.24} fill={glow.alive ? glow.lit : M.ink} style={{ transition: "fill 420ms ease-out" }} />
      {k.hit(0, dims.body + 40, -dims.width / 2 - 12, dims.width / 2 + 26, dims.depth)}
    </g>
  );
}
