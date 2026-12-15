import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import type { StageStatus, StoryStages } from "./states.js";
import { envOf, plaque, type Env } from "./env.js";
import { X0 } from "./paper.js";

// THE STORY'S SPECIFICATION, and the lamps of a Story's six stages:
//
//   01-spec.md           the TARGET: a flat round one on two thin sticks, an arrow in the bullseye: the objective defined. It shows its filename on a plaque beyond it and lights a soft
//                        halo when selected or open.
//
// The Story's other documents are flat documents (Story v2/011): storyCard.tsx, blueprint.tsx, easel.tsx and records.tsx.

/** The room a filename plaque has: what the slot leaves, but never less than a name needs (like a folder label, it may run past the object into the sky). */
const nominalRoom = (env: Env, end: number): number => Math.max(200, env.nominal - end - 10);

// ---- the lamps of the six stages ----------------------------------------------------------------------------------------------------

export type LampState = StageStatus | "unused" | "unknown";

/** The six lamps of a Story's card in lifecycle order: Specify, Plan, the optional Sandbox, Tasks, Implement, Reconcile. */
export function lampsOf(stages: StoryStages | undefined): readonly LampState[] {
  if (stages === undefined) return Array.from({ length: 6 }, () => "unknown" as const);
  const [specify, plan, tasks, implement, reconcile] = stages.floors;
  return [specify, plan, stages.sandbox ?? "unused", tasks, implement, reconcile];
}

// ---- the specification's target (Story v2/011, FR-031) ---------------------------------------------------------------------------

/** The disc's radius: a little over half of the other documents' width across. */
const R = 33;
/** The way the arrow leans out of the bullseye, in degrees, and how long it shows. */
const LEAN = 40;
const SHAFT = 28;

/** A flat round target on the two sticks every framed document stands on, an arrow in its bullseye. The catalogue raises it, as it raises the framed documents. */
export function targetMonument(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { P, k, M, lit } = env;
  const cx = X0 + R;
  const line = ctx.theme === "dark" && !lit ? "#6d6890" : "#c9b8b4";
  const rings = [[M.red.front, 1], [M.cream, 0.8], [M.red.front, 0.6], [M.cream, 0.4], [M.gold.front, 0.2]] as const;
  return (
    <g data-target="1">
      <g transform={k.tf}>
        {lit ? <circle cx={cx} cy="0" r={R + 7} fill={P.screen.halo} opacity="0.3" /> : null}
        <path d={`M0 -18H${String(cx)}M0 18H${String(cx)}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
        {rings.map(([colour, share], i) => <circle key={i} cx={cx} cy="0" r={R * share} fill={colour} />)}
        <circle data-rim="1" cx={cx} cy="0" r={R} fill="none" stroke={line} strokeWidth="1.4" />
        {/* the arrow has struck the middle: its head is in the board, its shaft leans out and ends in two feathers */}
        <g data-arrow="1" transform={`translate(${String(cx)} 0) rotate(${String(LEAN)})`}>
          <circle r="2.2" fill={M.ink} />
          <path d={`M0 0H${String(SHAFT)}`} stroke={M.ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d={`M${String(SHAFT - 8)} 0l5 -5.5h7l-5 5.5l5 5.5h-7Z`} fill={M.red.top} stroke={M.ink} strokeWidth="0.8" strokeLinejoin="round" />
        </g>
      </g>
      {plaque(env, b, cx + R + 12, nominalRoom(env, cx + R + 12))}
    </g>
  );
}
