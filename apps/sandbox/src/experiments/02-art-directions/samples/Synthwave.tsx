import { useId } from "react";

// Dark neon night: glow, scanline sun, light-drawn wireframes. Light is the only material.
export function Synthwave() {
  const k = useId().replace(/:/g, "");
  const rows = Array.from({ length: 14 }, (_, r) => r);
  const meridians = Array.from({ length: 13 }, (_, i) => -6 + i);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <linearGradient id={`${k}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0420" />
          <stop offset="0.65" stopColor="#3a0a5e" />
          <stop offset="1" stopColor="#ff2e88" />
        </linearGradient>
        <linearGradient id={`${k}u`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe14a" />
          <stop offset="1" stopColor="#ff2e88" />
        </linearGradient>
        <mask id={`${k}m`}>
          <rect width="400" height="300" fill="#fff" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="0" y={150 + i * 9} width="400" height={1 + i * 0.9} fill="#000" />)}
        </mask>
        <filter id={`${k}g`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="400" height="300" fill={`url(#${k}s)`} />
      {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 97) % 400} cy={(i * 53) % 130} r={i % 7 === 0 ? 1.1 : 0.55} fill="#fff" opacity={0.35 + (i % 4) * 0.15} />)}
      <circle cx="200" cy="170" r="62" fill={`url(#${k}u)`} mask={`url(#${k}m)`} />
      <circle cx="200" cy="900" r="700" fill="#07031a" />
      <g filter={`url(#${k}g)`} fill="none" strokeWidth="1">
        <path d="M0 214 A700 700 0 0 1 400 214" stroke="#25f4ee" strokeWidth="1.4" />
        {rows.map((r) => <path key={r} d={`M0 ${214 + r * r * 0.55 + 6} Q200 ${214 + r * r * 0.55 - 2} 400 ${214 + r * r * 0.55 + 6}`} stroke="#ff2e88" opacity="0.7" />)}
        {meridians.map((m) => <line key={m} x1={200 + m * 6} y1="217" x2={200 + m * 62} y2="310" stroke="#ff2e88" opacity="0.6" />)}
        <rect x="168" y="62" width="64" height="152" fill="#0b0524" stroke="#25f4ee" strokeWidth="1.6" />
        <rect x="162" y="54" width="76" height="8" fill="#0b0524" stroke="#ff2e88" strokeWidth="1.4" />
        <line x1="200" y1="54" x2="200" y2="28" stroke="#25f4ee" />
        <circle cx="200" cy="26" r="2" fill="#ff3b3b" stroke="#ff3b3b" />
        {Array.from({ length: 10 }, (_, r) => Array.from({ length: 4 }, (_, c) => (r * 5 + c * 3) % 4 === 0 ? null : <rect key={`${r}-${c}`} x={175 + c * 14} y={72 + r * 14} width="8" height="7" fill={(r + c) % 3 === 0 ? "#ff2e88" : "#25f4ee"} stroke="none" opacity={0.85} />))}
      </g>
    </svg>
  );
}
