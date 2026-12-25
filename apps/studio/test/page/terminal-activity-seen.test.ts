import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEEN_AFTER_MS, SeenTracker } from "../../src/page/terminal/seen.js";

// Story v3.1.1/003, slice 3 (FR-013 to FR-015, FR-021; AC-012, AC-013, AC-014): when a finished terminal was seen, on a clock the test sets.
// Every row of the plan's table, both ways.

const green = (id = 1, session = "one"): Map<string, number> => new Map([[session, id]]);

describe("a finished terminal is seen", () => {
  beforeEach(() => void vi.useFakeTimers({ now: 0 }));
  afterEach(() => void vi.useRealTimers());

  function tracker() {
    const said: Array<[string, number]> = [];
    const seen = new SeenTracker({ now: () => Date.now(), set: (task, ms) => setTimeout(task, ms), clear: (handle) => clearTimeout(handle as NodeJS.Timeout), seen: (session, id) => said.push([session, id]) });
    return { seen, said, pass: (ms: number) => void vi.advanceTimersByTime(ms) };
  }

  it("at once when it is pressed or the keyboard moves into it, and only once", () => {
    for (const visit of [(t: SeenTracker) => t.visit("one"), (t: SeenTracker) => t.focus("one", true)]) {
      const t = tracker();
      t.seen.finished(green(7));
      visit(t.seen);
      t.seen.visit("one");
      expect(t.said).toEqual([["one", 7]]);
    }
  });

  it("never by time alone without the focus", () => {
    const t = tracker();
    t.seen.finished(green());
    t.pass(10 * 60_000);
    expect(t.said).toEqual([]);
  });

  it("after 4 seconds when it has the focus as its work finishes, or is given it by the page", () => {
    for (const give of [(t: SeenTracker) => (t.focus("one"), t.finished(green())), (t: SeenTracker) => (t.finished(green()), t.focus("one"))]) {
      const t = tracker();
      give(t.seen);
      t.pass(SEEN_AFTER_MS - 1);
      expect(t.said).toEqual([]);
      t.pass(1);
      expect(t.said).toEqual([["one", 1]]);
    }
  });

  it("counting only while the window is in front, and a window that gives the focus back is no visit", () => {
    const t = tracker();
    t.seen.focus("one");
    t.seen.active(false);
    t.seen.finished(green());
    t.pass(10 * 60_000);
    expect(t.said).toEqual([]);
    t.seen.active(true);
    // the browser gives the focus back to the same terminal
    t.seen.focus("one");
    t.pass(3_000);
    t.seen.active(false);
    t.pass(60_000);
    t.seen.active(true);
    t.pass(999);
    expect(t.said).toEqual([]);
    t.pass(1);
    expect(t.said).toEqual([["one", 1]]);
  });

  it("pausing the count when the focus leaves it", () => {
    const t = tracker();
    t.seen.focus("one");
    t.seen.finished(green());
    t.pass(2_000);
    t.seen.focus(undefined);
    t.pass(60_000);
    expect(t.said).toEqual([]);
    t.seen.focus("one");
    t.pass(2_000);
    expect(t.said).toEqual([["one", 1]]);
  });

  it("when minimized only by unwrapping, whatever rests on the small cloud (AC-012)", () => {
    const t = tracker();
    t.seen.wrapped("one", true);
    t.seen.focus("one", true);
    t.seen.finished(green());
    t.seen.visit("one");
    t.pass(10 * 60_000);
    expect(t.said).toEqual([]);
    t.seen.wrapped("one", false);
    expect(t.said).toEqual([["one", 1]]);
  });

  it("by its own number: a newer green is a new one, and a gone one is forgotten", () => {
    const t = tracker();
    t.seen.finished(green(1));
    t.seen.visit("one");
    t.seen.finished(green(2));
    expect(t.said).toEqual([["one", 1]]);
    t.seen.visit("one");
    expect(t.said).toEqual([["one", 1], ["one", 2]]);
    t.seen.finished(new Map());
    t.seen.visit("one");
    expect(t.said).toHaveLength(2);
    t.seen.focus("one");
    t.seen.finished(green(3));
    t.seen.finished(new Map());
    t.pass(60_000);
    expect(t.said).toHaveLength(2);
  });
});
