import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ForegroundPort, ForegroundRow } from "../src/server/terminal/activity/foreground.js";
import { ActivityState } from "../src/server/terminal/activity/state.js";
import type { Activity, Observation } from "../src/server/terminal/activity/state.js";
import type { ReportEvent, ReportedState } from "../src/server/terminal/activity/reports.js";
import { ActivityWatcher } from "../src/server/terminal/activity/watcher.js";
import type { WatchedSession } from "../src/server/terminal/activity/watcher.js";
import { resolveLimits } from "../src/server/terminal/limits.js";

// Story v3.1.1/003, slice 1 (plan 3.1, 3.2, 3.4; FR-004 to FR-007, FR-011, FR-020; NFR-2; BR-1): the rules of an ordinary command, on a clock
// the test sets, and when the system is asked at all. Every rule is tried both ways.

const times = { workingAfterMs: 3_000, pulseForMs: 120_000 };
const prompt: Observation = { front: "shell", taken: true, group: 100, stopped: [] };
const between: Observation = { front: "shell", taken: false, group: 100, stopped: [] };
const command = (group = 200): Observation => ({ front: "command", taken: false, group, stopped: [] });
const editor: Observation = { front: "command", taken: true, group: 300, stopped: [] };

/** A state fed one answer a second, each at its own time. */
function fed() {
  const state = new ActivityState(times);
  let now = 0;
  return {
    state,
    /** Feeds the answer once a second for `seconds` and returns what is shown after the last. */
    over(seconds: number, answer: Observation | undefined): Activity | undefined {
      for (let i = 0; i < seconds; i += 1) {
        now += 1_000;
        state.observe(answer, now);
      }
      return state.activity(now);
    },
  };
}

describe("an ordinary command", () => {
  it("is working from 3 seconds after it was first seen, and finished when the shell is at its prompt again", () => {
    const t = fed();
    expect(t.over(1, prompt)).toBeUndefined();
    expect(t.over(3, command())).toBeUndefined();
    expect(t.over(1, command())).toEqual({ state: "working", pulse: true });
    expect(t.over(10, command())).toEqual({ state: "working", pulse: true });
    expect(t.over(1, prompt)).toEqual({ state: "finished", failed: false, id: 1 });
    expect(t.state.free).toBe(true);
  });

  it("shows nothing when it ends before 3 seconds", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(3, command());
    expect(t.over(1, prompt)).toBeUndefined();
  });

  it("goes on across the gap between two commands of one line, with no finished in between", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(5, command(200));
    expect(t.over(1, between)).toEqual({ state: "working", pulse: true });
    expect(t.over(5, command(201))).toEqual({ state: "working", pulse: true });
    expect(t.over(1, prompt)).toMatchObject({ state: "finished" });
  });

  it("counts two short commands of one line as one that runs long enough", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(2, command(200));
    t.over(1, between);
    expect(t.over(1, command(201))).toMatchObject({ state: "working" });
  });

  it("colors nothing before the shell was free for the first time", () => {
    const t = fed();
    expect(t.over(20, command())).toBeUndefined();
    expect(t.over(1, prompt)).toBeUndefined();
    expect(t.over(4, command())).toMatchObject({ state: "working" });
  });

  it("shows nothing while a program has the keyboard, starts the time again after it, and does not finish for it", () => {
    const t = fed();
    t.over(1, prompt);
    expect(t.over(20, editor)).toBeUndefined();
    expect(t.over(1, prompt)).toBeUndefined();
    t.over(10, command());
    expect(t.over(1, editor)).toMatchObject({ state: "working" });
    expect(t.over(1, editor)).toBeUndefined();
    expect(t.over(3, command())).toBeUndefined();
    expect(t.over(1, command())).toMatchObject({ state: "working" });
  });

  it("is finished when it ends between the two questions, whose answer then says that a command has the keyboard", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(5, command(200));
    expect(t.over(1, { ...command(200), taken: true })).toMatchObject({ state: "working" });
    expect(t.over(1, prompt)).toMatchObject({ state: "finished", id: 1 });
    // two such answers count only when they are next to each other and of the same command
    t.over(5, command(201));
    t.over(1, { ...command(201), taken: true });
    t.over(1, command(201));
    t.over(1, { ...command(201), taken: true });
    expect(t.over(1, editor)).toMatchObject({ state: "working" });
    expect(t.over(1, prompt)).toMatchObject({ state: "finished", id: 2 });
  });

  it("is not finished when it was suspended, and is finished when another command's process is the stopped one", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(5, command(200));
    expect(t.over(1, { ...prompt, stopped: [200] })).toBeUndefined();
    t.over(5, command(201));
    expect(t.over(1, { ...prompt, stopped: [200] })).toMatchObject({ state: "finished" });
  });

  it("keeps an earlier finished until a new command is shown as working, and numbers each finished", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(5, command());
    t.over(1, prompt);
    expect(t.over(3, command())).toMatchObject({ state: "finished", id: 1 });
    expect(t.over(1, command())).toMatchObject({ state: "working" });
    expect(t.over(1, prompt)).toMatchObject({ state: "finished", id: 2 });
  });

  it("pulses for 2 minutes, then is still, and pulses again for new work", () => {
    const t = fed();
    t.over(1, prompt);
    expect(t.over(123, command())).toEqual({ state: "working", pulse: true });
    expect(t.over(1, command())).toEqual({ state: "working", pulse: false });
    t.over(1, prompt);
    expect(t.over(4, command())).toEqual({ state: "working", pulse: true });
  });
});

describe("a shell without a line editor", () => {
  it("is free after two answers in a row in that way, and one with a line editor never is by them", () => {
    const plain = fed();
    plain.over(1, between);
    expect(plain.state.free).toBe(false);
    plain.over(1, between);
    expect(plain.state.free).toBe(true);
    plain.over(4, command());
    plain.over(1, between);
    expect(plain.state.free).toBe(false);
    expect(plain.over(1, between)).toMatchObject({ state: "finished" });

    const edited = fed();
    edited.over(1, prompt);
    edited.over(5, between);
    expect(edited.state.free).toBe(false);
  });
});

describe("no answer of the system", () => {
  it("changes nothing once, and after twice in a row shows nothing", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(5, command());
    expect(t.over(1, undefined)).toMatchObject({ state: "working" });
    expect(t.over(1, command())).toMatchObject({ state: "working" });
    t.over(1, undefined);
    expect(t.over(1, undefined)).toBeUndefined();
    expect(t.over(1, prompt)).toBeUndefined();
  });
});

describe("a program that reports", () => {
  const said = (state: ReportedState, id = ""): ReportEvent => ({ kind: "report", state, id });

  /** A state at a prompt, then fed reports and answers, one second apart. */
  function reporting() {
    const t = fed();
    let now = 1_000;
    t.state.observe(prompt, now);
    const shown = (): Activity | undefined => t.state.activity(now);
    return {
      state: t.state,
      says(event: ReportEvent): Activity | undefined {
        now += 1_000;
        t.state.report(event, now);
        return shown();
      },
      /** The answer to a question asked `askedBefore` ms before it arrives. */
      sees(answer: Observation | undefined, seconds = 1, askedBefore = 0): Activity | undefined {
        for (let i = 0; i < seconds; i += 1) {
          now += 1_000;
          t.state.observe(answer, now, now - askedBefore);
        }
        return shown();
      },
    };
  }

  it("is followed at once, through working, waiting, finished and failed, and idle shows nothing", () => {
    const t = reporting();
    expect(t.says(said("working"))).toEqual({ state: "working", pulse: true });
    expect(t.says(said("blocked"))).toEqual({ state: "waiting" });
    expect(t.says(said("done"))).toEqual({ state: "finished", failed: false, id: 1 });
    expect(t.says(said("error"))).toEqual({ state: "finished", failed: true, id: 2 });
    expect(t.says(said("idle"))).toBeUndefined();
  });

  it("is believed instead of the command in front, and instead of what takes the keyboard", () => {
    const t = reporting();
    t.sees(command(), 5);
    expect(t.says(said("blocked"))).toEqual({ state: "waiting" });
    expect(t.sees(command(), 5)).toEqual({ state: "waiting" });
    expect(t.sees(editor, 5)).toEqual({ state: "waiting" });
    expect(t.says(said("idle"))).toBeUndefined();
    expect(t.sees(command(), 10)).toBeUndefined();
    expect(t.sees(prompt)).toBeUndefined();
  });

  it("keeps waiting while one part waits and another works", () => {
    const t = reporting();
    t.says(said("working", "b"));
    expect(t.says(said("blocked", "a"))).toEqual({ state: "waiting" });
    expect(t.says(said("working", "a"))).toEqual({ state: "working", pulse: true });
  });

  it("leaves no working or waiting behind when its shell is free again, and leaves its result", () => {
    for (const state of ["working", "blocked"] as const) {
      const t = reporting();
      t.says(said(state));
      expect(t.sees(prompt), state).toBeUndefined();
      t.says(said("done"));
      expect(t.sees(prompt), state).toMatchObject({ state: "finished" });
    }
  });

  it("is not taken back by a question that was asked before its report", () => {
    const t = reporting();
    t.says(said("working"));
    expect(t.sees(prompt, 1, 1_500)).toMatchObject({ state: "working" });
    expect(t.state.free).toBe(false);
    expect(t.sees(prompt)).toBeUndefined();
    expect(t.state.free).toBe(true);
  });

  it("hands back to the ordinary rules once the shell is free", () => {
    const t = reporting();
    t.says(said("done"));
    t.sees(prompt);
    expect(t.sees(command(), 3)).toMatchObject({ state: "finished", id: 1 });
    expect(t.sees(command())).toMatchObject({ state: "working" });
    expect(t.sees(prompt)).toEqual({ state: "finished", failed: false, id: 2 });
  });

  it("pulses for 2 minutes and again when work begins again", () => {
    const t = reporting();
    t.says(said("working"));
    expect(t.sees(command(), 119)).toEqual({ state: "working", pulse: true });
    expect(t.sees(command())).toEqual({ state: "working", pulse: false });
    expect(t.says(said("working"))).toEqual({ state: "working", pulse: false });
    t.says(said("blocked"));
    expect(t.says(said("working"))).toEqual({ state: "working", pulse: true });
  });

  it("is removed by a full reset, which changes nothing where nothing was reported", () => {
    const t = reporting();
    t.says(said("blocked"));
    expect(t.says({ kind: "reset" })).toBeUndefined();
    const ordinary = reporting();
    ordinary.sees(command(), 5);
    expect(ordinary.says({ kind: "reset" })).toMatchObject({ state: "working" });
    expect(ordinary.sees(prompt)).toMatchObject({ state: "finished" });
  });

  it("shows nothing while the system gives no answer, and drops what was live", () => {
    const t = reporting();
    t.says(said("working"));
    t.sees(undefined, 2);
    expect(t.says(said("blocked"))).toBeUndefined();
    expect(t.sees(command())).toBeUndefined();
  });
});

describe("a terminal whose own process ended (FR-017)", () => {
  it("has finished when its work was shown, with the failure its status says, until seen", () => {
    for (const failed of [false, true]) {
      const t = fed();
      t.over(1, prompt);
      t.over(5, command());
      t.state.ended(failed, 100_000);
      expect(t.state.activity(100_000)).toEqual({ state: "finished", failed, id: 1 });
      t.state.seen(1);
      expect(t.state.activity(100_000)).toBeUndefined();
    }
    const state = new ActivityState(times);
    state.report({ kind: "report", state: "blocked", id: "a" }, 1_000);
    state.ended(true, 2_000);
    expect(state.activity(2_000)).toEqual({ state: "finished", failed: true, id: 1 });
  });

  it("keeps a result that was already there, and shows nothing where nothing was shown", () => {
    const t = fed();
    t.over(1, prompt);
    t.state.ended(true, 2_000);
    expect(t.state.activity(2_000)).toBeUndefined();
    t.over(5, command());
    t.over(1, prompt);
    t.state.ended(true, 100_000);
    expect(t.state.activity(100_000)).toEqual({ state: "finished", failed: false, id: 1 });
  });
});

describe("seeing a finished terminal", () => {
  it("ends that finished, by its number only, and nothing else", () => {
    const t = fed();
    t.over(1, prompt);
    t.over(5, command());
    t.over(1, prompt);
    t.state.seen(2);
    expect(t.over(1, prompt)).toMatchObject({ state: "finished", id: 1 });
    t.state.seen(1);
    expect(t.over(1, prompt)).toBeUndefined();
    t.over(5, command());
    t.state.seen(1);
    expect(t.over(1, prompt)).toMatchObject({ state: "finished", id: 2 });
  });

  it("drops a program's results, so that they do not come back, and leaves what waits or works", () => {
    const state = new ActivityState(times);
    state.report({ kind: "report", state: "done", id: "a" }, 1_000);
    state.seen(1);
    state.observe(prompt, 3_000);
    expect(state.activity(3_000)).toBeUndefined();
    state.report({ kind: "report", state: "blocked", id: "b" }, 4_000);
    state.seen(1);
    expect(state.activity(4_000)).toEqual({ state: "waiting" });
  });
});

describe("when the system is asked", () => {
  const limits = resolveLimits();
  beforeEach(() => void vi.useFakeTimers({ now: 0 }));
  afterEach(() => void vi.useRealTimers());

  /** One terminal whose foreground the test sets, and a count of the questions. */
  function watched(started?: string) {
    let row: Partial<ForegroundRow> & { taken: boolean } = { tpgid: 100, taken: true };
    const asked: string[][] = [];
    const port: ForegroundPort = {
      processes: async (ttys) => {
        asked.push([...ttys]);
        return [{ tty: "ttys001", pid: 100, pgid: 100, tpgid: row.tpgid as number, stat: "Ss" }];
      },
      keyboardTaken: async () => row.taken,
    };
    const told: Array<Activity | undefined> = [];
    let input: () => void = () => undefined;
    let state: (s: "running" | "ended") => void = () => undefined;
    let report: (event: ReportEvent) => void = () => undefined;
    let read: () => void = () => undefined;
    const session: WatchedSession & { state: "running" | "ended"; exit: { code: number } | undefined } = {
      exit: undefined,
      onOutputRead: (listener) => ((read = listener), () => undefined),
      id: "one",
      pid: 100,
      tty: "ttys001",
      state: "running",
      started,
      onInput: (listener) => ((input = listener), () => undefined),
      onState: (listener) => ((state = listener), () => undefined),
      onReport: (listener) => ((report = listener), () => undefined),
    };
    const watcher = new ActivityWatcher({ port, limits, now: () => Date.now(), changed: (_id, activity) => told.push(activity) });
    watcher.add(session);
    return {
      watcher,
      asked,
      told,
      set: (next: typeof row) => void (row = next),
      type: () => input(),
      says: (state: ReportedState) => report({ kind: "report", state, id: "" }),
      end: (code = 0) => {
        session.state = "ended";
        session.exit = { code };
        state("ended");
      },
      read: () => read(),
      pass: (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1_000),
    };
  }

  it("is once a second until the shell is free, then not at all, and again after input", async () => {
    const t = watched();
    await t.pass(1);
    expect(t.asked).toHaveLength(1);
    expect(t.watcher.busy).toBe(false);
    await t.pass(60);
    expect(t.asked).toHaveLength(1);
    t.type();
    await t.pass(5);
    // one answer is asked too soon after the input to count, the next one settles it
    expect(t.asked.length).toBeGreaterThan(1);
    expect(t.asked.length).toBeLessThanOrEqual(3);
    expect(t.watcher.busy).toBe(false);
    t.watcher.dispose();
  });

  it("goes on while a command runs, tells each change once, and of a process that ended says after its last output that it finished", async () => {
    const t = watched();
    await t.pass(1);
    t.type();
    t.set({ tpgid: 200, taken: false });
    await t.pass(10);
    expect(t.told).toEqual([{ state: "working", pulse: true }]);
    expect(t.watcher.current()).toEqual([["one", { state: "working", pulse: true }]]);
    t.end(1);
    // nothing until everything the program wrote has been read
    expect(t.told).toEqual([{ state: "working", pulse: true }]);
    t.read();
    expect(t.told).toEqual([{ state: "working", pulse: true }, { state: "finished", failed: true, id: 1 }]);
    t.watcher.seen("one", 1);
    await t.pass(1);
    expect(t.told.at(-1)).toBeUndefined();
    const questions = t.asked.length;
    await t.pass(10);
    expect(t.asked).toHaveLength(questions);
    t.watcher.dispose();
  });

  it("tells reports at once but no closer than 250 ms, the last one always", async () => {
    const t = watched("rdd-plan");
    t.says("working");
    expect(t.told).toEqual([{ state: "working", pulse: true }]);
    t.says("blocked");
    t.says("working");
    t.says("done");
    expect(t.told).toHaveLength(1);
    await t.pass(0.25);
    expect(t.told).toEqual([{ state: "working", pulse: true }, { state: "finished", failed: false, id: 1 }]);
    t.watcher.dispose();
  });

  it("stills the pulse of a program it is not asked about after 2 minutes, without asking", async () => {
    const t = watched("rdd-plan");
    t.says("working");
    await t.pass(119);
    expect(t.told).toHaveLength(1);
    await t.pass(2);
    expect(t.told.at(-1)).toEqual({ state: "working", pulse: false });
    expect(t.asked).toEqual([]);
    t.watcher.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is never for a terminal whose process is a program that a command started", async () => {
    const t = watched("rdd-plan");
    t.type();
    await t.pass(10);
    expect(t.asked).toEqual([]);
    expect(t.watcher.busy).toBe(false);
    t.watcher.dispose();
  });
});
