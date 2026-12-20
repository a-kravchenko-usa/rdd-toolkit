import type { ReactNode } from "react";

// THE INK-IN-WATER CLOSE (the Product Owner's choice of 2026-12-18, replacing the puff of circles for a closed terminal): the terminal's own cloud, still on the page, blurs, loosens and
// fades away in place. It wraps one cloud and adds no box of its own; while `closing` the stylesheet animates what the wrapper holds (`windows.css`) and nothing in it takes the pointer.
// The consumer keeps the cloud mounted for `INK_MS` and then takes it away; under the reduced-motion preference the stylesheet hides it at once.

/** How long the dissolve takes (ms): the stylesheet's animation lasts as long. */
export const INK_MS = 550;

export function InkClosing({ closing, children }: { closing: boolean; children: ReactNode }) {
  return <div className={closing ? "ink-closing" : undefined} style={{ display: "contents" }}>{children}</div>;
}
