import type { Page } from "playwright-core";

// BC-01: where Studio's page puts things. A measurement is the bounding box of every element of a fixed list of roles, and the order
// in which those elements paint. Two measurements are equal when the same elements are present, in the same paint order, with every
// box within the tolerance.

/** The roles that are measured, by the selector that finds them: the world layer, chips, notes, entries list, pills, windows and clouds. */
export const ROLES: readonly (readonly [name: string, selector: string])[] = [
  ["world layer", ".world-layer"],
  ["world drawing", ".world-layer-live svg:not(svg svg)"],
  ["chips", ".world-chips"],
  ["chip", ".world-chip"],
  ["trail", ".world-trail"],
  ["breadcrumb", ".wl-chip"],
  ["notes", ".world-notes"],
  ["caption", ".world-caption"],
  ["entries list", ".world-levels"],
  ["focused entry", ".world-level:focus"],
  ["release pill", ".world-release:not(.world-actions)"],
  ["actions pill", ".world-actions"],
  ["shortcut", ".world-shortcut"],
  ["search kite", ".search-kite"],
  ["launcher object", ".launcher-object"],
  ["window", ".fw"],
  ["window frame", ".fw-frame"],
  ["window title bar", ".w-titlebar"],
  ["window body", ".world-window-body"],
  ["cloud button", ".tc-button"],
  ["cloud caption", ".cloud-caption"],
  ["cloud", ".ct-aside"],
  ["cloud header", ".ct-head"],
  ["cloud body", ".ct-body"],
  ["cloud close", ".ct-close"],
  ["cloud wrap", ".ct-key-wrap"],
  ["mode switch", ".mode-chip"],
];

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Layout {
  readonly boxes: Readonly<Record<string, Box>>;
  /** The measured elements, back to front. */
  readonly order: readonly string[];
}

function measureOnce(page: Page): Promise<Layout> {
  return page.evaluate((roles) => {
    // The one text on the page that differs from run to run is the synthetic project's temporary path.
    for (const root of document.querySelectorAll(".world-identity .root")) if (root.textContent !== "/sample-project") root.textContent = "/sample-project";
    const all = [...document.querySelectorAll("*")];
    const found: { name: string; element: Element }[] = [];
    for (const [name, selector] of roles) [...document.querySelectorAll(selector)].forEach((element, index) => found.push({ name: `${name} ${String(index + 1)}`, element }));
    // An element paints by the stacking contexts it is in, outermost first, each by its z-index and then by document order.
    const pathOf = (element: Element): [number, number][] => {
      const path: [number, number][] = [];
      for (let node: Element | null = element; node !== null; node = node.parentElement) {
        const style = getComputedStyle(node);
        const positioned = style.position !== "static";
        const creates = style.position === "fixed" || style.position === "sticky" || (positioned && style.zIndex !== "auto") || style.transform !== "none";
        if (node === element || creates) path.unshift([style.zIndex === "auto" || !positioned ? 0 : Number(style.zIndex), all.indexOf(node)]);
      }
      return path;
    };
    const paths = new Map(found.map((item) => [item, pathOf(item.element)]));
    const ordered = [...found].sort((a, b) => {
      const p = paths.get(a) as [number, number][], q = paths.get(b) as [number, number][];
      for (let i = 0; i < Math.min(p.length, q.length); i++) {
        const [pz, pi] = p[i] as [number, number], [qz, qi] = q[i] as [number, number];
        if (pi === qi) continue;
        return pz - qz || pi - qi;
      }
      return p.length - q.length;
    });
    const round = (value: number): number => Math.round(value * 100) / 100;
    const boxes: Record<string, { x: number; y: number; width: number; height: number }> = {};
    for (const { name, element } of found) {
      const rect = element.getBoundingClientRect();
      boxes[name] = { x: round(rect.x), y: round(rect.y), width: round(rect.width), height: round(rect.height) };
    }
    return { boxes, order: ordered.map((item) => item.name) };
  }, ROLES);
}

/** Measures the page once it has stopped changing: the same answer three times in a row, 250 ms apart. */
export async function measureLayout(page: Page, withinMs = 15_000): Promise<Layout> {
  const deadline = Date.now() + withinMs;
  let previous = "";
  let same = 0;
  for (;;) {
    const layout = await measureOnce(page);
    const text = JSON.stringify(layout);
    same = text === previous ? same + 1 : 0;
    if (same >= 2) return layout;
    if (Date.now() > deadline) throw new Error("the page's layout did not settle");
    previous = text;
    await page.waitForTimeout(250);
  }
}

/** Every way `actual` differs from `expected`, in words. Empty when they are equal within `tolerance` pixels. */
export function layoutDifferences(expected: Layout, actual: Layout, tolerance = 0.5): string[] {
  const found: string[] = [];
  for (const name of Object.keys(expected.boxes)) if (!(name in actual.boxes)) found.push(`${name}: missing`);
  for (const name of Object.keys(actual.boxes)) if (!(name in expected.boxes)) found.push(`${name}: not in the baseline`);
  for (const [name, before] of Object.entries(expected.boxes)) {
    const after = actual.boxes[name];
    if (after === undefined) continue;
    for (const key of ["x", "y", "width", "height"] as const) if (Math.abs(after[key] - before[key]) > tolerance) found.push(`${name}: ${key} ${String(before[key])} is now ${String(after[key])}`);
  }
  if (found.length === 0 && expected.order.join("\n") !== actual.order.join("\n")) found.push(`paint order: ${expected.order.join(", ")} is now ${actual.order.join(", ")}`);
  return found;
}
