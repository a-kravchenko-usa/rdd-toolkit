// Moved unchanged from the Sandbox (Story v2/007, assertion change register): it tests only the foundation.
import { describe, expect, it } from "vitest";
import { arrived, defaultTuning, initialGesture, step, stretchOf, STRETCH_MAX, type EdgeState, type Gesture } from "../../../src/page/world/index.js";

describe("the gesture guard", () => {
  const end: EdgeState = { atStart: false, atEnd: true, hasPrev: false, hasNext: true };
  const start: EdgeState = { atStart: true, atEnd: false, hasPrev: true, hasNext: false };
  const middle: EdgeState = { atStart: false, atEnd: false, hasPrev: true, hasNext: true };
  const run = (g: Gesture, events: [number, number][], edge: EdgeState, momentum = true) => {
    let state = g;
    let trigger = 0;
    for (const [t, delta] of events) {
      const r = step(state, t, delta, edge, defaultTuning, momentum);
      state = r.gesture;
      if (r.trigger !== 0) trigger = r.trigger;
    }
    return { state, trigger };
  };

  it("scrolls normally away from an edge and never accumulates a pull there", () => {
    const r = step(initialGesture, 0, 80, middle, defaultTuning, true);
    expect(r.pass).toBe(80);
    expect(r.trigger).toBe(0);
    expect(step(initialGesture, 0, -50, end, defaultTuning, true).pass).toBe(-50); // pulling back from the end is ordinary scrolling
  });

  it("ignores the inertia tail of the swipe that carried the carousel to the end", () => {
    const tail = Array.from({ length: 80 }, (_, i): [number, number] => [1000 + i * 16, 60]); // 4800 px of residual momentum at 60 fps
    const { state, trigger } = run(arrived(initialGesture, 984), tail, end);
    expect(trigger).toBe(0);
    expect(state.pull).toBe(0);
  });

  it("crosses after a pause and then a deliberate push beyond the threshold", () => {
    const tail: [number, number][] = Array.from({ length: 20 }, (_, i) => [1000 + i * 16, 40]);
    const settled = run(arrived(initialGesture, 984), tail, end).state;
    // 600 ms later: a new swipe
    const swipe: [number, number][] = Array.from({ length: 12 }, (_, i) => [2000 + i * 16, 40]);
    const { trigger } = run(settled, swipe, end);
    expect(trigger).toBe(1);
  });

  it("does not cross on a small push, and a pause empties it", () => {
    let r = run(initialGesture, [[0, 60], [20, 60]], end);
    expect(r.trigger).toBe(0);
    expect(r.state.pull).toBe(120);
    r = run(r.state, [[1000, 60]], end); // a pause: a new gesture, the old pull is gone
    expect(r.state.pull).toBe(60);
    expect(r.trigger).toBe(0);
  });

  it("goes back from Fundamental's start the same way, and not beyond the first or last city", () => {
    expect(run(initialGesture, Array.from({ length: 10 }, (_, i): [number, number] => [i * 16, -40]), start).trigger).toBe(-1);
    const onlyCity: EdgeState = { atStart: true, atEnd: false, hasPrev: false, hasNext: true };
    const r = run(initialGesture, Array.from({ length: 40 }, (_, i): [number, number] => [i * 16, -40]), onlyCity);
    expect(r.trigger).toBe(0);
    expect(Math.abs(r.state.pull)).toBeLessThanOrEqual(defaultTuning.threshold * 0.5);
  });

  it("treats a mouse drag as deliberate (no inertia to wait out)", () => {
    const drag = Array.from({ length: 8 }, (_, i): [number, number] => [i * 16, 50]);
    expect(run(arrived(initialGesture, 0), drag, end, false).trigger).toBe(1);
  });

  it("stretches gently and never past its limit", () => {
    expect(stretchOf(0)).toBe(0);
    expect(stretchOf(100)).toBeGreaterThan(0);
    expect(stretchOf(-100)).toBeLessThan(0);
    expect(Math.abs(stretchOf(1e6))).toBeLessThanOrEqual(STRETCH_MAX);
    expect(stretchOf(300)).toBeLessThan(stretchOf(600));
  });
});
