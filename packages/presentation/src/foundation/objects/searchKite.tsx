import type { Theme } from "../look/skin.js";

// THE SEARCH KITE (Story v2/011, FR-024): a small kite with four coloured panels, a magnifying glass and a tail, flying high in the sky. Folded, it is this; opened, it grows into the
// square sail (squareSail.tsx) with the same colours in its corners. A drawing only: the consumer lays its own button over it.

/** The kite's four panels, the same in the sky and on the sail. */
export const PANELS = { upperLeft: "#e07a5f", upperRight: "#f2a38c", lowerLeft: "#6f9d7e", lowerRight: "#8cbb9b", bow: "#e0ae4c" } as const;

export function SearchKite({ x, y, theme, lit }: { x: number; y: number; theme: Theme; lit?: boolean | undefined }) {
  return (
    <g data-search-kite="1" aria-hidden="true" transform={`translate(${String(x)} ${String(y)})`}>
      <g className="w-kite-bob">
        {lit === true ? <circle data-lit="1" r="52" fill="#ffe29a" opacity="0.45" /> : null}
        <path d="M0 -40L-30 -6L0 -6Z" fill={PANELS.upperLeft} />
        <path d="M0 -40L30 -6L0 -6Z" fill={PANELS.upperRight} />
        <path d="M-30 -6L0 40L0 -6Z" fill={PANELS.lowerLeft} />
        <path d="M30 -6L0 40L0 -6Z" fill={PANELS.lowerRight} />
        <circle cx="-3" cy="-9" r="11.5" fill="#fffaf5" stroke="#3d405b" strokeWidth="3.4" />
        <path d="M5 -1L14 9" stroke="#3d405b" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M0 40q10 10 0 20t2 20" fill="none" stroke={theme === "light" ? "#8a7680" : "#9b95c4"} strokeWidth="1.2" />
        {[[3, 50], [-1, 66]].map(([bx, by]) => (
          <path key={by} d={`M${String(bx! - 8)} ${String(by! - 4)}L${String(bx)} ${String(by)}L${String(bx! - 8)} ${String(by! + 4)}ZM${String(bx! + 8)} ${String(by! - 4)}L${String(bx)} ${String(by)}L${String(bx! + 8)} ${String(by! + 4)}Z`} fill={PANELS.bow} />
        ))}
      </g>
    </g>
  );
}
