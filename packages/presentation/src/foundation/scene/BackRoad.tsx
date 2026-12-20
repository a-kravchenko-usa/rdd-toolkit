import { useState, type KeyboardEvent } from "react";
import type { Planet } from "../layout/geometry.js";
import { fitLabel, onPlate } from "../primitives/text.js";
import type { SceneContext } from "../look/skin.js";
import { paletteOf } from "../look/pastel/palette.js";
import { WAY_BACK_HOVER, WAY_BACK_WORD_OPACITY, wayBackToneOf } from "../look/wayBack.js";
import { measureText } from "../primitives/text.js";

// "Back one level", in the symbolism of the world. A level that has a parent level has a ROAD on the planet: along the equator, from the
// level's own meridian (where its buildings stand) toward the parent's, which runs off the left edge of the screen. The road is part of the
// PLANET: it is placed by the same azimuth as the level's buildings (`az`), so when the planet flips it rises over the limb together with them.
// The STREET SIGN that points back hangs from the screen's left edge on two poles (Story v2/011, FR-028), so it never stands on a surface that
// scrolls under it: during a flip the sign of the level being left slides back into the edge and the new one slides out. At a city's root there
// is no road and no sign.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const ROAD_HALF = 17;
const DASH = 0.0042; // azimuth (rad) of a dash and of its gap, so the dashes ride the planet's turn

/** A level with a way back, whose road lies on the planet at azimuth `az` (rad; 0 = on the limb, as at rest). */
export interface BackLevel {
  key: string;
  az: number;
  /** The folder the sign leads back to. */
  name: string;
  /** True only at rest: the sign can be tapped. */
  active: boolean;
}

/** Screen x of the equator at azimuth `az` (rad), for az >= 0 (the near side). */
const xAt = (planet: Planet, az: number): number => planet.cx + planet.r * Math.cos(az);
/** The azimuth at which the equator leaves the screen on the left. */
const leftEdge = (planet: Planet): number => Math.acos(Math.min(1, Math.max(-1, -planet.cx / planet.r))) + 0.01;

interface Common {
  ctx: Pick<SceneContext, "theme" | "sky" | "season">;
  planet: Planet;
  levels: readonly BackLevel[];
}

/** The roads themselves: they lie on the planet, so they are drawn under the buildings. */
export function BackRoads({ ctx, planet, levels }: Common) {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const tone = P.tones[4]!;
  const reach = leftEdge(planet);
  return (
    <g data-layer="back-roads" style={{ pointerEvents: "none" }}>
      {levels.map((level) => {
        const near = Math.max(0, level.az); // the part behind the limb is hidden by the planet
        const far = Math.min(reach, level.az + reach);
        if (far <= near + 0.0005) return null;
        const x0 = xAt(planet, far);
        const x1 = xAt(planet, near);
        const y = planet.cy;
        const dashes: { a: number; b: number }[] = [];
        for (let k = Math.ceil((near - level.az) / (2 * DASH)); level.az + k * 2 * DASH < far; k++) {
          const a = Math.max(near, level.az + k * 2 * DASH);
          const b = Math.min(far, level.az + k * 2 * DASH + DASH);
          if (b > a) dashes.push({ a, b });
        }
        return (
          <g key={level.key}>
            <rect x={x0} y={y - ROAD_HALF + 4} width={x1 - x0} height={ROAD_HALF * 2} fill={tone.dim} />
            <rect x={x0} y={y - ROAD_HALF} width={x1 - x0} height={ROAD_HALF * 2} fill={tone.side} />
            <rect x={x0} y={y - ROAD_HALF + 3} width={x1 - x0} height="1.6" fill={tone.top} opacity="0.55" />
            <rect x={x0} y={y + ROAD_HALF - 4.6} width={x1 - x0} height="1.6" fill={tone.top} opacity="0.55" />
            {dashes.map(({ a, b }) => <rect key={a} x={xAt(planet, b)} y={y - 1.3} width={Math.max(0.4, xAt(planet, a) - xAt(planet, b))} height="2.6" fill={P.label.plate} opacity="0.9" />)}
          </g>
        );
      })}
    </g>
  );
}

/** The poles' length out of the screen's edge, the board's height, and how far above the bottom it hangs (px). */
const POLE = 46;
const BOARD = 56;
const HANG = 128;

/** How far a level's sign is out of the edge: 1 while it faces the user, 0 by the middle of the flip, the same for leaving and arriving. */
export const signOut = (az: number, flip: number): number => Math.max(0, 1 - Math.abs(az) / Math.max(0.01, flip / 2));

interface SignsProps {
  ctx: Pick<SceneContext, "theme" | "sky" | "season">;
  levels: readonly BackLevel[];
  /** How far the planet turns for one level (rad). */
  flip: number;
  viewHeight: number;
  disabled: boolean;
  onBack: () => void;
}

/** The street signs on the screen's left edge. A level's sign is a button. */
export function BackSigns({ ctx, levels, flip, viewHeight, disabled, onBack }: SignsProps) {
  return (
    <>
      {levels.map((level) => {
        const out = signOut(level.az, flip);
        return out <= 0.001 ? null : <BackSign key={level.key} ctx={ctx} name={level.name} out={out} top={viewHeight - HANG} disabled={disabled || !level.active} onBack={onBack} />;
      })}
    </>
  );
}

interface SignProps {
  ctx: Pick<SceneContext, "theme" | "sky" | "season">;
  name: string;
  out: number;
  top: number;
  disabled: boolean;
  onBack: () => void;
}

/** A street sign: an arrow pointing back (left) and the name of the folder to return to, held by two poles that come out of the screen's edge. */
function BackSign({ ctx, name, out, top, disabled, onBack }: SignProps) {
  const [hot, setHot] = useState(false);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const sage = P.tones[2]!; // the poles' footings keep the shared sage; the board and its lettering have their own colours
  const tone = wayBackToneOf(ctx.theme, ctx.sky);
  const W = Math.min(190, Math.max(104, measureText(name, 14, 800, font) + 34));
  const label = fitLabel(name, Number.POSITIVE_INFINITY, W - 30, (t) => measureText(t, 14, 800, font));
  const left = POLE;
  const activate = (): void => { if (!disabled) onBack(); };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); activate(); }
  };
  const eased = out * out * (3 - 2 * out);
  return (
    <g
      data-role="back-sign"
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`Back to ${name}`}
      aria-disabled={disabled}
      transform={`translate(${((eased - 1) * (left + W + 12) + (hot && !disabled ? 3 : 0)).toFixed(2)} 0)`}
      style={{ cursor: disabled ? "default" : "pointer", outline: "none", pointerEvents: disabled ? "none" : undefined }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={activate}
      onKeyDown={onKey}
      onPointerEnter={() => setHot(true)}
      onPointerLeave={() => setHot(false)}
    >
      <title>{`Back to ${name}`}</title>
      {/* the two poles, each with its footing on the screen's edge */}
      {[top + 12, top + BOARD - 12].map((y) => (
        <g key={y}>
          <rect x="-6" y={y - 3} width={left + 10} height="6" rx="1" fill={P.signs[2]!.pole} />
          <rect x="-6" y={y - 7} width="10" height="14" rx="3" fill={sage.dim} />
        </g>
      ))}
      <rect x={left} y={top + 4} width={W} height={BOARD} rx="7" fill={tone.drop} />
      <rect x={left} y={top} width={W} height={BOARD} rx="7" fill={tone.rim} />
      <rect x={left + 3.5} y={top + 3.5} width={W - 7} height={BOARD - 7} rx="4.5" fill={tone.face} />
      {/* hover: only a faint lightening of the face; the lettering keeps its contrast */}
      <rect x={left + 3.5} y={top + 3.5} width={W - 7} height={BOARD - 7} rx="4.5" fill="#ffffff" style={{ opacity: hot && !disabled ? WAY_BACK_HOVER : 0 }} pointerEvents="none" />
      <rect x={left + 6.5} y={top + 6.5} width={W - 13} height={BOARD - 13} rx="3" fill="none" stroke={tone.ink} strokeOpacity="0.8" strokeWidth="1.2" />
      <path d={`M${left + 34} ${top + 17} L${left + 17} ${top + 17} M${left + 24} ${top + 10} L${left + 17} ${top + 17} L${left + 24} ${top + 24}`} fill="none" stroke={tone.ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <text x={left + 41} y={top + 17} dominantBaseline="central" fontFamily={font} fontWeight="700" fontSize="9" letterSpacing="1.4" style={{ fill: tone.ink, opacity: WAY_BACK_WORD_OPACITY, ...onPlate(tone.face, tone.ink) }}>BACK</text>
      <text x={left + 15} y={top + 40} dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="14" style={{ fill: tone.ink, ...onPlate(tone.face, tone.ink) }}>{label}</text>
    </g>
  );
}
