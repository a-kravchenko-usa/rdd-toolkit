import { environmentAt } from "@rdd-toolkit/presentation/appearance";
import { describe, expect, it } from "vitest";
import { between, hourFor, lengthOf, lightAt, wayBetween } from "../../src/page/theme/light.js";
import { CHOICES } from "../../src/shared/theme.js";

// Story v3.1/007, slice 2 (T-1; FR-002 to FR-004; AC-001 to AC-003): where the sun and the moon stand under each choice.

const at = (month: number, day: number, hour: number, minute = 0): Date => new Date(2026, month - 1, day, hour, minute);
/** A date in each season, and days inside each crossfade between two. */
const DAYS: ReadonlyArray<readonly [number, number]> = [[1, 15], [4, 15], [7, 15], [10, 15], [3, 1], [5, 31], [9, 2], [12, 1]];
const UP = Math.PI / 2;
const DOWN = (3 * Math.PI) / 2;

describe("the light of the three choices", () => {
  it("is in Auto the clock's own, unchanged, at many instants of a year", () => {
    for (let day = 0; day < 365; day += 3) {
      for (const hour of [0, 5, 6, 7, 12, 17, 18, 19, 23]) {
        const now = at(1, 1 + day, hour, 37);
        expect(lightAt("auto", now)).toEqual(environmentAt(now));
      }
    }
  });

  it("puts in Light the sun, and in Dark the moon, at its highest point at 09:00, 13:00, 18:00 and 02:00, on every date, and keeps it there as time passes", () => {
    for (const [month, day] of DAYS) {
      for (const hour of [9, 13, 18, 2]) {
        for (const minute of [0, 10]) {
          const light = lightAt("light", at(month, day, hour, minute));
          const dark = lightAt("dark", at(month, day, hour, minute));
          expect(light.sun.angle).toBeCloseTo(UP, 6);
          expect(light.ui).toBe("day");
          expect(dark.sun.angle).toBeCloseTo(DOWN, 6); // the moon stands opposite the sun
          expect(dark.ui).toBe("night");
        }
      }
    }
  });

  it("shows the same season in all three, also on a day between two", () => {
    for (const [month, day] of DAYS) {
      const now = at(month, day, 14);
      const seasons = CHOICES.map((choice) => {
        const { seasonFrom, seasonTo, seasonProgress } = lightAt(choice, now);
        return { seasonFrom, seasonTo, seasonProgress };
      });
      expect(seasons[0]).toEqual(seasons[2]);
      expect(seasons[1]).toEqual(seasons[2]);
    }
  });

  it("goes the shorter way round the day, forward when both are equal, and takes about a second at most", () => {
    expect(wayBetween(12, 0)).toBe(12);
    expect(wayBetween(0, 12)).toBe(12);
    expect(wayBetween(14, 12)).toBe(-2);
    expect(wayBetween(23, 1)).toBe(2);
    expect(lengthOf(12, 0)).toBe(1000);
    expect(lengthOf(14, 12)).toBeGreaterThanOrEqual(400);
    expect(lengthOf(14, 12)).toBeLessThanOrEqual(420);
    expect(lengthOf(12, 12)).toBe(0);
    expect(between(12, 0, 0)).toBe(12);
    expect(between(12, 0, 0.5)).toBeCloseTo(18, 6);
    expect(between(12, 0, 1)).toBe(0);
    expect(hourFor("light", at(7, 1, 3))).toBe(12);
    expect(hourFor("dark", at(7, 1, 3))).toBe(0);
    expect(hourFor("auto", at(7, 1, 3, 30))).toBe(3.5);
  });
});
