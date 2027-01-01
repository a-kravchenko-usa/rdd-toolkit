import { describe, expect, it } from "vitest";
import type { Snapshot } from "@rdd-toolkit/core/browser";
import { COMMAND_IDS, guidanceFor, superstoryGuidance, unavailableWords, type Commands } from "../../src/commands/index.js";
import { worldOfArea } from "../../src/world/city.js";
import { factsOf } from "../../src/world/facts.js";
import { ongoingActions, releaseOf } from "../../src/world/ongoing.js";
import type { AreaView } from "../../src/world/view.js";
import { actionsOf, outlineOf, usualOf, type ActionRules, type Row, type RowActions } from "../../src/workbench/index.js";
import { V, everything, generated } from "./project.js";

// Story v3.2/002, slice 7 (VC-02 in part; FR-036, FR-037, FR-056; AC-034, AC-048): every command on the row of the thing it concerns, exactly where the world offers it, and where it does not with the
// world's reason. The world's own functions are the oracle.

const never = (): undefined => undefined;
const rulesOf = (project: Snapshot, unavailable: ActionRules["unavailable"] = never): ActionRules => {
  const world = worldOfArea(true, project.knowledge as AreaView, factsOf(project.records), false);
  return { world, unavailable, guidance: (story) => guidanceFor(world.facts, story, unavailable), superstoryGuidance: (path, outOfDate) => superstoryGuidance(world.facts, path, outOfDate, unavailable) };
};
/** Every row, with everything unfolded. */
const rowsOf = (project: Snapshot, { world }: ActionRules): readonly Row[] => {
  const unfolded = new Set<string>();
  let rows: readonly Row[] = [];
  for (let depth = 0; depth < 8; depth++) {
    rows = outlineOf(world, { area: project.knowledge as AreaView, unfolded, readme: true });
    for (const row of rows) if (row.unfolded !== undefined) unfolded.add(row.path);
  }
  return rows;
};
const all = (project: Snapshot, unavailable?: ActionRules["unavailable"]): Array<readonly [Row, RowActions]> => {
  const rules = rulesOf(project, unavailable);
  return rowsOf(project, rules).flatMap((row) => { const actions = actionsOf(row, rules); return actions === undefined ? [] : [[row, actions] as const]; });
};
const at = (found: ReturnType<typeof all>, path: string): RowActions => found.find(([row]) => row.path === path && row.kind !== "stage")![1];
const said = (actions: RowActions): string[] => actions.items.map(({ label, withheld, why }) => `${label}${withheld ? ` withheld: ${String(why)}` : ""}`);

describe("the actions of a row", () => {
  const found = all(everything());

  it("are on Ongoing, on versions, Superstories and Stories, and on nothing else", () => {
    expect([...new Set(found.map(([{ kind }]) => kind))].sort()).toEqual(["area", "story", "superstory", "version"]);
    expect(found.filter(([{ kind }]) => kind === "area").map(([{ path }]) => path)).toEqual(["knowledge/ongoing"]);
  });

  it("start each of the twelve commands, from its own target", () => {
    expect([...new Set(found.flatMap(([, { items }]) => items.map(({ request }) => request.command)))].sort()).toEqual([...COMMAND_IDS].sort());
    for (const [row, { items }] of found) for (const { request } of items) expect(request.target.path === null ? "knowledge/ongoing" : request.target.path.replace(row.kind === "version" ? /\/stories$/ : /$^/, "")).toBe(row.path);
  });

  it("are a version's own, or stay with the reason that the world gives", () => {
    expect(said(at(found, V))).toEqual(["New Story", "Report a defect", "Release", "Rename Version"]);
    const released = "withheld: v1 is recorded Released";
    expect(said(at(found, "knowledge/ongoing/v1"))).toEqual([`New Story ${released}`, `Report a defect ${released}`, `Release ${released}`, `Rename Version ${released}`]);
    expect(at(found, "knowledge/ongoing/v1").note).toBe("v1 is recorded Released: nothing starts here.");
    expect(said(at(found, "knowledge/ongoing/vX"))[0]).toBe("New Story withheld: vX's status cannot be read");
  });

  it("are a Superstory's and a Story's guidance, whole", () => {
    expect(said(at(found, `${V}/stories/003-suite`))).toEqual(["New Story in it", "Change this Superstory", "Refresh the parts table"]);
    expect(at(found, `${V}/stories/003-suite`).note).toContain("parts");
    const story = at(found, `${V}/stories/001-lantern`);
    expect(story.items.map(({ label, suggested }) => [label, suggested])).toEqual([["Specify", false], ["Plan", false], ["Sandbox", false], ["Tasks", false], ["Implement", true], ["Reconcile", false]]);
    expect(story.items[0]).toMatchObject({ withheld: true, why: "approved: corrections go through Plan", name: "Run Specify for 001-lantern: starts /rdd-specify; unavailable: approved: corrections go through Plan" });
    expect(story.items[1]).toMatchObject({ withheld: false, why: "Needs you: implementation has begun", name: "Run Plan for 001-lantern: starts /rdd-plan; needs your direction: implementation has begun" });
    expect(story.items[4]).toMatchObject({ withheld: false, name: "Run Implement for 001-lantern: starts /rdd-implement; suggested: Implement is recorded In Progress" });
    expect(story.note).toBe("Suggested: continue Implement");
  });

  it("stay with today's reason when a command is not available at all", () => {
    const none: Commands = { type: "commands", status: "unavailable", reason: "no-integration" } as Commands;
    for (const [, { items }] of all(everything(), (command) => unavailableWords(command, none))) for (const item of items) expect([item.withheld, item.why]).toEqual([true, unavailableWords(item.request.command, none)]);
  });

  it("draw one: the suggested, else the first that can be started; the others stand behind one key", () => {
    const usual = (path: string): string | undefined => usualOf(at(found, path)).usual?.label;
    expect([usual("knowledge/ongoing"), usual(V), usual("knowledge/ongoing/v1"), usual(`${V}/stories/003-suite`)]).toEqual(["New Version", "New Story", undefined, "New Story in it"]);
    for (const [, actions] of found) {
      const { usual: one, others } = usualOf(actions);
      expect(others.length + (one === undefined ? 0 : 1)).toBe(actions.items.length);
      expect(one?.withheld).not.toBe(true);
    }
  });
});

describe("in 300 generated projects", () => {
  it("an action can be started exactly where the world offers it, with the same request", () => {
    let compared = 0;
    for (let seed = 0; seed < 300; seed++) {
      const project = generated(seed);
      const rules = rulesOf(project);
      const { world } = rules;
      const offered = ongoingActions(world.facts);
      for (const row of rowsOf(project, rules)) {
        const actions = actionsOf(row, rules);
        if (actions === undefined) continue;
        const open = actions.items.filter(({ withheld }) => !withheld).map(({ request }) => JSON.stringify(request));
        const names = row.path.split("/").slice(2);
        const rec = (kind: string) => ({ kind }) as never;
        if (row.kind === "version") {
          const folder = world.ongoing.kind === "city" && world.ongoing.city.info.get(`${row.path}/stories`)?.rec?.kind === "stories";
          const release = releaseOf(world.facts)(names);
          const theirs = [...(folder ? offered([...names, "stories"], rec("stories")) : []), ...offered(names, rec("version"))].map(({ request }) => JSON.stringify(request));
          const rename = JSON.stringify({ command: "rdd-rename-version", target: { kind: "version", path: row.path } });
          expect(open, `${String(seed)} ${row.path}`).toEqual([...theirs, ...(release === undefined ? [] : [JSON.stringify(release.request), rename])]);
          compared++;
        }
        if (row.kind === "superstory") {
          expect(open.filter((request) => request.includes("rdd-specify")), `${String(seed)} ${row.path}`).toEqual(offered(names, rec("superstory")).map(({ request }) => JSON.stringify(request)));
          compared++;
        }
        for (const { withheld, why } of actions.items) expect(!withheld || (why ?? "") !== "").toBe(true);
      }
    }
    expect(compared).toBeGreaterThan(200);
  });
});
