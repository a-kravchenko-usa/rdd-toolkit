import { describe, expect, it } from "vitest";
import { SESSIONS_REMEMBERED, SETTLE_MS } from "../src/server/reporting/tracker.js";
import { empty, ended, first, report, session, track } from "./reporting-helpers.js";

// Story v3/006, Slice 2, VC-04 (FR-008 to FR-013; plan §1.4): every row of the situations table, and each rule R1 to R9, on the real tracker.

/** Session A, started, showing `percent` of its turn t0. */
function showing(percent: number): ReturnType<typeof track> {
  const bench = track();
  bench.give(session("A"), first("A", 10), report("A", "t0", 20, percent), ended("A", "t0"));
  bench.clock.advance(SETTLE_MS);
  expect(bench.told).toEqual([percent]);
  bench.told.length = 0;
  return bench;
}

describe("when a value is shown (FR-008, FR-009, AC-008)", () => {
  it("shows nothing before the first end, then the last report, which follows the end", () => {
    const { clock, tracker, told, give } = track();
    give(session("A"), first("A", 10), report("A", "t1", 20, 20), report("A", "t1", 30, 30));
    clock.advance(60_000);
    expect(told).toEqual([]);
    expect(clock.pending).toBe(0);
    give(ended("A", "t1"));
    expect(clock.pending).toBe(1);
    clock.advance(300);
    give(report("A", "t1", 40, 35));
    expect(told).toEqual([]);
    clock.advance(SETTLE_MS - 300);
    expect(told).toEqual([35]);
    expect(tracker.value).toEqual({ percent: 35 });
    clock.advance(60_000);
    expect(told).toEqual([35]);
    expect(clock.pending).toBe(0);
  });

  it("shows the last report that came before the end, whatever order the reports came in", () => {
    const { clock, told, give } = track();
    give(session("A"), first("A", 10), report("A", "t1", 40, 35), report("A", "t1", 30, 30), ended("A", "t1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([35]);
  });

  it("is within the 2 seconds of AC-008", () => expect(SETTLE_MS).toBeLessThan(2_000));

  it("keeps the next turn's reports from replacing the turn that ended, when it starts at once", () => {
    const { clock, told, give } = showing(10);
    give(report("A", "t1", 30, 30), ended("A", "t1"), report("A", "t2", 40, 50));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([30]);
  });

  it("settles the first of two quick ends at once, and the second on its own time", () => {
    const { clock, told, give } = showing(10);
    give(report("A", "t1", 30, 6), ended("A", "t1"));
    clock.advance(400);
    give(report("A", "t2", 40, 7), ended("A", "t2"));
    expect(told).toEqual([6]);
    clock.advance(SETTLE_MS);
    expect(told).toEqual([6, 7]);
  });

  it("shows an interrupted or failed turn that reported, and keeps the value for one that did not (AC-009)", () => {
    const { clock, told, give } = showing(95);
    give(ended("A", "t1"));
    clock.advance(10_000);
    expect(told).toEqual([]);
    give(report("A", "t2", 40, 96), ended("A", "t2"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([96]);
  });

  it("shows one update for each end of a turn that the agent continued by itself", () => {
    const { clock, told, give } = showing(10);
    give(report("A", "t1", 30, 30), ended("A", "t1"));
    clock.advance(SETTLE_MS);
    give(report("A", "t1", 50, 33), ended("A", "t1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([30, 33]);
  });
});

describe("a compaction (FR-010, AC-010)", () => {
  it("inside a turn: the empty report is passed over and the later one shown", () => {
    const { clock, told, give } = showing(95);
    give(empty("A", "t1", 30), report("A", "t1", 40, 2));
    clock.advance(60_000);
    expect(told).toEqual([]);
    give(ended("A", "t1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([2]);
  });

  it("by hand: an empty report and the same session again leave the value until the next turn ends", () => {
    const { clock, tracker, told, give } = showing(95);
    give(session("A"), empty("A", "c1", 30));
    clock.advance(60_000);
    expect(tracker.value).toEqual({ percent: 95 });
    give(report("A", "t1", 40, 2), ended("A", "t1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([2]);
  });

  it("an end with only an empty report keeps the value", () => {
    const { clock, told, give } = showing(95);
    give(empty("A", "t1", 30), ended("A", "t1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([]);
  });
});

describe("a very late report (R8)", () => {
  it("is shown on arrival for the last turn that settled without one, once", () => {
    const { clock, told, give } = showing(10);
    give(ended("A", "t1"));
    clock.advance(5_000);
    give(report("A", "t1", 30, 30), report("A", "t1", 40, 31));
    expect(told).toEqual([30]);
  });

  it("is not shown once a later turn has ended", () => {
    const { clock, told, give } = showing(10);
    give(ended("A", "t1"));
    clock.advance(5_000);
    give(ended("A", "t2"), report("A", "t1", 30, 30));
    clock.advance(5_000);
    expect(told).toEqual([]);
    give(report("A", "t2", 40, 40));
    expect(told).toEqual([40]);
  });
});

describe("a change of session (FR-012, FR-013, AC-013)", () => {
  it("hides the value at once, and shows the new session's own after its first turn", () => {
    const { clock, tracker, told, give } = showing(40);
    give(session("B"));
    expect(told).toEqual([null]);
    expect(tracker.value).toBeUndefined();
    give(first("B", 5), report("B", "u1", 9, 3), ended("B", "u1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([null, 3]);
  });

  it("drops what was waiting: a turn that ended just before shows nothing after", () => {
    const { clock, told, give } = showing(40);
    give(report("A", "t1", 30, 45), ended("A", "t1"), session("B"));
    expect(clock.pending).toBe(0);
    clock.advance(5_000);
    expect(told).toEqual([null]);
  });

  it("drops a delayed report and end of the session left, which cannot switch back", () => {
    const { clock, tracker, told, give } = showing(40);
    give(session("B"), first("B", 5), ended("A", "t1"), report("A", "t1", 30, 45));
    clock.advance(5_000);
    expect(told).toEqual([null]);
    give(report("B", "u1", 9, 3), ended("B", "u1"));
    clock.advance(SETTLE_MS);
    expect(tracker.value).toEqual({ percent: 3 });
  });

  it("after a return, drops everything older than the return and shows the next turn", () => {
    const { clock, told, give } = showing(40);
    give(session("B"), first("B", 5), session("A"), ended("A", "t1"), report("A", "t1", 30, 48), first("A", 900, 44), report("A", "t2", 35, 49), ended("A", "t2"));
    clock.advance(5_000);
    expect(told).toEqual([null]);
    give(report("A", "t3", 950, 41), ended("A", "t3"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([null, 41]);
  });

  it("drops a report of the session left that arrived while away, when it arrives again after the return (R4)", () => {
    const { clock, told, give } = showing(40);
    give(session("B"), first("B", 5), report("A", "t1", 300, 48), session("A"), first("A", 300), report("A", "t1", 300, 48), ended("A", "t1"));
    clock.advance(5_000);
    expect(told).toEqual([null]);
  });

  it("is made only by a session event: a report or an end of a session never seen hides the bar and shows nothing (R2)", () => {
    for (const foreign of [report("X", "x1", 1, 77), ended("X", "x1"), first("X", 1, 77), empty("X", "x1", 1)]) {
      const { clock, told, give } = showing(40);
      give(report("A", "t1", 30, 45), ended("A", "t1"), foreign);
      clock.advance(5_000);
      expect(told).toEqual([null]);
    }
  });

  it("keeps the bound of a value that a foreign session hid: no older turn follows it (R4)", () => {
    const { clock, told, give } = showing(40);
    give(first("X", 1), report("A", "t", 15, 12), ended("A", "t"));
    clock.advance(5_000);
    expect(told).toEqual([null]);
    give(report("A", "t2", 30, 50), ended("A", "t2"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([null, 50]);
  });

  it("takes two session events in the order they were accepted, whatever order they are ready in", () => {
    const { clock, tracker, told, give } = track();
    tracker.apply(session("B"), 5);
    tracker.apply(session("A"), 4);
    give(first("B", 5), report("B", "u1", 9, 3), ended("B", "u1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([3]);
  });
});

describe("the starting point (R3)", () => {
  it("is taken from a first report that comes just before the session event, as it can at launch", () => {
    const { clock, told, give } = track();
    give(first("A", 10), session("A"), report("A", "t1", 20, 20), ended("A", "t1"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([20]);
  });

  it("never shows the first report itself, whose figures have another base", () => {
    const { clock, told, give } = track();
    give(session("A"), first("A", 10, 2), ended("A", "t1"));
    clock.advance(60_000);
    expect(told).toEqual([]);
  });

  it("is needed: nothing is shown before it, and what was held back is shown once it comes", () => {
    const { clock, told, give } = track();
    give(session("A"), report("A", "t1", 20, 20), ended("A", "t1"));
    clock.advance(60_000);
    expect(told).toEqual([]);
    give(first("A", 10));
    expect(told).toEqual([20]);
  });

  it("removes an older value that is shown", () => {
    const { told, give } = showing(40);
    give(first("A", 900));
    expect(told).toEqual([null]);
  });
});

describe("the end of the terminal (R9), and the bounds", () => {
  it("tells nothing and waits for nothing after it", () => {
    const { clock, tracker, told, give } = showing(40);
    give(report("A", "t1", 30, 45), ended("A", "t1"));
    tracker.dispose();
    expect(clock.pending).toBe(0);
    give(session("B"), first("B", 1), report("B", "u", 2, 9), ended("B", "u"));
    clock.advance(5_000);
    expect(told).toEqual([]);
    expect(tracker.value).toBeUndefined();
  });

  it("has at most one timer, only while a turn has just ended, however many turns end", () => {
    const { clock, give } = showing(40);
    for (let i = 0; i < 100; i += 1) {
      give(report("A", `x${String(i)}`, 100 + i, 1), ended("A", `x${String(i)}`));
      expect(clock.pending).toBe(1);
    }
    clock.advance(SETTLE_MS);
    expect(clock.pending).toBe(0);
  });

  it("works on after more sessions than it remembers", () => {
    const { clock, told, give } = track();
    for (let i = 0; i < SESSIONS_REMEMBERED * 3; i += 1) give(session(`s${String(i)}`), first(`s${String(i)}`, 1));
    give(report("s47", "t", 2, 12), ended("s47", "t"));
    clock.advance(SETTLE_MS);
    expect(told).toEqual([12]);
  });
});
