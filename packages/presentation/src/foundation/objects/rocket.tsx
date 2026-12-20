import type { LaunchExtras } from "../look/extras.js";
import type { Palette } from "../look/pastel/palette.js";
import { onPlate } from "../primitives/text.js";

// A ROCKET, standing upright to the surface. No object of the catalogue draws it any more (Story v2/011 replaced the version hub's rocket by the permit); an earlier Sandbox
// experiment still composes its own launch site with it.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

/** The rocket on its pad: the current version. `unit` scales it from its 220 px design height. */
export function Rocket({ X, P, unit, name, glow }: { X: LaunchExtras; P: Palette; unit: number; name: string; glow: number }) {
  const R = X.rocket;
  const r = 24;
  return (
    <g transform={`scale(${unit})`}>
      {/* fins behind and beside the body */}
      <path d={`M${-r} -72L${-r - 28} -6L${-r} -32Z`} fill={R.accent} />
      <path d={`M${r} -72L${r + 28} -6L${r} -32Z`} fill={R.accentDark} />
      <path d="M-15 -22L-20 -3L20 -3L15 -22Z" fill={R.engine} />
      {/* body: two tones, with the curved foot of a cylinder */}
      <path d={`M${-r} -150L${-r} -24A${r} 6 0 0 0 0 -18L0 -150Z`} fill={R.body} />
      <path d={`M0 -150L0 -18A${r} 6 0 0 0 ${r} -24L${r} -150Z`} fill={R.shade} />
      {/* the version band */}
      <rect x={-r} y="-114" width={r} height="17" fill={R.accent} />
      <rect x="0" y="-114" width={r} height="17" fill={R.accentDark} />
      <text x="0" y="-105" textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight="800" fontSize="12" fill="#fff" style={onPlate(R.accent, "#fff")}>{name}</text>
      {/* nose */}
      <path d={`M${-r} -150C${-r} -185 -8 -205 0 -218L0 -150Z`} fill={R.accent} />
      <path d={`M0 -218C8 -205 ${r} -185 ${r} -150L0 -150Z`} fill={R.accentDark} />
      {/* porthole */}
      <circle cx="0" cy="-130" r="10.5" fill={R.rim} />
      <circle cx="0" cy="-130" r="7.5" fill={R.glass} />
      <circle cx="0" cy="-130" r="14" fill={P.lit.halo} opacity={0.35 * glow} />
    </g>
  );
}
