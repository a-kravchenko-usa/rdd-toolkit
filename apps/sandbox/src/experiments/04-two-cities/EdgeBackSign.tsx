// The way back, mounted on the screen's left edge (Product Owner, 2026-12-13): the board is held by two poles that come out of the edge, as the
// entrance sign is held by its two out of the ground, so it no longer stands on a planet that scrolls under it. It still arrives and leaves with
// the planet's turn: the sign of the level being left slides back into the edge and the new one slides out.

import { useState, type KeyboardEvent } from "react";
import { measureText, paletteOf, type BackLevel, type SceneContext } from "../../world.js";

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const POLE = 46;
const H = 56;

export function EdgeBackSigns({ ctx, levels, flip, viewHeight, disabled, onBack }: {
  ctx: Pick<SceneContext, "theme" | "sky" | "season">;
  levels: readonly BackLevel[];
  /** How far the planet turns for one level (rad): each sign is out of sight by the middle of it. */
  flip: number;
  viewHeight: number;
  disabled: boolean;
  onBack: () => void;
}) {
  const [hot, setHot] = useState(false);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const tone = P.tones[2]!; // sage: a street sign's green
  const top = viewHeight - 128;
  return (
    <>
      {levels.map((level) => {
        const out = Math.max(0, 1 - Math.abs(level.az) / Math.max(0.01, flip / 2));
        if (out <= 0.001) return null;
        const W = Math.min(190, Math.max(104, measureText(level.name, 14, 800, font) + 34));
        const left = POLE;
        const off = !level.active || disabled;
        const press = (): void => { if (!off) onBack(); };
        const onKey = (event: KeyboardEvent): void => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); press(); }
        };
        const eased = out * out * (3 - 2 * out);
        return (
          <g
            key={level.key}
            data-role="back-sign"
            role="button"
            tabIndex={off ? -1 : 0}
            aria-label={`Back to ${level.name}`}
            aria-disabled={off}
            transform={`translate(${((eased - 1) * (left + W + 12) + (hot && !off ? 3 : 0)).toFixed(2)} 0)`}
            style={{ cursor: off ? "default" : "pointer", outline: "none", pointerEvents: off ? "none" : undefined }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={press}
            onKeyDown={onKey}
            onPointerEnter={() => setHot(true)}
            onPointerLeave={() => setHot(false)}
          >
            <title>{`Back to ${level.name}`}</title>
            {/* the two poles, each with its footing on the screen's edge */}
            {[top + 12, top + H - 12].map((y) => (
              <g key={y}>
                <rect x="-6" y={y - 3} width={left + 10} height="6" rx="1" fill={P.signs[2]!.pole} />
                <rect x="-6" y={y - 7} width="10" height="14" rx="3" fill={tone.dim} />
              </g>
            ))}
            <rect x={left} y={top + 4} width={W} height={H} rx="7" fill={tone.dim} />
            <rect x={left} y={top} width={W} height={H} rx="7" fill={tone.side} />
            <rect x={left + 3.5} y={top + 3.5} width={W - 7} height={H - 7} rx="4.5" fill={tone.front} />
            {/* hover: only a faint lightening of the face; the lettering keeps its contrast */}
            <rect x={left + 3.5} y={top + 3.5} width={W - 7} height={H - 7} rx="4.5" fill="#ffffff" style={{ opacity: hot && !off ? 0.1 : 0 }} pointerEvents="none" />
            <rect x={left + 6.5} y={top + 6.5} width={W - 13} height={H - 13} rx="3" fill="none" stroke={P.label.plate} strokeOpacity="0.8" strokeWidth="1.2" />
            <path d={`M${left + 34} ${top + 17}H${left + 17}M${left + 24} ${top + 10}L${left + 17} ${top + 17}L${left + 24} ${top + 24}`} fill="none" stroke={P.label.plate} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <text x={left + 41} y={top + 17} dominantBaseline="central" fontFamily={font} fontWeight="700" fontSize="9" letterSpacing="1.4" style={{ fill: P.label.plate, opacity: 0.9 }}>BACK</text>
            <text x={left + 15} y={top + 40} dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="14" style={{ fill: P.label.plate }}>{level.name}</text>
          </g>
        );
      })}
    </>
  );
}
