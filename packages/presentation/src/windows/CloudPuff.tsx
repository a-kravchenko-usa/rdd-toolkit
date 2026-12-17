import { useEffect, useState } from "react";
import { useAnimator, usePlacement, type Box } from "../foundation/index.js";
import { MARKER } from "./marker.js";

// THE PUFF (Story v2/011, the Product Owner's polish): a terminal that is closed goes in a puff of its own cloud: the cloud's colours burst outward from where it stood and thin away.
// A drawing only: nothing waits for it, nothing under it is blocked, and under reduced motion it is over at once.

export const PUFF_MS = 420;

/** The pieces the cloud comes apart into: round its edge, filling its middle, and a few small ones thrown farthest. Each: how far from the middle (of the box), its angle, its size and its throw (of the box's shorter side). */
const PIECES = [
  ...Array.from({ length: 12 }, (_, i) => ({ reach: 0.38, angle: (i / 12) * Math.PI * 2, size: 0.21 + 0.035 * Math.sin(i * 2.3), throwBy: 0.3 })),
  ...Array.from({ length: 5 }, (_, i) => ({ reach: i === 0 ? 0 : 0.18, angle: (i / 4) * Math.PI * 2, size: 0.34, throwBy: 0.12 })),
  ...Array.from({ length: 7 }, (_, i) => ({ reach: 0.44, angle: ((i + 0.4) / 7) * Math.PI * 2, size: 0.045, throwBy: 0.62 })),
];

/** The puff over `box`, `p` of the way gone (0..1): at first one cloud, then pieces that drift outward, shrink and fade. */
export function PuffDrawing({ box, p }: { box: Box; p: number }) {
  const out = 1 - (1 - p) ** 2;
  const unit = Math.min(box.w, box.h);
  const pieces = PIECES.map(({ reach, angle, size, throwBy }) => ({
    cx: box.x + box.w / 2 + Math.cos(angle) * (box.w * reach + unit * throwBy * out),
    cy: box.y + box.h / 2 + Math.sin(angle) * (box.h * reach + unit * throwBy * out),
    r: Math.max(0, unit * size * (1 - 0.65 * out)),
  }));
  return (
    <g data-cloud-puff={p.toFixed(2)} opacity={Math.max(0, 1 - p ** 2)}>
      {/* every rim first and every body over them, so that pieces still touching show one outline */}
      {pieces.map((piece, i) => <circle key={`rim${String(i)}`} className="ct-burst-rim" {...piece} />)}
      {pieces.map((piece, i) => <circle key={i} className="ct-burst" {...piece} />)}
    </g>
  );
}

export function CloudPuff({ box, view, scheme, z, onDone }: { box: Box; view: { width: number; height: number }; scheme: "light" | "dark"; z: number; onDone: () => void }) {
  const animator = useAnimator();
  const placement = usePlacement();
  const [p, setP] = useState(0);
  useEffect(() => {
    animator.tween("puff", PUFF_MS, (raw) => {
      setP(raw);
      if (raw >= 1) onDone();
    });
  }, []);
  return (
    <svg className="cloud-puff" data-rdd-presentation={MARKER} data-porthole data-scheme={scheme} width={view.width} height={view.height} aria-hidden="true" style={{ zIndex: z, ...(placement === "absolute" ? { position: placement } : {}) }}>
      <PuffDrawing box={box} p={p} />
    </svg>
  );
}
