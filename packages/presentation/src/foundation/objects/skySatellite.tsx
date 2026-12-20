import type { Theme } from "../look/skin.js";
import { onPlate } from "../primitives/text.js";
import { onSpot, type Spot } from "./ground.js";
import { sans } from "./paper.js";

// THE LATEST RELEASE IN THE SKY (Story v2/011, FR-013): a satellite on a dashed arc, with a small plate that names what it stands for. It is persistent: the same from either city and every
// level. A drawing only: the consumer lays its own button over it.

export const SKY_INK = { light: "#3d405b", dark: "#f3e6dc" } as const;
export const SKY_PLATE = { light: "#fffaf5", dark: "#2d2a45" } as const;
export const SKY_EDGE = { light: "#c99f92", dark: "#6a6590" } as const;

/** Just under the top of the screen, at seven tenths of its width, never closer than 90 px to its right edge, and clear of the title bar above. */
export const satelliteSpot = (view: { width: number }): Spot => ({ x: Math.min(view.width * 0.7, view.width - 90), y: 92, turn: 0 });

export function SatelliteShape({ dim }: { dim: boolean }) {
  const panel = dim ? "#9d9aae" : "#4f7fb5";
  const body = dim ? "#bcb9c6" : "#e0ae4c";
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${String(side)} 1)`}>
          <rect x="11" y="-2" width="9" height="4" fill="#8e9aa8" />
          <rect x="20" y="-11" width="26" height="22" rx="2" fill={panel} stroke="#d9a441" strokeWidth="1.4" />
          <path d="M28.6 -11V11M37.3 -11V11M20 0H46" stroke="#cfe2f4" strokeWidth="0.8" opacity="0.8" />
        </g>
      ))}
      <rect x="-12" y="-13" width="24" height="26" rx="4" fill={body} />
      <circle cx="0" cy="0" r="6" fill="#3d405b" />
      <circle cx="0" cy="0" r="3.4" fill={dim ? "#c9c7d3" : "#ffe29a"} />
      <path d="M0 -13V-24" stroke="#8e9aa8" strokeWidth="1.6" />
      <path d="M-7 -28A8 8 0 0 0 7 -28Z" fill="#f4f1ea" />
    </g>
  );
}

/** `unknown`: the latest release cannot be determined; `incomplete`: some release date cannot be read. Both are also said in the plate's or the button's words. */
export function SkySatellite({ spot, text, theme, unknown, incomplete, lit }: { spot: Spot; text: string; theme: Theme; unknown: boolean; incomplete: boolean; lit: boolean }) {
  const width = Math.max(30, text.length * 6.3 + 18);
  const left = Math.max(4, spot.x - width / 2);
  return (
    <g data-sky-satellite={unknown ? "unknown" : incomplete ? "incomplete" : "latest"} aria-hidden="true" style={{ pointerEvents: "none" }}>
      <g transform={onSpot(spot)}>
        {lit ? <circle cx="0" cy="0" r="54" fill="#ffe29a" opacity="0.45" /> : null}
        <path d="M-62 16Q0 -26 62 16" fill="none" stroke={SKY_EDGE[theme]} strokeWidth="1.3" strokeDasharray="3 6" />
        <SatelliteShape dim={unknown} />
        {unknown || incomplete ? (
          <g transform="translate(24 -24)">
            <circle r="9" fill={SKY_PLATE[theme]} stroke={SKY_EDGE[theme]} />
            <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize="12" fill={SKY_INK[theme]} style={onPlate(SKY_PLATE[theme], SKY_INK[theme])}>?</text>
          </g>
        ) : null}
      </g>
      <rect x={left} y={spot.y + 22} width={width} height="20" rx="10" fill={SKY_PLATE[theme]} stroke={SKY_EDGE[theme]} strokeWidth="1.2" />
      <text x={left + width / 2} y={spot.y + 32.5} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="700" fontSize="11" fill={SKY_INK[theme]} style={onPlate(SKY_PLATE[theme], SKY_INK[theme])}>{text}</text>
    </g>
  );
}
