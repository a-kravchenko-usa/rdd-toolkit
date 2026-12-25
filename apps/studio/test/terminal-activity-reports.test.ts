import { describe, expect, it } from "vitest";
import { AnswerBudget, MAX_RECORDS, ReportRecords, SUPPORT_ANSWER, parseReport } from "../src/server/terminal/activity/reports.js";
import type { ReportedState } from "../src/server/terminal/activity/reports.js";

// Story v3.1.1/003, slice 2 (FR-002, FR-003, FR-008, FR-010; NFR-3, NFR-4; AC-021): reading a report of the terminal protocol OSC 7501.
// Its grammar and every limit, both ways, and that nothing of a report but its record's name and state is kept.

const text = (value: string): string => Buffer.from(value, "utf8").toString("base64");
const report = (state: ReportedState, id = "") => ({ kind: "report" as const, state, id });

describe("a report", () => {
  it("is read with its state and record, whatever else it carries", () => {
    expect(parseReport("state=working")).toEqual(report("working"));
    expect(parseReport(`state=blocked:kind=permission:id=agent/sub.1:app=a+b:progress=40:msg=${text("May I? Ü")}:title=${text("Task")}`)).toEqual(report("blocked", "agent/sub.1"));
    expect(parseReport(" state = done : new_key=1:extra=x ")).toEqual(report("done"));
    for (const state of ["idle", "working", "done", "blocked", "error", "clear"] as const) expect(parseReport(`state=${state}`)).toEqual(report(state));
  });

  it("takes the last of a repeated key and skips a malformed pair", () => {
    expect(parseReport("state=working:state=done")).toEqual(report("done"));
    expect(parseReport("noequals:=x:ST ATE=1:state=done:kind=a b")).toEqual(report("done"));
    expect(parseReport(`state=done:msg=${text("padded")}`.replace(/=+$/, ""))).toEqual(report("done"));
  });

  it("is the question whether reports are understood", () => {
    expect(parseReport("?")).toEqual({ kind: "question" });
    expect(parseReport(" ? ")).toEqual({ kind: "question" });
    expect(parseReport("??")).toBeUndefined();
  });

  it("changes nothing without a known state", () => {
    for (const body of ["", "msg=aGk=", "state=", "state=Working", "state=busy", "working", "state=done:state=nonsense"]) expect(parseReport(body), body).toBeUndefined();
  });

  it("is discarded whole for a bad record name, which never falls back to the root record", () => {
    for (const id of ["", "a//b", "/a", "a/", "a b", "a;b", "x".repeat(33), Array.from({ length: 9 }, () => "a").join("/"), Array.from({ length: 4 }, () => "y".repeat(32)).join("/")]) expect(parseReport(`state=working:id=${id}`), id).toBeUndefined();
    expect(parseReport(`state=working:id=${"x".repeat(32)}`)).toBeDefined();
    expect(parseReport(`state=working:id=${Array.from({ length: 8 }, () => "a").join("/")}`)).toBeDefined();
  });

  it("is discarded whole for anything over a limit, a text that does not decode or one with a control character", () => {
    expect(parseReport(`state=done:${"k".repeat(17)}=1`)).toBeUndefined();
    expect(parseReport(`state=done:${"k".repeat(16)}=1`)).toBeDefined();
    expect(parseReport(`state=done:app=${"a".repeat(33)}`)).toBeUndefined();
    expect(parseReport(`state=done:msg=${text("m".repeat(2048))}`)).toBeDefined();
    expect(parseReport(`state=done:msg=${text("m".repeat(2049))}`)).toBeUndefined();
    expect(parseReport(`state=done:title=${text("t".repeat(192))}`)).toBeDefined();
    expect(parseReport(`state=done:title=${text("t".repeat(193))}`)).toBeUndefined();
    expect(parseReport(`state=done:x=${"a".repeat(5000)}`)).toBeUndefined();
    for (const bad of ["a", "ab=c", "a=b", text("two\nlines"), text("\x1b[31m"), text("\x9b1m"), Buffer.from([0xff, 0xfe, 0xfd]).toString("base64")]) expect(parseReport(`state=done:msg=${bad}`), bad).toBeUndefined();
    // a byte outside the value set makes a malformed pair, which is skipped like any other
    expect(parseReport("state=done:msg=!!!!")).toEqual(report("done"));
  });
});

describe("the records of a terminal", () => {
  const records = (...list: Array<[ReportedState, string?]>): ReportRecords => {
    const all = new ReportRecords();
    for (const [state, id] of list) all.apply({ state, id: id ?? "" });
    return all;
  };

  it("say waiting before working before finished", () => {
    expect(records(["done", "a"], ["working", "b"], ["blocked", "c"]).summary()).toEqual({ state: "waiting" });
    expect(records(["done", "a"], ["working", "b"]).summary()).toEqual({ state: "working" });
    expect(records(["done", "a"]).summary()).toEqual({ state: "finished", failed: false });
    expect(records().summary()).toBeUndefined();
    expect(records(["idle"]).summary()).toBeUndefined();
  });

  it("let the root's result decide, otherwise the latest, and nothing when the root is idle", () => {
    expect(records(["error"], ["done", "a"]).summary()).toEqual({ state: "finished", failed: true });
    expect(records(["done", "a"], ["error", "b"]).summary()).toEqual({ state: "finished", failed: true });
    expect(records(["error", "a"], ["done", "b"]).summary()).toEqual({ state: "finished", failed: false });
    expect(records(["done", "a"], ["idle"]).summary()).toBeUndefined();
    expect(records(["working", "a"], ["idle"]).summary()).toEqual({ state: "working" });
  });

  it("are replaced by a later report and removed by clear, with everything beneath", () => {
    expect(records(["blocked", "a"], ["working", "a"]).summary()).toEqual({ state: "working" });
    expect(records(["working", "a"], ["working", "a/b"], ["done", "ab"], ["clear", "a"]).summary()).toEqual({ state: "finished", failed: false });
    expect(records(["working", "a"], ["blocked", "a/b/c"], ["clear", "a/b"]).summary()).toEqual({ state: "working" });
    expect(records(["working", "a"], ["done"], ["clear"]).size).toBe(0);
  });

  it("lose what is still working or waiting with its program, and keep the results", () => {
    const all = records(["blocked", "a"], ["working", "b"], ["error", "c"]);
    all.dropLive();
    expect(all.summary()).toEqual({ state: "finished", failed: true });
  });

  it("are bounded: the least recently updated goes first", () => {
    const all = records(["blocked", "oldest"], ["working", "second"]);
    for (let i = 0; i < MAX_RECORDS - 2; i += 1) all.apply({ state: "idle", id: `n${String(i)}` });
    all.apply({ state: "blocked", id: "oldest" });
    all.apply({ state: "idle", id: "one-more" });
    expect(all.size).toBe(MAX_RECORDS);
    expect(all.summary()).toEqual({ state: "waiting" });
    for (let i = 0; i < MAX_RECORDS; i += 1) all.apply({ state: "idle", id: `m${String(i)}` });
    expect(all.summary()).toBeUndefined();
    expect(all.size).toBe(MAX_RECORDS);
  });
});

describe("the answer to the question", () => {
  it("is the protocol's fixed text", () => {
    expect(SUPPORT_ANSWER).toBe("\x1b]7501;?:states=idle,working,done,blocked,error:kinds=permission,question,auth\x1b\\");
  });

  it("is given 8 times at once, then 4 a second", () => {
    let now = 0;
    const budget = new AnswerBudget(() => now);
    const taken = (): number => Array.from({ length: 100 }, () => budget.take()).filter(Boolean).length;
    expect(taken()).toBe(8);
    now = 500;
    expect(taken()).toBe(2);
    now = 60_000;
    expect(taken()).toBe(8);
  });
});
