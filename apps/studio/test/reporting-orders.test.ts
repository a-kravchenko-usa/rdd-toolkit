import { describe, expect, it } from "vitest";
import type { ReportFact } from "../src/server/commands.js";
import { ContextTracker, SETTLE_MS } from "../src/server/reporting/tracker.js";
import { FakeClock, empty, ended, first, report, session } from "./reporting-helpers.js";

// Story v3/006, Slice 2, VC-04 (plan §7.6, required by the Product Owner): a measurement is never attributed to the wrong session or turn,
// whatever order the messages of an agent arrive in. The real tracker is run on every order, at several speeds, and judged by an oracle that
// knows which message each value came from. The checks are themselves checked: with the session clock, the starting point or the session rule
// taken away from what the tracker is given, the same oracle must object.

/** The value of every report names its session, its turn and its place, so that a shown value can be traced. */
interface Origin {
  readonly session: string;
  readonly turn: string;
  /** The turns of a session in the order they were made. */
  readonly index: number;
  /** Made before the session was left. */
  readonly old: boolean;
}
const origins = new Map<number, Origin>();
let values = 0;
const made = (id: string, turn: string, order: number, index: number, old = false): ReportFact => {
  values += 1;
  origins.set(values, { session: id, turn, index, old });
  return report(id, turn, order, values);
};

/** The gaps between messages: at once, quicker than the settling, about as quick, and slower. */
const SPEEDS = [0, 400, 1_000, 1_600];

type Broken = "none" | "no clock" | "no starting point" | "no session rule";
interface Verdict {
  /** A value of another session than the one the terminal is in. */
  foreign: number;
  /** A value of a turn older than one shown before it in the same session, or one shown again after a return. */
  backwards: number;
  /** A value of a turn whose end had not arrived. */
  early: number;
  /** More values than ends. */
  extra: number;
  /** An old value that was still shown at the end. */
  oldAtEnd: number;
}

function run(order: readonly ReportFact[], gap: number, broken: Broken, verdict: Verdict, start?: () => void): void {
  const clock = new FakeClock();
  let current: string | undefined;
  let returned = false;
  let lastIndex = -1;
  let shown: Origin | undefined;
  let shows = 0;
  const visited = new Set<string>();
  const ends = new Set<string>();
  let endings = 0;
  const tracker = new ContextTracker(clock, (usage) => {
    if (usage === null) return void (shown = undefined);
    const origin = origins.get(usage.percent) as Origin;
    shown = origin;
    shows += 1;
    if (origin.session !== current) verdict.foreign += 1;
    if (origin.index < lastIndex || (returned && origin.old)) verdict.backwards += 1;
    if (!ends.has(`${origin.session}/${origin.turn}`)) verdict.early += 1;
    if (shows > endings) verdict.extra += 1;
    lastIndex = Math.max(lastIndex, origin.index);
  });
  let place = 0;
  const highest = new Map<string, number>();
  const give = (fact: ReportFact): void => tracker.apply(fact, place++);
  for (const fact of order) {
    if (fact.kind === "session") {
      if (fact.session !== current) {
        returned = visited.has(fact.session);
        lastIndex = -1;
        visited.add(fact.session);
      }
      current = fact.session;
    } else if (fact.kind === "turn-ended") {
      ends.add(`${fact.session}/${fact.turn}`);
      endings += 1;
    }
    if (broken === "no session rule" && fact.kind !== "session") give(session(fact.session));
    if (fact.kind === "measurement" && broken === "no clock") give({ ...fact, order: place + 1 });
    // A first report that says nothing of when the session was resumed: just past what is known already
    else if (fact.kind === "measurement" && broken === "no starting point" && fact.turn === undefined) give({ ...fact, order: (highest.get(fact.session) ?? 0) + 0.5 });
    else give(fact);
    if (fact.kind === "measurement") highest.set(fact.session, Math.max(highest.get(fact.session) ?? 0, fact.order));
    clock.advance(gap);
  }
  clock.advance(10 * SETTLE_MS);
  if (returned && shown?.old === true) verdict.oldAtEnd += 1;
  start?.();
}

function* permutations<T>(items: readonly T[]): Generator<T[]> {
  if (items.length <= 1) return void (yield [...items]);
  for (const [index, item] of items.entries()) for (const rest of permutations([...items.slice(0, index), ...items.slice(index + 1)])) yield [item, ...rest];
}

/** Every way of putting `late` (in any order) into `base`, each at or after the position `from`. */
function* insertions<T>(base: readonly T[], late: readonly T[], from: number): Generator<T[]> {
  const [item, ...rest] = late;
  if (item === undefined) return void (yield [...base]);
  for (let at = from; at <= base.length; at += 1) yield* insertions([...base.slice(0, at), item, ...base.slice(at)], rest, from);
}

/** Whether an old first report, an old report and an old end ALL arrived between the return to A and the first report of the resumed session. */
function atTheKnownLimit(order: readonly ReportFact[]): boolean {
  const back = order.map((fact) => fact.kind === "session" && fact.session === "A").lastIndexOf(true);
  const resumed = order.findIndex((fact) => fact.kind === "measurement" && fact.session === "A" && fact.order === 1_000);
  const between = order.slice(back, resumed);
  return (
    between.some((fact) => fact.kind === "measurement" && fact.turn === undefined) &&
    between.some((fact) => fact.kind === "measurement" && fact.turn === "t1") &&
    between.some((fact) => fact.kind === "turn-ended" && fact.turn === "t1")
  );
}

const judge = (orders: Iterable<readonly ReportFact[]>, broken: Broken = "none", speeds: readonly number[] = SPEEDS): { runs: number; verdict: Verdict } => {
  const verdict: Verdict = { foreign: 0, backwards: 0, early: 0, extra: 0, oldAtEnd: 0 };
  let runs = 0;
  for (const order of orders) for (const gap of speeds) run(order, gap, broken, verdict, () => (runs += 1));
  return { runs, verdict };
};
const CLEAN: Verdict = { foreign: 0, backwards: 0, early: 0, extra: 0, oldAtEnd: 0 };

/** One session: its first report, then two turns with a mid-turn, an empty and a late report. */
const twoTurns = (): ReportFact[] => [first("A", 10), made("A", "t1", 100, 1), empty("A", "t1", 150), ended("A", "t1"), made("A", "t1", 200, 1), made("A", "t2", 300, 2), ended("A", "t2"), made("A", "t2", 400, 2)];
function* oneSession(): Generator<ReportFact[]> {
  for (const order of permutations(twoTurns())) yield [session("A"), ...order];
}

/** A change from A to B, with the ends and reports of two turns of A that may all be late. */
function* change(): Generator<ReportFact[]> {
  const before = [session("A"), first("A", 10)];
  for (const order of permutations([session("B"), first("B", 5), made("A", "t1", 100, 1), ended("A", "t1"), made("A", "t2", 200, 2), ended("A", "t2"), made("B", "u1", 50, 1), ended("B", "u1")])) yield [...before, ...order];
}

/** The same change when the very first report of A is late too, so that A was left before anything of it was known. */
function* earlyChange(): Generator<ReportFact[]> {
  yield* insertions([session("A"), session("B"), first("B", 5), made("B", "u1", 50, 1), ended("B", "u1")], [first("A", 10), made("A", "t1", 100, 1), ended("A", "t1")], 1);
}

/**
 * A is left and returned to. The old messages arrive at any point after they were made. `seen`: Studio had shown A's first turn before.
 * `startLate`: how many places late the first report of the resumed session is. `oldStart`: A's very first report is late as well.
 */
function* comeback(options: { seen: boolean; startLate: number; oldStart: boolean }): Generator<ReportFact[]> {
  const opening = [session("A"), ...(options.oldStart ? [] : [first("A", 10)]), ...(options.seen ? [made("A", "t0", 50, 1, true), ended("A", "t0")] : [])];
  const back: ReportFact[] = [made("A", "t3", 1_100, 9), ended("A", "t3"), made("A", "t3", 1_200, 9)];
  back.splice(options.startLate, 0, first("A", 1_000));
  const base = [...opening, session("B"), first("B", 5), session("A"), ...back];
  const late = options.oldStart ? [first("A", 10), made("A", "t1", 100, 2, true), ended("A", "t1")] : [made("A", "t1", 100, 2, true), ended("A", "t1"), made("A", "t2", 200, 3, true), ended("A", "t2")];
  for (const order of insertions(base, late, opening.length)) yield order;
}

describe("the order of sessions and turns (VC-04, plan §7.6)", () => {
  it("one session, two turns with mid-turn, empty and late reports: every order", () => {
    const { runs, verdict } = judge(oneSession());
    expect(runs).toBe(40_320 * SPEEDS.length);
    expect(verdict).toEqual(CLEAN);
  });

  it("a change of session with two old turns: every order", () => {
    const { runs, verdict } = judge(change());
    expect(runs).toBe(40_320 * SPEEDS.length);
    expect(verdict).toEqual(CLEAN);
  });

  it("a change of session before anything of the first one was known: every point", () => {
    expect(judge(earlyChange()).verdict).toEqual(CLEAN);
  });

  const COMEBACKS = [true, false].flatMap((seen) => [true, false].flatMap((oldStart) => [0, 1, 2, 3].map((startLate) => ({ name: `first turn ${seen ? "seen" : "not seen"} before, old first report ${oldStart ? "late" : "on time"}, return's first report ${String(startLate)} places late`, seen, oldStart, startLate }))));

  for (const { name, ...options } of COMEBACKS) {
    it(`a return to a session, with old reports and ends at every point: ${name}`, () => {
      const orders = [...comeback(options)];
      expect(orders.length).toBeGreaterThan(500);
      const limited = orders.filter(atTheKnownLimit);
      expect(judge(orders.filter((order) => !atTheKnownLimit(order))).verdict).toEqual(CLEAN);
      // The known limit of the plan: an old figure of the SAME session may show until the resumed session's first report comes, which removes it
      if (!options.oldStart) expect(limited).toEqual([]);
      expect({ ...judge(limited).verdict, backwards: 0 }).toEqual(CLEAN);
    });
  }

  it("shows exactly the last report of each turn when nothing is late", () => {
    const facts = twoTurns();
    const clock = new FakeClock();
    const told: Array<number | undefined> = [];
    const tracker = new ContextTracker(clock, (usage) => void told.push(usage?.percent));
    [session("A"), ...facts].forEach((fact, place) => {
      tracker.apply(fact, place);
      clock.advance(300);
    });
    clock.advance(SETTLE_MS);
    const last = (index: number): number | undefined => (facts[index] as { usage?: { percent: number } }).usage?.percent;
    expect(told).toEqual([last(4), last(7)]);
  });
});

describe("the checks object when a rule is taken away", () => {
  it("the session clock", () => {
    const { verdict } = judge(comeback({ seen: true, startLate: 0, oldStart: false }), "no clock");
    expect(verdict.backwards).toBeGreaterThan(0);
  });
  it("the starting point", () => {
    const { verdict } = judge(comeback({ seen: true, startLate: 0, oldStart: false }), "no starting point");
    expect(verdict.backwards).toBeGreaterThan(0);
  });
  it("the rule that only a session event changes the session", () => {
    const { verdict } = judge(earlyChange(), "no session rule");
    expect(verdict.foreign).toBeGreaterThan(0);
  });
});
