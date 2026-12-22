import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmationTracker, latestRelease, releaseCaption, sequenceEnd, shortcutState, type Latest } from "../../src/world/versions.js";
import type { Facts, VersionFacts } from "../../src/world/facts.js";
import { approachStep } from "../../src/world/quickJump.js";
import { FLIGHT_MS, QUIET_MS, ReleaseSequence, SEQUENCE_MS, SequenceQueue, createAnimator, farSky, sequenceAt, liftOff, type Scheduler } from "../../src/foundation/index.js";

// Story v2/011, slice 5 (VC-04, VC-07, VC-08; FR-008 to FR-011, FR-015, AC-008 to AC-010, AC-014, AC-030; PD-4, PD-17): which adopted records confirm a release, how the sequence ends,
// its frames, its queue on a fake clock, and what each shortcut shows and allows while it plays. Pure logic and static markup; the look and the timing on screen are by hand.

const P = (name: string): string => `knowledge/ongoing/${name}`;
type Status = "In Development" | "Released" | "unreadable";
const version = (status: Status, released: VersionFacts["released"] = null): VersionFacts => ({ status: status === "unreadable" ? { no: "invalid" } : status, released, issues: { open: 0 }, blockers: { open: 0 } });
const facts = (versions: Record<string, VersionFacts>): Facts => ({ kind: "read", development: false, versions: Object.fromEntries(Object.entries(versions).map(([name, value]) => [P(name), value])), stories: {} });
const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

describe("only an adopted change from In Development to Released confirms a release (FR-008, FR-011)", () => {
  const readings = (...statuses: Array<Status | "gone">): string[][] => {
    const tracker = new ConfirmationTracker();
    return statuses.map((status) => (status === "gone" ? tracker.adopt(facts({}), []) : tracker.adopt(facts({ v2: version(status) }), [P("v2")])));
  };

  it.each([
    ["a first reading that is already Released (a reload)", ["Released"], [[]]],
    ["In Development, then Released", ["In Development", "Released", "Released"], [[], [P("v2")], []]],
    ["a brief unreadable state in between", ["In Development", "unreadable", "Released"], [[], [], [P("v2")]]],
    ["Released, unreadable, Released", ["Released", "unreadable", "Released"], [[], [], []]],
    ["a return to In Development", ["Released", "In Development"], [[], []]],
    ["a folder moved away", ["In Development", "gone"], [[], []]],
    ["released again after a return", ["In Development", "Released", "In Development", "Released"], [[], [P("v2")], [], [P("v2")]]],
  ] as const)("%s", (_, statuses, expected) => {
    expect(readings(...statuses)).toEqual(expected);
  });

  it("confirms together what one adoption shows together, and nothing for a new folder or for facts that are not read", () => {
    const tracker = new ConfirmationTracker();
    expect(tracker.adopt({ kind: "pending" }, [P("v4")])).toEqual([]);
    expect(tracker.adopt(facts({ v4: version("In Development"), v5: version("In Development") }), [P("v4"), P("v5")])).toEqual([]);
    expect(tracker.adopt(facts({ v4: version("Released"), v5: version("Released"), v6: version("In Development") }), [P("v4"), P("v5"), P("v6")])).toEqual([P("v4"), P("v5")]);
    expect(tracker.adopt(facts({ v7: version("Released") }), [P("v7")])).toEqual([]);
  });
});

describe("how a sequence ends: the persistent satellite is never misrepresented (plan 2.5)", () => {
  const after = (versions: Record<string, VersionFacts>): Latest => latestRelease(facts(versions), Object.keys(versions).map(P));
  const released = (date: string | null): VersionFacts => version("Released", date);

  it.each([
    ["the newest release", { v1: released("2026-11-02"), v2: released("2026-12-13") }, ["v2"], "join", "v2 is recorded Released. The latest release is v2."],
    ["a release recorded late", { v2: released("2026-12-13"), v3: released("2026-12-20") }, ["v2"], "fade", "v2 is recorded Released. The latest release is still v3."],
    ["a tie", { v1: released("2026-12-13"), v2: released("2026-12-13") }, ["v2"], "join", "v2 is recorded Released. The latest release is v1 and v2."],
    ["no readable date, another has one", { v1: released("2026-11-02"), v2: released(null) }, ["v2"], "fade", "v2 is recorded Released. Its release date cannot be read: the satellite leads to v1, the latest readable release date."],
    ["no released version has a readable date", { v1: released(null), v2: released(null) }, ["v2"], "fade", "v2 is recorded Released. The latest release cannot be determined."],
    ["two together, one the latest", { v4: released("2026-12-10"), v5: released("2026-12-12") }, ["v4", "v5"], "join", "v4 and v5 are recorded Released. The latest release is v5."],
    ["two together, both older", { v4: released("2026-12-10"), v5: released("2026-12-12"), v6: released("2026-12-20") }, ["v4", "v5"], "fade", "v4 and v5 are recorded Released. The latest release is still v6."],
  ] as const)("%s", (_, versions, batch, end, words) => {
    const latest = after(versions);
    const paths = batch.map(P);
    expect(sequenceEnd(latest, paths)).toBe(end);
    const undated = paths.some((path) => (versions as Record<string, VersionFacts>)[nameOf(path)]!.released === null);
    expect(releaseCaption(paths, latest, nameOf, undated)).toBe(words);
  });
});

describe("what each shortcut shows and allows while the sequence plays (PD-17)", () => {
  it.each([
    [undefined, true, { pad: "after", rocketAvailable: true, satellite: "after", satelliteAvailable: true }],
    ["quiet", true, { pad: "before", rocketAvailable: false, satellite: "previous", satelliteAvailable: false }],
    ["flight", true, { pad: "none", rocketAvailable: false, satellite: "previous", satelliteAvailable: false }],
    ["rise", true, { pad: "after", rocketAvailable: true, satellite: "after", satelliteAvailable: true }],
    ["quiet", false, { pad: "before", rocketAvailable: false, satellite: "after", satelliteAvailable: true }],
    ["flight", false, { pad: "none", rocketAvailable: false, satellite: "after", satelliteAvailable: true }],
  ] as const)("at %s, joining %s", (stage, join, expected) => {
    expect(shortcutState(stage, join)).toEqual(expected);
  });
});

describe("the three stages (FR-009)", () => {
  it("goes quiet, flies with the pad empty while the old satellite stays until the new one closes in, then raises the next rocket, in 5.7 s", () => {
    expect(SEQUENCE_MS).toBe(5700);
    const at = (ms: number) => sequenceAt(ms / SEQUENCE_MS);
    expect(at(0)).toMatchObject({ pad: { kind: "calm", retract: 0 }, flight: null, previous: 1, arrived: false });
    expect(at(QUIET_MS - 1).pad.kind).toBe("calm");
    expect(at(QUIET_MS + 1)).toMatchObject({ pad: { kind: "empty" }, previous: 1, arrived: false });
    expect(at(QUIET_MS + FLIGHT_MS * 0.74).previous).toBe(1);
    expect(at(QUIET_MS + FLIGHT_MS * 0.96).previous).toBe(0);
    expect(at(QUIET_MS + FLIGHT_MS + 1)).toMatchObject({ pad: { kind: "rising" }, flight: null, previous: 0, arrived: true });
    expect(sequenceAt(1)).toEqual({ pad: { kind: "alive" }, flight: null, previous: 0, arrived: true });
  });

  it("draws the flight, the flash and the arriving satellite, which joins or fades", () => {
    const view = { width: 1440, height: 900 };
    const from = liftOff({ x: 105, y: 710, turn: 0 });
    const draw = (p: number, join: boolean): string => renderToStaticMarkup(createElement("svg", null, (<ReleaseSequence p={p} from={from} dest={{ x: 1008, y: 92, turn: 0 }} horizon={farSky(view)} join={join} />) as ReactNode));
    expect(draw(0.3, true)).toContain('data-flying="1"');
    expect(draw(0.3, true)).toContain('data-trail="1"');
    expect(draw(0.58, true)).toContain('data-flash="1"');
    expect(draw(0.8, true)).toContain('data-arriving="1"');
    expect(draw(0.8, true)).not.toContain("data-flying");
    expect(draw(1, true)).toContain('opacity="1"');
    expect(draw(1, false)).toContain('opacity="0"');
    for (const p of [0, 0.3, 0.55, 0.8, 1]) expect(draw(p, true)).not.toContain("NaN");
  });
});

describe("one sequence at a time (FR-011)", () => {
  const clock = (reducedMotion = false) => {
    let now = 0;
    const frames = new Map<number, (now: number) => void>();
    let next = 0;
    const scheduler: Scheduler = { now: () => now, frame: (callback) => { frames.set(++next, callback); return next; }, cancelFrame: (id) => void frames.delete(id), timeout: () => 0, clearTimeout: () => undefined, reducedMotion: () => reducedMotion };
    const advance = (ms: number): void => {
      now += ms;
      const due = [...frames.values()];
      frames.clear();
      for (const frame of due) frame(now);
    };
    return { animator: createAnimator(scheduler), advance };
  };

  it("plays one batch over 5.7 s, holds what arrives meanwhile and merges it into the next, prepared when it starts", () => {
    const { animator, advance } = clock();
    const prepared: string[][] = [];
    const queue = new SequenceQueue(animator, (batch) => { prepared.push([...batch]); return batch.length; }, () => undefined);
    queue.play([]);
    expect(queue.current).toBeNull();
    queue.play(["v4"]);
    expect(queue.current).toMatchObject({ batch: ["v4"], run: 1, p: 0, serial: 1 });
    advance(2850);
    expect(queue.current?.p).toBeCloseTo(0.5, 3);
    queue.play(["v5"]);
    queue.play(["v6", "v5"]);
    expect(prepared).toEqual([["v4"]]);
    advance(2850);
    expect(queue.current).toMatchObject({ batch: ["v5", "v6"], run: 2, serial: 2 });
    advance(SEQUENCE_MS);
    expect(queue.current).toBeNull();
    expect(animator.pending()).toBe(0);
  });

  it("is over in one step under reduced motion, and a stop leaves nothing playing or waiting", () => {
    const still = clock(true);
    const queue = new SequenceQueue(still.animator, () => 0, () => undefined);
    queue.play(["v4"]);
    expect(queue.current).toBeNull();
    expect(still.animator.pending()).toBe(0);
    const moving = clock();
    const other = new SequenceQueue(moving.animator, () => 0, () => undefined);
    other.play(["v4"]);
    other.play(["v5"]);
    other.stop();
    expect(other.current).toBeNull();
    expect(moving.animator.pending()).toBe(0);
    moving.advance(SEQUENCE_MS);
    expect(other.current).toBeNull();
  });

  it("stands at its first frame while the consumer leads in, moves once when let go, and a stopped one never moves", () => {
    const { animator, advance } = clock();
    const goes: (() => void)[] = [];
    const queue = new SequenceQueue(animator, () => 0, () => undefined, undefined, (_, go) => void goes.push(go));
    queue.play(["v4"]);
    advance(SEQUENCE_MS);
    expect(queue.current).toMatchObject({ batch: ["v4"], p: 0 });
    expect(animator.pending()).toBe(0);
    goes[0]!();
    advance(2850);
    goes[0]!();
    expect(queue.current?.p).toBeCloseTo(0.5, 3);
    queue.stop();
    queue.play(["v5"]);
    queue.stop();
    goes[1]!();
    expect(queue.current).toBeNull();
    expect(animator.pending()).toBe(0);
  });
});

describe("a confirmed release is taken to the pad before it launches", () => {
  const there = { city: "ongoing", depth: 0, atRest: true, index: 2, place: 2, arrived: false, centred: false } as const;

  it.each([
    ["at the pad's place", {}, "launch"],
    ["inside a folder, before the flip", { depth: 2 }, "wait"],
    ["in the other city", { city: "fundamental" }, "wait"],
    ["while the planet moves", { atRest: false }, "wait"],
    ["at the root, scrolled elsewhere", { index: 6 }, "center"],
    ["at the root, already asked to scroll", { index: 6, centred: true }, "launch"],
    ["left again after arriving", { depth: 1, arrived: true }, "launch"],
  ] as const)("%s", (_, change, expected) => {
    expect(approachStep({ ...there, ...change })).toBe(expected);
  });
});
