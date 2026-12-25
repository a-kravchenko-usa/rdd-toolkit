import { describe, expect, it } from "vitest";
import { actionBeside, activate, captionOf, cityOf, cityOfId, follow, lightable, listOf, objectOf, ongoingCity, roleOf, levelOf, type CityState } from "../../src/world/city.js";
import { initialFacts, type Facts, type VersionFacts } from "../../src/world/facts.js";
import type { Entry, ObservationView } from "../../src/world/view.js";

// Story v2/010, slice 3 (VC-08; FR-005, FR-007 to FR-009; AC-005, AC-007 to AC-009): where the actions stand, on model fixtures.

const file = (name: string): Entry => ({ name, type: "file", size: 10 });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const story = (name: string): Entry => dir(name, file(`${name}.md`), file("01-spec.md"));
const version = (name: string, ...more: Entry[]): Entry => dir(name, file(`${name}.md`), dir("stories", story("001-a"), dir("000-migration", file("000-migration.md"))), ...more);
const ongoing = dir("ongoing", version("v1"), version("v2", dir("fixes", dir("Q-1-x", file("01-problem.md")))), version("v3"));

const view: ObservationView = { status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [], areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", ongoing) } }] };
const P = (...names: string[]): string => ["knowledge/ongoing", ...names].join("/");
const read = (status: Record<string, string | { no: "missing" | "unreadable" | "invalid" | "ambiguous" }>): Facts => ({
  kind: "read",
  development: false,
  versions: Object.fromEntries(Object.entries(status).map(([name, value]) => [P(name), { status: value as VersionFacts["status"], released: null, issues: { open: 0 }, blockers: { open: 0 } }])),
  stories: {},
});
const FACTS = read({ v1: "Released", v2: "In Development", v3: { no: "ambiguous" } });
const city = (facts: Facts = FACTS): CityState => cityOf(view, ongoingCity(facts));
const ids = (state: CityState, ...path: string[]): string[] => (levelOf(state, path) ?? []).map((entry) => entry.id);
const actionsAt = (state: CityState, ...path: string[]): string[] => ids(state, ...path).filter((id) => id.startsWith("@action/"));
const newStoryOf = (facts: Facts, v: string): string[] => actionsAt(city(facts), v, "stories");

describe("the Ghost Building stands only in versions recorded In Development (FR-005, AC-005)", () => {
  it("stands at the end of that version's stories folder, and of no other", () => {
    expect(ids(city(), "v2", "stories").at(-1)).toBe("@action/new-story/v2");
    expect(newStoryOf(FACTS, "v1")).toEqual([]);
    expect(newStoryOf(FACTS, "v3")).toEqual([]);
    expect(objectOf(city(), "@action/new-story/v2")).toEqual({ kind: "ghost-building" });
  });

  it("says in words why none stands: released, another word, or no information of any kind", () => {
    const words = (facts: Facts, v: string): string | undefined => captionOf(city(facts), [v, "stories"], null).find((line) => line.startsWith("No New Story action"));
    expect(words(FACTS, "v1")).toBe("No New Story action: v1 is recorded Released.");
    expect(words(FACTS, "v2")).toBeUndefined();
    expect(words(FACTS, "v3")).toBe("No New Story action: v3's status cannot be read.");
    expect(words(read({ v2: "Paused" }), "v2")).toBe("No New Story action: v2 is recorded Paused.");
    for (const facts of [initialFacts(), { kind: "failed" } as Facts, { kind: "unsupported" } as Facts, read({})]) {
      expect(newStoryOf(facts, "v2")).toEqual([]);
      expect(words(facts, "v2")).toBe("No New Story action: v2's status cannot be read.");
    }
    // nowhere but in a stories level
    for (const path of [[], ["v1"], ["v1", "stories", "001-a"]]) expect(captionOf(city(), path, null).join(" ")).not.toContain("No New Story action");
  });
});

describe("the launchpad stands at Ongoing's root, the unbuilt repair workshop in its version (FR-008; Story v3.1.1/004, FR-001 to FR-004)", () => {
  const NOWHERE = [initialFacts(), { kind: "failed" } as Facts, { kind: "unsupported" } as Facts, read({}), read({ v2: "Released" }), read({ v2: "Paused" }), read({ v2: { no: "unreadable" } })];

  it("the launchpad is the root's only action, after everything observed, with records or without", () => {
    for (const facts of [FACTS, ...NOWHERE]) expect(actionsAt(city(facts))).toEqual(["@action/new-version"]);
    expect(ids(city()).at(-1)).toBe("@action/new-version");
    expect(objectOf(city(), "@action/new-version")).toEqual({ kind: "launchpad" });
  });

  it("the workshop stands last in the level of a version recorded In Development, and in no other level", () => {
    expect(actionsAt(city(), "v2")).toEqual(["@action/fix/v2"]);
    expect(ids(city(), "v2").at(-1)).toBe("@action/fix/v2");
    expect(objectOf(city(), "@action/fix/v2")).toEqual({ kind: "unbuilt-workshop" });
    for (const path of [["v1"], ["v3"], ["v2", "stories", "001-a"], ["v2", "fixes"]]) expect(actionsAt(city(), ...path), path.join("/")).toEqual([]);
    for (const facts of NOWHERE) for (const v of ["v1", "v2", "v3"]) expect(actionsAt(city(facts), v), `${JSON.stringify(facts)} ${v}`).toEqual([]);
  });

  it("each of several versions in development has its own, for that version", () => {
    const both = city(read({ v1: "In Development", v2: "In Development" }));
    for (const v of ["v1", "v2"]) {
      expect(actionsAt(both, v)).toEqual([`@action/fix/${v}`]);
      expect(activate(both, `@action/fix/${v}`)).toEqual({ kind: "action", request: { command: "rdd-fix", target: { kind: "version", path: P(v) } } });
    }
  });

  it("the level says in one sentence why neither it nor Release stands there, and says nothing where they do", () => {
    const why = (facts: Facts, v: string): string | undefined => captionOf(city(facts), [v], null).find((line) => line.startsWith("No release or defect action"));
    expect(why(FACTS, "v1")).toBe("No release or defect action: v1 is recorded Released.");
    expect(why(FACTS, "v3")).toBe("No release or defect action: v3's status cannot be read.");
    expect(why(read({ v2: "Paused" }), "v2")).toBe("No release or defect action: v2 is recorded Paused.");
    expect(why(FACTS, "v2")).toBeUndefined();
  });

  it("offers a real repair workshop's defect command beside it for its version, only while that is recorded In Development, and draws no workshop for a folder that does not exist (FR-022)", () => {
    expect(actionBeside(city(), P("v2", "fixes"))).toEqual({ command: "rdd-fix", target: { kind: "version", path: P("v2") } });
    for (const facts of NOWHERE) expect(actionBeside(city(facts), P("v2", "fixes")), JSON.stringify(facts)).toBeUndefined();
    expect(objectOf(city(), P("v2", "fixes"))).toEqual({ kind: "repair-workshop" });
    expect(actionBeside(city(), P("v2", "stories"))).toBeUndefined();
    expect(activate(city(), P("v2", "fixes")).kind).toBe("enter");
    expect(ids(city(), "v1").join(" ")).not.toContain("fixes");
  });
});

describe("an action is no entry (FR-009, AC-009)", () => {
  it("is named as an action with its command, asks for the composer and is never entered or opened", () => {
    const labels = (...path: string[]): string[] => listOf(city(), path, undefined).map((item) => item.label);
    expect(labels().at(-1)).toBe("New Version: action, starts /rdd-register-version");
    expect(labels().join(" ")).not.toContain("Report a defect");
    expect(labels("v2").at(-1)).toBe("Report a defect: action, starts /rdd-fix");
    expect(labels("v2", "stories").at(-1)).toBe("New Story: action, starts /rdd-specify");
    expect(activate(city(), "@action/new-story/v2")).toEqual({ kind: "action", request: { command: "rdd-specify", target: { kind: "stories", path: P("v2", "stories") } } });
    expect(activate(city(), "@action/new-version")).toEqual({ kind: "action", request: { command: "rdd-register-version", target: { kind: "none", path: null } } });
    expect(activate(city(), "@action/fix/v2")).toEqual({ kind: "action", request: { command: "rdd-fix", target: { kind: "version", path: P("v2") } } });
    expect(levelOf(city(), ["@action", "fix"])).toBeUndefined();
    expect(levelOf(city(), ["@action", "fix", "v2"])).toBeUndefined();
    for (const id of ["@action/new-version", "@action/fix/v2", "@action/new-story/v2"]) {
      expect(roleOf(city(), id)).toBe("action");
      expect(cityOfId(id)).toBe("ongoing");
    }
  });

  it("counts towards no folder's volume: every folder's documents are the same with and without the actions", () => {
    const volumes = (state: CityState, ...path: string[]): unknown[] => (levelOf(state, path) ?? []).filter((entry) => !entry.id.startsWith("@action/") && entry.kind === "folder").map((entry) => (entry.kind === "folder" ? [entry.id, entry.docs] : []));
    expect(volumes(city(), "v2")).toEqual(volumes(city(initialFacts()), "v2"));
    expect(volumes(city())).toEqual(volumes(city(initialFacts())));
    const action = (levelOf(city(), ["v2"]) ?? []).find((entry) => entry.id === "@action/fix/v2");
    expect(action).toMatchObject({ kind: "folder", docs: 0 });
  });
});

describe("a version's empty stories folder opens for its first Story (FR-005; PO decision of 2026-12-13)", () => {
  const fresh = (name: string): Entry => dir(name, file(`${name}.md`), dir("stories"), dir("fixes"), dir("notes"));
  const cityWith = (facts: Facts, ...versions: Entry[]): CityState =>
    cityOf({ ...view, areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", dir("ongoing", ...versions)) } }] }, ongoingCity(facts));
  const stories = P("v4", "stories");
  const developing = read({ v4: "In Development" });

  it("is entered where the version is recorded In Development, and holds the New Story action alone", () => {
    const state = cityWith(developing, fresh("v4"));
    expect(activate(state, stories)).toEqual({ kind: "enter", path: ["v4", "stories"] });
    expect(ids(state, "v4", "stories")).toEqual(["@action/new-story/v4"]);
    expect(listOf(state, ["v4", "stories"], undefined).map((item) => item.label)).toEqual(["New Story: action, starts /rdd-specify"]);
    expect(activate(state, "@action/new-story/v4")).toEqual({ kind: "action", request: { command: "rdd-specify", target: { kind: "stories", path: stories } } });
    expect(captionOf(state, ["v4", "stories"], null).join(" ")).not.toContain("No New Story action");
    // it is still an empty folder in its words and its look
    expect(listOf(state, ["v4"], undefined).find((item) => item.id === stories)?.label).toBe("stories, Stories folder, empty");
    expect(lightable(state, stories)).toBe(false);
  });

  it("stays closed where no New Story action stands: released, another word, unreadable or unread status", () => {
    for (const facts of [read({ v4: "Released" }), read({ v4: "Paused" }), read({ v4: { no: "unreadable" } }), read({}), initialFacts()]) {
      const state = cityWith(facts, fresh("v4"));
      expect(activate(state, stories)).toEqual({ kind: "none" });
      expect(levelOf(state, ["v4", "stories"])).toBeUndefined();
    }
  });

  it("opens no other empty folder, and no stories folder whose contents are unknown", () => {
    const state = cityWith(developing, fresh("v4"));
    for (const name of ["fixes", "notes"]) {
      expect(activate(state, P("v4", name)), name).toEqual({ kind: "none" });
      expect(levelOf(state, ["v4", name]), name).toBeUndefined();
    }
    const unread = cityWith(developing, dir("v4", file("v4.md"), { name: "stories", type: "directory", unreadable: true }));
    expect(activate(unread, stories)).toEqual({ kind: "none" });
  });

  it("keeps the user in it while the action stands, and takes them back with words when it no longer does", () => {
    const place = { path: ["v4", "stories"], selectedId: null, centerIndex: 0 };
    const open = cityWith(developing, fresh("v4"));
    const withStory = cityWith(developing, dir("v4", file("v4.md"), dir("stories", story("001-a")), dir("fixes"), dir("notes")));
    expect(follow(withStory, open, place).kind).toBe("stay");
    expect(follow(open, cityWith(read({ v4: "Released" }), fresh("v4")), place)).toEqual({ kind: "move", to: ["v4"], notice: "stories has no entries." });
  });
});

describe("Ongoing's root action (moved from Studio's `commands/layout.test.tsx`, Story v3/005, Slice 10)", () => {
  it("is one: New Version stands in the root level, and Report a defect in its version (Story v3.1.1/004)", () => {
    expect(ongoingCity().actions?.([], undefined).map((action) => action.name)).toEqual(["New Version"]);
  });
});
