import type { SceneContext } from "../../skin.js";
import { paletteOf } from "./palette.js";

// Sky / background: a flat field with two concentric pale discs (the sample's halo) and a few flat clouds that drift slightly as the
// carousel scrolls and slide with the planet when it turns. No gradients, no glow. In the dark theme the same shapes are a plum night
// and the discs read as a moon's halo. With a time of day, the field blends from the day colours to the night ones, and the halo is
// centred on the sun (by day) or the moon (by night) as it travels; the sun, moon and stars themselves are drawn by the structure.
export function background({ view, offset, spin, theme, sky, season }: SceneContext) {
  const colors = paletteOf(theme, sky, season).sky;
  const r = Math.min(view.width * 0.3, view.height * 0.62);
  const cx = sky === undefined ? view.width * 0.7 : sky.focus.x;
  const cy = sky === undefined ? view.height * 0.42 : sky.focus.y;
  const drift = (k: number): number => ((k * 137) % 40) - offset * 0.02 * (k % 3 === 0 ? 1.4 : 1) - spin * 70 * (k % 2 === 0 ? 1 : 0.7);
  const span = view.width + 240; // clouds slide with the planet's turn and wrap around off-screen
  const wrap = (x: number): number => ((((x + 120) % span) + span) % span) - 120;
  const clouds: [number, number, number][] = [[0.52, 0.16, 70], [0.86, 0.62, 54], [0.62, 0.84, 62], [0.9, 0.2, 40]];
  return (
    <>
      <rect width={view.width} height={view.height} fill={colors.base} />
      <circle cx={cx} cy={cy} r={r} fill={colors.haloOuter} />
      <circle cx={cx} cy={cy} r={r * 0.68} fill={colors.haloInner} />
      {clouds.map(([x, y, w], i) => (
        <g key={i} transform={`translate(${wrap(view.width * x + drift(i))} ${view.height * y})`} fill={colors.cloud}>
          <rect x={-w / 2} y="-5" width={w} height="10" rx="5" />
          <rect x={-w / 4} y="-12" width={w / 2} height="10" rx="5" />
        </g>
      ))}
    </>
  );
}
