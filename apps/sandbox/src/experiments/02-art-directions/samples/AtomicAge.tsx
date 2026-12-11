import { useId } from "react";

// Atomic-age retro-future (the mood of 1950s space-age optimism, original artwork): a hourglass pylon topped by a chrome
// saucer, boomerangs, starbursts and orbit rings in turquoise, cream and cherry red. Clean pastel air, no weather, no
// foliage: it holds in any season. The name is a big signage cartouche with a cream face, a turquoise offset shadow and a
// cherry plate, clamped to the pylon on two struts.
const face = "'Gill Sans', 'Trebuchet MS', 'Avenir Next', Helvetica, sans-serif";

function burst(cx: number, cy: number, r: number, points = 8): string {
  return Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.32;
    return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
  }).join(" ");
}

export function AtomicAge({ name = "architecture" }: { name?: string }) {
  const k = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <linearGradient id={`${k}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ed8d0" />
          <stop offset="0.7" stopColor="#d4f1e6" />
          <stop offset="1" stopColor="#fff0cf" />
        </linearGradient>
        <linearGradient id={`${k}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#c9d4d8" />
          <stop offset="0.55" stopColor="#7b8d94" />
          <stop offset="1" stopColor="#e9eff1" />
        </linearGradient>
        <linearGradient id={`${k}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#efe2c4" />
          <stop offset="0.45" stopColor="#fff7e2" />
          <stop offset="1" stopColor="#d7c8a6" />
        </linearGradient>
        <linearGradient id={`${k}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8f7ef" />
          <stop offset="1" stopColor="#2ba597" />
        </linearGradient>
        <radialGradient id={`${k}gl`} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#d9fff8" />
          <stop offset="1" stopColor="#1e9a92" />
        </radialGradient>
        <filter id={`${k}d`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2" /></filter>
      </defs>
      <rect width="400" height="300" fill={`url(#${k}s)`} />

      {/* starbursts, a sun with orbit rings, a passing rocket */}
      {[[40, 150, 11, "#e8453c"], [352, 128, 9, "#fff7e2"], [96, 200, 6, "#fff7e2"], [304, 36, 7, "#e8453c"], [366, 210, 5, "#e8453c"], [150, 46, 5, "#fff7e2"]].map(([x, y, r, c]) => <polygon key={`${x}${y}`} points={burst(x as number, y as number, r as number)} fill={c as string} />)}
      <circle cx="78" cy="78" r="16" fill="#ff7a59" />
      {[0, 60, 120].map((a) => <ellipse key={a} cx="78" cy="78" rx="34" ry="10" fill="none" stroke="#e8453c" strokeWidth="1.4" transform={`rotate(${a} 78 78)`} />)}
      <g transform="translate(318 84) rotate(-24)">
        <ellipse cx="0" cy="0" rx="26" ry="7" fill="#e8453c" />
        <path d="M-6 -6 L-16 -17 L-12 -4 Z M-6 6 L-16 17 L-12 4 Z" fill="#fff7e2" />
        <ellipse cx="12" cy="-1" rx="5" ry="2.8" fill="#bff3ea" />
        <path d="M-26 0 L-44 -4 L-38 0 L-44 4 Z" fill="#ffb347" />
      </g>

      {/* ground: mint plain, a cream road ring and a lamp row */}
      <path d="M-20 271 A700 700 0 0 1 420 271 V300 H-20 Z" fill="#7fd6c2" />
      <path d="M-20 284 A700 700 0 0 1 420 284 V300 H-20 Z" fill="#fff0cf" />
      <path d="M-20 292 A700 700 0 0 1 420 292" fill="none" stroke="#e8453c" strokeWidth="1.6" strokeDasharray="14 9" />
      {[96, 132, 268, 304].map((x) => <g key={x}><line x1={x} y1="240" x2={x} y2={226} stroke="#7b8d94" strokeWidth="1.2" /><circle cx={x} cy="224" r="3" fill="#fff7e2" stroke="#7b8d94" strokeWidth="0.8" /></g>)}

      {/* the pylon: hourglass body, struts, chrome saucer, spire */}
      <path d="M168 236 C176 204 190 184 190 164 C190 144 178 124 170 106 L230 106 C222 124 210 144 210 164 C210 184 224 204 232 236 Z" fill={`url(#${k}b)`} stroke="#c9b78f" strokeWidth="0.8" />
      <path d="M190 164 C190 184 176 204 168 236 L176 236 C184 206 196 186 196 164 Z" fill="#fff" opacity="0.6" />
      <path d="M176 218 C184 192 192 180 192 164 M224 218 C216 192 208 180 208 164" fill="none" stroke="#2ba597" strokeWidth="3" opacity="0.9" />
      <ellipse cx="200" cy="100" rx="52" ry="12" fill={`url(#${k}c)`} stroke="#7b8d94" strokeWidth="0.8" />
      <ellipse cx="200" cy="101" rx="48" ry="4" fill="none" stroke="#e8453c" strokeWidth="2.4" />
      {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={158 + i * 8.4} cy={103 - Math.sin((i / 10) * Math.PI) * -1.2} r="1.5" fill="#fff7e2" stroke="#7b8d94" strokeWidth="0.4" />)}
      <path d="M170 94 C172 72 188 66 200 66 C212 66 228 72 230 94 Z" fill={`url(#${k}gl)`} stroke="#12756f" strokeWidth="0.8" />
      {[184, 196, 208, 220].map((x) => <line key={x} x1={x} y1="68" x2={x - (x - 200) * -0.15} y2="94" stroke="#fff7e2" strokeWidth="0.7" opacity="0.8" />)}
      <path d="M176 84 C182 74 192 70 200 70" fill="none" stroke="#fff" strokeWidth="1.4" opacity="0.8" />
      <polygon points="199,66 201,66 200.4,38 199.6,38" fill="#7b8d94" />
      <polygon points={burst(200, 34, 8)} fill="#e8453c" />
      <circle cx="200" cy="34" r="2" fill="#fff7e2" />

      {/* sign cartouche, clamped to the pylon */}
      <rect x="170" y="184" width="3" height="14" fill="#7b8d94" /><rect x="227" y="184" width="3" height="14" fill="#7b8d94" />
      <g>
        <ellipse cx="203" cy="199" rx="62" ry="15.5" fill="#12756f" opacity="0.5" filter={`url(#${k}d)`} />
        <ellipse cx="200" cy="195" rx="62" ry="15.5" fill="#e8453c" stroke={`url(#${k}c)`} strokeWidth="2.6" />
        <ellipse cx="200" cy="195" rx="57" ry="11.5" fill="none" stroke="#fff7e2" strokeWidth="0.7" opacity="0.8" />
        <text x="201.6" y="196.6" textAnchor="middle" dominantBaseline="central" fontFamily={face} fontWeight="800" fontSize="10.2" letterSpacing="0.8" fill="#12756f">{name.toUpperCase()}</text>
        <text x="200" y="195" textAnchor="middle" dominantBaseline="central" fontFamily={face} fontWeight="800" fontSize="10.2" letterSpacing="0.8" fill="#fff7e2">{name.toUpperCase()}</text>
      </g>

      {/* lobby */}
      <path d="M190 236 V224 Q200 214 210 224 V236 Z" fill={`url(#${k}g)`} stroke="#12756f" strokeWidth="0.8" />
      <path d="M200 216 V236" stroke="#12756f" strokeWidth="0.6" />
    </svg>
  );
}
