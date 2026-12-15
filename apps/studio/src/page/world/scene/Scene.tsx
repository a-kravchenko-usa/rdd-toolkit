import { useId, type ReactNode } from "react";
import { depthOf, type Anchor, type Placed } from "../layout/geometry.js";
import { celestial } from "../look/celestial.js";
import { drawnPlanet } from "../look/pastel/terrain.js";
import { PlanetTexture } from "../look/planetTexture.js";
import { CORNER_TURN } from "../layout/corner.js";
import { tilted, type Orientation } from "../motion/useOrientation.js";
import type { SceneContext, WorldSkin } from "../look/skin.js";
import { renderObject, type WorldObject } from "../objects/catalog.js";
import { labelSpot, withLabelSpot } from "../objects/labels.js";

// The structural renderer of the world: the layer order (background, celestial bodies, far scenery and items, terrain, near scenery, ground, near items, labels),
// the hit areas, and the reporting of hover and clicks. The skin still draws the generic buildings and billboards; for each placed item the CONSUMER says which object
// it is (`objectOf`, undefined for "not recognized": generic) and `renderObject` draws it. The scene recognizes nothing itself. A sign is only scenery (nothing reacts to
// it); everything else reports hover and clicks.

/**
 * How far round (as the depth component of its direction, 0 = on the limb) an item must come before the ground no longer hides any of it. While it is further behind the ground hides it
 * up to its full reach; from there to the limb that reach falls to nothing. The reach is also quantised, so that items share masks.
 */
const SURFACE_FADE = 0.25;
const REACH_STEPS = 24;

/** The transform that draws an item grown from its base by `grow`: its height scaled about its base, along the radial direction it stands in, and nothing else. */
export function growTransform(item: Pick<Placed, "base" | "angle" | "grow">): string {
  const deg = ((item.angle * 180) / Math.PI).toFixed(3);
  const { x, y } = item.base;
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg}) scale(${Math.max(0, item.grow ?? 1).toFixed(4)} 1) rotate(${(-Number(deg)).toFixed(3)}) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`;
}

/** What an item is to the scene's behavior: scenery, a mocked or real action, a folder, a file, or a bare place that the scene draws nothing for. */
export type ItemRole = "sign" | "rocket" | "folder" | "file" | "action" | "place";

interface Props {
  skin: WorldSkin;
  ctx: SceneContext;
  /** False during a flip or a city transition: nothing reacts. */
  interactive: boolean;
  /** Which object an item is, as the consumer recognizes it; `undefined` draws the generic building or billboard. */
  objectOf: (item: Placed) => WorldObject | undefined;
  /** How an item behaves. */
  roleOf: (item: Placed) => ItemRole;
  /** How the planet's surface is turned; left out, the planet is plain. The surface is drawn for the planet tucked into the corner. */
  surface?: Orientation | undefined;
  /** Drawn on the ground, under the near buildings (the road back). */
  ground?: ReactNode;
  onOpen: (item: Placed) => void;
  /** An item drawn as empty that opens all the same, and so shows the pointer. */
  opens?: (item: Placed) => boolean;
  onHover: (item: Placed) => void;
}

export function Scene({ skin, ctx, interactive, objectOf, roleOf, surface, ground, onOpen, opens, onHover }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const far = ctx.buildings.filter((b) => b.behind);
  const near = ctx.buildings.filter((b) => !b.behind);
  const farGaps = ctx.gaps.filter((g) => g.behind);
  const nearGaps = ctx.gaps.filter((g) => !g.behind);
  const ordered = (list: readonly Placed[]): readonly Placed[] => (skin.sortItems === undefined ? list : skin.sortItems(list));

  const draw = (item: Placed) => {
    const role = roleOf(item);
    // a place holds what its consumer stands on it: nothing of it is drawn, and it takes no pointer
    if (role === "place") return null;
    const object = objectOf(item);
    const drawn = renderObject(object, item, ctx, skin);
    // a building that is being built or taken down (live changes) stands only so far: its drawing grown from its base along the way it rises, by `grow`
    const body = item.grow === undefined || item.grow === 1 ? drawn : <g transform={growTransform(item)}>{drawn}</g>;
    const kind = object?.kind ?? "generic";
    if (role === "sign") return <g key={item.id} data-role="sign" data-object={kind} style={{ pointerEvents: "none" }}>{body}</g>;
    return (
      <g
        key={item.id}
        data-role={role}
        data-object={kind}
        data-name={item.name}
        style={{ cursor: item.kind === "file" || !item.empty || opens?.(item) === true ? "pointer" : "default" }}
        onClick={() => onOpen(item)}
        onPointerEnter={() => onHover(item)}
        onPointerMove={() => onHover(item)}
      >
        {body}
        <title>{item.name}</title>
      </g>
    );
  };
  const layer = (list: readonly Placed[], hidden?: (item: Placed) => string | undefined) => (
    <g data-layer="buildings" style={interactive ? undefined : { pointerEvents: "none" }}>
      {ordered(list).map((item) => {
        const mask = hidden?.(item);
        return mask === undefined ? draw(item) : <g key={item.id} mask={`url(#${mask})`}>{draw(item)}</g>;
      })}
    </g>
  );

  // The far side, when the skin can say what hides it: drawn OVER the terrain in one layer, each item cut by the planet and by the ground's reach, which shrinks as the item rises to the
  // limb. So a building comes round whole, and what the grass covered of it is uncovered gradually, never in one frame at the moment it crosses the limb.
  const covered = skin.cover !== undefined;
  const levelOf = (item: Placed | Anchor): number => Math.round(Math.min(1, Math.max(0, -depthOf(item) / SURFACE_FADE)) * REACH_STEPS);
  const maskOf = (item: Placed | Anchor): string => `${uid}-${levelOf(item)}`;
  const used = [...new Set([...far, ...farGaps].map(levelOf))].sort((a, b) => a - b);
  const farGroup = (drawGaps: ((c: SceneContext) => ReactNode) | undefined, gaps: readonly Anchor[]): ReactNode =>
    drawGaps === undefined ? null : gaps.map((gap) => <g key={gap.id} mask={`url(#${maskOf(gap)})`}>{drawGaps({ ...ctx, gaps: [gap] })}</g>);
  const view = ctx.view;

  return (
    <g className="w-scene">
      <g data-layer="background" style={{ pointerEvents: "none" }}>{skin.background(ctx)}</g>
      {ctx.sky === undefined ? null : <g data-layer="celestial" style={{ pointerEvents: "none" }}>{celestial(ctx)}</g>}
      {covered ? null : layer(far)}
      {covered ? null : <g data-layer="environment-far" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: farGaps })}</g>}
      {covered ? null : <g data-layer="foreground-far" style={{ pointerEvents: "none" }}>{skin.foreground?.({ ...ctx, gaps: farGaps })}</g>}
      <g data-layer="terrain" style={{ pointerEvents: "none" }}>
        {skin.terrain(ctx)}
        {surface === undefined ? null : <PlanetTexture planet={drawnPlanet(ctx.planet)} view={ctx.view} orientation={tilted(surface, CORNER_TURN)} daylight={ctx.sky?.daylight ?? (ctx.theme === "dark" ? 0 : 1)} />}
      </g>
      {!covered || used.length === 0 ? null : (
        <>
          <defs>
            {used.map((level) => (
              <mask key={level} id={`${uid}-${level}`} maskUnits="userSpaceOnUse" x={-view.width} y={-view.height} width={view.width * 3} height={view.height * 3}>
                <rect x={-view.width} y={-view.height} width={view.width * 3} height={view.height * 3} fill="#fff" />
                {skin.cover?.(ctx, level / REACH_STEPS)}
              </mask>
            ))}
          </defs>
          {layer(far, maskOf)}
          <g data-layer="environment-far" style={{ pointerEvents: "none" }}>{farGroup(skin.environment?.bind(skin), farGaps)}</g>
          <g data-layer="foreground-far" style={{ pointerEvents: "none" }}>{farGroup(skin.foreground?.bind(skin), farGaps)}</g>
        </>
      )}
      {ground}
      {layer(near)}
      {/* the trees stand over the buildings, all of them: the farther ones first, the nearest over them; the names stay over both, and no tree takes the pointer */}
      <g data-layer="environment" style={{ pointerEvents: "none" }}>{skin.environment?.({ ...ctx, gaps: nearGaps })}</g>
      <g data-layer="foreground" style={{ pointerEvents: "none" }}>{skin.foreground?.({ ...ctx, gaps: nearGaps })}</g>
      <g data-layer="labels" style={{ pointerEvents: "none" }}>
        {ctx.buildings.filter((b) => b.kind === "folder" && roleOf(b) === "folder" && b.opacity > 0.02).map((building) => {
          const spot = labelSpot(objectOf(building)?.kind, building, ctx);
          return (
            <g key={building.id}>
              <title>{building.name}</title>
              {skin.label(withLabelSpot(building, spot), ctx, spot.text ?? building.name)}
            </g>
          );
        })}
      </g>
    </g>
  );
}
