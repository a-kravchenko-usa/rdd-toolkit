import type { ReactNode } from "react";
import type { Placed } from "./geometry.js";
import type { SceneContext, WorldSkin } from "./skin.js";
import { celestial } from "./skins/shared/celestial.js";

// The structural renderer: owns the LAYER ORDER and the hit areas, and delegates every drawing to the skin.
//
//   background -> [far-side props, buildings and billboards] -> terrain -> [near-side props, buildings and billboards] -> labels
//
// Painting the planet between the two groups is what hides buildings that are still behind the horizon during a planetary turn,
// and lets them rise over the limb as they come round. In a settled scene every building is on the near side, so it is the plain
// side view. A click on a building or billboard is reported through `onOpen`; hovering reports `onHover` (the page decides what each
// means). Billboards paint their own filename; only buildings get a separate label.

interface Props {
  skin: WorldSkin;
  ctx: SceneContext;
  /** False during a planetary turn: nothing reacts. */
  interactive: boolean;
  /**
   * Ongoing's objects, already drawn and depth-sorted, split by which side of the planet they stand on: those behind the horizon go under
   * the terrain (the planet hides them, and they rise over its limb as it turns), those in front go over it. They share the planet with
   * Fundamental's buildings, so a rolling planet carries both.
   */
  ongoing?: { far: ReactNode; near: ReactNode };
  onOpen: (building: Placed) => void;
  onHover: (building: Placed) => void;
}

export function WorldScene({ skin, ctx, interactive, ongoing, onOpen, onHover }: Props) {
  const far = ctx.buildings.filter((b) => b.behind);
  const near = ctx.buildings.filter((b) => !b.behind);
  const farGaps = ctx.gaps.filter((g) => g.behind);
  const nearGaps = ctx.gaps.filter((g) => !g.behind);
  const ordered = (list: readonly Placed[]): readonly Placed[] => (skin.sortItems === undefined ? list : skin.sortItems(list));

  const buildings = (list: readonly Placed[]) => (
    <g data-layer="buildings" style={interactive ? undefined : { pointerEvents: "none" }}>
      {ordered(list).map((building) => (
        <g
          key={building.id}
          data-folder={building.name}
          style={{ cursor: building.kind === "file" || !building.empty ? "pointer" : "default" }}
          onClick={() => onOpen(building)}
          onPointerEnter={() => onHover(building)}
          onPointerMove={() => onHover(building)}
        >
          {building.kind === "file" ? skin.billboard(building, ctx) : skin.building(building, ctx)}
        </g>
      ))}
    </g>
  );

  return (
    <>
      <g data-layer="background" style={{ pointerEvents: "none" }}>{skin.background(ctx)}</g>
      {ctx.sky === undefined ? null : <g data-layer="celestial" style={{ pointerEvents: "none" }}>{celestial(ctx)}</g>}
      <g data-layer="environment-far" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: farGaps })}</g>
      {buildings(far)}
      {ongoing === undefined ? null : <g data-layer="ongoing-far">{ongoing.far}</g>}
      <g data-layer="terrain" style={{ pointerEvents: "none" }}>{skin.terrain(ctx)}</g>
      <g data-layer="environment" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: nearGaps })}</g>
      {buildings(near)}
      {ongoing === undefined ? null : <g data-layer="ongoing-near">{ongoing.near}</g>}
      <g data-layer="labels" style={{ pointerEvents: "none" }}>
        {ctx.buildings.filter((b) => b.kind === "folder" && b.opacity > 0.02).map((building) => (
          <g key={building.id}>
            <title>{building.name}</title>
            {skin.label(building, ctx, building.name)}
          </g>
        ))}
      </g>
    </>
  );
}
