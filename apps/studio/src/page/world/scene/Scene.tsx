import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import { celestial } from "../look/celestial.js";
import type { SceneContext, WorldSkin } from "../look/skin.js";
import { renderObject, type WorldObject } from "../objects/catalog.js";
import { labelSpot, withLabelSpot } from "../objects/labels.js";

// The structural renderer of the world: the layer order (background, celestial bodies, far scenery and items, terrain, near scenery, ground, near items, labels),
// the hit areas, and the reporting of hover and clicks. The skin still draws the generic buildings and billboards; for each placed item the CONSUMER says which object
// it is (`objectOf`, undefined for "not recognized": generic) and `renderObject` draws it. The scene recognizes nothing itself. A sign is only scenery (nothing reacts to
// it); everything else reports hover and clicks.

/** What an item is to the scene's behavior: scenery, a mocked or real action, a folder or a file. */
export type ItemRole = "sign" | "rocket" | "folder" | "file" | "action";

interface Props {
  skin: WorldSkin;
  ctx: SceneContext;
  /** False during a flip or a city transition: nothing reacts. */
  interactive: boolean;
  rocketUnit: number;
  /** Which object an item is, as the consumer recognizes it; `undefined` draws the generic building or billboard. */
  objectOf: (item: Placed) => WorldObject | undefined;
  /** How an item behaves. */
  roleOf: (item: Placed) => ItemRole;
  /** Drawn on the ground, under the near buildings (the road back). */
  ground?: ReactNode;
  onOpen: (item: Placed) => void;
  onHover: (item: Placed) => void;
}

export function Scene({ skin, ctx, interactive, rocketUnit, objectOf, roleOf, ground, onOpen, onHover }: Props) {
  const far = ctx.buildings.filter((b) => b.behind);
  const near = ctx.buildings.filter((b) => !b.behind);
  const farGaps = ctx.gaps.filter((g) => g.behind);
  const nearGaps = ctx.gaps.filter((g) => !g.behind);
  const ordered = (list: readonly Placed[]): readonly Placed[] => (skin.sortItems === undefined ? list : skin.sortItems(list));

  const draw = (item: Placed) => {
    const role = roleOf(item);
    const object = objectOf(item);
    const body = renderObject(object, item, ctx, skin, rocketUnit);
    const kind = object?.kind ?? "generic";
    if (role === "sign") return <g key={item.id} data-role="sign" data-object={kind} style={{ pointerEvents: "none" }}>{body}</g>;
    return (
      <g
        key={item.id}
        data-role={role}
        data-object={kind}
        data-name={item.name}
        style={{ cursor: item.kind === "file" || !item.empty ? "pointer" : "default" }}
        onClick={() => onOpen(item)}
        onPointerEnter={() => onHover(item)}
        onPointerMove={() => onHover(item)}
      >
        {body}
        <title>{item.name}</title>
      </g>
    );
  };
  const layer = (list: readonly Placed[]) => (
    <g data-layer="buildings" style={interactive ? undefined : { pointerEvents: "none" }}>{ordered(list).map(draw)}</g>
  );

  return (
    <g className="w-scene">
      <g data-layer="background" style={{ pointerEvents: "none" }}>{skin.background(ctx)}</g>
      {ctx.sky === undefined ? null : <g data-layer="celestial" style={{ pointerEvents: "none" }}>{celestial(ctx)}</g>}
      <g data-layer="environment-far" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: farGaps })}</g>
      {layer(far)}
      <g data-layer="foreground-far" style={{ pointerEvents: "none" }}>{skin.foreground?.({ ...ctx, gaps: farGaps })}</g>
      <g data-layer="terrain" style={{ pointerEvents: "none" }}>{skin.terrain(ctx)}</g>
      <g data-layer="environment" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: nearGaps })}</g>
      {ground}
      {layer(near)}
      <g data-layer="foreground" style={{ pointerEvents: "none" }}>{skin.foreground?.({ ...ctx, gaps: nearGaps })}</g>
      <g data-layer="labels" style={{ pointerEvents: "none" }}>
        {ctx.buildings.filter((b) => b.kind === "folder" && roleOf(b) === "folder" && b.opacity > 0.02).map((building) => (
          <g key={building.id}>
            <title>{building.name}</title>
            {skin.label(withLabelSpot(building, labelSpot(objectOf(building)?.kind, building, ctx)), ctx, building.name)}
          </g>
        ))}
      </g>
    </g>
  );
}
