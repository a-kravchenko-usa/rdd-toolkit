// CANDIDATE for `@rdd-toolkit/presentation` (Story v3/005, Sandbox S1; FR-033, FR-066). Written to move into the package at M3/M7 as the measured part of `Region`.
//
// A measured region: what stands in it lays itself out against the REGION's size, not the window's. `contain: layout paint` makes it the containing block of the foundation's
// frames, which still position themselves `fixed` today; M7 turns those layers `absolute`, and this rule stays true.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { View } from "../../../../world.js";

/**
 * The narrowest width the world's picture is laid out at (px). The planet in the corner and its objects need about this much room; in a narrower region the same picture is scaled
 * down as one. At this width and wider nothing is scaled, so a full-screen page is exactly as before.
 */
export const MIN_WORLD_WIDTH = 640;

/**
 * The height the way back is hung in. The sign hangs a fixed distance above the bottom of the height it is given (its bottom edge 72 px up, Studio's place). In a narrow region
 * with the carousel chips it stands 58 px up: clear of the chips, and low enough not to crowd the level's entries (Product Owner's S1 review).
 */
export function wayBackHeight(region: View, narrowWithChips: boolean): number {
  return narrowWithChips ? region.height + 14 : region.height;
}

export interface WorldFit {
  /** The size the world is laid out at. */
  view: View;
  /** How much it is scaled to fit the region (1 = not at all). */
  scale: number;
}

export function worldFit(region: View, minWidth = MIN_WORLD_WIDTH): WorldFit {
  const scale = Math.min(1, Math.max(1, region.width) / minWidth);
  return { scale, view: { width: region.width / scale, height: region.height / scale } };
}

export function Region({ style, label, children }: { style?: CSSProperties; label: string; children: (view: View, host: HTMLElement) => ReactNode }) {
  const ref = useRef<HTMLElement | null>(null);
  const [view, setView] = useState<View | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const read = (): void => setView((before) => (before?.width === element.clientWidth && before.height === element.clientHeight ? before : { width: element.clientWidth, height: element.clientHeight }));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={ref} aria-label={label} style={{ position: "relative", overflow: "hidden", contain: "layout paint", isolation: "isolate", ...style }}>
      {view === null || ref.current === null || view.width === 0 || view.height === 0 ? null : children(view, ref.current)}
    </section>
  );
}
