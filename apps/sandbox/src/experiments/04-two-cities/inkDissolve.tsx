// A closing terminal dissolving "in water" (the Product Owner's choice of 2026-12-18, option 4 of the gallery's close animations): the terminal window ITSELF blurs, loosens and fades
// away in place, over 550 ms (twice as fast as the gallery's option 4) along one ease-in-out curve. It is a CSS animation on the live cloud, which stays mounted
// until it is over; nothing else is drawn (the gallery's option 4 has faint soft patches behind its silhouette that never read as shapes, and none are added here).
// Sandbox only: Studio's own close is still the puff of circles (`CloudPuff`).

import { useEffect, type ReactNode } from "react";
import { useAnimator } from "../../world.js";

export const DISSOLVE_MS = 550;

// one curve over the whole animation (the timing function of a CSS animation applies to each pair of keyframes, so only two keyframes make one curve): it eases in and out
const CSS = `.ink-closing > * { animation: ink-away ${String(DISSOLVE_MS)}ms cubic-bezier(0.65, 0, 0.35, 1) forwards; pointer-events: none; }
@keyframes ink-away { from { filter: blur(0); opacity: 1; } to { filter: blur(14px); opacity: 0; } }`;

/** Wraps one terminal's cloud (the wrapper adds no box of its own). While `closing` the live cloud dissolves; `onDone` says it is over and the terminal can be taken away. Under reduced motion it is over at once. */
export function InkClosing({ name, closing, onDone, children }: { name: string; closing: boolean; onDone: () => void; children: ReactNode }): ReactNode {
  const animator = useAnimator();
  useEffect(() => {
    if (!closing) return;
    const reduced = typeof globalThis.matchMedia === "function" && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { onDone(); return; }
    animator.tween(name, DISSOLVE_MS, (raw) => {
      if (raw >= 1) onDone();
    });
  }, [closing]);
  return (
    <>
      {closing ? <style>{CSS}</style> : null}
      <div className={closing ? "ink-closing" : undefined} style={{ display: "contents" }}>{children}</div>
    </>
  );
}
