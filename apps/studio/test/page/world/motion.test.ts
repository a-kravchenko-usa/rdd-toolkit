import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createAnimator, useCloud, useNavigation, useSeason, type Animator, type Scheduler, type WorldEntry } from "../../../src/page/world/index.js";

// Story v2/007, VC-07 (FR-010, FR-025, AC-009, AC-025 (b), plan PI-1): the one scheduler, with a fake clock. At rest nothing is scheduled; a tween stops when it ends; a new tween
// in the same slot replaces the old one; under reduced motion a tween reaches its end state in one step. The hooks route their motion through it (and nothing else in the
// foundation may schedule: the guard in boundary.test.ts).

function fake(reduced = false) {
  const log = { frames: 0, timers: 0 };
  let now = 0;
  let next = 1;
  const frames = new Map<number, (t: number) => void>();
  const timers = new Map<number, { at: number; run: () => void }>();
  const scheduler: Scheduler = {
    now: () => now,
    frame: (callback) => { log.frames += 1; frames.set(next, callback); return next++; },
    cancelFrame: (id) => { frames.delete(id); },
    timeout: (run, ms) => { log.timers += 1; timers.set(next, { at: now + ms, run }); return next++; },
    clearTimeout: (id) => { timers.delete(id); },
    reducedMotion: () => reduced,
  };
  /** Advance the clock by `ms` and run every frame and timer that is due, in order. */
  const advance = (ms: number): void => {
    now += ms;
    for (const [id, timer] of [...timers]) if (timer.at <= now) { timers.delete(id); timer.run(); }
    for (const [id, callback] of [...frames]) { frames.delete(id); callback(now); }
  };
  return { scheduler, log, advance, waiting: () => frames.size + timers.size };
}

describe("the animator", () => {
  it("schedules nothing at rest", () => {
    const { scheduler, log, waiting } = fake();
    const animator = createAnimator(scheduler);
    expect(animator.pending()).toBe(0);
    expect(waiting()).toBe(0);
    expect(log).toEqual({ frames: 0, timers: 0 });
  });

  it("runs a tween from 0 to 1, with 1 on the last call, and stops scheduling when it ends", () => {
    const { scheduler, advance, waiting } = fake();
    const animator = createAnimator(scheduler);
    const seen: number[] = [];
    animator.tween("a", 100, (raw) => seen.push(raw));
    expect(animator.pending()).toBe(1);
    advance(40);
    advance(40);
    advance(40);
    expect(seen).toEqual([0.4, 0.8, 1]);
    expect(animator.pending()).toBe(0);
    expect(waiting()).toBe(0);
    advance(500);
    expect(seen).toHaveLength(3);
  });

  it("replaces a running tween of the same slot cleanly, and keeps tweens of other slots", () => {
    const { scheduler, advance } = fake();
    const animator = createAnimator(scheduler);
    const first: number[] = [];
    const second: number[] = [];
    const other: number[] = [];
    animator.tween("a", 100, (raw) => first.push(raw));
    animator.tween("b", 100, (raw) => other.push(raw));
    advance(50);
    animator.tween("a", 100, (raw) => second.push(raw));
    advance(100);
    expect(first).toEqual([0.5]);
    expect(second).toEqual([1]);
    expect(other).toEqual([0.5, 1]);
    expect(animator.pending()).toBe(0);
  });

  it("reaches the end state in one step under reduced motion, scheduling no frame", () => {
    const { scheduler, log } = fake(true);
    const animator = createAnimator(scheduler);
    const seen: number[] = [];
    animator.tween("a", 750, (raw) => seen.push(raw));
    expect(seen).toEqual([1]);
    expect(log.frames).toBe(0);
    expect(animator.pending()).toBe(0);
  });

  it("does the same for a duration of zero without reduced motion", () => {
    const { scheduler, log } = fake(false);
    const seen: number[] = [];
    createAnimator(scheduler).tween("a", 0, (raw) => seen.push(raw));
    expect(seen).toEqual([1]);
    expect(log.frames).toBe(0);
  });

  it("does not shorten a delay under reduced motion (a timer is not an animation), and cancels on request", () => {
    const { scheduler, advance, waiting } = fake(true);
    const animator = createAnimator(scheduler);
    let ran = 0;
    animator.after("t", 140, () => { ran += 1; });
    expect(ran).toBe(0);
    advance(139);
    expect(ran).toBe(0);
    advance(1);
    expect(ran).toBe(1);
    animator.after("t", 140, () => { ran += 1; });
    animator.cancel("t");
    advance(1000);
    expect(ran).toBe(1);
    expect(waiting()).toBe(0);
  });

  it("cancels everything at once", () => {
    const { scheduler, advance } = fake();
    const animator = createAnimator(scheduler);
    let calls = 0;
    animator.tween("a", 100, () => { calls += 1; });
    animator.after("b", 10, () => { calls += 1; });
    animator.cancelAll();
    advance(1000);
    expect(calls).toBe(0);
    expect(animator.pending()).toBe(0);
  });
});

/** An animator that records what is asked of it and schedules nothing, to see what the hooks do at render and when asked. */
function recorder() {
  const calls: string[] = [];
  const animator: Animator = {
    tween: (slot, duration) => { calls.push(`tween ${slot} ${String(duration)}`); },
    after: (slot, ms) => { calls.push(`after ${slot} ${String(ms)}`); },
    cancel: (slot) => { calls.push(`cancel ${slot}`); },
    cancelAll: () => { calls.push("cancelAll"); },
    now: () => 0,
    pending: () => 0,
  };
  return { animator, calls };
}

describe("the hooks that move things", () => {
  it("schedule nothing when they render at rest (the season, the cloud and the navigation)", () => {
    const { animator, calls } = recorder();
    const levelOf = (): readonly WorldEntry[] => [{ kind: "folder", id: "a", name: "a", docs: 1, children: [], files: [] }];
    const Probe = () => {
      useSeason("summer", animator);
      useCloud(800, animator);
      useNavigation({ levelOf, params: { edge: 150, radius: 1500, thickness: 46, spacing: 72, labelSize: 13, poleLength: 36, panelLength: 196, panelThickness: 34, fileMaxChars: 28 }, turnParams: { duration: 750, rotation: 75, perspective: 0.2, labelFade: 14, longitudeStep: 15, easing: "in-out-cubic" }, view: { width: 1200, height: 800 }, snap: true, travelMs: 200, threshold: 50, animator });
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    expect(calls).toEqual([]);
  });

  it("run the season crossfade and the cloud through the animator, with the approved lengths", () => {
    const { animator, calls } = recorder();
    let choose: (season: "winter") => void = () => undefined;
    let open: () => boolean = () => false;
    const Probe = () => {
      choose = useSeason("summer", animator).choose;
      open = useCloud(800, animator).open;
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    choose("winter");
    open();
    expect(calls).toEqual(["tween season 1000", "tween cloud 800"]);
  });
});
