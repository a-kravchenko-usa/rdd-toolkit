import { describe, expect, it } from "vitest";
import { AT_REST, FlightController, type Flight } from "../../../src/page/commands/flight.js";
import { PAPER_TIMING, SEND, composerMiddle, paperDuration, vanishingPoint } from "../../../src/page/commands/paperTiming.js";
import { createAnimator, type Scheduler } from "../../../src/page/world/index.js";

// Story v2/010, slice 3 (VC-16; FR-030; T-1): the composer's movements on a fake clock: their lengths, their independence and reduced motion.

function clock(reduced = false) {
  let now = 0;
  let next = 0;
  const frames = new Map<number, (time: number) => void>();
  const scheduler: Scheduler = {
    now: () => now,
    frame: (callback) => {
      frames.set(++next, callback);
      return next;
    },
    cancelFrame: (id) => void frames.delete(id),
    timeout: () => 0,
    clearTimeout: () => undefined,
    reducedMotion: () => reduced,
  };
  const seen: Flight[] = [];
  const controller = new FlightController(createAnimator(scheduler), (flight) => seen.push(flight));
  return {
    controller,
    seen,
    pending: () => frames.size,
    advance(ms: number): void {
      now += ms;
      for (const [id, callback] of [...frames]) {
        frames.delete(id);
        callback(now);
      }
    },
  };
}

describe("the approved lengths (T-1)", () => {
  it("are the case's values: 586 ms to open, 380 to cancel, 1,260 to send and 550 for the cloud", () => {
    expect(PAPER_TIMING).toEqual({ flyIn: 540, unfold: 370, formIn: 60, crumple: 200, ballPause: 0, throwAway: 180, formOut: 60, fold1: 120, fold2: 130, fold3: 120, fold4: 130, foldGap: 50, planePause: 50, flight: 500, cloud: 550 });
    expect([paperDuration("opening"), paperDuration("closing"), paperDuration("sending")]).toEqual([586, 380, 1260]);
    expect(SEND).toEqual({ first: 60, second: 230, third: 410, fourth: 580, leave: 760, total: 1260 });
    expect(PAPER_TIMING).not.toHaveProperty("sendPause");
  });

  it("places the sheet and the vanishing point as the case does", () => {
    expect(composerMiddle(1440)).toBe(792);
    expect(vanishingPoint({ width: 1440, height: 900 }, 792)).toEqual({ x: 1108.8, y: 117 });
    expect(composerMiddle(600)).toBe(330);
    expect(composerMiddle(390)).toBe(195);
  });
});

describe("a movement", () => {
  it("lasts its length, then calls what follows it once", () => {
    for (const [movement, length] of [["opening", 586], ["closing", 380], ["sending", 1260]] as const) {
      const c = clock();
      let done = 0;
      c.controller.play(movement, () => (done += 1));
      c.advance(length - 1);
      expect(done, movement).toBe(0);
      expect(c.controller.state.phase).toBe(movement);
      expect(c.controller.state.p).toBeLessThan(1);
      c.advance(1);
      expect(done, movement).toBe(1);
      expect(c.pending()).toBe(0);
      expect(c.controller.state).toEqual(movement === "opening" ? AT_REST : { phase: movement, p: 1 });
    }
  });

  it("ends in one step under reduced motion, with nothing left scheduled", () => {
    const c = clock(true);
    let done = 0;
    for (const movement of ["opening", "closing", "sending"] as const) c.controller.play(movement, () => (done += 1));
    expect(done).toBe(3);
    expect(c.pending()).toBe(0);
  });

  it("ends at its end state when asked to (a hidden page, a resize), once", () => {
    const c = clock();
    let done = 0;
    c.controller.play("sending", () => (done += 1));
    c.advance(100);
    c.controller.finish();
    c.controller.finish();
    c.advance(5000);
    expect(done).toBe(1);
    expect(c.controller.state).toEqual({ phase: "sending", p: 1 });
  });

  it("is replaced by another or dropped without its follow-up", () => {
    const c = clock();
    const ran: string[] = [];
    c.controller.play("opening", () => ran.push("opening"));
    c.advance(100);
    c.controller.play("closing", () => ran.push("closing"));
    c.advance(380);
    expect(ran).toEqual(["closing"]);
    c.controller.play("sending", () => ran.push("sending"));
    c.controller.reset();
    c.advance(5000);
    expect(ran).toEqual(["closing"]);
    expect(c.controller.state).toEqual(AT_REST);
  });
});
