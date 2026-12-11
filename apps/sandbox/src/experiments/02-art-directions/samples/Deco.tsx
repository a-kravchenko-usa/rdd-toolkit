import { useId } from "react";

// Art Deco gilt: emerald lacquer, brushed gold, strict symmetry, stepped setbacks and fan ornament. The building's name lives on
// a gilded plaque (dark green on gold, wide-tracked geometric capitals), the way real Deco lobbies carry theirs.
const type = "Futura, 'Avenir Next', 'Century Gothic', 'Trebuchet MS', sans-serif";

export function Deco({ name = "architecture" }: { name?: string }) {
  const k = useId().replace(/:/g, "");
  const gold = `url(#${k}g)`;
  const tiers = [
    { x0: 158, x1: 242, y0: 132, y1: 184, cols: 6, rows: 3 },
    { x0: 172, x1: 228, y0: 84, y1: 132, cols: 4, rows: 3 },
    { x0: 184, x1: 216, y0: 52, y1: 84, cols: 2, rows: 2 },
  ];
  const fan = Array.from({ length: 9 }, (_, i) => ((-170 + i * 20) * Math.PI) / 180);
  const zig = Array.from({ length: 22 }, (_, i) => `${158 + i * 4},${i % 2 === 0 ? 136 : 142}`).join(" ");
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <linearGradient id={`${k}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a6a24" />
          <stop offset="0.3" stopColor="#f3d98a" />
          <stop offset="0.55" stopColor="#b88d35" />
          <stop offset="0.8" stopColor="#f3d98a" />
          <stop offset="1" stopColor="#9a7428" />
        </linearGradient>
        <linearGradient id={`${k}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04130f" />
          <stop offset="0.75" stopColor="#0c3029" />
          <stop offset="1" stopColor="#134a3e" />
        </linearGradient>
        <linearGradient id={`${k}e`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0f4a40" />
          <stop offset="0.5" stopColor="#13594d" />
          <stop offset="1" stopColor="#0b362f" />
        </linearGradient>
        <radialGradient id={`${k}o`} cx="0.5" cy="0.6" r="0.5">
          <stop offset="0" stopColor="#e8c765" stopOpacity="0.38" />
          <stop offset="1" stopColor="#e8c765" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${k}s)`} />
      <rect width="400" height="300" fill={`url(#${k}o)`} />
      {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 151) % 400} cy={(i * 47) % 150 + 6} r={i % 5 === 0 ? 1 : 0.5} fill="#f3d98a" opacity={0.3 + (i % 3) * 0.2} />)}

      {/* ground: black-green with gilt orbit lines */}
      <path d="M-20 271 A700 700 0 0 1 420 271 V300 H-20 Z" fill="#04130f" />
      {[0, 10, 24, 44].map((d, i) => <path key={d} d={`M-20 ${271 + d} A700 700 0 0 1 420 ${271 + d}`} fill="none" stroke={gold} strokeWidth={i === 0 ? 1.4 : 0.7} opacity={1 - i * 0.22} />)}

      {/* base tier carries the name */}
      <rect x="138" y="184" width="124" height="52" fill={`url(#${k}e)`} />
      <rect x="140.5" y="186.5" width="119" height="47" fill="none" stroke={gold} strokeWidth="0.6" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={144 + i * 18.7} y1="186.5" x2={144 + i * 18.7} y2="233.5" stroke={gold} strokeWidth="0.5" opacity="0.7" />)}
      <rect x="148" y="193" width="104" height="17" fill={gold} />
      <rect x="148" y="193" width="104" height="17" fill="none" stroke="#f9e7ae" strokeWidth="0.5" />
      <text x="200" y="201.8" textAnchor="middle" dominantBaseline="central" fontFamily={type} fontWeight="700" fontSize="8.6" letterSpacing="1.7" fill="#0a2722">{name.toUpperCase()}</text>
      {/* arched lobby door with a fan over it */}
      <path d="M189 236 V220 Q200 208 211 220 V236 Z" fill="#06201b" stroke={gold} strokeWidth="0.8" />
      {fan.slice(1, -1).map((a, i) => <line key={i} x1="200" y1="223" x2={200 + Math.cos(a) * 9} y2={223 + Math.sin(a) * 9} stroke={gold} strokeWidth="0.5" />)}

      {/* upper tiers: pilasters, slit windows (a few lit), gilt caps */}
      {tiers.map(({ x0, x1, y0, y1, cols, rows }, t) => {
        const w = (x1 - x0) / cols;
        return (
          <g key={t}>
            <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={`url(#${k}e)`} />
            <rect x={x0 - 3} y={y0 - 1.6} width={x1 - x0 + 6} height="2.4" fill={gold} />
            {Array.from({ length: cols + 1 }, (_, i) => <line key={i} x1={x0 + i * w} y1={y0} x2={x0 + i * w} y2={y1} stroke={gold} strokeWidth="0.7" />)}
            {Array.from({ length: cols }, (_, c) => Array.from({ length: rows }, (_, r) => {
              const lit = (c * 3 + r * 5 + t) % 4 === 0;
              return <rect key={`${c}${r}`} x={x0 + c * w + w / 2 - 1.6} y={y0 + 6 + r * ((y1 - y0 - 8) / rows)} width="3.2" height={Math.max(5, (y1 - y0 - 8) / rows - 5)} fill={lit ? "#f6df97" : "#061f1a"} opacity={lit ? 0.9 : 1} />;
            }))}
          </g>
        );
      })}
      <polyline points={zig} fill="none" stroke={gold} strokeWidth="0.8" />

      {/* arched crown with fan ornament, spire */}
      <path d="M184 52 V50 Q200 30 216 50 V52 Z" fill={`url(#${k}e)`} stroke={gold} strokeWidth="0.9" />
      {fan.map((a, i) => <line key={i} x1="200" y1="50" x2={200 + Math.cos(a) * 13} y2={50 + Math.sin(a) * 13} stroke={gold} strokeWidth="0.5" />)}
      <line x1="200" y1="38" x2="200" y2="27" stroke={gold} strokeWidth="1.2" />
      <polygon points="200,28 202.6,33 200,38 197.4,33" fill={gold} />
    </svg>
  );
}
