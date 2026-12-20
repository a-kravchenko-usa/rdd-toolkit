// Story v3/010 Sandbox (mock): the Rename Version pencil, drawn as the version name's own plate: the same pill colours (plate and its offset shadow, in every theme, sky and season), the same
// depth, lying along the ground at the same angle as the name and ending one small gap beyond it. One piece with the name, so it turns, shortens and fades with it.

import { measureText, paletteOf, type Placed, type SceneContext } from "../../world.js";

const FONT = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
/** How far past the name's far end the pencil's plate is centred, in px along the ground (shared with the button laid over it). */
export const gapAfter = (nameWidth: number): number => nameWidth + 18 + 22 + 10.5; // a 7.5 px gap between the two plates (half of the first 15 px, at the Product Owner's request)

export function renamePlate(place: Placed, ctx: SceneContext, nameText: string, lit: boolean) {
  const colors = paletteOf(ctx.theme, ctx.sky, ctx.season).label;
  const size = ctx.params.labelSize;
  const h = size + 9;
  const cx = -gapAfter(measureText(nameText, size, 600, FONT));
  const scale = (h * 0.6) / 24;
  return (
    <g opacity={place.opacity} transform={`translate(${place.base.x} ${place.base.y}) rotate(${(place.angle * 180) / Math.PI})`} data-rename-plate>
      <circle cx={cx} cy={2.5} r={h / 2} fill={colors.plateShadow} opacity="0.7" />
      <circle cx={cx} cy={0} r={h / 2} fill={colors.plate} stroke={lit ? "#b4472f" : "none"} strokeWidth={lit ? 2 : 0} />
      <g transform={`translate(${cx} 0) scale(${scale}) translate(-12 -12)`} fill="none" stroke={lit ? "#b4472f" : colors.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19 4 20z" />
        <path d="M14.5 6l3.5 3.5" />
      </g>
    </g>
  );
}
