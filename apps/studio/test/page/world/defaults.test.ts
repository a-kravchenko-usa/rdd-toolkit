import { describe, expect, it } from "vitest";
import { approved, defaultParams, defaultTransition, defaultTuning } from "../../../src/page/world/index.js";

// Story v2/007, VC-06 (FR-007, AC-005, AC-008): the approved values, by name. They were read from the code of the committed baseline (apps/sandbox at c461a41), not from the
// Sandbox README (which says 1.9 s and 300 px where the code has 200 ms and 50 px, plan PD-4). A change here is a visual decision, and visual decisions are the Product Owner's.

describe("the approved values (the committed baseline)", () => {
  it("lay the world out with the shared defaults and the two-cities spacing", () => {
    expect(defaultParams).toEqual({ edge: 150, radius: 1500, thickness: 46, spacing: 72, labelSize: 13, poleLength: 36, panelLength: 196, panelThickness: 34, fileMaxChars: 28 });
    expect(approved.layout).toEqual({ ...defaultParams, spacing: 108 });
  });

  it("turn the planet for 750 ms through 75 degrees with the approved depth cue, label fade, longitude lines and easing", () => {
    expect(defaultTransition).toEqual({ duration: 750, rotation: 75, perspective: 0.2, labelFade: 14, longitudeStep: 15, easing: "in-out-cubic" });
    expect(approved.turn).toEqual(defaultTransition);
  });

  it("travel between the cities in 200 ms after a push of 50 px, with the baseline's gesture gap and the version craft at 0.85", () => {
    expect(approved.travelMs).toBe(200);
    expect(approved.threshold).toBe(50);
    expect(defaultTuning.gap).toBe(140);
    expect(approved.rocketUnit).toBe(0.85);
  });

  it("read a touchpad where the cities meet as approved on 2026-12-11: a new swipe after 140 ms or inside the inertia at 1.6 times, 120 ms ignored after crossing, and then the swipe goes on scrolling", () => {
    expect(approved.feel).toEqual({ gap: 140, rise: 1.6, lockMs: 120, tail: "pass" });
    expect(approved.threshold).toBe(50);
  });

  it("settle, spring back, release and lock for the approved times", () => {
    expect([approved.carouselMs, approved.settleDelayMs, approved.springMs, approved.releaseMs, approved.lockMs]).toEqual([260, 140, 240, 220, 350]);
    expect([approved.keyBumpWindowMs, approved.keyBumpStretch]).toEqual([1500, 46]);
  });

  it("crossfade the seasons in one second", () => {
    expect(approved.seasonMs).toBe(1000);
  });

  it("place the terminal cloud and time its transformation as approved", () => {
    expect(approved.cloud).toEqual({ x: 45, y: 10, width: 132, durationMs: 800, fadeTop: 24, fadeBottom: 12 });
  });

  it("give the windows their default width and their limits", () => {
    expect(approved.windows.documentWidthPercent).toBe(42);
    expect(approved.windows.documentLimits).toEqual({ minW: 300, minH: 180, margin: 8, top: 44 });
    expect(approved.windows.cloudLimits).toEqual({ minW: 380, minH: 240, margin: 8, top: 8 });
  });
});
