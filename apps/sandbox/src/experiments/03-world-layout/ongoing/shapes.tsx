import { hashId } from "../geometry.js";
import { fitLabel } from "../labelFit.js";
import type { Palette } from "../skins/pastel-isometric/palette.js";
import { readable } from "../skins/shared/mix.js";
import { measureText } from "../skins/shared/text.js";
import type { LaunchExtras } from "./palette.js";

// The launch-site objects in the Pastel Isometric manner: flat-shaded, no outlines, one fixed extrusion (up and to the right, 30
// degrees) giving a lighter top and a darker end, rounded type on soft pill plates. Every shape is drawn in its OWN frame, with the
// origin at the middle of its base on the ground and "up" along negative y, so the scene can stand it on the planet's surface (rotated to
// the local radial direction, its height foreshortened as the surface turns away) with one transform. Names are NOT part of the bodies: a plate
// is drawn separately, upright on the screen, so text stays readable however the object leans.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const COS30 = Math.cos(Math.PI / 6);
const SIN30 = Math.sin(Math.PI / 6);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const fade = "420ms ease-out";

/** A soft pill carrying a name, centred on (0, y); the name is cut with "..." to fit `room`. */
export function Plate({ name, y, room, size, P, lit = false, strong = false }: { name: string; y: number; room: number; size: number; P: Palette; lit?: boolean; strong?: boolean }) {
  const text = fitLabel(name, Number.POSITIVE_INFINITY, room - 18, (t) => measureText(t, size, 600, font));
  const w = measureText(text, size, 600, font) + 18;
  const h = size + 9;
  const fill = lit ? P.screen.lit : P.label.plate;
  return (
    <g>
      <rect x={-w / 2} y={y - h / 2 + 2.5} width={w} height={h} rx={h / 2} fill={P.label.plateShadow} opacity="0.7" />
      <rect x={-w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} style={{ fill, transition: `fill ${fade}` }} />
      <text x="0" y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight={strong ? 700 : 600} fontSize={size} style={{ fill: readable(lit ? P.screen.textLit : P.label.text, fill), transition: `fill ${fade}` }}>{text}</text>
    </g>
  );
}

export interface ObjectLook {
  P: Palette;
  X: LaunchExtras;
  /** Selected (hovered): the windows, the door and the plate light up. */
  lit: boolean;
  /** 0..1: the soft glow some objects keep at night without being hovered (time-of-day mode). */
  ambient: number;
  size: number;
}

/** The extrusion in an object's own frame: the screen's fixed up-and-right vector, undone by the object's rotation and foreshortening. */
export interface Extrusion { x: number; y: number }
export function extrusionOf(rotDeg: number, fy: number): Extrusion {
  const r = (rotDeg * Math.PI) / 180;
  const sx = COS30;
  const sy = -SIN30;
  return { x: sx * Math.cos(r) + sy * Math.sin(r), y: (-sx * Math.sin(r) + sy * Math.cos(r)) / fy };
}

/** Where a hangar's name plate sits (local y), and the room for the name. */
export const hangarPlate = (w: number, h: number): { y: number; room: number } => ({ y: -(h + h * 0.5) / 2 - 1, room: w - 10 });
/** Where a tank's name plate sits (local y), and the room for the name. */
export const tankPlate = (w: number, h: number): { y: number; room: number } => ({ y: -h * 0.5, room: Math.max(w + 56, 120) });

/** A hangar (a folder): a flat-shaded box with a big door. The faces the extrusion reveals are drawn, whichever way the box leans. */
export function Hangar({ empty, w, h, id, look, ext }: { empty: boolean; w: number; h: number; id: string; look: ObjectLook; ext: Extrusion }) {
  const { P, lit, ambient } = look;
  const tone = P.tones[hashId(id) % P.tones.length]!;
  const depth = w * 0.4;
  const e = { x: ext.x * depth, y: ext.y * depth };
  const glow = empty ? 0 : lit ? 1 : ambient;
  const dw = w * 0.58;
  const dh = h * 0.5;
  const x0 = -w / 2;
  const x1 = w / 2;
  // each side face: its edge, and the outward normal; it shows when the extrusion points out through it
  const faces: { a: [number, number]; b: [number, number]; n: [number, number]; role: "top" | "side" }[] = [
    { a: [x0, -h], b: [x1, -h], n: [0, -1], role: "top" },
    { a: [x1, -h], b: [x1, 0], n: [1, 0], role: "side" },
    { a: [x0, 0], b: [x0, -h], n: [-1, 0], role: "side" },
    { a: [x1, 0], b: [x0, 0], n: [0, 1], role: "side" },
  ];
  return (
    <g>
      <ellipse cx={e.x * 0.5} cy={e.y * 0.5 + 4} rx={w * 0.62} ry={depth * 0.2 + 5} fill={P.ground.deep} opacity="0.32" pointerEvents="none" />
      {faces.filter((f) => f.n[0] * e.x + f.n[1] * e.y > 0).map((f, i) => (
        <polygon key={i} points={`${f.a[0]},${f.a[1]} ${f.b[0]},${f.b[1]} ${f.b[0] + e.x},${f.b[1] + e.y} ${f.a[0] + e.x},${f.a[1] + e.y}`} fill={f.role === "top" ? tone.top : tone.side} />
      ))}
      <rect x={x0} y={-h} width={w} height={h} fill={tone.front} />
      <rect x={x0 - 3} y={-h - 1} width={w + 6} height="8" fill={tone.side} />
      {/* the door: dark when nothing is going on, warm when selected; an empty folder's door stays shut */}
      <rect x={-dw / 2} y={-dh} width={dw} height={dh} fill={tone.dim} />
      {empty ? null : (
        <>
          <rect x={-dw / 2 - 5} y={-dh - 5} width={dw + 10} height={dh + 5} rx="3" fill={P.lit.halo} style={{ opacity: glow * 0.3, transition: `opacity ${fade}` }} />
          <rect x={-dw / 2} y={-dh} width={dw} height={dh} fill={P.lit.door} style={{ opacity: glow, transition: `opacity ${fade}` }} />
        </>
      )}
      <path d={[0.25, 0.5, 0.75].map((k) => `M${-dw / 2} ${-dh * (1 - k)}h${dw}`).join("")} stroke={tone.front} strokeOpacity="0.28" strokeWidth="1.6" fill="none" />
    </g>
  );
}

/** A tank (a Markdown file): an upright cylinder with two tone shading and bands. */
export function Tank({ w, h, id, look, open }: { w: number; h: number; id: string; look: ObjectLook; open: boolean }) {
  const { P, lit, size } = look;
  const sign = P.signs[hashId(id) % P.signs.length]!;
  const r = w / 2;
  const ry = r * 0.3;
  const on = lit || open;
  const band = (y: number): string => `M${-r} ${y}A${r} ${ry} 0 0 0 ${r} ${y}`;
  return (
    <g>
      <ellipse cx={r * 0.45} cy="4" rx={r * 1.25} ry={ry * 1.1} fill={P.ground.deep} opacity="0.32" pointerEvents="none" />
      <path d={`M${-r} ${-h}L${-r} 0A${r} ${ry} 0 0 0 0 ${ry}L0 ${-h}Z`} fill={sign.frame} />
      <path d={`M0 ${-h}L0 ${ry}A${r} ${ry} 0 0 0 ${r} 0L${r} ${-h}Z`} fill={sign.side} />
      <path d={`${band(-h * 0.28)}${band(-h * 0.72)}`} stroke={sign.pole} strokeOpacity="0.55" strokeWidth="2.4" fill="none" />
      <ellipse cx="0" cy={-h} rx={r} ry={ry} fill={sign.top} />
      <rect x="-5" y={-h - ry - 7} width="10" height="9" rx="2" fill={sign.pole} />
      <ellipse cx="0" cy={-h * 0.5} rx={r * 1.9} ry={size * 0.9} fill={P.screen.halo} style={{ opacity: on ? 0.22 : 0, transition: `opacity ${fade}` }} pointerEvents="none" />
    </g>
  );
}

/** The rocket on its pad: the current version. `unit` scales it from its 220 px design height. */
export function Rocket({ X, P, unit, name, glow }: { X: LaunchExtras; P: Palette; unit: number; name: string; glow: number }) {
  const R = X.rocket;
  const r = 24;
  return (
    <g transform={`scale(${unit})`}>
      {/* fins behind and beside the body */}
      <path d={`M${-r} -72L${-r - 28} -6L${-r} -32Z`} fill={R.accent} />
      <path d={`M${r} -72L${r + 28} -6L${r} -32Z`} fill={R.accentDark} />
      <path d="M-15 -22L-20 -3L20 -3L15 -22Z" fill={R.engine} />
      {/* body: two tones, with the curved foot of a cylinder */}
      <path d={`M${-r} -150L${-r} -24A${r} 6 0 0 0 0 -18L0 -150Z`} fill={R.body} />
      <path d={`M0 -150L0 -18A${r} 6 0 0 0 ${r} -24L${r} -150Z`} fill={R.shade} />
      {/* the version band */}
      <rect x={-r} y="-114" width={r} height="17" fill={R.accent} />
      <rect x="0" y="-114" width={r} height="17" fill={R.accentDark} />
      <text x="0" y="-105" textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="12" fill="#fff">{name}</text>
      {/* nose */}
      <path d={`M${-r} -150C${-r} -185 -8 -205 0 -218L0 -150Z`} fill={R.accent} />
      <path d={`M0 -218C8 -205 ${r} -185 ${r} -150L0 -150Z`} fill={R.accentDark} />
      {/* porthole */}
      <circle cx="0" cy="-130" r="10.5" fill={R.rim} />
      <circle cx="0" cy="-130" r="7.5" fill={R.glass} />
      <circle cx="0" cy="-130" r="14" fill={P.lit.halo} opacity={0.35 * glow} />
    </g>
  );
}

/** The service tower: a slim lattice with an arm toward the rocket and a beacon that glows at night. */
export function Tower({ X, glow }: { X: LaunchExtras; glow: number }) {
  const T = X.tower;
  const rungs = Array.from({ length: 9 }, (_, i) => i);
  return (
    <g>
      <rect x="-11" y="-204" width="4" height="204" fill={T.frame} />
      <rect x="7" y="-204" width="4" height="204" fill={T.frame} />
      <path d={rungs.map((i) => `M${i % 2 === 0 ? -11 : 11} ${-i * 22}L${i % 2 === 0 ? 11 : -11} ${-(i + 1) * 22}`).join("")} stroke={T.dark} strokeWidth="2" fill="none" />
      <rect x="-15" y="-212" width="30" height="9" fill={T.dark} />
      <rect x="11" y="-152" width="62" height="6" fill={T.frame} />
      <rect x="66" y="-156" width="7" height="14" fill={T.dark} />
      <circle cx="0" cy="-219" r="12" fill={T.beacon} opacity={0.35 * glow} />
      <circle cx="0" cy="-219" r="3.6" fill={T.beacon} />
    </g>
  );
}

/** A floodlight mast: a thin pole and a lamp that comes on at night. */
export function Lamp({ X, glow }: { X: LaunchExtras; glow: number }) {
  return (
    <g>
      <rect x="-2" y="-92" width="4" height="92" fill={X.tower.frame} />
      <rect x="-9" y="-98" width="18" height="8" rx="2" fill={X.tower.dark} />
      <circle cx="0" cy="-86" r="34" fill={X.lamp} opacity={0.22 * glow} />
      <rect x="-6" y="-92" width="12" height="3" fill={X.lamp} opacity={0.4 + 0.6 * glow} />
    </g>
  );
}

/** A small flat two-tone cone, like Fundamental's trees (upright here). */
export function Tree({ P, h, flip }: { P: Palette; h: number; flip: boolean }) {
  const half = clamp(h * 0.3, 5, 11);
  return (
    <g pointerEvents="none">
      <ellipse cx="2" cy="2" rx={half * 1.1} ry="3" fill={P.ground.deep} opacity="0.3" />
      <polygon points={`${-half},0 0,${-h} 0,0`} fill={flip ? P.tree.light : P.tree.mid} />
      <polygon points={`0,0 0,${-h} ${half},0`} fill={flip ? P.tree.mid : P.tree.dark} />
    </g>
  );
}
