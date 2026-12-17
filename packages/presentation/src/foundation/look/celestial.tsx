import { basePalette as base } from "../../appearance/palette.js";
import type { SceneContext } from "./skin.js";

// The default sun, moon, stars and twilight glow, drawn behind everything but the sky itself (so the planet hides a body that has
// set, and buildings stand in front of it). It is the same for every skin for now; a skin may later supply its own. Cost: a handful of
// shapes and three gradients per frame, plus a few dozen small circles for the stars when it is dark.

const lerpHex = (a: [number, number, number], b: [number, number, number], t: number): string => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(",")})`;
const smooth = (t: number): number => Math.min(1, Math.max(0, t)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, t)));

export function celestial({ view, sky }: Pick<SceneContext, "view" | "sky">) {
  if (sky === undefined) return null;
  const { width: W, height: H } = view;
  const r = Math.min(40, Math.max(16, Math.min(W, H) * 0.045));
  const sun = sky.sun;
  const moon = sky.moon;
  // bodies look larger and redder near the horizon
  const sunScale = 1 + 0.25 * Math.max(0, 1 - sun.h * 3);
  const moonScale = 1 + 0.18 * Math.max(0, 1 - moon.h * 3);
  const warm = smooth(sun.h / 0.5); // 0 at the horizon (orange) .. 1 high up (pale yellow)
  const sunColor = lerpHex([255, 150, 90], [255, 242, 184], warm);
  const sunVisible = sun.h > -0.35;
  const moonVisible = moon.h > -0.35;
  const dayGlow = Math.max(0, sky.daylight - 0.1);
  return (
    <>
      <defs>
        <radialGradient id="sky-sun-glow">
          <stop offset="0" stopColor={sunColor} stopOpacity={0.75 * dayGlow + 0.15 * sky.twilight} />
          <stop offset="1" stopColor={sunColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sky-moon-glow">
          <stop offset="0" stopColor="#c8d2ff" stopOpacity={0.4 * (1 - sky.daylight)} />
          <stop offset="1" stopColor="#c8d2ff" stopOpacity="0" />
        </radialGradient>
        {/* the warm wash of sunrise and sunset, centred where the sun is */}
        {/* centred a little way out from the sun (which sits at the planet's edge), so the glow lights the open sky, not just the corner */}
        <radialGradient id="sky-twilight" gradientUnits="userSpaceOnUse" cx={sun.x + (W - sun.x) * 0.3} cy={sun.y} r={Math.max(W, H) * 1.0}>
          <stop offset={base["wash-stop-1"]} stopColor={base["wash-glow"]} stopOpacity={base["wash-alpha-1"]} />
          <stop offset={base["wash-stop-2"]} stopColor={base["wash-rose"]} stopOpacity={base["wash-alpha-2"]} />
          <stop offset={base["wash-stop-3"]} stopColor={base["wash-dusk"]} stopOpacity={base["wash-alpha-3"]} />
          <stop offset={base["wash-stop-4"]} stopColor={base["wash-dusk"]} stopOpacity={base["wash-alpha-4"]} />
        </radialGradient>
      </defs>
      {/* added to the sky as light (screen blend), so dawn and dusk glow instead of just tinting */}
      {sky.twilight > 0.01 ? (
        <>
          <rect width={W} height={H} fill="url(#sky-twilight)" opacity={Math.min(1, sky.twilight * Number(base["wash-alpha-layer"]))} style={{ mixBlendMode: "screen" }} />
          <rect width={W} height={H} fill={base["wash-veil"]} opacity={Number(base["wash-alpha-veil"]) * sky.twilight} style={{ mixBlendMode: "screen" }} />
        </>
      ) : null}
      {sky.stars > 0.02 ? (
        <g fill="#ffffff" opacity={sky.stars}>
          {Array.from({ length: 48 }, (_, i) => <circle key={i} cx={(i * 151 + 40) % W} cy={(i * 67 + 13) % (H * 0.85)} r={i % 7 === 0 ? 1.3 : 0.8} opacity={0.35 + (i % 4) * 0.18} />)}
        </g>
      ) : null}
      {moonVisible ? (
        <g>
          <circle cx={moon.x} cy={moon.y} r={r * 3.6 * moonScale} fill="url(#sky-moon-glow)" />
          <circle cx={moon.x} cy={moon.y} r={r * 0.82 * moonScale} fill="#eef1ff" />
          <circle cx={moon.x - r * 0.25} cy={moon.y - r * 0.18} r={r * 0.2} fill="#c4cbe6" opacity="0.55" />
          <circle cx={moon.x + r * 0.28} cy={moon.y + r * 0.22} r={r * 0.28} fill="#c4cbe6" opacity="0.4" />
        </g>
      ) : null}
      {sunVisible ? (
        <g>
          <circle cx={sun.x} cy={sun.y} r={r * 5 * sunScale} fill="url(#sky-sun-glow)" />
          <circle cx={sun.x} cy={sun.y} r={r * sunScale} fill={sunColor} />
        </g>
      ) : null}
    </>
  );
}
