import { useId } from "react";

// Technical drafting: cobalt paper, hairline strokes, dimensions and annotations. Everything is a drawing about the thing.
export function Blueprint() {
  const k = useId().replace(/:/g, "");
  const ink = "#dbefff";
  const floors = Array.from({ length: 10 }, (_, i) => 70 + i * 14);
  const mono = { fontFamily: "ui-monospace, Menlo, monospace" } as const;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <pattern id={`${k}g`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="#5f9fe0" strokeWidth="0.3" opacity="0.5" />
        </pattern>
        <pattern id={`${k}h`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke={ink} strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="400" height="300" fill="#0d4a8a" />
      <rect width="400" height="300" fill={`url(#${k}g)`} />
      <g fill="none" stroke={ink} strokeWidth="0.9">
        <path d="M-20 214 A700 700 0 0 1 420 214" strokeDasharray="6 3" />
        <path d="M-20 214 A700 700 0 0 1 420 214 V300 H-20 Z" fill={`url(#${k}h)`} stroke="none" opacity="0.35" />
        <rect x="160" y="60" width="80" height="154" strokeWidth="1.4" />
        <rect x="154" y="52" width="92" height="8" strokeWidth="1.2" />
        <line x1="200" y1="52" x2="200" y2="28" /><circle cx="200" cy="26" r="2.4" />
        {floors.map((y) => <line key={y} x1="160" y1={y} x2="240" y2={y} strokeWidth="0.5" />)}
        {floors.slice(0, -1).map((y, r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={166 + c * 18} y={y + 4} width="10" height="6" strokeWidth="0.6" />))}
        <rect x="190" y="198" width="20" height="16" strokeWidth="0.9" />
        {/* height dimension */}
        <line x1="130" y1="52" x2="130" y2="214" strokeWidth="0.6" />
        <line x1="124" y1="52" x2="156" y2="52" strokeWidth="0.4" /><line x1="124" y1="214" x2="156" y2="214" strokeWidth="0.4" />
        <path d="M130 52l-2.5 7h5zM130 214l-2.5-7h5z" fill={ink} />
        {/* width dimension */}
        <line x1="160" y1="238" x2="240" y2="238" strokeWidth="0.6" /><line x1="160" y1="214" x2="160" y2="244" strokeWidth="0.4" /><line x1="240" y1="214" x2="240" y2="244" strokeWidth="0.4" />
        <path d="M160 238l7-2.5v5zM240 238l-7-2.5v5z" fill={ink} />
        {/* centre line and crosshair */}
        <line x1="200" y1="20" x2="200" y2="260" strokeDasharray="10 2 2 2" strokeWidth="0.4" />
        <circle cx="320" cy="90" r="22" strokeWidth="0.6" /><line x1="290" y1="90" x2="350" y2="90" strokeWidth="0.4" /><line x1="320" y1="60" x2="320" y2="120" strokeWidth="0.4" />
        <rect x="266" y="256" width="124" height="36" strokeWidth="1" /><line x1="266" y1="268" x2="390" y2="268" strokeWidth="0.5" /><line x1="318" y1="268" x2="318" y2="292" strokeWidth="0.5" />
      </g>
      <g fill={ink} {...mono} fontSize="6.5">
        <text x="112" y="140" transform="rotate(-90 112 140)" textAnchor="middle">H = 142 000</text>
        <text x="200" y="250" textAnchor="middle">W = 80 000</text>
        <text x="270" y="264">ELEVATION A-A</text>
        <text x="270" y="286">SCALE 1:200</text>
        <text x="322" y="276" fontSize="5.5">SHEET 01 / 05</text>
        <text x="322" y="286" fontSize="5.5">REV. C</text>
        <text x="248" y="48" fontSize="5.5">FIG. 1 · DOMAIN</text>
      </g>
    </svg>
  );
}
