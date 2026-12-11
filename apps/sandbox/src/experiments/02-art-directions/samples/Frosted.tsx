import { useId } from "react";

// Frosted glass over an aurora: light, airy, translucent. Each building is a pane of frosted glass in front of a soft pastel
// field and a few crisp rings and orbs, so the frost is visible. Names sit on near-white plates in dark slate, which is the
// most readable arrangement this style offers.
const type = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

interface Slab { x: number; y: number; w: number; name: string; tint: string; size: number }
const slabs: readonly Slab[] = [
  { x: 92, y: 132, w: 48, name: "domain", tint: "rgba(177,160,255,0.34)", size: 7.6 },
  { x: 260, y: 158, w: 52, name: "operations", tint: "rgba(130,228,205,0.34)", size: 7 },
  { x: 152, y: 62, w: 96, name: "architecture", tint: "rgba(255,255,255,0.22)", size: 9.2 },
];

export function Frosted() {
  const k = useId().replace(/:/g, "");
  const floor = 232;
  const bg = (
    <g>
      <rect width="400" height="300" fill="#f4f1fb" />
      <g filter={`url(#${k}b)`}>
        <ellipse cx="60" cy="70" rx="130" ry="90" fill="#ffb7c9" />
        <ellipse cx="340" cy="56" rx="120" ry="80" fill="#a5cdff" />
        <ellipse cx="200" cy="250" rx="190" ry="70" fill="#c2b0ff" />
        <ellipse cx="372" cy="220" rx="90" ry="70" fill="#9be9d0" />
        <ellipse cx="30" cy="236" rx="80" ry="60" fill="#ffd8a0" />
      </g>
      <circle cx="200" cy="932" r="700" fill={`url(#${k}p)`} />
      <circle cx="200" cy="932" r="700" fill="none" stroke="#fff" strokeWidth="2" opacity="0.9" />
      <ellipse cx="200" cy="124" rx="170" ry="30" fill="none" stroke="#fff" strokeWidth="2.4" opacity="0.95" />
      <ellipse cx="200" cy="124" rx="190" ry="40" fill="none" stroke="#ff9fbd" strokeWidth="1.2" opacity="0.8" transform="rotate(-8 200 124)" />
      <circle cx="318" cy="52" r="24" fill="#fff" opacity="0.9" />
      {[[70, 40, 6], [110, 188, 4], [350, 150, 8], [28, 130, 3], [276, 26, 3.5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity="0.85" />)}
    </g>
  );
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <filter id={`${k}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26" /></filter>
        <filter id={`${k}f`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7" /></filter>
        <filter id={`${k}d`} x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="5" /></filter>
        <linearGradient id={`${k}p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.12" stopColor="#e5defa" />
          <stop offset="1" stopColor="#bfb3ee" />
        </linearGradient>
        <linearGradient id={`${k}s`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.28" />
        </linearGradient>
        {slabs.map(({ x, y, w }, i) => <clipPath key={i} id={`${k}c${i}`}><rect x={x} y={y} width={w} height={floor - y} rx="8" /></clipPath>)}
      </defs>
      <g id={`${k}bg`}>{bg}</g>

      {slabs.map(({ x, y, w, name, tint, size }, i) => {
        const h = floor - y;
        const plateW = w - 8;
        return (
          <g key={name}>
            <ellipse cx={x + w / 2 + 6} cy={floor + 4} rx={w * 0.7} ry="5" fill="#5f52a8" opacity="0.28" filter={`url(#${k}d)`} />
            <g clipPath={`url(#${k}c${i})`}>
              {/* the frost: the field behind, blurred, then milk and a sheen */}
              <g filter={`url(#${k}f)`}><use href={`#${k}bg`} /></g>
              <rect x={x} y={y} width={w} height={h} fill="#fff" opacity="0.34" />
              <rect x={x} y={y} width={w} height={h} fill={tint} />
              <rect x={x} y={y} width={w} height={h} fill={`url(#${k}s)`} />
              {Array.from({ length: Math.floor(h / 14) }, (_, f) => <line key={f} x1={x} x2={x + w} y1={y + 24 + f * 14} y2={y + 24 + f * 14} stroke="#fff" strokeWidth="0.5" opacity="0.5" />)}
            </g>
            <rect x={x + 0.4} y={y + 0.4} width={w - 0.8} height={h - 0.4} rx="8" fill="none" stroke="#fff" strokeWidth="0.9" opacity="0.9" />
            {/* the name plate */}
            <rect x={x + 4} y={y + 8} width={plateW} height="16" rx="8" fill="#fff" opacity="0.8" />
            <text x={x + w / 2} y={y + 16.5} textAnchor="middle" dominantBaseline="central" fontFamily={type} fontWeight="650" fontSize={size} letterSpacing="0.3" fill="#232a3d">{name}</text>
          </g>
        );
      })}
    </svg>
  );
}
