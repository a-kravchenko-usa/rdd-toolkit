// Story v2/010 Sandbox (mock): the foundation's trees, kept rooted on the planet. The foundation plants each tree up to 44 px "back", along the
// camera's depth, on the strip of ground its side view carries back beyond the rim. With the all-grass ground (`surface` 1) that strip is not
// drawn, and the same trees would hang in the air. Here each spot is sunk into the grass by as far as its depth could carry a tree outward, so
// the same trees, in the same order, all stand on the ground. With the side view (`surface` 0, as Studio draws it) nothing changes.

import { pastelIsometric, type SceneContext, type WorldSkin } from "../../../world.js";

/** The foundation's depth direction (`EXTRUDE`, up and to the right at 30 degrees) and how far the ground reaches back (`GROUND_DEPTH`). */
const EXTRUDE = { x: Math.cos(Math.PI / 6), y: -Math.sin(Math.PI / 6) };
const GROUND_DEPTH = 44;
/** Spare room for the planet's curve along the stretch a spot's trees spread over. */
const MARGIN = 6;

const rooted = (ctx: SceneContext): SceneContext => ({
  ...ctx,
  gaps: ctx.gaps.map((spot) => {
    const out = { x: Math.cos(spot.angle), y: Math.sin(spot.angle) };
    const sink = (Math.max(0, EXTRUDE.x * out.x + EXTRUDE.y * out.y) * GROUND_DEPTH * spot.scale + MARGIN) * (ctx.surface ?? 0);
    return { ...spot, x: spot.x - out.x * sink, y: spot.y - out.y * sink };
  }),
});

export const rootedSkin: WorldSkin = {
  ...pastelIsometric,
  environment: (ctx) => pastelIsometric.environment?.(rooted(ctx)),
  foreground: (ctx) => pastelIsometric.foreground?.(rooted(ctx)),
};
