import type { ReactNode } from "react";
import type { Placed } from "../03-world-layout/geometry.js";
import type { SceneContext, WorldSkin } from "../03-world-layout/skin.js";
import { celestial } from "../03-world-layout/skins/shared/celestial.js";
import { roleOf } from "./cities.js";
import { labelSpot, withLabelSpot } from "./architecture/labels.js";
import { renderSymbol } from "./symbolShapes.js";
import { classifyWorldEntry } from "./symbols.js";

// The structural renderer for the two-cities world: WorldScene's layer order (background, far side, terrain, near side, labels), with
// the symbolic layer on top. The skin still draws the generic buildings and billboards; for each placed item the symbol classifier
// (symbols.ts) says which symbol it deserves and symbolShapes.tsx draws it, falling back to the generic building or billboard for anything
// unknown. A sign is only scenery (nothing reacts to it); everything else reports hover and clicks as in the existing world.

interface Props {
  skin: WorldSkin;
  ctx: SceneContext;
  /** False during a flip or a city transition: nothing reacts. */
  interactive: boolean;
  rocketUnit: number;
  /** Drawn on the ground, under the near buildings (the road back). */
  ground?: ReactNode;
  onOpen: (item: Placed) => void;
  onHover: (item: Placed) => void;
}

export function CityScene({ skin, ctx, interactive, rocketUnit, ground, onOpen, onHover }: Props) {
  const far = ctx.buildings.filter((b) => b.behind);
  const near = ctx.buildings.filter((b) => !b.behind);
  const farGaps = ctx.gaps.filter((g) => g.behind);
  const nearGaps = ctx.gaps.filter((g) => !g.behind);
  const ordered = (list: readonly Placed[]): readonly Placed[] => (skin.sortItems === undefined ? list : skin.sortItems(list));

  const draw = (item: Placed) => {
    const role = roleOf(item);
    const symbol = classifyWorldEntry(item);
    const body = renderSymbol(symbol, item, ctx, skin, rocketUnit);
    if (role === "sign") return <g key={item.id} data-role="sign" data-symbol={symbol.kind} style={{ pointerEvents: "none" }}>{body}</g>;
    return (
      <g
        key={item.id}
        data-role={role}
        data-symbol={symbol.kind}
        data-name={item.name}
        style={{ cursor: item.kind === "file" || !item.empty ? "pointer" : "default" }}
        onClick={() => onOpen(item)}
        onPointerEnter={() => onHover(item)}
        onPointerMove={() => onHover(item)}
      >
        {body}
      </g>
    );
  };
  const layer = (list: readonly Placed[]) => (
    <g data-layer="buildings" style={interactive ? undefined : { pointerEvents: "none" }}>{ordered(list).map(draw)}</g>
  );

  return (
    <>
      <g data-layer="background" style={{ pointerEvents: "none" }}>{skin.background(ctx)}</g>
      {ctx.sky === undefined ? null : <g data-layer="celestial" style={{ pointerEvents: "none" }}>{celestial(ctx)}</g>}
      <g data-layer="environment-far" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: farGaps })}</g>
      {layer(far)}
      <g data-layer="terrain" style={{ pointerEvents: "none" }}>{skin.terrain(ctx)}</g>
      <g data-layer="environment" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: nearGaps })}</g>
      {ground}
      {layer(near)}
      <g data-layer="labels" style={{ pointerEvents: "none" }}>
        {ctx.buildings.filter((b) => b.kind === "folder" && roleOf(b) === "folder" && b.opacity > 0.02).map((building) => (
          <g key={building.id}>
            <title>{building.name}</title>
            {skin.label(withLabelSpot(building, labelSpot(classifyWorldEntry(building).kind, building, ctx)), ctx, building.name)}
          </g>
        ))}
      </g>
    </>
  );
}
