// The rectangle maths of the non-drag move and resize (Story v3/005, Slice 17; FR-030; approved in Sandbox S1). Pure: every result goes through the frames' existing rules (`moveRect`, `resizeRect`, `clampRect`), so a control can never
// put a frame anywhere a drag could not.
import { moveRect, resizeRect, type Limits, type Rect, type View } from "../window.js";
import { moveWrapped } from "../cloud/slimCloudShape.js";

/** How far one press moves or resizes a frame (px). */
export const ARRANGE_STEP = 24;

export type ArrangeAction = "left" | "right" | "up" | "down" | "wider" | "narrower" | "taller" | "shorter";

/** Resizes by `by` px on the far edge (right or bottom) first and gives the near edge what the far one could not take, so a frame standing against a limit can still grow. */
function grow(rect: Rect, far: "e" | "s", near: "w" | "n", by: number, view: View, limits: Limits): Rect {
  const size = far === "e" ? "w" : "h";
  const delta = (next: Rect): number => (far === "e" ? [next.w - rect.w, 0] : [0, next.h - rect.h]).reduce((a, b) => a + b, 0);
  const first = far === "e" ? resizeRect(rect, far, by, 0, view, limits) : resizeRect(rect, far, 0, by, view, limits);
  const rest = by - delta(first);
  if (by <= 0 || rest <= 0) return first;
  const second = far === "e" ? resizeRect(first, near, -rest, 0, view, limits) : resizeRect(first, near, 0, -rest, view, limits);
  return second[size] > first[size] ? second : first;
}

export function arrangeRect(rect: Rect, action: ArrangeAction, view: View, limits: Limits, step = ARRANGE_STEP): Rect {
  switch (action) {
    case "left": return moveRect(rect, -step, 0, view, limits);
    case "right": return moveRect(rect, step, 0, view, limits);
    case "up": return moveRect(rect, 0, -step, view, limits);
    case "down": return moveRect(rect, 0, step, view, limits);
    case "wider": return grow(rect, "e", "w", step, view, limits);
    case "narrower": return grow(rect, "e", "w", -step, view, limits);
    case "taller": return grow(rect, "s", "n", step, view, limits);
    case "shorter": return grow(rect, "s", "n", -step, view, limits);
  }
}

/** A wrapped cloud moves by the rule of its own drag (`moveWrapped`): wherever its small shape fits. It has one size, so only the four moves apply. */
export function arrangeWrapped(rect: Rect, action: ArrangeAction, view: View, step = ARRANGE_STEP): Rect {
  const dx = action === "left" ? -step : action === "right" ? step : 0;
  const dy = action === "up" ? -step : action === "down" ? step : 0;
  return moveWrapped(rect, dx, dy, view);
}

/** The action a key means while the arrange pad is open: an arrow moves, Shift with an arrow resizes. */
export function actionOfKey(key: string, shift: boolean): ArrangeAction | undefined {
  switch (key) {
    case "ArrowLeft": return shift ? "narrower" : "left";
    case "ArrowRight": return shift ? "wider" : "right";
    case "ArrowUp": return shift ? "shorter" : "up";
    case "ArrowDown": return shift ? "taller" : "down";
    default: return undefined;
  }
}

/** What is said after an action, for the pad's live line. */
export function outcomeOf(action: ArrangeAction, before: Rect, after: Rect): string {
  const same = before.x === after.x && before.y === after.y && before.w === after.w && before.h === after.h;
  if (same) {
    const limit: Record<ArrangeAction, string> = { left: "At the left edge", right: "At the right edge", up: "At the top", down: "At the bottom", wider: "As wide as it can be", narrower: "As narrow as it can be", taller: "As tall as it can be", shorter: "As short as it can be" };
    return limit[action];
  }
  const done: Record<ArrangeAction, string> = { left: "Moved left", right: "Moved right", up: "Moved up", down: "Moved down", wider: "Wider", narrower: "Narrower", taller: "Taller", shorter: "Shorter" };
  return done[action];
}
