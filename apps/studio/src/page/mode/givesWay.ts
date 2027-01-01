// Story v3.2/002 (plan 4.5; FR-007): where the chips fitted in one line and the switch now stands at its end, the path is cut earlier, by the rule that cuts it already, so that no chip takes a second
// line and pushes the folders' trail down. Where they needed two lines anyway, or the path has not enough to give, they wrap as they always did.
import { useLayoutEffect, type RefObject } from "react";

/** The least of a path that is still worth its place. */
const PATH_MIN = 64;

export interface ChipWidths {
  /** The identity's chip with its whole path, the part of it that is the path, and the other chips. */
  readonly identity: number;
  readonly path: number;
  readonly others: readonly number[];
  readonly gap: number;
}

/** The width that the identity's chip is held to, or `undefined` where it keeps its own. `room`: what the chips have; `before`: what they would have without the switch. */
export function identityRoom({ identity, path, others, gap }: ChipWidths, room: number, before: number): number | undefined {
  const line = others.reduce((sum, width) => sum + gap + width, identity);
  if (line <= room || line > before) return undefined;
  // whole pixels, so that no rounding of the browser sends the last chip down
  const held = Math.floor(identity - (line - room));
  return path - (identity - held) < PATH_MIN ? undefined : held;
}

/** `room` left out: the switch takes none of the chips' room, or there is none. Runs before the effects that measure the chips' box. */
export function useIdentityGivesWay(chips: RefObject<HTMLDivElement | null>, room: number | undefined, before: number): void {
  useLayoutEffect(() => {
    const box = chips.current;
    const own = box?.querySelector<HTMLElement>(":scope > .world-identity");
    if (box === null || own === null || own === undefined) return;
    const hold = (): void => {
      const path = own.querySelector<HTMLElement>(".root code");
      const others = [...box.children].filter((element) => element !== own);
      // measured whole, never worked out from a cut path: whole pixels hidden and shown do not add up to its width
      own.style.maxWidth = "";
      const width = (element: Element): number => element.getBoundingClientRect().width;
      const held = room === undefined || path === null ? undefined : identityRoom({ identity: width(own), path: width(path), others: others.map(width), gap: Number.parseFloat(getComputedStyle(box).columnGap) || 0 }, room, before);
      if (held !== undefined) own.style.maxWidth = `${String(held)}px`;
    };
    hold();
    if (globalThis.ResizeObserver === undefined) return;
    // what changes without the page being drawn again; in the next frame, because a size that is changed inside the observer's own round is an error of the page
    let frame = 0;
    const observer = new globalThis.ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(hold);
    });
    for (const element of box.children) observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  });
}
