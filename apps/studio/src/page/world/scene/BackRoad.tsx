import { useState, type KeyboardEvent } from "react";
import type { Standing } from "../layout/corner.js";
import type { Planet } from "../layout/geometry.js";
import { fitLabel } from "../primitives/text.js";
import type { SceneContext } from "../look/skin.js";
import { paletteOf } from "../look/pastel/palette.js";
import { measureText } from "../primitives/text.js";

// "Back one level", in the symbolism of the world. A level that has a parent level has a ROAD on the planet: along the equator, from the
// level's own meridian (where its buildings stand) toward the parent's, which runs off the left edge of the screen. A STREET SIGN stands
// on its verge, pointing back, with the parent folder's name. The road and the sign are part of the PLANET: they are placed by the same
// azimuth as the level's buildings (`az`), so when the planet flips they rise over the limb together with the buildings, or sink behind it,
// and never move on their own. Tapping the sign goes up one level. At a city's root there is no road and no sign.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const ROAD_HALF = 17;
/** The sign's size relative to its first design (the board, post and hit area scale together about the post's foot). */
const SIGN_SCALE = 0.765;
/** Gap (px) between the screen's left edge and the scaled board, where the planet stands at the left. */
const SIGN_MARGIN = 8;
/** How far the post's footing reaches below the point the post stands on (px, before scaling). */
const FOOTING = 4.4;
const DASH = 0.0042; // azimuth (rad) of a dash and of its gap, so the dashes ride the planet's turn

/** Where the post stands: on the verge, just above the road (y on the left-standing planet). */
const postY = (planet: Planet): number => planet.cy - ROAD_HALF - 5;

/**
 * Where along the road (x on the left-standing planet) a sign carried into the corner stands, so that its board is as far from the screen's left side as its footing is from the bottom.
 * The carry is rigid, so the difference of the two gaps is linear in x.
 */
function evenX(standing: Standing, y: number, half: number): number {
  const difference = (x: number): number => {
    const foot = standing.carry({ x, y });
    return foot.x - half - (standing.height - foot.y - FOOTING * SIGN_SCALE);
  };
  return -difference(0) / (difference(1) - difference(0));
}

/** A level with a way back, standing on the planet at azimuth `az` (rad; 0 = on the limb, as at rest). */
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

interface SignsProps extends Common {
  disabled: boolean;
  onBack: () => void;
  /**
   * Where the planet stands elsewhere than at the left (Story v2/010, UD-8): the signs are computed on the left-standing planet and carried with it, each still upright. `planet` is then
   * not read. Left out, the signs stand on `planet`, as they always have.
   */
  standing?: Standing | undefined;
}

/** The street signs: each stands on its road's verge and turns with the planet (foreshortened toward the limb, hidden behind it). */
export function BackSigns({ ctx, planet: given, levels, disabled, onBack, standing }: SignsProps) {
  const planet = standing?.planet ?? given;
  const limb = planet.cx + planet.r;
  const W = Math.min(150, Math.max(84, limb - 16));
  const half = (SIGN_SCALE * W) / 2;
  // in the corner: as far from the left side as from the bottom; at the left: SIGN_MARGIN from the screen's left edge
  const center = standing === undefined ? SIGN_MARGIN + half : evenX(standing, postY(planet), half);
  const left = center - W / 2;
  const restAz = Math.acos(Math.min(1, Math.max(-1, (center - planet.cx) / planet.r)));
  return (
    <>
      {levels.map((level) => {
        const az = level.az + restAz;
        if (az <= 0.002 || az >= Math.PI / 2) return null;
        const sx = Math.min(1, Math.sin(az) / Math.sin(restAz));
        return <BackSign key={level.key} ctx={ctx} planet={planet} name={level.name} W={W} left={left} dx={xAt(planet, az) - center} sx={sx} limb={limb} standing={standing} disabled={disabled || !level.active} onBack={onBack} />;
      })}
    </>
  );
}

interface SignProps {
  ctx: Pick<SceneContext, "theme" | "sky" | "season">;
  planet: Planet;
  name: string;
  W: number;
  left: number;
  /** Where the planet's turn has carried the sign horizontally, and how much it is foreshortened. */
  dx: number;
  sx: number;
  limb: number;
  standing: Standing | undefined;
  disabled: boolean;
  onBack: () => void;
}

/** A street sign: an arrow pointing back (left) and the name of the folder to return to. A button. */
function BackSign({ ctx, planet, name, W, left, dx, sx, limb, standing, disabled, onBack }: SignProps) {
  const [hot, setHot] = useState(false);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const tone = P.tones[2]!; // sage: a street sign's green
  const H = 56;
  const baseY = postY(planet);
  const top = baseY - 30 - H;
  const center = left + W / 2;
  const label = fitLabel(name, Number.POSITIVE_INFINITY, W - 30, (t) => measureText(t, 14, 800, font));
  const activate = (): void => { if (!disabled) onBack(); };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); activate(); }
  };
  const lift = hot && !disabled ? -2 : 0;
  // where the post's foot goes: along the left-standing planet by the turn and, where the planet stands elsewhere, carried with it (the sign itself stays upright)
  const foot = standing?.carry({ x: center + dx, y: baseY });
  const moved = foot === undefined ? { x: dx, y: 0 } : { x: foot.x - center, y: foot.y - baseY };
  const clipId = "back-sign-clip";
  return (
    <g clipPath={`url(#${clipId})`}>
      <clipPath id={clipId}><rect x="-300" y="0" width={limb + 300} height="20000" transform={standing?.matrix} /></clipPath>
      <g
        data-role="back-sign"
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`Back to ${name}`}
        aria-disabled={disabled}
        style={{ cursor: disabled ? "default" : "pointer", outline: "none", pointerEvents: disabled ? "none" : undefined }}
        transform={`translate(${moved.x.toFixed(2)} ${standing === undefined ? lift : (moved.y + lift).toFixed(2)}) translate(${center} 0) scale(${sx.toFixed(4)} 1) translate(${-center} 0) translate(${center} ${baseY}) scale(${SIGN_SCALE}) translate(${-center} ${-baseY})`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={activate}
        onKeyDown={onKey}
        onPointerEnter={() => setHot(true)}
        onPointerLeave={() => setHot(false)}
      >
        <title>{`Back to ${name}`}</title>
        <rect x={left - 4} y={top - 4} width={W + 8} height={H + 42} fill="transparent" />
        <ellipse cx={center} cy={baseY + 1} rx="11" ry="3.4" fill={tone.dim} opacity="0.55" />
        <rect x={center - 3} y={top + H - 2} width="6" height={baseY - (top + H) + 2} fill={P.signs[2]!.pole} />
        <rect x={left} y={top + 4} width={W} height={H} rx="7" fill={tone.dim} />
        <rect x={left} y={top} width={W} height={H} rx="7" fill={tone.side} />
        <rect x={left + 3.5} y={top + 3.5} width={W - 7} height={H - 7} rx="4.5" fill={tone.front} />
        {/* hover: only a faint lightening of the face; the lettering keeps its contrast */}
        <rect x={left + 3.5} y={top + 3.5} width={W - 7} height={H - 7} rx="4.5" fill="#ffffff" style={{ opacity: hot && !disabled ? 0.1 : 0 }} pointerEvents="none" />
        <rect x={left + 6.5} y={top + 6.5} width={W - 13} height={H - 13} rx="3" fill="none" stroke={P.label.plate} strokeOpacity="0.8" strokeWidth="1.2" />
        <path d={`M${left + 34} ${top + 17} L${left + 17} ${top + 17} M${left + 24} ${top + 10} L${left + 17} ${top + 17} L${left + 24} ${top + 24}`} fill="none" stroke={P.label.plate} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <text x={left + 41} y={top + 17} dominantBaseline="central" fontFamily={font} fontWeight="700" fontSize="9" letterSpacing="1.4" style={{ fill: P.label.plate, opacity: 0.9 }}>BACK</text>
        <text x={left + 15} y={top + 40} dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="14" style={{ fill: P.label.plate }}>{label}</text>
      </g>
    </g>
  );
}
