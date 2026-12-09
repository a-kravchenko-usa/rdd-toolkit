import { describe, expect, it } from "vitest";
import type { ObservedNode } from "@rdd-toolkit/core";
import { ObservationModel, areaToWire } from "../../src/server/observation/model.js";
import { STATUS_WORDS, initialObservation, reduce, statusWords, viewOf } from "../../src/page/observation";
import type { ObservationModel as PageModel, ObservationStatus } from "../../src/page/observation";

// Story v2/003, slice 5 (FR-019, FR-029; AC-017, AC-028): the page's reducer and view model, with no browser.

const file = (name: string, size = 1): unknown => ({ name, type: "file", size, indicator: "0123456789abcdef" });
const dir = (name: string, children?: unknown[]): unknown => ({ name, type: "directory", ...(children === undefined ? {} : { children }) });
const state = (seq: number, areas: Record<string, unknown>, status: unknown = { kind: "current" }): unknown => ({ type: "state", seq, status, areas });
const changes = (base: number, seq: number, ops: unknown[], status: unknown = { kind: "current" }): unknown => ({ type: "changes", base, seq, status, ops });
const present = (children: unknown[]): unknown => ({ presence: "present", node: dir("knowledge", children) });

function held(...messages: unknown[]): PageModel {
  let model = initialObservation();
  for (const message of messages) model = reduce(model, message).model;
  return model;
}

describe("the state replaces everything the page holds (FR-014)", () => {
  it("takes a complete state, and a later one replaces it entirely and clears a broken view", () => {
    const first = reduce(initialObservation(), state(3, { knowledge: present([file("a.md", 1234)]) }));
    expect(first.resync).toBe(false);
    expect(first.model).toMatchObject({ received: true, broken: false, seq: 3, status: { kind: "current" } });
    expect(first.model.areas["knowledge"]?.node?.children?.[0]).toEqual({ name: "a.md", type: "file", size: 1234 });
    const broken = reduce(first.model, changes(99, 100, []));
    expect(broken.model.broken).toBe(true);
    const healed = reduce(broken.model, state(10, { knowledge: { presence: "absent" } }));
    expect(healed.model).toMatchObject({ broken: false, seq: 10, areas: { knowledge: { presence: "absent" } } });
  });

  it.each([
    ["a missing sequence", { type: "state", status: { kind: "current" }, areas: {} }],
    ["an unknown status", state(1, {}, { kind: "fine" })],
    ["a reason that does not belong", state(1, {}, { kind: "unavailable", reason: "stale" })],
    ["an area with an unknown presence", state(1, { knowledge: { presence: "maybe" } })],
    ["a node of an unknown type", state(1, { knowledge: present([{ name: "x", type: "socket" }]) })],
    ["a file with children", state(1, { knowledge: present([{ name: "x", type: "file", children: [] }]) })],
    ["a node without a name", state(1, { knowledge: present([{ type: "file" }]) })],
  ])("treats %s as an update it cannot apply: not current, and a complete state is asked for", (_label, message) => {
    const result = reduce(held(state(1, { knowledge: present([]) })), message);
    expect(result.resync).toBe(true);
    expect(result.model.broken).toBe(true);
    // What the page held is kept (marked not current), never replaced by something unchecked.
    expect(result.model.areas["knowledge"]?.node?.children).toEqual([]);
  });
});

describe("changes are applied only in order, and only when they fit (FR-019, AC-017)", () => {
  const base = (): PageModel => held(state(1, { knowledge: present([dir("a", [file("one.md"), file("two.md")]), file("top.md")]) }));

  it("applies put, remove, area and clear operations and moves to the new sequence and status", () => {
    const result = reduce(
      base(),
      changes(1, 2, [
        { op: "remove", path: "knowledge/a/two.md" },
        { op: "put", path: "knowledge/a/three.md", node: file("three.md", 3) },
        { op: "put", path: "knowledge/new", node: dir("new", [file("n.md")]) },
        { op: "area", area: "knowledge", presence: "present", incomplete: { notRead: ["knowledge/x"], more: 1 } },
      ]),
    );
    expect(result.resync).toBe(false);
    expect(result.model.seq).toBe(2);
    expect(JSON.stringify(result.model.areas["knowledge"]?.node?.children?.map((c) => c.name))).toBe('["a","new","top.md"]');
    expect(result.model.areas["knowledge"]?.node?.children?.[0]?.children?.map((c) => c.name)).toEqual(["one.md", "three.md"]);
    expect(result.model.areas["knowledge"]?.incomplete).toEqual({ notRead: ["knowledge/x"], more: 1 });
    expect(reduce(result.model, changes(2, 3, [{ op: "clear" }], { kind: "unavailable", reason: "root-changed" })).model).toMatchObject({ areas: {}, seq: 3, status: { kind: "unavailable" } });
  });

  it("drops the node of an area that is no longer present, and keeps it when the area stays present", () => {
    const gone = reduce(base(), changes(1, 2, [{ op: "area", area: "knowledge", presence: "absent" }])).model;
    expect(gone.areas["knowledge"]).toEqual({ presence: "absent" });
    const kept = reduce(base(), changes(1, 2, [{ op: "area", area: "knowledge", presence: "present" }])).model;
    expect(kept.areas["knowledge"]?.node?.children).toHaveLength(2);
  });

  it.each([
    ["a gap in the sequence", changes(5, 6, [])],
    ["a repeated sequence", changes(0, 1, [])],
    ["an operation on a path whose parent the page does not hold", changes(1, 2, [{ op: "put", path: "knowledge/missing/x.md", node: file("x.md") }])],
    ["a removal of an entry the page does not hold", changes(1, 2, [{ op: "remove", path: "knowledge/a/ghost.md" }])],
    ["an operation on an area the page does not hold", changes(1, 2, [{ op: "put", path: "other/x.md", node: file("x.md") }])],
    ["an unknown operation", changes(1, 2, [{ op: "rename", path: "knowledge/a" }])],
    ["a node of the wrong shape", changes(1, 2, [{ op: "put", path: "knowledge/z", node: { name: 5 } }])],
    ["a message without operations", { type: "changes", base: 1, seq: 2, status: { kind: "current" } }],
  ])("marks the view not current and asks for a complete state on %s, keeping what it held unchanged", (_label, message) => {
    const before = base();
    const result = reduce(before, message);
    expect(result.resync).toBe(true);
    expect(result.model.broken).toBe(true);
    expect(result.model.areas).toEqual(before.areas);
    expect(result.model.seq).toBe(before.seq);
  });

  it("applies none of an update that is partly invalid", () => {
    const before = base();
    const result = reduce(before, changes(1, 2, [{ op: "put", path: "knowledge/ok.md", node: file("ok.md") }, { op: "remove", path: "knowledge/ghost" }]));
    expect(result.resync).toBe(true);
    expect(result.model.areas["knowledge"]?.node?.children?.some((c) => c.name === "ok.md")).toBe(false);
  });

  it("refuses changes before any state, and after the view is broken, until a state arrives", () => {
    expect(reduce(initialObservation(), changes(0, 1, [])).resync).toBe(true);
    const broken = reduce(base(), changes(7, 8, [])).model;
    expect(reduce(broken, changes(1, 2, [])).resync).toBe(true);
  });
});

describe("activity and other messages", () => {
  it("replaces the activity list, and treats an invalid list as an update it cannot apply", () => {
    const model = held(state(1, {}));
    const next = reduce(model, { type: "activity", items: [{ id: 1, kind: "command", label: "running" }] });
    expect(next.model.activity).toEqual([{ id: 1, kind: "command", label: "running" }]);
    expect(reduce(next.model, { type: "activity", items: [] }).model.activity).toEqual([]);
    expect(reduce(model, { type: "activity", items: [{ id: "x" }] }).resync).toBe(true);
  });

  it("leaves the model alone for a heartbeat, a hello, text or anything else", () => {
    const model = held(state(1, {}));
    for (const message of [{ type: "heartbeat" }, { type: "hello", instance: "x" }, "text", null, 5, [], { type: "other" }]) expect(reduce(model, message)).toEqual({ model, resync: false });
  });
});

describe("the view (FR-029, D-2, BR-4)", () => {
  const live = (status: ObservationStatus): PageModel => ({ ...held(state(1, { knowledge: present([file("a.md")]) })), status });

  it.each(Object.entries(STATUS_WORDS))("says %s in words", (key, words) => {
    const [kind, reason] = key.split(":");
    const status = (reason === undefined ? { kind } : { kind, reason }) as ObservationStatus;
    expect(statusWords(status)).toBe(words);
    expect(viewOf(live(status), "connected").status).toBe(words);
  });

  it("shows no tree while scanning or unavailable, and before any state; and a tree when current or not current", () => {
    expect(viewOf(initialObservation(), "connected")).toMatchObject({ showTree: false, status: "Waiting for Studio…" });
    expect(viewOf(live({ kind: "scanning" }), "connected").showTree).toBe(false);
    expect(viewOf(live({ kind: "unavailable", reason: "root-changed" }), "connected").showTree).toBe(false);
    expect(viewOf(live({ kind: "current" }), "connected").showTree).toBe(true);
    expect(viewOf(live({ kind: "not-current", reason: "stale" }), "connected").showTree).toBe(true);
  });

  it("claims nothing out of date only when connected, current and whole", () => {
    expect(viewOf(live({ kind: "current" }), "connected").possiblyOutOfDate).toBeUndefined();
    expect(viewOf(live({ kind: "scanning" }), "connected").possiblyOutOfDate).toBeUndefined();
  });

  it("keeps the last state and marks it possibly out of date, with the reason, when observation, the update or the channel cannot be relied on", () => {
    expect(viewOf(live({ kind: "not-current", reason: "watch-unavailable" }), "connected").possiblyOutOfDate).toContain("cannot watch");
    const broken = { ...live({ kind: "current" }), broken: true };
    expect(viewOf(broken, "connected").possiblyOutOfDate).toContain("could not be applied");
    for (const connection of ["disconnected", "gave-up"] as const) {
      const view = viewOf(live({ kind: "current" }), connection);
      expect(view.possiblyOutOfDate).toContain("connection to Studio was lost");
      expect(view.showTree).toBe(true);
    }
    const stopped = viewOf(live({ kind: "current" }), "stopped");
    expect(stopped.possiblyOutOfDate).toContain("Studio has stopped");
    expect(stopped.possiblyOutOfDate).toContain("not a live view");
    expect(stopped.showTree).toBe(true);
  });

  it("does not let entries change the status words (so that a burst announces nothing new)", () => {
    const a = viewOf(live({ kind: "current" }), "connected");
    const b = viewOf({ ...live({ kind: "current" }), areas: { knowledge: { presence: "present", node: { name: "knowledge", type: "directory", children: Array.from({ length: 50 }, (_v, index) => ({ name: `f${index}`, type: "file" as const })) } } } }, "connected");
    expect(b.status).toBe(a.status);
  });
});

describe("the page and the instance agree on the protocol", () => {
  const d = (name: string, children?: ObservedNode[], identity = `1:${name}`): ObservedNode => ({ name, type: "directory", identity, ...(children === undefined ? {} : { children }) });
  const f = (name: string, size: number, indicator = "aaaaaaaaaaaaaaaa"): ObservedNode => ({ name, type: "file", size, indicator });

  it("applies the operations the instance's model produces and ends with the state the instance would send, through a sequence of states", () => {
    const server = new ObservationModel(["knowledge"]);
    const sequence: Array<{ presence: "present" | "absent" | "symbolic"; node?: ObservedNode }> = [
      { presence: "absent" },
      { presence: "present", node: d("knowledge", [d("a", [f("x.md", 1), f("y.md", 2)]), f("top.md", 3)]) },
      { presence: "present", node: d("knowledge", [d("a", [f("x.md", 9, "bbbbbbbbbbbbbbbb")]), d("b", [d("c", [f("deep.md", 4)])]), f("top.md", 3)]) },
      { presence: "present", node: d("knowledge", [{ name: "a", type: "directory", identity: "1:a", unreadable: true }, { name: "ln", type: "symbolic" }]) },
      { presence: "present", node: d("knowledge", []) },
      { presence: "symbolic" },
      { presence: "present", node: d("knowledge", [f("back.md", 1)]) },
    ];
    let page = reduce(initialObservation(), { type: "state", seq: 0, status: { kind: "current" }, areas: {} }).model;
    let seq = 0;
    for (const step of sequence) {
      const ops = server.applyArea("knowledge", step.presence, step.node, undefined);
      page = reduce(page, { type: "changes", base: seq, seq: seq + 1, status: { kind: "current" }, ops: JSON.parse(JSON.stringify(ops)) }).model;
      seq++;
      expect(page.broken).toBe(false);
      const wire = areaToWire(server.snapshot().get("knowledge") as never);
      expect(JSON.parse(JSON.stringify(page.areas["knowledge"]))).toEqual(JSON.parse(JSON.stringify({ ...wire, ...(wire.node === undefined ? {} : { node: JSON.parse(JSON.stringify(wire.node, (k, v: unknown) => (k === "indicator" ? undefined : v))) }) })));
    }
  });
});
