import { useEffect, useRef, useState } from "react";
import { extrasOf } from "../ongoing/palette.js";
import { Hangar, Lamp, Plate, Rocket, Tank, Tower, Tree, extrusionOf, type ObjectLook } from "../ongoing/shapes.js";
import { paletteOf } from "../skins/pastel-isometric/palette.js";
import { celestial } from "../skins/shared/celestial.js";
import { mixValue } from "../skins/shared/mix.js";
import type { Theme } from "../skin.js";
import type { SkyState } from "../sky.js";
import { missionPaletteOf } from "./palette.js";
import { panoramaSky } from "./panoramaSky.js";

// The panoramic observation window: the world seen from inside the control room. It reuses the Pastel Isometric palette and the world's own
// shapes (the rocket, tower, lamp, hangars, tanks, trees) and its sun, moon, stars and twilight, so it is plainly the same place, only
// distant and wide. It is a strip: a sky, the curve of the planet along the bottom, a few far-off buildings, and the rocket on its pad
// carrying the current version. Nothing here is interactive and nothing is a detailed room: the frame is just a sill and two posts.

const css = `
@keyframes mc-drift { from { transform: translateX(-16px); } to { transform: translateX(16px); } }
.mc-cloud { animation: mc-drift 22s ease-in-out infinite alternate; }
@media (prefers-reduced-motion: reduce) { .mc-cloud { animation: none; } }
`;

/** The measured size of an element, kept current. */
function useSize(fallback: { w: number; h: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (element === null) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ w: Math.round(entry.contentRect.width), h: Math.round(entry.contentRect.height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
}

interface SceneProps { W: number; H: number; theme: Theme; sky: SkyState | undefined; version: string }

function Scene({ W, H, theme, sky, version }: SceneProps) {
  const P = paletteOf(theme, sky);
  const X = extrasOf(theme, sky);
  const M = missionPaletteOf(theme, sky);
  const night = sky === undefined ? (theme === "dark" ? 1 : 0) : 1 - sky.daylight;
  const ambient = sky?.ambientWindows ?? 0;
  const look: ObjectLook = { P, X, lit: false, ambient, size: 12 };
  const ext = extrusionOf(0, 1);

  // The planet's curve: the horizon is highest in the middle and falls away to both edges, a shallow arc of a very large world.
  const edgeY = H * 0.68;
  const rise = H * 0.075;
  const groundY = (x: number): number => edgeY - rise * (1 - (2 * x / W - 1) ** 2);
  const path = (top: (x: number) => number): string => {
    const steps = Math.max(8, Math.ceil(W / 14));
    let d = `M0 ${H}`;
    for (let i = 0; i <= steps; i++) d += `L${((W * i) / steps).toFixed(1)} ${top((W * i) / steps).toFixed(1)}`;
    return `${d}L${W} ${H}Z`;
  };
  const sky2 = sky === undefined ? undefined : panoramaSky(sky, W, H, edgeY - rise * 0.5);
  const halo = sky2?.focus ?? { x: W * 0.72, y: H * 0.42 };
  const haloR = Math.max(W * 0.28, H * 1.6);

  const farHill = mixValue(P.sky.base, P.ground.soil, 0.42) as string;
  const midHill = mixValue(P.sky.base, P.ground.grass, 0.72) as string;
  const u = H / 135; // everything is designed at the default window height and scales with it

  // the launch pad and what stands on it
  const rx = W * 0.68;
  const padY = groundY(rx) + (H - groundY(rx)) * 0.36;
  const unit = Math.max(0.2, (padY - H * 0.06) / 218);
  const clouds: [number, number, number][] = [[0.1, 0.2, 74], [0.33, 0.36, 52], [0.52, 0.16, 66], [0.83, 0.3, 58], [0.94, 0.12, 40]];
  const far: { x: number; kind: "hangar" | "tank"; k: number }[] = [
    { x: 0.05, kind: "hangar", k: 0.9 }, { x: 0.12, kind: "tank", k: 1 }, { x: 0.19, kind: "hangar", k: 0.7 }, { x: 0.27, kind: "hangar", k: 1.05 },
    { x: 0.4, kind: "tank", k: 0.85 }, { x: 0.46, kind: "hangar", k: 0.75 }, { x: 0.86, kind: "hangar", k: 0.95 }, { x: 0.93, kind: "tank", k: 1 },
  ];
  const trees: [number, number, number][] = [[0.23, 0.3, 26], [0.31, 0.55, 22], [0.37, 0.36, 28], [0.55, 0.5, 24], [0.79, 0.34, 26], [0.84, 0.6, 22], [0.97, 0.4, 24]];

  return (
    <g>
      <rect width={W} height={H} fill={P.sky.base} />
      <circle cx={halo.x} cy={halo.y} r={haloR} fill={P.sky.haloOuter} />
      <circle cx={halo.x} cy={halo.y} r={haloR * 0.68} fill={P.sky.haloInner} />
      {sky2 === undefined ? null : celestial({ view: { width: W, height: H }, sky: sky2 })}
      {clouds.map(([x, y, w], i) => (
        <g key={i} className="mc-cloud" style={{ animationDelay: `${-i * 3.7}s`, animationDuration: `${20 + i * 3}s` }}>
          <g transform={`translate(${W * x} ${H * y}) scale(${Math.max(0.6, u)})`} fill={P.sky.cloud}>
            <rect x={-w / 2} y="-5" width={w} height="10" rx="5" />
            <rect x={-w / 4} y="-12" width={w / 2} height="10" rx="5" />
          </g>
        </g>
      ))}

      {/* the far ranges, then the planet's curve itself */}
      <path d={path((x) => groundY(x) - H * 0.075 * (0.55 + 0.45 * Math.sin(x / (46 * u) + 1.3)) - H * 0.02)} fill={farHill} />
      <path d={path((x) => groundY(x) - H * 0.04 * (0.5 + 0.5 * Math.sin(x / (31 * u) + 4)))} fill={midHill} />
      <path d={path(groundY)} fill={P.ground.grass} />
      <path d={path((x) => groundY(x) + (H - groundY(x)) * 0.8)} fill={P.ground.soil} opacity="0.55" />

      {far.map((item, i) => {
        const x = W * item.x;
        const s = 0.5 * u * item.k;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${(groundY(x) + 3 * u).toFixed(1)}) scale(${s.toFixed(3)})`}>
            {item.kind === "hangar"
              ? <Hangar empty={false} w={64} h={38} id={`far-${i}`} look={look} ext={ext} />
              : <Tank w={30} h={48} id={`far-${i}`} look={look} open={false} />}
          </g>
        );
      })}
      {trees.map(([x, depth, h], i) => (
        <g key={i} transform={`translate(${(W * x).toFixed(1)} ${(groundY(W * x) + (H - groundY(W * x)) * depth).toFixed(1)}) scale(${u.toFixed(3)})`}>
          <Tree P={P} h={h} flip={i % 2 === 0} />
        </g>
      ))}

      {/* the launch site: pad, tower, floodlight, and the rocket carrying the current version */}
      <g transform={`translate(${rx.toFixed(1)} ${padY.toFixed(1)})`}>
        <ellipse cx="0" cy={7 * unit} rx={92 * unit} ry={19 * unit} fill={X.pad.side} />
        <ellipse cx="0" cy="0" rx={92 * unit} ry={19 * unit} fill={X.pad.top} />
        <ellipse cx="0" cy="0" rx={58 * unit} ry={12 * unit} fill={X.pad.inner} />
        <g transform={`translate(${-76 * unit} ${2 * unit}) scale(${unit})`}><Tower X={X} glow={night} /></g>
        <g transform={`translate(${160 * unit} ${4 * unit}) scale(${unit * 0.9})`}><Lamp X={X} glow={night} /></g>
        <g transform={`scale(${unit})`}><Rocket X={X} P={P} unit={1} name={version} glow={night} /></g>
        <g transform={`translate(${64 * unit + 18} ${-118 * unit})`}><Plate name={version} y={0} room={160} size={Math.max(11, Math.round(13 * u))} P={P} strong /></g>
      </g>

      {/* the glass: two faint reflections */}
      <path d={`M${W * 0.12} 0h${W * 0.05}l${-H * 0.5} ${H}h${-W * 0.05}z`} fill="#fff" opacity="0.07" pointerEvents="none" />
      <path d={`M${W * 0.2} 0h${W * 0.018}l${-H * 0.5} ${H}h${-W * 0.018}z`} fill="#fff" opacity="0.06" pointerEvents="none" />
      {/* the frame: a lintel, two posts and the sill the console stands on */}
      <rect width={W} height="3" fill={M.sill} />
      <rect width="6" height={H} fill={M.sill} />
      <rect x={W - 6} width="6" height={H} fill={M.sill} />
      <rect y={H - 6} width={W} height="6" fill={M.sill} />
      <rect y={H - 6} width={W} height="1.5" fill={M.sillHi} opacity="0.7" />
    </g>
  );
}

export function Panorama({ height, theme, sky, version }: { height: number; theme: Theme; sky: SkyState | undefined; version: string }) {
  const { ref, w, h } = useSize({ w: globalThis.innerWidth, h: height });
  return (
    <div ref={ref} role="img" aria-label={`Panoramic window: the launch site, with the rocket of version ${version}`} style={{ position: "relative", height: "100%", overflow: "hidden" }}>
      <style>{css}</style>
      <svg width={w} height={h} style={{ display: "block" }}>
        <Scene W={w} H={h} theme={theme} sky={sky} version={version} />
      </svg>
    </div>
  );
}
