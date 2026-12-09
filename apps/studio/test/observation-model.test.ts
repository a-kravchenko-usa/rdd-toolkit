import { describe, expect, it } from "vitest";
import type { ObservedNode } from "@rdd-toolkit/core";
import { ObservationModel, toWire } from "../src/server/observation/model.js";
import type { Operation } from "../src/server/observation/types.js";

// Story v2/003, slice 2 (plan §4.3, PD-3): the model and the operations that turn one state into the next.

const dir = (name: string, children?: ObservedNode[], identity = `1:${name}`): ObservedNode => ({ name, type: "directory", identity, ...(children === undefined ? {} : { children }) });
const file = (name: string, size = 1, indicator = "aaaaaaaaaaaaaaaa"): ObservedNode => ({ name, type: "file", size, indicator });

const model = (): ObservationModel => new ObservationModel(["knowledge"]);
const ops = (value: Operation[]): string[] => value.map((op) => (op.op === "put" ? `put ${op.path}` : op.op === "remove" ? `remove ${op.path}` : op.op === "area" ? `area ${op.area} ${op.presence}` : "clear"));

describe("ObservationModel.applyArea", () => {
  it("states the presence of the area and puts its tree, and nothing else when nothing changed (FR-004)", () => {
    const m = model();
    const tree = dir("knowledge", [dir("a", [file("x.md")]), file("y.md")]);
    expect(ops(m.applyArea("knowledge", "present", tree, undefined))).toEqual(["area knowledge present", "put knowledge"]);
    expect(m.applyArea("knowledge", "present", tree, undefined)).toEqual([]);
  });

  it("reports an absent area without a node, distinct from an empty one", () => {
    const m = model();
    expect(ops(m.applyArea("knowledge", "absent", undefined, undefined))).toEqual(["area knowledge absent"]);
    expect(ops(m.applyArea("knowledge", "present", dir("knowledge", []), undefined))).toEqual(["area knowledge present", "put knowledge"]);
    expect(m.snapshot().get("knowledge")?.node?.children).toEqual([]);
  });

  it("removes what disappeared and puts what is new or changed, by path, and leaves the unchanged alone (AC-003)", () => {
    const m = model();
    m.applyArea("knowledge", "present", dir("knowledge", [dir("a", [file("one.md"), file("two.md")]), file("keep.md")]), undefined);
    const next = dir("knowledge", [dir("a", [file("one.md", 9, "bbbbbbbbbbbbbbbb"), file("three.md")]), file("keep.md")]);
    expect(ops(m.applyArea("knowledge", "present", next, undefined))).toEqual(["remove knowledge/a/two.md", "put knowledge/a/one.md", "put knowledge/a/three.md"]);
  });

  it("reports a rename as the disappearance of the old path and the appearance of the new one, for everything beneath it (FR-016)", () => {
    const m = model();
    m.applyArea("knowledge", "present", dir("knowledge", [dir("old", [file("inner.md")])]), undefined);
    const result = m.applyArea("knowledge", "present", dir("knowledge", [dir("new", [file("inner.md")])]), undefined);
    expect(ops(result)).toEqual(["remove knowledge/old", "put knowledge/new"]);
    expect(m.nodeAt("knowledge/old")).toBeUndefined();
    expect(m.nodeAt("knowledge/new/inner.md")?.type).toBe("file");
  });

  it("replaces a file by a directory and the reverse, at the same name", () => {
    const m = model();
    m.applyArea("knowledge", "present", dir("knowledge", [file("x"), dir("y", [file("z")])]), undefined);
    expect(ops(m.applyArea("knowledge", "present", dir("knowledge", [dir("x", []), file("y")]), undefined))).toEqual(["put knowledge/x", "put knowledge/y"]);
  });

  it("states unreadable, hidden and not-read markers by replacing the node, and the area's incompleteness", () => {
    const m = model();
    m.applyArea("knowledge", "present", dir("knowledge", [dir("d", [file("a")])]), undefined);
    const locked: ObservedNode = { name: "d", type: "directory", identity: "1:d", unreadable: true };
    expect(ops(m.applyArea("knowledge", "present", dir("knowledge", [locked]), { notRead: ["knowledge/z"], more: 2 }))).toEqual(["area knowledge present", "put knowledge/d"]);
    expect(m.snapshot().get("knowledge")?.incomplete).toEqual({ notRead: ["knowledge/z"], more: 2 });
  });

  it("does not put the identity tokens or anything else beyond facts on the wire (FR-002)", () => {
    const wire = toWire(dir("knowledge", [file("a.md", 3, "cccccccccccccccc"), { name: "l", type: "symbolic" }, { name: "o", type: "other" }]));
    expect(JSON.stringify(wire)).not.toMatch(/identity|kept|\d+:/);
    expect(wire.children?.map((c) => Object.keys(c).sort())).toEqual([["indicator", "name", "size", "type"], ["name", "type"], ["name", "type"]]);
  });
});

describe("ObservationModel.applyDirectory", () => {
  const base = (): ObservationModel => {
    const m = model();
    m.applyArea("knowledge", "present", dir("knowledge", [dir("a", [dir("b", [file("deep.md")], "1:b"), file("f.md")], "1:a"), file("top.md")]), undefined);
    return m;
  };

  it("takes a re-examined directory, keeping known unchanged subdirectories as they are", () => {
    const m = base();
    const reexamined = dir("a", [{ name: "b", type: "directory", identity: "1:b", kept: true }, file("f.md", 5, "dddddddddddddddd"), dir("fresh", [file("n.md")], "1:fresh")], "1:a");
    const result = m.applyDirectory("knowledge/a", reexamined, undefined);
    expect(result.needsFull).toBe(false);
    expect(ops(result.ops)).toEqual(["put knowledge/a/f.md", "put knowledge/a/fresh"]);
    expect(m.nodeAt("knowledge/a/b/deep.md")?.type).toBe("file");
  });

  it("asks for a complete examination instead of guessing when a kept subtree is not what was known, or the directory is not in the state, and then changes nothing", () => {
    const m = base();
    const before = JSON.stringify(toWire(m.nodeAt("knowledge") as ObservedNode));
    expect(m.applyDirectory("knowledge/a", dir("a", [{ name: "b", type: "directory", identity: "9:other", kept: true }], "1:a"), undefined).needsFull).toBe(true);
    expect(m.applyDirectory("knowledge/missing", dir("missing", []), undefined).needsFull).toBe(true);
    expect(JSON.stringify(toWire(m.nodeAt("knowledge") as ObservedNode))).toBe(before);
  });

  it("merges the not-read markers of the subtree into the area's, and clears the ones that were read", () => {
    const m = base();
    m.applyArea("knowledge", "present", m.nodeAt("knowledge") as ObservedNode, { notRead: ["knowledge/a/b", "knowledge/elsewhere"], more: 0 });
    const read = m.applyDirectory("knowledge/a", dir("a", [{ name: "b", type: "directory", identity: "1:b", kept: true }, file("f.md")], "1:a"), { notRead: [], more: 0 });
    expect(m.snapshot().get("knowledge")?.incomplete).toEqual({ notRead: ["knowledge/elsewhere"], more: 0 });
    expect(read.ops[0]).toMatchObject({ op: "area", area: "knowledge" });
  });
});

describe("ObservationModel paths", () => {
  it("finds the deepest directory of the state on a notification's path, comparing names only, and none outside the areas", () => {
    const m = model();
    m.applyArea("knowledge", "present", dir("knowledge", [dir("a", [dir("b", [file("f.md")]), file("g.md")])]), undefined);
    expect(m.deepestDirectory("knowledge/a/b/f.md")).toBe("knowledge/a/b");
    expect(m.deepestDirectory("knowledge/a/new/x.md")).toBe("knowledge/a");
    expect(m.deepestDirectory("knowledge/a/g.md/inside")).toBe("knowledge/a");
    expect(m.deepestDirectory("knowledge/A/b")).toBe("knowledge");
    expect(m.deepestDirectory("outside/a")).toBeUndefined();
    expect(m.deepestDirectory("knowledgeX/a")).toBeUndefined();
    expect(m.split("knowledge.md")).toBeUndefined();
  });

  it("has no deepest directory while the area is absent, so the area itself is examined", () => {
    const m = model();
    m.applyArea("knowledge", "absent", undefined, undefined);
    expect(m.deepestDirectory("knowledge/a/b")).toBeUndefined();
  });

  it("empties on clear, once", () => {
    const m = model();
    m.applyArea("knowledge", "present", dir("knowledge", []), undefined);
    expect(m.clear()).toEqual([{ op: "clear" }]);
    expect(m.clear()).toEqual([]);
    expect(m.snapshot().size).toBe(0);
  });
});
