import { describe, expect, it } from "vitest";
import { announcements } from "../../src/page/terminal/announce.js";
import { activityOf, headingOf } from "../../src/page/terminal/TerminalCloud.js";
import type { Activity, SessionItem } from "../../src/page/terminal/protocol.js";

// Story v3.1.1/003, slice 4 (FR-017, FR-018; AC-016, AC-017): what is said aloud, once, and what a terminal whose process ended shows.

const shell: SessionItem = { id: "a", label: "Terminal 1", state: "running" };
const ended: SessionItem = { ...shell, state: "ended", exit: { code: 1 } };
const word = (session: SessionItem, activity: Activity): string => headingOf(session, true, activity).word ?? "";
const done = (id: number, failed = false): Activity => ({ state: "finished", failed, id });
const working: Activity = { state: "working", pulse: true };
const waiting: Activity = { state: "waiting" };
const said = (before: Activity | undefined, now: Activity | undefined, session = shell, there = false) =>
  announcements(before === undefined ? {} : { a: before }, now === undefined ? {} : { a: there ? { ...now, there: true } : now }, [session], word);

describe("the announcements", () => {
  it("say that a terminal waits or finished, in the words of its header", () => {
    expect(said(working, waiting)).toEqual(["Terminal 1: your turn"]);
    expect(said(working, done(1))).toEqual(["Terminal 1: done"]);
    expect(said(undefined, done(1, true))).toEqual(["Terminal 1: done, with error"]);
    expect(said(working, done(1, true), ended)).toEqual(["Terminal 1: exited · 1"]);
    expect(said(done(1), done(2))).toEqual(["Terminal 1: done"]);
    expect(said(waiting, done(1))).toEqual(["Terminal 1: done"]);
  });

  it("say it once, never that it works or that the color is gone, and nothing of what was there when the page connected", () => {
    expect(said(undefined, working)).toEqual([]);
    expect(said(waiting, waiting)).toEqual([]);
    expect(said(done(1), done(1))).toEqual([]);
    expect(said(done(1), undefined)).toEqual([]);
    expect(said(undefined, waiting, shell, true)).toEqual([]);
    expect(said(undefined, done(1), shell, true)).toEqual([]);
  });
});

describe("a terminal whose process ended", () => {
  it("says how it ended, and is green until seen when its work was shown", () => {
    expect(headingOf(ended, true, done(1)).word).toBe("Exited · 1");
    expect(activityOf(ended, true, done(1))).toEqual({ state: "finished" });
    expect(activityOf(ended, true, undefined)).toBeUndefined();
    // what was shown while it ran is not drawn on an ended terminal, nor anything while it is being closed or the connection is lost
    for (const activity of [working, waiting]) expect(activityOf(ended, true, activity)).toBeUndefined();
    expect(activityOf({ ...shell, state: "ending" }, true, done(1))).toBeUndefined();
    expect(activityOf(ended, false, done(1))).toBeUndefined();
  });
});
