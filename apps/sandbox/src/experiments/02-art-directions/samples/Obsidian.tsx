import { useId } from "react";

// Dark sculptural: two liquid obsidian blades melting into a glossy pool, one directional light from the upper left, soft rays.
// Near-black, restrained, no neon. Gloss is built from gradients and blurred rim strokes (resolution independent).
const bladeA = "M166 214 C164 172 171 124 168 80 L172 50 L218 33 C221 70 225 110 222 150 C221 180 228 200 231 214 Z";
const bladeB = "M238 214 C236 182 241 150 240 114 L243 97 L272 87 C274 128 276 168 274 192 C274 202 282 209 286 214 Z";
const pool =
  "M118 224 C140 213 160 218 166 207 L286 207 C310 213 340 211 366 226 C370 238 344 242 318 240 C300 246 280 242 256 244 C230 248 210 242 190 244 C164 246 140 244 124 238 C110 236 110 228 118 224 Z";
const drip = "M150 240 C155 252 155 262 150 269 C145 262 144 252 150 240 Z";
const leftEdgeA = "M166 214 C164 172 171 124 168 80 L172 50";
const rightEdgeA = "M218 33 C221 70 225 110 222 150 C221 180 228 200 231 214";
const leftEdgeB = "M238 214 C236 182 241 150 240 114 L243 97";
const rightEdgeB = "M272 87 C274 128 276 168 274 192";
const poolRim = "M118 224 C140 213 160 218 166 207 M286 207 C310 213 340 211 366 226";
const spheres: readonly [number, number, number][] = [[322, 150, 11], [112, 122, 6.5], [300, 62, 4]];

export function Obsidian() {
  const k = useId().replace(/:/g, "");
  const form = (
    <g>
      <path d={pool} fill={`url(#${k}p)`} />
      <path d={drip} fill="#0a0b0d" />
      <path d={bladeA} fill={`url(#${k}b)`} />
      <path d={bladeB} fill={`url(#${k}b)`} />
      {/* sloped top facets */}
      <polygon points="172,50 218,33 222,40 176,58" fill={`url(#${k}t)`} />
      <polygon points="243,97 272,87 274,93 245,103" fill={`url(#${k}t)`} />
      <g clipPath={`url(#${k}ca)`} filter={`url(#${k}y)`}>
        <path d={leftEdgeA} fill="none" stroke="#e8edf5" strokeOpacity="0.8" strokeWidth="2.2" />
        <path d={rightEdgeA} fill="none" stroke="#7e90ac" strokeOpacity="0.5" strokeWidth="2" />
        <g filter={`url(#${k}h)`} fill="none" strokeLinecap="round">
          <path d="M176 70 C196 96 178 124 198 152 C214 176 200 196 222 214" stroke="#c4cedd" strokeOpacity="0.2" strokeWidth="7" />
          <path d="M190 40 C212 70 192 102 214 136" stroke="#fff" strokeOpacity="0.12" strokeWidth="4" />
        </g>
        <path d="M178 96 C192 112 184 130 196 148 C206 164 198 182 212 198" fill="none" stroke="#e6ebf3" strokeOpacity="0.32" strokeWidth="0.9" filter={`url(#${k}y)`} />
      </g>
      <g clipPath={`url(#${k}cb)`} filter={`url(#${k}y)`}>
        <path d={leftEdgeB} fill="none" stroke="#c9d1de" strokeOpacity="0.6" strokeWidth="2" />
        <path d={rightEdgeB} fill="none" stroke="#7e90ac" strokeOpacity="0.4" strokeWidth="2" />
        <g filter={`url(#${k}h)`} fill="none" strokeLinecap="round">
          <path d="M243 120 C256 142 244 160 258 182" stroke="#c4cedd" strokeOpacity="0.16" strokeWidth="5" />
        </g>
      </g>
      <g filter={`url(#${k}h)`} opacity="0.5">
        <path d={leftEdgeA} fill="none" stroke="#cfd8e6" strokeWidth="5" />
        <path d={leftEdgeB} fill="none" stroke="#cfd8e6" strokeWidth="4" />
      </g>
      {/* pool surface: rim light and long sheen */}
      <g clipPath={`url(#${k}cp)`}>
        <path d={poolRim} fill="none" stroke="#dfe6f0" strokeOpacity="0.7" strokeWidth="1.6" filter={`url(#${k}y)`} />
        <ellipse cx="170" cy="226" rx="60" ry="3" fill="#fff" opacity="0.2" filter={`url(#${k}h)`} transform="rotate(-6 170 226)" />
        <ellipse cx="320" cy="228" rx="34" ry="2.5" fill="#9fb0c8" opacity="0.14" filter={`url(#${k}h)`} />
      </g>
    </g>
  );
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <radialGradient id={`${k}s`} cx="0.3" cy="0.05" r="1">
          <stop offset="0" stopColor="#1c1e23" />
          <stop offset="0.55" stopColor="#08090b" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <linearGradient id={`${k}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#101217" />
          <stop offset="0.3" stopColor="#050607" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <linearGradient id={`${k}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1b1e23" />
          <stop offset="0.3" stopColor="#0a0b0d" />
          <stop offset="0.7" stopColor="#020203" />
          <stop offset="1" stopColor="#0f1115" />
        </linearGradient>
        <linearGradient id={`${k}t`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c7cfdc" />
          <stop offset="1" stopColor="#262a32" />
        </linearGradient>
        <linearGradient id={`${k}p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2e36" />
          <stop offset="0.35" stopColor="#0b0c0f" />
          <stop offset="1" stopColor="#030304" />
        </linearGradient>
        <linearGradient id={`${k}fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${k}rm`}><rect x="0" y="214" width="400" height="86" fill={`url(#${k}fade)`} /></mask>
        <clipPath id={`${k}ca`}><path d={bladeA} /></clipPath>
        <clipPath id={`${k}cb`}><path d={bladeB} /></clipPath>
        <clipPath id={`${k}cp`}><path d={pool} /></clipPath>
        <filter id={`${k}z`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
        <filter id={`${k}h`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id={`${k}y`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.6" /></filter>
        <filter id={`${k}n`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.5 -0.15" />
        </filter>
        {spheres.map((_, i) => (
          <radialGradient key={i} id={`${k}o${i}`} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#8a93a3" />
            <stop offset="0.25" stopColor="#2a2d34" />
            <stop offset="0.55" stopColor="#07080a" />
            <stop offset="1" stopColor="#15171b" />
          </radialGradient>
        ))}
      </defs>

      <rect width="400" height="300" fill={`url(#${k}s)`} />
      {/* soft rays from the upper left */}
      <g filter={`url(#${k}z)`}>
        <polygon points="40,-20 90,-20 330,230 250,230" fill="#fff" opacity="0.07" />
        <polygon points="-10,10 30,-20 190,230 130,230" fill="#fff" opacity="0.05" />
        <polygon points="120,-20 150,-20 400,150 400,215" fill="#fff" opacity="0.035" />
      </g>

      {/* glossy floor and the reflection of the form */}
      <rect x="0" y="214" width="400" height="86" fill={`url(#${k}l)`} />
      <g mask={`url(#${k}rm)`} opacity="0.6" filter={`url(#${k}y)`}>
        <g transform="translate(0 430) scale(1 -1)">{form}</g>
      </g>
      <path d="M0 214H400" stroke="#aeb7c6" strokeOpacity="0.12" strokeWidth="0.5" />

      {form}

      {spheres.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={`url(#${k}o${i})`} />
          <circle cx={x - r * 0.35} cy={y - r * 0.4} r={r * 0.18} fill="#fff" opacity="0.8" filter={`url(#${k}y)`} />
          <ellipse cx={x} cy={y + r * 0.15} rx={r * 0.95} ry={r * 0.06} fill="#9aa6b8" opacity="0.25" />
        </g>
      ))}

      <rect width="400" height="300" filter={`url(#${k}n)`} opacity="0.06" style={{ mixBlendMode: "overlay" }} />
    </svg>
  );
}
