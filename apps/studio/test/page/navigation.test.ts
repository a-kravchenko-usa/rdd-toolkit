import { describe, expect, it } from "vitest";
import { Navigation, addressOf, parseAddress } from "../../src/page/documents/navigation";
import type { HistoryEnvironment } from "../../src/page/documents/navigation";

// Story v2/005, slice 6 (FR-034, PD-6e; AC-004, AC-042): the address and history of the workspace.

function environment() {
  const entries: Array<{ state: unknown; hash: string }> = [{ state: null, hash: "" }];
  let index = 0;
  const listeners = new Set<() => void>();
  const env: HistoryEnvironment = {
    state: () => entries[index]?.state,
    hash: () => entries[index]?.hash ?? "",
    push: (state, hash) => void entries.splice(++index, entries.length, { state, hash }),
    replace: (state, hash) => void (entries[index] = { state, hash }),
    onPop: (callback) => (listeners.add(callback), () => void listeners.delete(callback)),
  };
  return { env, entries, go: (delta: number) => { index += delta; for (const listener of listeners) listener(); }, current: () => entries[index] };
}

describe("the address of a view", () => {
  it("is `#doc=<path>` with an optional anchor, round-trips every path, and never carries a credential", () => {
    expect(addressOf({ path: "knowledge/a b/c.md", anchor: "3-registries" })).toBe("#doc=knowledge%2Fa%20b%2Fc.md&anchor=3-registries");
    for (const path of ["knowledge/a.md", "knowledge/café ü/x&y=z#w.md", "ROOT-NOTES.md"]) expect(parseAddress(addressOf({ path, anchor: "x y" }))).toEqual({ path, anchor: "x y" });
    expect(parseAddress("#doc=")).toBeUndefined();
    expect(parseAddress("#other=1")).toBeUndefined();
    expect(parseAddress("#doc=%E0%A4%A")).toBeUndefined();
    expect(addressOf({ path: "x.md" })).not.toMatch(/key|ticket|capability|rdd-terminal-claim/);
  });
});

describe("history", () => {
  it("restores the document, mode and position on back, forward and reload of an entry this page wrote for this instance", () => {
    const { env, go, current } = environment();
    const navigation = new Navigation(env, "inst1");
    navigation.push({ path: "knowledge/a.md", mode: "preview", position: 3 });
    navigation.push({ path: "knowledge/b.md", anchor: "sec", mode: "source", position: 40 });
    const seen: Array<unknown> = [];
    navigation.onPop((location) => seen.push(location));
    go(-1);
    go(1);
    expect(seen).toEqual([{ path: "knowledge/a.md", anchor: undefined, mode: "preview", position: 3 }, { path: "knowledge/b.md", anchor: "sec", mode: "source", position: 40 }]);
    expect(navigation.current()).toEqual({ path: "knowledge/b.md", anchor: "sec", mode: "source", position: 40 });
    expect(JSON.stringify(current())).not.toMatch(/ticket|capability|key=/);
  });

  it("opens nothing from a hand-typed fragment, from another instance's entry, or from a state that does not match the address (AC-004, PD-6e)", () => {
    const { env, entries } = environment();
    const navigation = new Navigation(env, "inst1");
    entries[0] = { state: null, hash: "#doc=knowledge%2Fa.md" };
    expect(navigation.current()).toBeUndefined();
    entries[0] = { state: { rdd: "other", path: "knowledge/a.md" }, hash: "#doc=knowledge%2Fa.md" };
    expect(navigation.current()).toBeUndefined();
    entries[0] = { state: { rdd: "inst1", path: "knowledge/a.md" }, hash: "#doc=knowledge%2Fb.md" };
    expect(navigation.current()).toBeUndefined();
    entries[0] = { state: { rdd: "inst1", path: "knowledge/a.md" }, hash: "#doc=knowledge%2Fa.md" };
    expect(navigation.current()).toEqual({ path: "knowledge/a.md", anchor: undefined, mode: undefined, position: undefined });
  });
});
