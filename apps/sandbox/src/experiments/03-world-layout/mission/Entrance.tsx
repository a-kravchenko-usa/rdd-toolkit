import { useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Planet, Viewport } from "../geometry.js";
import { extrasOf } from "../ongoing/palette.js";
import { Plate, extrusionOf } from "../ongoing/shapes.js";
import { paletteOf } from "../skins/pastel-isometric/palette.js";
import type { Theme } from "../skin.js";
import type { SkyState } from "../sky.js";

// The entrance to Ongoing 2 — Mission Control: a small hangar standing on Fundamental's visible planetary surface, just below the Ongoing 1
// pill, with a plate that names it. It is NOT one of the folder buildings: it does not scroll, does not belong to the carousel, and is drawn
// over the world (a round-roofed hangar with a dish and a beacon, so it cannot be mistaken for a folder). Clicking it (or Enter / Space
// when focused) is the hard cut into Mission Control. It stands on the planet's limb, upright to the surface there.
// Pastel Isometric only, like the launch site; it is drawn the same way in every skin so the entrance is always reachable.

export const ENTRANCE_NAME = "Ongoing 2 — Mission Control";
const W = 64;
const H = 42;
const DEPTH = 22;
const fade = "420ms ease-out";

/** Where the hangar stands: on the planet's limb at this height. */
export const ENTRANCE_Y = 118;

function limbX(planet: Planet, y: number): number {
  const dy = y - planet.cy;
  return planet.cx + Math.sqrt(Math.max(0, planet.r * planet.r - dy * dy));
}

interface Props {
  planet: Planet;
  view: Viewport;
  theme: Theme;
  sky?: SkyState | undefined;
  /** 0..1: it fades away while the planet rolls to Ongoing 1. */
  opacity: number;
  interactive: boolean;
  onEnter: () => void;
}

export function MissionEntrance({ planet, view, theme, sky, opacity, interactive, onEnter }: Props) {
  const [hot, setHot] = useState(false);
  const [focus, setFocus] = useState(false);
  const P = paletteOf(theme, sky);
  const X = extrasOf(theme, sky);
  const tone = P.tones[4]!; // dusk indigo: the colour of the control room
  const y = Math.min(ENTRANCE_Y, Math.max(60, view.height - 150));
  const base = { x: limbX(planet, y) - 4, y };
  const theta = Math.atan2(y - planet.cy, base.x - planet.cx); // the radial direction on screen
  const rot = (theta * 180) / Math.PI + 90;
  const ext = extrusionOf(rot, 1);
  const e = { x: ext.x * DEPTH, y: ext.y * DEPTH };
  const lit = hot || focus;
  const glow = lit ? 1 : (sky?.ambientWindows ?? 0);
  const arch = `M${-W / 2} 0L${-W / 2} ${-H * 0.46}C${-W / 2} ${-H * 0.86} ${-W * 0.28} ${-H} 0 ${-H}C${W * 0.28} ${-H} ${W / 2} ${-H * 0.86} ${W / 2} ${-H * 0.46}L${W / 2} 0Z`;
  const door = `M-15 0L-15 -17C-15 -26 -8 -29 0 -29C8 -29 15 -26 15 -17L15 0Z`;
  const half = (W + 18) / 2;
  const plateOffset = H + 12 + DEPTH * 0.6;
  const plate = { x: base.x + Math.cos(theta) * plateOffset + 92, y: base.y + Math.sin(theta) * plateOffset + 4 };
  const press = (event: ReactKeyboardEvent): void => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onEnter(); }
  };

  if (opacity <= 0.01) return null;
  return (
    <g
      data-entrance="mission-control"
      role="button"
      tabIndex={interactive ? 0 : -1}
      aria-label={`Enter ${ENTRANCE_NAME}`}
      onClick={() => { if (interactive) onEnter(); }}
      onKeyDown={press}
      onPointerEnter={() => setHot(true)}
      onPointerLeave={() => setHot(false)}
      onFocus={(event) => setFocus(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => setFocus(false)}
      style={{ cursor: interactive ? "pointer" : "default", pointerEvents: interactive ? "auto" : "none", opacity, outline: "none" }}
    >
      <title>{ENTRANCE_NAME}</title>
      <g transform={`translate(${base.x.toFixed(1)} ${base.y.toFixed(1)}) rotate(${rot.toFixed(2)})`}>
        <g style={{ transformOrigin: "0px 0px", transform: lit ? "scale(1.07)" : "scale(1)", transition: "transform .16s ease" }}>
          <ellipse cx={e.x * 0.5} cy={e.y * 0.5 + 4} rx={W * 0.7} ry={DEPTH * 0.25 + 5} fill={P.ground.deep} opacity="0.32" pointerEvents="none" />
          {/* the round roof, swept back along the extrusion, then the right-hand wall */}
          {Array.from({ length: 8 }, (_, k) => (
            <path key={k} d={arch} transform={`translate(${(e.x * (8 - k)) / 8} ${(e.y * (8 - k)) / 8})`} fill={tone.top} />
          ))}
          <polygon points={`${W / 2},0 ${W / 2},${-H * 0.46} ${W / 2 + e.x},${-H * 0.46 + e.y} ${W / 2 + e.x},${e.y}`} fill={tone.side} />
          <path d={arch} fill={tone.front} />
          <rect x={-W / 2 - 3} y="-5" width={W + 6} height="6" fill={tone.side} />
          {/* the door: dark when idle, warm when hovered or focused (and at night) */}
          <path d={door} fill={tone.dim} />
          <path d={door} fill={P.lit.door} style={{ opacity: glow, transition: `opacity ${fade}` }} />
          <path d={[0.3, 0.6].map((k) => `M-15 ${-29 * k}h30`).join("")} stroke={tone.front} strokeOpacity="0.3" strokeWidth="1.4" fill="none" />
          {/* a dish on a mast, and a beacon */}
          <g transform={`translate(${W * 0.22} ${-H * 0.93})`}>
            <rect x="-1.2" y="-15" width="2.4" height="15" fill={X.tower.frame} />
            <ellipse cx="0" cy="-17" rx="9" ry="3.4" transform="rotate(-24 0 -17)" fill={X.tower.dark} />
            <circle cx="0" cy="-17" r="1.7" fill={X.tower.beacon} />
          </g>
          <circle cx={-W * 0.3} cy={-H * 0.9} r="9" fill={X.tower.beacon} opacity={0.3 * Math.max(glow, 0.25)} />
          <circle cx={-W * 0.3} cy={-H * 0.9} r="2.6" fill={X.tower.beacon} />
        </g>
      </g>
      <g transform={`translate(${plate.x.toFixed(1)} ${plate.y.toFixed(1)})`}>
        <Plate name={ENTRANCE_NAME} y={0} room={260} size={11.5} P={P} lit={lit} strong />
      </g>
      {focus ? <rect x={base.x - half} y={base.y - H - 8} width={plate.x - base.x + half + 80} height={H + 24} rx="10" fill="none" stroke={P.lit.halo} strokeWidth="2" strokeDasharray="5 4" pointerEvents="none" /> : null}
    </g>
  );
}
