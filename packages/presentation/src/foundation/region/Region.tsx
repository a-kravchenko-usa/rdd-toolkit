import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import type { View } from "../chrome/window.js";
import { ContainedContext } from "./placement.js";

// THE REGION (Story v3/005, FR-033, plan §1.3): the element the package's layers stand in. Studio's page is a region in `viewport` mode: the region is the whole page, as
// `.world-page` always was, so every box in it keeps its place on the screen. In `contained` mode the region is a box of the consumer's page: it fills the element it is put in,
// and what stands in it is laid out against its measured size.

/** How a region lays itself out. `viewport`: it covers the page and is sized by the browser's viewport. `contained`: it fills the consumer's element and is sized by that element. */
export type RegionLayout = "viewport" | "contained";

const DEFAULT_VIEW: View = { width: 1280, height: 800 };
const readViewport = (): View => ({
  width: typeof globalThis.innerWidth === "number" ? globalThis.innerWidth : DEFAULT_VIEW.width,
  height: typeof globalThis.innerHeight === "number" ? globalThis.innerHeight : DEFAULT_VIEW.height,
});

/**
 * The size of a region in `viewport` mode: the browser's viewport, renewed when the window is resized (1280 by 800 where there is none, as in pre-rendering). A size `given`
 * is used as it is and nothing is listened to (a test renders at a size).
 */
export function useViewportSize(given?: View): View {
  const [view, setView] = useState(readViewport);
  useEffect(() => {
    if (given !== undefined) return;
    const update = (): void => setView(readViewport());
    globalThis.addEventListener("resize", update);
    return () => globalThis.removeEventListener("resize", update);
  }, [given]);
  return given ?? view;
}

/**
 * The measured size of a contained region, renewed when the element is resized: `undefined` until the element is there and has been measured (and where there is no DOM). A size `given`
 * is used as it is and nothing is observed.
 */
export function useRegionSize(element: Element | null, given?: View): View | undefined {
  const [size, setSize] = useState<View | undefined>(undefined);
  useLayoutEffect(() => {
    if (given !== undefined || element === null) return;
    const measure = (): void => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      setSize((was) => (was !== undefined && was.width === width && was.height === height ? was : { width, height }));
    };
    measure();
    const Observer = globalThis.ResizeObserver;
    if (Observer === undefined) return;
    const observer = new Observer(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, given]);
  return given ?? size;
}

export interface RegionProps {
  readonly layout: RegionLayout;
  /** The region's element, for a consumer that measures it or gives it the keys. */
  readonly ref?: Ref<HTMLDivElement> | undefined;
  /** A region that reads keys is focusable: `-1` makes it take the focus when it is pressed, without a place in the tab order. */
  readonly tabIndex?: number | undefined;
  /** The consumer's own class names, after the region's. */
  readonly className?: string | undefined;
  readonly style?: CSSProperties | undefined;
  readonly children?: ReactNode;
  /** The consumer's own data attributes, written as given. */
  readonly [data: `data-${string}`]: unknown;
}

export function Region({ layout, ref, tabIndex, className, style, children, ...data }: RegionProps) {
  return (
    <div {...data} ref={ref} tabIndex={tabIndex} className={className === undefined ? "rdd-region" : `rdd-region ${className}`} data-layout={layout} style={style}>
      <ContainedContext.Provider value={layout === "contained"}>{children}</ContainedContext.Provider>
    </div>
  );
}
