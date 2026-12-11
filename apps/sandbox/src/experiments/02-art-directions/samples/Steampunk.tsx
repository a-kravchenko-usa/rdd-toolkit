import { useId } from "react";

// Steampunk (the mood of Victorian-machine games, original artwork): a riveted brick-and-iron tower with a copper boiler, a
// clock stage, a verdigris roof, pipes and steam, in front of a giant clockwork gear. Always lit by gas lamps and furnace
// glow, in a sooty brown haze: no weather and no foliage, so it never says "summer" or "winter".
// The name is engraved on a polished brass plate hung from the balcony on two chains: dark brown on bright brass.
const slab = "Rockwell, 'Rockwell Extra Bold', Clarendon, 'Courier New', Georgia, serif";

function gear(cx: number, cy: number, r: number, teeth: number, depth: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [f, rad] of [[0.08, r - depth], [0.22, r], [0.52, r], [0.66, r - depth]] as const) pts.push(`${(cx + Math.cos(a + f * step) * rad).toFixed(1)},${(cy + Math.sin(a + f * step) * rad).toFixed(1)}`);
  }
  return pts.join(" ");
}

export function Steampunk({ name = "architecture" }: { name?: string }) {
  const k = useId().replace(/:/g, "");
  const brass = `url(#${k}b)`;
  const rivets = (x0: number, x1: number, y: number, n: number) => Array.from({ length: n }, (_, i) => <circle key={i} cx={x0 + ((x1 - x0) * i) / (n - 1)} cy={y} r="0.9" fill="#e9c372" />);
  const steam: [number, number, number, number][] = [[244, 84, 5, 0.7], [236, 72, 7, 0.6], [224, 58, 9, 0.5], [206, 44, 11, 0.4], [182, 34, 13, 0.3]];
  const steam2: [number, number, number, number][] = [[152, 148, 4, 0.7], [146, 138, 6, 0.55], [138, 126, 8, 0.4], [126, 114, 10, 0.3]];
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <linearGradient id={`${k}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e2118" />
          <stop offset="0.55" stopColor="#7a5a3b" />
          <stop offset="1" stopColor="#d9b27a" />
        </linearGradient>
        <linearGradient id={`${k}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a5a1e" />
          <stop offset="0.35" stopColor="#f2cf7a" />
          <stop offset="0.6" stopColor="#c28a35" />
          <stop offset="1" stopColor="#8a5a1e" />
        </linearGradient>
        <linearGradient id={`${k}k`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a4a36" />
          <stop offset="0.5" stopColor="#6d3a2a" />
          <stop offset="1" stopColor="#4a271d" />
        </linearGradient>
        <radialGradient id={`${k}c`} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#f0a56a" />
          <stop offset="0.5" stopColor="#b8683a" />
          <stop offset="1" stopColor="#6b3418" />
        </radialGradient>
        <radialGradient id={`${k}w`}>
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9a2e" stopOpacity="0" />
        </radialGradient>
        <filter id={`${k}m`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`${k}h`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id={`${k}n`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="2" />
          <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 0.9 -0.3" />
        </filter>
        <radialGradient id={`${k}v`} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.5" stopColor="#1a0f08" stopOpacity="0" />
          <stop offset="1" stopColor="#1a0f08" stopOpacity="0.55" />
        </radialGradient>
        <clipPath id={`${k}sc`}><rect x="168" y="100" width="64" height="136" /></clipPath>
      </defs>
      <rect width="400" height="300" fill={`url(#${k}s)`} />
      <g filter={`url(#${k}h)`}><ellipse cx="80" cy="190" rx="120" ry="30" fill="#e6c590" opacity="0.7" /><ellipse cx="340" cy="140" rx="110" ry="24" fill="#e6c590" opacity="0.45" /></g>

      {/* a giant clockwork gear behind the tower, and two airships */}
      <g fill="none" stroke="#5a3d27" opacity="0.55">
        <polygon points={gear(200, 142, 100, 22, 9)} strokeWidth="2.4" />
        <circle cx="200" cy="142" r="76" strokeWidth="2" /><circle cx="200" cy="142" r="22" strokeWidth="2" />
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={200 + Math.cos((i * Math.PI) / 3) * 22} y1={142 + Math.sin((i * Math.PI) / 3) * 22} x2={200 + Math.cos((i * Math.PI) / 3) * 76} y2={142 + Math.sin((i * Math.PI) / 3) * 76} strokeWidth="2.6" />)}
      </g>
      {[[318, 66, 1], [78, 98, 0.6]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`} opacity="0.9" stroke="#2b1d12" strokeWidth="1.2">
          <ellipse cx="0" cy="0" rx="28" ry="9.5" fill="#d2ad70" />
          {[-16, -6, 4, 14].map((dx) => <path key={dx} d={`M${dx} -9 Q${dx + 4} 0 ${dx} 9`} fill="none" strokeWidth="0.8" />)}
          <polygon points="-26,0 -36,-9 -34,0 -36,9" fill="#a9803f" />
          <rect x="-7" y="10" width="14" height="5" fill="#6d3a2a" />
        </g>
      ))}

      {/* ground: dark cobbles and a brass-railed track following the horizon */}
      <path d="M-20 271 A700 700 0 0 1 420 271 V300 H-20 Z" fill="#241b15" />
      <path d="M-20 281 A700 700 0 0 1 420 281" fill="none" stroke="#c28a35" strokeWidth="1.2" />
      <path d="M-20 290 A700 700 0 0 1 420 290" fill="none" stroke="#c28a35" strokeWidth="1.2" />
      <path d="M-20 271 A700 700 0 0 1 420 271" fill="none" stroke="#a9803f" strokeWidth="0.8" opacity="0.7" />
      <ellipse cx="200" cy="238" rx="46" ry="6" fill={`url(#${k}w)`} />

      {/* chimney, boiler and pipes */}
      <rect x="236" y="92" width="14" height="144" fill="#3a3330" />
      <rect x="233" y="88" width="20" height="6" fill={brass} />
      <rect x="236" y="130" width="14" height="3" fill={brass} /><rect x="236" y="180" width="14" height="3" fill={brass} />
      <path d="M142 172 C142 150 150 144 168 140" fill="none" stroke="#6b3a14" strokeWidth="6" strokeLinecap="round" />
      <path d="M142 172 C142 150 150 144 168 140" fill="none" stroke="#d29a52" strokeWidth="4" strokeLinecap="round" />
      <path d="M142 172 C142 150 150 144 168 140" fill="none" stroke="#f6d38c" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="144" cy="206" rx="31" ry="31" fill={`url(#${k}c)`} stroke="#4b2410" strokeWidth="1.2" />
      <path d="M115 196 Q144 190 173 196 M114 214 Q144 220 174 214" fill="none" stroke="#6b3418" strokeWidth="2" />
      {rivets(118, 170, 196, 7)}{rivets(118, 170, 214, 7)}
      <rect x="138" y="170" width="12" height="8" fill={brass} />
      <circle cx="144" cy="205" r="9" fill="#f3e6c6" stroke="#4b2410" strokeWidth="1.4" /><line x1="144" y1="205" x2="149" y2="200" stroke="#6b1d12" strokeWidth="1.2" />
      {Array.from({ length: 7 }, (_, i) => <line key={i} x1={144 + Math.cos(Math.PI + (i * Math.PI) / 6 * 1) * 7} y1={205 + Math.sin(Math.PI + (i * Math.PI) / 6) * 7} x2={144 + Math.cos(Math.PI + (i * Math.PI) / 6) * 8.4} y2={205 + Math.sin(Math.PI + (i * Math.PI) / 6) * 8.4} stroke="#4b2410" strokeWidth="0.6" />)}

      {/* shaft: brick, iron bands, rivets, arched gaslit windows */}
      <rect x="168" y="100" width="64" height="136" fill={`url(#${k}k)`} />
      <g clipPath={`url(#${k}sc)`} stroke="#3a1d14" strokeWidth="0.4" opacity="0.55">
        {Array.from({ length: 17 }, (_, i) => <line key={i} x1="168" y1={104 + i * 8} x2="232" y2={104 + i * 8} />)}
      </g>
      {[100, 164, 212].map((y) => <g key={y}><rect x="166" y={y} width="68" height="5" fill="#2b2826" />{rivets(170, 230, y + 2.5, 8)}</g>)}
      {[114, 134].map((y) => [176, 192, 208].map((x) => (
        <g key={`${x}${y}`}>
          <ellipse cx={x + 5} cy={y + 8} rx="11" ry="12" fill={`url(#${k}w)`} opacity="0.7" />
          <path d={`M${x} ${y + 16} V${y + 5} Q${x + 5} ${y - 3} ${x + 10} ${y + 5} V${y + 16} Z`} fill="#ffc65a" stroke="#2b1a10" strokeWidth="0.8" />
          <line x1={x + 5} y1={y} x2={x + 5} y2={y + 16} stroke="#2b1a10" strokeWidth="0.5" />
        </g>
      )))}
      <path d="M191 236 V222 Q200 212 209 222 V236 Z" fill="#1a0f08" stroke={brass} strokeWidth="1.2" />
      <path d="M193 236 V223 Q200 216 207 223 V236 Z" fill={`url(#${k}w)`} />

      {/* clock stage, verdigris roof, vane */}
      <rect x="176" y="62" width="48" height="38" fill={`url(#${k}k)`} stroke="#2b2826" strokeWidth="1" />
      <rect x="172" y="97" width="56" height="5" fill={brass} />
      <circle cx="200" cy="82" r="15" fill={brass} /><circle cx="200" cy="82" r="12.4" fill="#f3e6c6" stroke="#4b2410" strokeWidth="0.8" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={200 + Math.cos((i * Math.PI) / 6) * 10} y1={82 + Math.sin((i * Math.PI) / 6) * 10} x2={200 + Math.cos((i * Math.PI) / 6) * 11.6} y2={82 + Math.sin((i * Math.PI) / 6) * 11.6} stroke="#2b1a10" strokeWidth={i % 3 === 0 ? 1.1 : 0.6} />)}
      <line x1="200" y1="82" x2="200" y2="74" stroke="#2b1a10" strokeWidth="1.2" /><line x1="200" y1="82" x2="206" y2="85" stroke="#2b1a10" strokeWidth="1.2" />
      <polygon points="170,63 230,63 200,30" fill="#4fa593" stroke="#25594d" strokeWidth="1" />
      <polygon points="200,30 230,63 214,63" fill="#2f7b6c" />
      <path d="M170 63 H230" stroke={brass} strokeWidth="2.4" />
      <line x1="200" y1="30" x2="200" y2="20" stroke="#2b1a10" strokeWidth="1" /><polygon points="200,22 210,24 200,26" fill={brass} />

      {/* balcony, chains and the engraved brass plate */}
      <rect x="152" y="158" width="96" height="3" fill={brass} />
      {Array.from({ length: 13 }, (_, i) => <line key={i} x1={154 + i * 7.6} y1="150" x2={154 + i * 7.6} y2="158" stroke="#c28a35" strokeWidth="0.7" />)}
      <line x1="152" y1="150" x2="248" y2="150" stroke="#c28a35" strokeWidth="1" />
      <line x1="160" y1="161" x2="160" y2="170" stroke="#e9c372" strokeWidth="1.2" strokeDasharray="1.6 1.2" />
      <line x1="240" y1="161" x2="240" y2="170" stroke="#e9c372" strokeWidth="1.2" strokeDasharray="1.6 1.2" />
      <rect x="153" y="170" width="94" height="22" rx="2.5" fill="#2a1a0c" transform="translate(1.6 1.8)" opacity="0.6" />
      <rect x="153" y="170" width="94" height="22" rx="2.5" fill={brass} stroke="#5a3a10" strokeWidth="1" />
      <rect x="156" y="173" width="88" height="16" rx="1.5" fill="none" stroke="#5a3a10" strokeWidth="0.6" opacity="0.8" />
      {[[158.5, 175], [241.5, 175], [158.5, 187], [241.5, 187]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" fill="#6b4514" />)}
      <text x="200" y="181.4" textAnchor="middle" dominantBaseline="central" fontFamily={slab} fontWeight="700" fontSize="9" textLength={Math.min(78, name.length * 6.6)} lengthAdjust="spacingAndGlyphs" fill="#2a1a0c">{name.toUpperCase()}</text>

      {/* small gears at the base */}
      <polygon points={gear(122, 252, 11, 10, 3)} fill="#8a5a1e" stroke="#4b2a0a" strokeWidth="0.8" transform="translate(0 -12)" />
      <circle cx="122" cy="240" r="3" fill="#2a1a0c" />
      <polygon points={gear(280, 250, 8, 8, 2.6)} fill="#a9803f" stroke="#4b2a0a" strokeWidth="0.8" transform="translate(0 -10)" />
      <circle cx="280" cy="240" r="2.2" fill="#2a1a0c" />

      {/* steam */}
      <g filter={`url(#${k}m)`} fill="#f2e8d8">{[...steam, ...steam2].map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} opacity={o} />)}</g>
      <rect width="400" height="300" fill={`url(#${k}v)`} />
      <rect width="400" height="300" filter={`url(#${k}n)`} opacity="0.3" style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}
