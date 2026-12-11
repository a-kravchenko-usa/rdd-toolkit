import { useId } from "react";

// Constructivist print poster: three flat inks (cream, red, black), hard diagonals, a disc, radiating wedges, halftone and heavy
// type. Misregistered layers and paper grain keep it a printed object. The Earth is a black disc, the tower an act of ascent.
export function Constructivist() {
  const k = useId().replace(/:/g, "");
  const cream = "#ecdfc6";
  const red = "#d6361f";
  const ink = "#151412";
  const wedges = Array.from({ length: 16 }, (_, i) => {
    const a0 = (-176 + i * 10.5) * (Math.PI / 180);
    const a1 = a0 + (5.25 * Math.PI) / 180;
    const R = 520;
    return `${208},${214} ${208 + Math.cos(a0) * R},${214 + Math.sin(a0) * R} ${208 + Math.cos(a1) * R},${214 + Math.sin(a1) * R}`;
  });
  const dots: [number, number, number][] = [];
  for (let y = 4; y < 150; y += 6) for (let x = 4; x < 150; x += 6) {
    const r = 2.6 - Math.hypot(x, y) / 62;
    if (r > 0.3) dots.push([x + ((y / 6) % 2) * 3, y, r]);
  }
  const slits = Array.from({ length: 17 }, (_, i) => 44 + i * 10);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ fontFamily: "Impact, 'Arial Black', 'Helvetica Neue', Helvetica, sans-serif" }}>
      <defs>
        <filter id={`${k}g`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="6" />
          <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.18  0 0 0 0.9 -0.25" />
        </filter>
        <pattern id={`${k}h`} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke={ink} strokeWidth="0.9" /></pattern>
      </defs>
      <rect width="400" height="300" fill={cream} />
      {wedges.filter((_, i) => i % 2 === 0).map((p, i) => <polygon key={i} points={p} fill="#e0cfae" />)}

      {/* the red disc, printed slightly out of register */}
      <circle cx="212" cy="112" r="88" fill="none" stroke={ink} strokeWidth="1.2" transform="translate(3 2)" />
      <circle cx="208" cy="110" r="88" fill={red} style={{ mixBlendMode: "multiply" }} />

      {/* a diagonal bar carrying the slogan */}
      <g transform="rotate(-17 200 170)">
        <rect x="-120" y="150" width="700" height="24" fill={ink} />
        <text x="-30" y="168" fill={cream} fontSize="15" letterSpacing="3">RECONCILE · BUILD · RECONCILE · BUILD · RECONCILE ·</text>
      </g>

      {/* the Earth as a black disc, ringed with cream orbits */}
      <circle cx="208" cy="914" r="700" fill={ink} />
      {[16, 30, 52, 84].map((d) => <circle key={d} cx="208" cy={914} r={700 - d} fill="none" stroke={cream} strokeWidth="0.8" opacity="0.7" />)}

      {/* the tower, a leaning wedge of black and hatched paper */}
      <g transform="rotate(-5 208 214)">
        <polygon points="178,216 212,216 212,22 192,28" fill={ink} />
        <polygon points="212,216 252,216 238,32 212,22" fill={cream} />
        <polygon points="212,216 252,216 238,32 212,22" fill={`url(#${k}h)`} />
        {slits.map((y) => <line key={y} x1={178 + 14 * ((216 - y) / 188) + 4} y1={y} x2="209" y2={y} stroke={cream} strokeWidth="2.2" />)}
        <polygon points="192,28 212,22 238,32 212,38" fill={red} />
        <rect x="211" y="2" width="2.5" height="24" fill={ink} />
        <polygon points="213.5,2 232,8 213.5,14" fill={red} />
      </g>

      {/* halftone corner, a mast of small type, a sticker */}
      <g fill={ink}>{dots.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
      <g fill={cream} fontSize="9" letterSpacing="1.5">
        <text x="14" y="270" transform="rotate(-90 14 270)" fill={cream} fontSize="11">STUDIO №7</text>
      </g>
      <g transform="rotate(8 340 262)">
        <rect x="302" y="244" width="76" height="28" fill={red} />
        <text x="340" y="264" textAnchor="middle" fill={cream} fontSize="19" letterSpacing="2">BUILD!</text>
      </g>
      <rect width="400" height="300" filter={`url(#${k}g)`} opacity="0.35" style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}
