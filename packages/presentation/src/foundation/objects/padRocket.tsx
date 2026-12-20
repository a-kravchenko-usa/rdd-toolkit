import { useId, type CSSProperties, type ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { label as worldLabel } from "../look/pastel/label.js";
import { readable } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import { measureText } from "../primitives/text.js";
import { onSpot, type Grounded } from "./ground.js";
import { sans } from "./paper.js";

// THE ROCKET ON ITS PAD (Story v2/011, FR-012): the shortcut to a version in development. A short, round rocket with a red nose on a pad with a gantry, alive while it waits: a service arm
// at work, vented steam, a blinking beacon and a breathing porthole, all declarative (world.css) and still under reduced motion. Its name is the world's own label, lying along it and
// ending at its foot. A drawing only: the consumer lays its own button over it.

/** What stands on the pad: the working rocket, one that has gone still before leaving, nothing, or the next one coming up. */
export type Pad = { kind: "alive" } | { kind: "calm"; retract: number } | { kind: "empty" } | { kind: "rising"; up: number };

export function RocketShape({ flame }: { flame: number }) {
  return (
    <g>
      {flame > 0 ? <path d={`M-9 -8Q0 ${String(14 + 30 * flame)} 9 -8Z`} fill="#ffb347" opacity={0.9} /> : null}
      {flame > 0 ? <path d={`M-5 -8Q0 ${String(6 + 18 * flame)} 5 -8Z`} fill="#fff1a8" /> : null}
      <path d="M-13 -34L-27 -6L-13 -14Z" fill="#c94f3f" />
      <path d="M13 -34L27 -6L13 -14Z" fill="#a83b2f" />
      <path d="M-14 -12C-18 -44 -14 -66 0 -88C14 -66 18 -44 14 -12Z" fill="#f4f1ea" />
      <path d="M0 -88C14 -66 18 -44 14 -12L0 -12Z" fill="#d5cfc4" />
      <path d="M-9.6 -70C-6 -78 -3 -84 0 -88C3 -84 6 -78 9.6 -70Z" fill="#d9604c" />
      <circle cx="0" cy="-48" r="8.5" fill="#3d405b" />
      <circle cx="0" cy="-48" r="6" fill="#8fd0e0" />
      <rect x="-10" y="-13" width="20" height="6" rx="2" fill="#6f6a86" />
    </g>
  );
}

/** A puff of vented steam at the rocket's foot, drifting `drift` px to the side. */
const puff = (x: number, delay: number, drift: number) => (
  <circle key={`${String(x)}-${String(delay)}`} className="w-rocket-steam" cx={x} cy={-7} r="5.5" fill="#fff" stroke="#c9c5d8" strokeWidth="0.6" style={{ animationDelay: `${String(delay)}s`, "--drift": `${String(drift)}px` } as CSSProperties} />
);

/**
 * Story v3/010: the Rename Version pencil as a plate of the name label's own kind. The label of an empty building begins 8 px past its base and the name ends `LABEL_BACK` px short of the foot, so
 * its far end lies `width + (LABEL_BACK - LABEL_START)` px from the foot; the pencil's plate stands `RENAME_GAP` px of clear gap beyond it. One helper places both the plate and the button over it.
 */
export const LABEL_BACK = 22;
export const LABEL_START = 8;
export const RENAME_GAP = 7.5;

/** How far from the rocket's foot, along the way the ground runs, the pencil plate's centre stands for a name that says `text`. */
export function renameDistance(ctx: SceneContext, text: string): number {
  const width = measureText(text, ctx.params.labelSize, 600, sans) + 18;
  return width + (LABEL_BACK - LABEL_START) + RENAME_GAP + (ctx.params.labelSize + 9) / 2;
}

/** The plate's centre on the screen: where the button that is laid over the plate stands. */
export function renamePlateCentre(at: Grounded, ctx: SceneContext, text: string): { x: number; y: number } {
  const angle = ((at.spot.turn - 90) * Math.PI) / 180;
  const distance = renameDistance(ctx, text);
  return { x: at.spot.x - Math.cos(angle) * distance, y: at.spot.y - Math.sin(angle) * distance };
}

/** The pencil's plate: the name's plate colours and offset shadow (one palette), lying along the ground at the name's angle, one piece with it. `lit`: an accent ring and accent ink. */
function renamePlate(at: Grounded, ctx: SceneContext, text: string, lit: boolean): ReactNode {
  const colors = paletteOf(ctx.theme, ctx.sky, ctx.season).label;
  const h = ctx.params.labelSize + 9;
  const cx = -renameDistance(ctx, text);
  const ink = lit ? "#b4472f" : readable(colors.text, colors.plate);
  const angle = at.spot.turn - 90;
  return (
    <g opacity={at.opacity} transform={`translate(${at.spot.x} ${at.spot.y}) rotate(${angle})`} data-rename-plate="">
      <circle cx={cx} cy={2.5} r={h / 2} fill={colors.plateShadow} opacity="0.7" />
      <circle cx={cx} cy={0} r={h / 2} fill={colors.plate} stroke={lit ? "#b4472f" : "none"} strokeWidth={lit ? 2 : 0} />
      <g transform={`translate(${cx} 0) scale(${(h * 0.6) / 24}) translate(-12 -12)`} fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19 4 20z" />
        <path d="M14.5 6l3.5 3.5" />
      </g>
    </g>
  );
}

/** The name along the way the rocket stands, ending just short of its foot: the world's own label, as every building's. */
function groundName(at: Grounded, ctx: SceneContext, text: string): ReactNode {
  const width = measureText(text, ctx.params.labelSize, 600, sans) + 18;
  const angle = ((at.spot.turn - 90) * Math.PI) / 180;
  // the label of an empty building begins 8 px past its base
  const back = width + LABEL_BACK;
  const base = { x: at.spot.x - Math.cos(angle) * back, y: at.spot.y - Math.sin(angle) * back };
  const placed: Placed = { id: "@ground/label", kind: "folder", index: 0, name: text, docs: 0, empty: true, alpha: 0, behind: false, angle, length: width + 20, thickness: 0, scale: 1, opacity: at.opacity, base, tip: base };
  return worldLabel(placed, ctx, text);
}

/** `name` is what the label says; left out (no version in development, or the pad standing empty), there is no label. `drawn` false leaves the bare pad. */
export function PadRocket({ at, ctx, pad, name, several, lit, rename }: { at: Grounded; ctx: SceneContext; pad: Pad; name: string | undefined; several: boolean; lit?: boolean | undefined; /** The Rename Version pencil's plate beside the name (Story v3/010): drawn only for one version with its name shown; `lit` while its button is pointed at or focused. */ rename?: { readonly lit: boolean } | undefined }) {
  const clip = useId().replace(/[^a-zA-Z0-9]/g, "");
  const alive = pad.kind === "alive";
  // the service arm draws back to the gantry before the launch and reaches out again once the next rocket stands
  const retract = pad.kind === "calm" ? pad.retract : alive ? 0 : 1;
  const { spot, squash, opacity } = at;
  const shortened = `translate(${String(spot.x)} ${String(spot.y)}) rotate(${String(spot.turn)}) scale(1 ${squash.toFixed(3)}) rotate(${String(-spot.turn)}) translate(${String(-spot.x)} ${String(-spot.y)})`;
  const rockets = (
    <g transform="translate(2 -2)">
      {several ? <g transform="translate(20 6) scale(0.68)"><RocketShape flame={0} /></g> : null}
      <RocketShape flame={0} />
    </g>
  );
  return (
    <g data-pad={pad.kind} aria-hidden="true" style={{ pointerEvents: "none" }} opacity={opacity}>
      <g transform={shortened}>
        <g transform={onSpot(spot)}>
          {lit === true ? <ellipse data-lit="1" cx="0" cy="-42" rx="44" ry="62" fill="#ffe29a" opacity="0.45" /> : null}
          <ellipse cx="0" cy="0" rx="36" ry="7" fill="#8f8aa6" />
          <ellipse cx="0" cy="-3" rx="36" ry="7" fill="#b9b4cc" />
          <path d="M-28 -3V-84M-19 -3V-84M-28 -18l9 -16l-9 -16l9 -16l-9 -18" stroke="#d9604c" strokeWidth="2.2" fill="none" />
          {pad.kind === "empty" ? null : pad.kind === "rising" ? (
            // the next rocket comes up out of the pad: nothing of it shows below the pad's surface
            <>
              <clipPath id={clip}><rect x="-60" y="-200" width="120" height="196" /></clipPath>
              <g clipPath={`url(#${clip})`}>
                <g data-rising={pad.up.toFixed(2)} transform={`translate(0 ${((1 - pad.up) * 96).toFixed(1)})`}>{rockets}</g>
              </g>
            </>
          ) : rockets}
          <g className="w-rocket-life">
            {/* someone is at work inside */}
            {alive ? <circle className="w-rocket-porthole" data-life="porthole" cx="2" cy="-50" r="6" fill="#ffd66b" /> : null}
            {/* the service arm on the gantry, welding the hull */}
            {alive ? (
              <g className="w-rocket-arm" data-life="arm">
                <rect x="-21" y="-28" width="11" height="3.6" rx="1" fill="#6f6a86" />
                <rect x="-13" y="-31" width="6" height="9" rx="2" fill="#e0ae4c" />
                <g transform="translate(-6 -26.5)">
                  <path className="w-rocket-spark" d="M0 -6L1.4 -1.4L6 0L1.4 1.4L0 6L-1.4 1.4L-6 0L-1.4 -1.4Z" fill="#fff3a8" stroke="#f08a24" strokeWidth="0.8" />
                  <path className="w-rocket-spark" d="M3 3l4 4M2 -4l5 -3M-3 4l-3 5" stroke="#ffb347" strokeWidth="1.2" strokeLinecap="round" fill="none" style={{ animationDelay: "0.12s" }} />
                </g>
              </g>
            ) : (
              <g data-arm="still" transform={`translate(-19 0) scale(${(1 - 0.8 * retract).toFixed(3)} 1) translate(19 0)`}>
                <rect x="-21" y="-28" width="11" height="3.6" rx="1" fill="#6f6a86" />
                <rect x="-13" y="-31" width="6" height="9" rx="2" fill="#e0ae4c" />
              </g>
            )}
            {/* fuel venting at the foot */}
            {alive ? <g data-life="steam">{[puff(-10, 0, -20), puff(14, 0.9, 18), puff(-12, 1.8, -16), puff(12, 2.7, 22)]}</g> : null}
            {/* the warning light on the gantry: lit but not blinking while nothing is at work */}
            <g className={alive ? "w-rocket-beacon" : undefined} data-life={alive ? "beacon" : undefined}>
              <circle cx="-23.5" cy="-88" r="6.5" fill="#ff6b4a" opacity="0.35" />
              <circle cx="-23.5" cy="-88" r="3" fill="#e2503c" />
            </g>
          </g>
        </g>
      </g>
      {pad.kind === "empty" || name === undefined ? null : groundName(at, ctx, name)}
      {rename === undefined || several || pad.kind === "empty" || name === undefined ? null : renamePlate(at, ctx, name, rename.lit)}
    </g>
  );
}
