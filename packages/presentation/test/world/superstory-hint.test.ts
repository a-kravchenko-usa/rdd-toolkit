import { describe, expect, it } from "vitest";
import type { Facts, PartStatus, Recorded, StageTerm, VersionStatus } from "../../src/world/facts.js";
import { DifferenceDelay, HINT_DELAY_MS } from "../../src/world/superstory-hint.js";
import { differenceKeys, outOfDateAt, withOutOfDate } from "../../src/world/superstory.js";

// Story v3.1/005 (Superstory in Studio), slice 3.2 (UT-4; FR-014, FR-015; AC-007): when a difference between a row and a part's own hub is said, on a fake clock.

const SUPER = "knowledge/ongoing/v2/stories/004-game";
const BEGUN: StageTerm[] = ["Completed", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started"];
const facts = (row: PartStatus, stages: Recorded<StageTerm>[] = BEGUN, status: Recorded<VersionStatus> = "In Development"): Facts => ({
  kind: "read", development: false,
  versions: { "knowledge/ongoing/v2": { status, released: null, issues: { open: 0 }, blockers: { open: 0 } } },
  stories: { [`${SUPER}/002-a`]: { stages, slices: { no: "missing" } } },
  superstories: { [SUPER]: { closed: null, parts: [{ part: { number: "002", name: "a" }, status: row }] } },
});

function rig() {
  let now = 1_000;
  let next = 0;
  const timers = new Map<number, { at: number; run: () => void }>();
  const told: ReadonlySet<string>[] = [];
  const delay = new DifferenceDelay({ now: () => now, timeout: (run, ms) => (timers.set(++next, { at: now + ms, run }), next), clearTimeout: (id) => void timers.delete(id) }, (shown) => told.push(shown));
  return {
    delay,
    told,
    pending: () => timers.size,
    advance(ms: number): void {
      const until = now + ms;
      for (;;) {
        const due = [...timers].filter(([, timer]) => timer.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
        if (due === undefined) break;
        timers.delete(due[0]);
        now = Math.max(now, due[1].at);
        due[1].run();
      }
      now = until;
    },
  };
}

describe("the delay before a table is said to be out of date (plan 3.4)", () => {
  it("is two minutes: not shown before, shown after, with nothing left scheduled", () => {
    const r = rig();
    expect(HINT_DELAY_MS).toBe(120_000);
    const now = facts("Not Started");
    r.delay.adopt(differenceKeys(now));
    r.advance(119_999);
    expect(withOutOfDate(now, r.delay.shown)).toBe(now);
    r.advance(1);
    expect(r.told).toHaveLength(1);
    expect(outOfDateAt(withOutOfDate(now, r.delay.shown), SUPER)).toEqual([{ number: "002", path: `${SUPER}/002-a`, row: "Not Started", own: "In Progress" }]);
    expect(r.pending()).toBe(0);
  });

  it("is not shown for a difference that ends within the time an agent needs for its two writes", () => {
    const r = rig();
    r.delay.adopt(differenceKeys(facts("Not Started")));
    r.advance(90_000);
    r.delay.adopt(differenceKeys(facts("In Progress")));
    r.advance(600_000);
    expect(r.told).toEqual([]);
    expect(r.pending()).toBe(0);
  });

  it("starts again when either status changes, and goes on through readings that change nothing", () => {
    const r = rig();
    r.delay.adopt(differenceKeys(facts("Not Started")));
    r.advance(100_000);
    r.delay.adopt(differenceKeys(facts("Not Started")));
    r.advance(10_000);
    r.delay.adopt(differenceKeys(facts("Not Started", Array<StageTerm>(6).fill("Completed"))));
    r.advance(119_999);
    expect(r.told).toEqual([]);
    r.advance(1);
    expect(r.told).toHaveLength(1);
    // away and back again: a new difference
    r.delay.adopt(differenceKeys(facts("In Progress")));
    expect(r.delay.shown.size).toBe(0);
    r.delay.adopt(differenceKeys(facts("Not Started")));
    r.advance(119_000);
    expect(r.delay.shown.size).toBe(0);
  });

  it("goes the moment the two agree, before the delay is even told", () => {
    const r = rig();
    r.delay.adopt(differenceKeys(facts("Not Started")));
    r.advance(HINT_DELAY_MS);
    expect(withOutOfDate(facts("In Progress"), r.delay.shown)).not.toHaveProperty("outOfDate");
  });

  it("never stands outside a version recorded In Development, nor for records that are not there (FR-015)", () => {
    for (const status of ["Released", { no: "invalid" }] as Recorded<VersionStatus>[]) expect(differenceKeys(facts("Not Started", BEGUN, status))).toEqual([]);
    for (const kind of ["pending", "failed", "unsupported"] as const) expect(differenceKeys({ kind })).toEqual([]);
    const r = rig();
    r.delay.adopt(differenceKeys({ kind: "read", development: false, versions: {}, stories: {} }));
    expect(r.pending()).toBe(0);
  });

  it("leaves nothing scheduled when it is given up, and goes on when it is told again", () => {
    const r = rig();
    r.delay.adopt(["a"]);
    r.delay.dispose();
    expect(r.pending()).toBe(0);
    r.delay.adopt(["a"]);
    r.advance(HINT_DELAY_MS);
    expect(r.told).toHaveLength(1);
  });
});
