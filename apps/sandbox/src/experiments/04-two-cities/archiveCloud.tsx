import type { CSSProperties } from "react";
import type { Box } from "../../world.js";

// Story v3/007 Sandbox (mock): the ARCHIVE CLOUD, a second placeholder cloud beside the terminal one. It is the foundation's own `Cloud` (outline, dashed stroke, fill on hover, button),
// whose plus is switched off by giving it a transparent colour, with the archive cabinet drawn over it in the plus's own stroke, width and opacity rule. In production the same is a
// `glyph` option of the shared cloud (plan, Slice A); here the foundation is not touched.

/**
 * Where the archive cloud stands: beside the terminal placeholder (the same size, the same row), on `side`, and on the other side when that one does not fit; clamped like the placeholder.
 * The left is the default: the right side of the sky is where the release satellite and its chip stand.
 */
export function archivePlace(terminal: Box, view: { width: number; height: number }, side: "left" | "right" = "left", gap = 18): Box {
  const left = terminal.x - gap - terminal.w;
  const right = terminal.x + terminal.w + gap;
  const fitsLeft = left >= 8;
  const fitsRight = right + terminal.w <= view.width - 8;
  const x = side === "left" ? (fitsLeft || !fitsRight ? Math.max(8, left) : right) : fitsRight || !fitsLeft ? Math.min(right, view.width - 8 - terminal.w) : left;
  return { w: terminal.w, h: terminal.h, x, y: terminal.y };
}

/** The cabinet: a body, two drawers, two handles. Drawn at the centre of `box`, as large as the plus (`mark` is 20 % of the box's shorter side, the plus is 2 × mark across). */
export function ArchiveGlyph({ box, stroke, hover }: { box: Box; stroke: string; hover: boolean }) {
  const size = Math.min(box.w, box.h) * 0.2 * 2.3;
  const style: CSSProperties = { position: "fixed", left: box.x + box.w / 2 - size / 2, top: box.y + box.h / 2 - size / 2, width: size, height: size, pointerEvents: "none", zIndex: 1042, opacity: hover ? 0.95 : 0.65, transition: "opacity 120ms" };
  return (
    <svg aria-hidden viewBox="0 0 24 24" style={style} fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" data-archive-glyph="">
      <rect x="4.5" y="2.5" width="15" height="19" rx="2.2" />
      <path d="M4.5 12h15" />
      <path d="M10 7.3h4M10 16.9h4" />
    </svg>
  );
}
