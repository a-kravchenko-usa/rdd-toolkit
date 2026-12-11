import { useId } from "react";

// Architectural realism: a glass-and-concrete tower seen from the plaza, late-afternoon light from the left.
// Aims at photographic cues (continuous sky reflection across panes, spandrels, slab edges, haze, a cast shadow, concrete grain)
// with no outlines and no stylised shapes. Vector gradients and filters only.

type Pt = [number, number];
interface Quad { tl: Pt; tr: Pt; br: Pt; bl: Pt }

const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const at = (q: Quad, u: number, v: number): Pt => mix(mix(q.tl, q.tr, u), mix(q.bl, q.br, u), v);
const poly = (...p: Pt[]): string => p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
const rand = (seed: number): (() => number) => {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
};

const FLOORS = 28;
const left: Quad = { tl: [192, 52], tr: [212, 47], br: [212, 242], bl: [168, 240] };
const right: Quad = { tl: [212, 47], tr: [233, 53], br: [258, 238], bl: [212, 242] };

function Facade({ q, cols, lit, id, grad, seed }: { q: Quad; cols: number; lit: boolean; id: string; grad: string; seed: number }) {
  const r = rand(seed);
  const spandrel: string[] = [];
  const panes: { p: string; fill: string; o: number }[] = [];
  for (let f = 0; f < FLOORS; f++) {
    const v0 = f / FLOORS;
    const v1 = (f + 1) / FLOORS;
    const vs = v1 - (v1 - v0) * 0.24;
    spandrel.push(poly(at(q, 0, vs), at(q, 1, vs), at(q, 1, v1), at(q, 0, v1)));
    for (let c = 0; c < cols; c++) {
      const x = r();
      if (x < 0.22) {
        const u0 = c / cols;
        const u1 = (c + 1) / cols;
        panes.push({ p: poly(at(q, u0, v0), at(q, u1, v0), at(q, u1, vs), at(q, u0, vs)), fill: x < 0.08 ? "#e8dcc6" : x < 0.15 ? "#0b1218" : "#fff", o: x < 0.08 ? 0.28 : x < 0.15 ? 0.22 : 0.1 });
      }
    }
  }
  const outline = poly(q.tl, q.tr, q.br, q.bl);
  return (
    <g>
      <clipPath id={`${id}c`}><polygon points={outline} /></clipPath>
      <g clipPath={`url(#${id}c)`}>
        <polygon points={outline} fill={`url(#${grad})`} />
        {/* the sky seen in the glass, continuous across panes */}
        <g filter={`url(#${id}b)`} opacity={lit ? 0.75 : 0.35}>
          <ellipse cx={lit ? 196 : 232} cy="100" rx="40" ry="4" fill="#fff" />
          <ellipse cx={lit ? 186 : 236} cy="136" rx="50" ry="6" fill="#fff" />
          <ellipse cx={lit ? 190 : 226} cy="178" rx="60" ry="5" fill="#fff" />
          <ellipse cx={lit ? 186 : 232} cy="214" rx="60" ry="8" fill={lit ? "#fff3df" : "#cfd8df"} />
        </g>
        {panes.map((p, i) => <polygon key={i} points={p.p} fill={p.fill} opacity={p.o} />)}
        {spandrel.map((p, i) => <polygon key={i} points={p} fill={lit ? "#2c3943" : "#141c23"} opacity="0.66" />)}
        {Array.from({ length: FLOORS }, (_, f) => {
          const v = (f + 1) / FLOORS;
          const a = at(q, 0, v), b = at(q, 1, v);
          return <line key={f} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff" strokeOpacity={lit ? 0.3 : 0.1} strokeWidth="0.35" />;
        })}
        {Array.from({ length: cols + 1 }, (_, c) => {
          const a = at(q, c / cols, 0), b = at(q, c / cols, 1);
          return <line key={c} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#10171d" strokeOpacity="0.6" strokeWidth="0.45" />;
        })}
      </g>
    </g>
  );
}

export function Architectural() {
  const k = useId().replace(/:/g, "");
  const joints = Array.from({ length: 21 }, (_, i) => -600 + i * 70);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <linearGradient id={`${k}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5f8db8" />
          <stop offset="0.55" stopColor="#a9c6da" />
          <stop offset="1" stopColor="#efe2cf" />
        </linearGradient>
        <radialGradient id={`${k}sun`} cx="0.08" cy="0.78" r="0.7">
          <stop offset="0" stopColor="#fff6e2" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff6e2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${k}lg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c9fbb" />
          <stop offset="0.5" stopColor="#c5d6e0" />
          <stop offset="1" stopColor="#e9dcc4" />
        </linearGradient>
        <linearGradient id={`${k}rg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f3243" />
          <stop offset="0.6" stopColor="#4a6578" />
          <stop offset="1" stopColor="#7d8d94" />
        </linearGradient>
        <linearGradient id={`${k}gr`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#aaa59b" />
          <stop offset="1" stopColor="#7f7b74" />
        </linearGradient>
        <linearGradient id={`${k}haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3e8d6" stopOpacity="0" />
          <stop offset="1" stopColor="#f3e8d6" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`${k}lobby`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b3a35" />
          <stop offset="0.5" stopColor="#85755d" />
          <stop offset="1" stopColor="#2a2b2c" />
        </linearGradient>
        <filter id={`${k}b`} x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="3.5" /></filter>
        <filter id={`${k}s`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <filter id={`${k}t`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" seed="7" result="n" />
          <feDiffuseLighting in="n" surfaceScale="0.45" diffuseConstant="1.1" lightingColor="#fff"><feDistantLight azimuth="200" elevation="58" /></feDiffuseLighting>
        </filter>
        <filter id={`${k}n`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" />
          <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.5 -0.1" />
        </filter>
        <radialGradient id={`${k}v`} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#1a1208" stopOpacity="0.35" />
        </radialGradient>
        <clipPath id={`${k}gc`}><rect x="0" y="242" width="400" height="58" /></clipPath>
      </defs>

      <rect width="400" height="300" fill={`url(#${k}sky)`} />
      <rect width="400" height="300" fill={`url(#${k}sun)`} />
      <g filter={`url(#${k}b)`} opacity="0.7"><ellipse cx="300" cy="52" rx="70" ry="9" fill="#fff" /><ellipse cx="90" cy="108" rx="60" ry="7" fill="#fff" /></g>

      {/* distant towers dissolving into the haze */}
      <g>
        <g fill="#a8b7c4" opacity="0.4"><rect x="20" y="130" width="24" height="120" /><rect x="52" y="152" width="18" height="98" /><rect x="340" y="120" width="26" height="130" /><rect x="372" y="150" width="30" height="100" /></g>
        <g fill="#8798a7" opacity="0.55"><rect x="62" y="170" width="30" height="80" /><rect x="318" y="150" width="22" height="100" /><rect x="296" y="182" width="26" height="68" /></g>
        <g fill="#6f8294" opacity="0.7"><rect x="0" y="196" width="46" height="54" /><rect x="352" y="190" width="48" height="60" /></g>
      </g>
      <rect y="120" width="400" height="140" fill={`url(#${k}haze)`} />

      {/* cast shadow and plaza */}
      <rect x="0" y="242" width="400" height="58" fill={`url(#${k}gr)`} />
      <g clipPath={`url(#${k}gc)`}>
        <rect x="0" y="242" width="400" height="58" filter={`url(#${k}t)`} opacity="0.3" style={{ mixBlendMode: "multiply" }} />
        {joints.map((x) => <line key={x} x1="212" y1="250" x2={212 + (x - 212) * 4} y2="300" stroke="#3b3832" strokeOpacity="0.2" strokeWidth="0.4" />)}
        {[256, 266, 279, 296].map((y) => <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="#3b3832" strokeOpacity="0.18" strokeWidth="0.4" />)}
        <polygon points="212,264 330,262 440,300 250,300" fill="#2b2a2c" opacity="0.38" filter={`url(#${k}s)`} />
      </g>

      {/* tower */}
      <g>
        <Facade q={left} cols={6} lit id={`${k}L`} grad={`${k}lg`} seed={5} />
        <Facade q={right} cols={5} lit={false} id={`${k}R`} grad={`${k}rg`} seed={9} />
        {/* crown: plant screen and mast */}
        <polygon points={poly([193, 50], [212, 45], [212, 40], [194, 45])} fill="#d3d0c8" />
        <polygon points={poly([212, 45], [232, 51], [231, 45], [212, 40])} fill="#8d8b86" />
        <polygon points={poly([203, 42], [212, 40], [212, 35], [204, 37])} fill="#bdbab2" />
        <line x1="212" y1="35" x2="212" y2="22" stroke="#cfd2d4" strokeWidth="0.8" />
        {/* the edge catches the sun */}
        <line x1="212" y1="47" x2="212" y2="242" stroke="#fffaf0" strokeOpacity="0.55" strokeWidth="0.6" />
      </g>
      
      {/* podium: board-marked concrete with a deep-set glazed lobby */}
      <g>
        <polygon points="40,238 212,240 212,264 40,262" fill="#bdb8ae" />
        <polygon points="212,240 330,236 330,260 212,264" fill="#7c7873" />
        <rect x="40" y="238" width="172" height="26" filter={`url(#${k}t)`} opacity="0.3" style={{ mixBlendMode: "multiply" }} />
        <polygon points="60,246 190,247 190,261 60,260" fill={`url(#${k}lobby)`} />
        <polygon points="60,246 190,247 190,250 60,249" fill="#000" opacity="0.4" />
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={60 + i * 13} y1={246 + i * 0.077} x2={60 + i * 13} y2={260 + i * 0.077} stroke="#1c1d1e" strokeOpacity="0.7" strokeWidth="0.6" />)}
        <polygon points="40,238 212,240 212,243 40,241" fill="#e6e1d6" opacity="0.7" />
        <polygon points="40,262 212,264 212,266 40,264" fill="#000" opacity="0.18" />
        {Array.from({ length: 9 }, (_, i) => <line key={i} x1={222 + i * 13} y1={240 - i * 0.28} x2={222 + i * 13} y2={262 - i * 0.28} stroke="#000" strokeOpacity="0.2" strokeWidth="0.5" />)}
      </g>

      <rect y="150" width="400" height="150" fill={`url(#${k}haze)`} opacity="0.25" />
      <rect width="400" height="300" fill={`url(#${k}v)`} />
      <rect width="400" height="300" filter={`url(#${k}n)`} opacity="0.1" style={{ mixBlendMode: "overlay" }} />
    </svg>
  );
}
