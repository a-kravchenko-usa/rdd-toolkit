import type { ReactNode } from "react";
import type { Theme } from "../skin.js";
import { paletteOf } from "../skins/pastel-isometric/palette.js";
import type { SkyState } from "../sky.js";
import { extrasOf } from "./palette.js";
import { padPoint, reach, scaleAt, trackAt, type Geo, type OngoingParams, type OrbitItem, type TrackPoint } from "./orbit.js";
import { Hangar, Lamp, Plate, Rocket, Tank, Tower, Tree, extrusionOf, hangarPlate, tankPlate, type ObjectLook } from "./shapes.js";

// The launch site, in the Pastel Isometric manner, standing on the planet. Everything is placed on one flat plane at the pad (the railway,
// orbit.ts) and stands the way the rocket does, perpendicular to the surface there, so all of it stands parallel and nothing tips over
// as it glides round; it is sorted by depth: whatever is nearer the viewer paints over whatever is behind it. That single sort is all the occlusion there is: an object passing behind the rocket is simply
// drawn before it. The result is split in two: what stands behind the planet's limb is drawn UNDER the terrain (hidden by the planet, and
// rising over its edge as the planet turns), the rest over it. Names are plates drawn upright on the screen, whatever the lean.

interface Props {
  geo: Geo;
  params: OngoingParams;
  theme: Theme;
  sky?: SkyState;
  items: readonly OrbitItem[];
  version: string;
  selectedId: string | null;
  openFileId: string | null;
  /** False while anything is moving: nothing reacts then. */
  interactive: boolean;
  onHover: (item: OrbitItem) => void;
  onOpen: (item: OrbitItem) => void;
}

// Trees stand still on the ground: [radial factor, angle, height]. Those beyond the orbit shrink with distance like everything else.
const TREES: readonly [number, number, number][] = [
  [0.5, 0.9, 30], [0.55, 2.35, 24], [0.47, 3.6, 28], [0.58, 5.35, 22],
  [1.4, 0.35, 34], [1.55, 1.2, 30], [1.35, 2.0, 32], [1.6, 4.4, 30], [1.45, 5.1, 34], [1.75, 5.8, 28], [1.7, 0.95, 26], [1.8, 3.2, 24],
];

interface Drawable { z: number; key: string; node: ReactNode }


/** A circle of `arc` px round the pad, as a screen polygon: on a sphere seen from an angle it is an ellipse that bends with the surface. */
function ring(geo: Geo, params: OngoingParams, arc: number, shift = 0): string {
  const up = ((trackAt(geo, params, 0, 0).rot - 90) * Math.PI) / 180; // the way the rocket points; `shift` moves the ring the opposite way, for the slab's edge
  return Array.from({ length: 36 }, (_, k) => {
    const sp = padPoint(geo, params, arc, (k / 36) * Math.PI * 2);
    return `${(sp.x - Math.cos(up) * shift).toFixed(1)},${(sp.y - Math.sin(up) * shift).toFixed(1)}`;
  }).join(" ");
}

export function launchSite({ geo, params, theme, sky, items, version, selectedId, openFileId, interactive, onHover, onOpen }: Props): { far: ReactNode; near: ReactNode } {
  const P = paletteOf(theme, sky);
  const X = extrasOf(theme, sky);
  const night = sky === undefined ? (theme === "dark" ? 1 : 0) : 1 - sky.daylight;
  const ambient = sky?.ambientWindows ?? 0;
  const unit = params.rocketHeight / 220;
  const padArc = 84 * Math.max(0.7, unit);
  const put = (sp: TrackPoint, s: number, fy: number, rot: number): string => `translate(${sp.x.toFixed(1)} ${sp.y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${s.toFixed(3)} ${(s * fy).toFixed(3)})`;
  const drawables: Drawable[] = [];

  // the rocket, standing on the pad and pointing along the planet's radial direction
  const pad = trackAt(geo, params, 0, 0);
  const rocket = pad;
  const front = padPoint(geo, params, padArc + 46, 0);
  drawables.push({
    z: pad.z,
    key: "rocket",
    node: (
      <g>
        <g transform={put(pad, unit, rocket.fy, rocket.rot)}><Rocket X={X} P={P} unit={1} name={version} glow={night} /></g>
        <g transform={`translate(${front.x.toFixed(1)} ${front.y.toFixed(1)})`}><Plate name={version} y={0} room={220} size={params.labelSize + 2} P={P} strong /></g>
      </g>
    ),
  });

  // fixed scenery
  const tower = padPoint(geo, params, 86 * unit, 4.1);
  const lamp = padPoint(geo, params, 140 * unit, 2.55);
  const towerStand = tower;
  const lampStand = lamp;
  drawables.push({ z: tower.z, key: "tower", node: <g transform={put(tower, unit * tower.w, towerStand.fy, towerStand.rot)}><Tower X={X} glow={night} /></g> });
  drawables.push({ z: lamp.z, key: "lamp", node: <g transform={put(lamp, unit * lamp.w, lampStand.fy, lampStand.rot)}><Lamp X={X} glow={night} /></g> });
  TREES.forEach(([rho, phi, h], i) => {
    const sp = padPoint(geo, params, ((params.orbitRadius + params.trackDepth) / 2) * reach(rho), phi);
    if (sp.beyond > -14 || sp.x < -40 || sp.x > 3000 || sp.y > 1800 || sp.y < -60) return;
    const st = sp;
    const s = scaleAt(rho, params.perspective) * sp.w;
    drawables.push({ z: sp.z, key: `tree${i}`, node: <g transform={put(sp, s, st.fy, st.rot)}><Tree P={P} h={h} flip={i % 2 === 0} /></g> });
  });

  // what the carousel carries
  for (const item of items) {
    const isFile = item.kind === "file";
    const look: ObjectLook = { P, X, lit: selectedId === item.id, ambient, size: params.labelSize };
    const plate = isFile ? tankPlate(params.tankWidth, params.tankHeight) : hangarPlate(params.hangarWidth, params.hangarHeight);
    const r = (item.rot * Math.PI) / 180;
    const along = plate.y * item.s * item.fy; // the plate's height up the object, in screen px, then turned with the object
    const px = item.x - along * Math.sin(r);
    const py = item.y + along * Math.cos(r);
    drawables.push({
      z: item.z,
      key: item.id,
      node: (
        <g
          data-item={item.name}
          opacity={item.a}
          style={{ cursor: isFile || !item.empty ? "pointer" : "default", pointerEvents: interactive ? undefined : "none" }}
          onClick={() => onOpen(item)}
          onPointerEnter={() => onHover(item)}
          onPointerMove={() => onHover(item)}
        >
          <title>{item.name}</title>
          <g transform={`translate(${item.x.toFixed(1)} ${item.y.toFixed(1)}) rotate(${item.rot.toFixed(2)}) scale(${item.s.toFixed(3)} ${(item.s * item.fy).toFixed(3)})`}>
            {isFile
              ? <Tank w={params.tankWidth} h={params.tankHeight} id={item.id} look={look} open={openFileId === item.id} />
              : <Hangar empty={item.empty} w={params.hangarWidth} h={params.hangarHeight} id={item.id} look={look} ext={extrusionOf(item.rot, item.fy)} />}
          </g>
          <g transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${item.s.toFixed(3)})`}>
            <Plate name={item.name} y={0} room={plate.room} size={params.labelSize} P={P} lit={look.lit && !(item.kind === "folder" && item.empty) || (isFile && openFileId === item.id)} />
          </g>
        </g>
      ),
    });
  }
  drawables.sort((a, b) => a.z - b.z);

  // the ground the pad stands on: flat on the surface, so it exists only while that part of the planet faces us
  const grounded = pad.z > -0.02;
  const decor = grounded ? (
    <g style={{ pointerEvents: "none" }}>
      <polygon points={ring(geo, params, padArc * 3.5)} fill={P.ground.soil} opacity="0.16" />
      <polygon points={ring(geo, params, padArc * 2.1)} fill={P.ground.soil} opacity="0.3" />
      <polygon points={ring(geo, params, padArc, 11)} fill={X.pad.side} />
      <polygon points={ring(geo, params, padArc)} fill={X.pad.top} />
      <polygon points={ring(geo, params, padArc * 0.64)} fill={X.pad.inner} />
      {Array.from({ length: 10 }, (_, k) => {
        const sp = padPoint(geo, params, padArc * 0.83, (k / 10) * Math.PI * 2 + 0.3);
        return <circle key={k} cx={sp.x} cy={sp.y} r="3.4" fill={X.pad.mark} />;
      })}
    </g>
  ) : null;

  const far = drawables.filter((d) => d.z < 0);
  const near = drawables.filter((d) => d.z >= 0);
  return {
    far: far.map((d) => <g key={d.key}>{d.node}</g>),
    near: (
      <>
        {decor}
        {near.map((d) => <g key={d.key}>{d.node}</g>)}
      </>
    ),
  };
}
