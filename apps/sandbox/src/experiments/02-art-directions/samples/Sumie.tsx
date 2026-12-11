import { useId } from "react";

// Sumi-e: matte ink wash on rice paper. One ink, many dilutions; mist and empty paper do the work of depth. The horizon is a
// single brush arc and the tower is a dry-brush stroke with a few windows left as bare paper.
export function Sumie() {
  const k = useId().replace(/:/g, "");
  const paper = "#eee8d8";
  const dabs: [number, number, number][] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) if ((r * 5 + c * 3) % 4 !== 0) dabs.push([186 + c * 11 + ((r + c) % 2), 70 + r * 17, 5 + ((r * c) % 3)]);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <linearGradient id={`${k}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b3b38" stopOpacity="0.55" />
          <stop offset="1" stopColor="#3b3b38" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${k}moon`}>
          <stop offset="0.55" stopColor="#f6f2e6" />
          <stop offset="0.62" stopColor="#d8d1bd" />
          <stop offset="1" stopColor="#d8d1bd" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${k}ink`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1c1c1b" />
          <stop offset="0.6" stopColor="#2c2c2a" />
          <stop offset="1" stopColor="#5a5a56" />
        </linearGradient>
        <filter id={`${k}w`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6" /></filter>
        <filter id={`${k}mist`} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
        {/* dry brush for vertical strokes: ragged edge plus streaks that run along the stroke */}
        <filter id={`${k}v`} x="-15%" y="-5%" width="130%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="2" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.02" numOctaves="2" seed="5" result="streak" />
          <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -0.55" result="mask" />
          <feComposite in="rough" in2="mask" operator="in" />
        </filter>
        <filter id={`${k}h`} x="-5%" y="-30%" width="110%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="8" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="4" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.9" numOctaves="2" seed="3" result="streak" />
          <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -0.45" result="mask" />
          <feComposite in="rough" in2="mask" operator="in" />
        </filter>
        <filter id={`${k}r`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="1" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="2.5" />
        </filter>
        <filter id={`${k}p`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.7 0.12" numOctaves="3" seed="12" />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.3  0 0 0 0.6 -0.2" />
        </filter>
      </defs>
      <rect width="400" height="300" fill={paper} />
      <g filter={`url(#${k}mist)`} opacity="0.5"><ellipse cx="90" cy="60" rx="140" ry="50" fill="#f7f3e8" /><ellipse cx="330" cy="200" rx="110" ry="30" fill="#e3dac4" /></g>

      {/* the moon: an unpainted disc inside a wash */}
      <circle cx="302" cy="76" r="44" fill={`url(#${k}moon)`} />

      {/* far, middle and near ridges, each paler the farther it is; mist cuts between them */}
      <g filter={`url(#${k}w)`}>
        <path d="M-10 170 C30 120 60 150 96 118 C130 90 160 140 190 156 L190 240 L-10 240 Z" fill={`url(#${k}m)`} opacity="0.55" />
        <path d="M200 164 C240 130 270 160 300 128 C335 98 365 130 410 150 L410 240 L200 240 Z" fill={`url(#${k}m)`} opacity="0.5" />
      </g>
      <g filter={`url(#${k}mist)`}><ellipse cx="120" cy="176" rx="130" ry="14" fill={paper} opacity="0.9" /><ellipse cx="300" cy="182" rx="120" ry="12" fill={paper} opacity="0.9" /></g>
      <g filter={`url(#${k}w)`}>
        <path d="M-10 214 C20 176 56 196 90 176 C120 160 150 190 176 206 L176 240 L-10 240 Z" fill={`url(#${k}m)`} opacity="0.9" />
        <path d="M232 208 C262 184 296 188 322 172 C350 160 380 184 410 190 L410 240 L232 240 Z" fill={`url(#${k}m)`} opacity="0.85" />
      </g>

      {/* water reflection, barely there */}
      <g filter={`url(#${k}mist)`} opacity="0.2"><rect x="188" y="226" width="48" height="60" fill="#2a2a28" /></g>

      {/* the horizon as one brush arc */}
      <path d="M-20 261 A700 700 0 0 1 420 261" fill="none" stroke="#2a2a28" strokeWidth="3.2" strokeLinecap="round" filter={`url(#${k}h)`} opacity="0.85" />

      {/* the tower: one dry-brush stroke with a roof bar and a few windows left as paper */}
      <g filter={`url(#${k}v)`}>
        <polygon points="182,226 240,226 236,64 188,64" fill={`url(#${k}ink)`} />
        <rect x="176" y="54" width="68" height="12" fill="#1c1c1b" />
        <rect x="208" y="26" width="3" height="30" fill="#1c1c1b" />
      </g>
      <g filter={`url(#${k}r)`}>{dabs.map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height="3" fill={paper} opacity="0.88" />)}</g>
      <g filter={`url(#${k}mist)`}><ellipse cx="210" cy="228" rx="64" ry="9" fill={paper} opacity="0.85" /></g>

      {/* a bent pine branch in the corner */}
      <g filter={`url(#${k}r)`} fill="none" stroke="#2a2a28" strokeLinecap="round">
        <path d="M-4 40 C40 44 70 30 110 52" strokeWidth="4" />
        <path d="M44 42 C58 56 62 66 60 78 M70 38 C86 44 98 40 108 30 M28 46 C22 58 24 70 30 80" strokeWidth="1.6" />
        <g strokeWidth="1.1" opacity="0.8"><path d="M60 78l-5 5M60 78l0 7M60 78l5 5M108 30l-2-7M108 30l5-3M108 30l6 2M30 80l-5 4M30 80l1 7M30 80l5 4" /></g>
      </g>

      {/* the artist's seal, and a column of brush marks */}
      <g filter={`url(#${k}r)`}>
        <rect x="346" y="238" width="20" height="20" rx="1.5" fill="#b3261e" />
        <g fill="none" stroke={paper} strokeWidth="2"><path d="M351 243h10M351 248h10M356 243v11M351 254h10" /></g>
        <g fill="none" stroke="#2a2a28" strokeWidth="1.8" strokeLinecap="round" opacity="0.85"><path d="M352 206h8M356 206v12M350 224c4-4 8-4 12 0" /></g>
      </g>
      <rect width="400" height="300" filter={`url(#${k}p)`} opacity="0.55" style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}
