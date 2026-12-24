import { createAnimator, type Scheduler } from "@rdd-toolkit/presentation/foundation";
import { describe, expect, it } from "vitest";
import { ThemeController } from "../../src/page/theme/controller.js";
import { createLight } from "../../src/page/theme/useLight.js";

// Story v3.1/007, slice 2 (T-2; FR-013 to FR-015; AC-009, AC-010): the way from one light to another, with a scheduler the test drives.

function clock(reduced = false) {
  let time = 0;
  let next = 0;
  let started = 0;
  const frames = new Map<number, (now: number) => void>();
  const scheduler: Scheduler = {
    now: () => time,
    frame: (callback) => (started++, frames.set(++next, callback), next),
    cancelFrame: (id) => void frames.delete(id),
    timeout: () => 0,
    clearTimeout: () => undefined,
    reducedMotion: () => reduced,
  };
  const animator = createAnimator(scheduler);
  const step = (ms: number): void => {
    time += ms;
    const due = [...frames.values()];
    frames.clear();
    for (const frame of due) frame(time);
  };
  return { animator, step, pending: () => frames.size, started: () => started };
}

const DAY = new Date(2026, 5, 21, 13, 0);

function watch(choice: "light" | "dark" | "auto", options: { reduced?: boolean; hidden?: boolean; now?: Date } = {}) {
  const c = clock(options.reduced);
  const light = createLight(choice, options.now ?? DAY, () => c.animator, () => options.hidden === true);
  const hours: Array<number | null> = [];
  const themes: string[] = [light.theme()];
  light.subscribe(() => {
    hours.push(light.hour());
    if (themes.at(-1) !== light.theme()) themes.push(light.theme());
  });
  return { ...c, light, hours, themes };
}

describe("the change of light", () => {
  it("travels from midday to midnight forward, in about a second, changes the theme once on the way, and then nothing is scheduled", () => {
    const w = watch("light");
    w.light.set("dark", DAY);
    let elapsed = 0;
    while (w.pending() > 0 && elapsed < 5000) {
      w.step(16);
      elapsed += 16;
    }
    expect(elapsed).toBeGreaterThanOrEqual(950);
    expect(elapsed).toBeLessThanOrEqual(1100);
    const way = w.hours.filter((hour): hour is number => hour !== null && hour !== 0);
    expect(way.length).toBeGreaterThan(30);
    expect(way).toEqual([...way].sort((a, b) => a - b)); // forward only
    expect(way[0]).toBe(12);
    expect(w.light.hour()).toBe(0);
    expect(w.themes).toEqual(["light", "dark"]);
  });

  it("takes a new choice over from where the light is, and ends in the second choice", () => {
    const w = watch("light");
    w.light.set("dark", DAY);
    for (let i = 0; i < 30; i++) w.step(16);
    const reached = w.light.hour() as number;
    expect(reached).toBeGreaterThan(12);
    w.light.set("light", DAY);
    expect(w.light.hour()).toBe(reached);
    while (w.pending() > 0) w.step(16);
    expect(w.light.hour()).toBe(12);
    expect(w.light.theme()).toBe("light");
  });

  it.each([["reduced motion", { reduced: true }], ["a hidden page", { hidden: true }]] as const)("is made in one step under %s", (_, options) => {
    const w = watch("light", options);
    w.light.set("dark", DAY);
    expect(w.light.hour()).toBe(0);
    expect(w.light.theme()).toBe("dark");
    expect(w.pending()).toBe(0);
    expect(new Set(w.hours)).toEqual(new Set([0]));
  });

  it("moves in Auto with the clock as it always has, without this movement, and schedules nothing at rest", () => {
    const w = watch("auto");
    w.light.set("auto", new Date(DAY.getTime() + 60_000));
    w.light.set("auto", new Date(2026, 5, 21, 23, 0));
    expect(w.light.hour()).toBeNull();
    expect(w.light.theme()).toBe("dark");
    expect(w.started()).toBe(0);
  });

  it("returns to the clock at the end of the way to Auto", () => {
    const w = watch("dark");
    w.light.set("auto", DAY);
    while (w.pending() > 0) w.step(16);
    expect(w.light.hour()).toBeNull();
    expect(w.light.theme()).toBe("light");
  });
});

describe("the page's choice", () => {
  it("is shown at once, carries the sentence while nothing can remember it, and ignores the choice it already has", () => {
    let changes = 0;
    const controller = new ThemeController("auto", () => changes++);
    expect(controller.model).toEqual({ choice: "auto", unremembered: 0 });
    controller.choose("auto");
    expect(changes).toBe(0);
    controller.choose("dark");
    expect(controller.model).toEqual({ choice: "dark", unremembered: 1 });
    controller.choose("light");
    expect(controller.model).toEqual({ choice: "light", unremembered: 2 });
    expect(changes).toBe(2);
  });
});
