import { describe, expect, it } from "vitest";
import type { AreaViewNode, Snapshot } from "@rdd-toolkit/core/browser";
import { versionsNow } from "../../src/workbench/index.js";
import { outlineOf, type Row } from "../../src/workbench/outline.js";
import { factsOf } from "../../src/world/facts.js";
import { worldOfArea } from "../../src/world/city.js";
import { base } from "../fixtures/snapshot/snapshots.js";

// Story v3.2/002, slice 2 (FR-020, AC-018): which versions the Workbench names at its top, from what was observed and recorded.

type Released = string | null | { readonly no: "invalid" };
const ref = (name: string) => ({ name, path: `knowledge/ongoing/${name}` });
/** A project whose version folders are these, each with its recorded status and date. */
function project(versions: Readonly<Record<string, readonly [status: "Released" | "In Development" | { no: "invalid" }, released: Released]>>): Snapshot {
  const folder = (name: string, children: readonly AreaViewNode[]): AreaViewNode => ({ name, type: "directory", children });
  const names = Object.keys(versions).sort();
  return {
    ...base(),
    knowledge: { presence: "present", node: folder("knowledge", [folder("ongoing", names.map((name) => folder(name, [{ name: `${name}.md`, type: "file", size: 12 }])))]) },
    records: { type: "records", status: "read", development: false, stories: [], versions: names.map((name) => ({ path: ref(name).path, status: versions[name]![0], released: versions[name]![1], issues: { open: 0 }, blockers: { open: 0 } })) },
  } as Snapshot;
}

describe("the versions at the top of the Workbench", () => {
  it("are those recorded in development, one or several, and the latest release with its date", () => {
    expect(versionsNow(true, base())).toEqual({ development: [ref("v2")], latest: { kind: "known", versions: [ref("v1")], date: "2026-03-04", incomplete: false } });
    expect(versionsNow(true, project({ v1: ["In Development", null], v2: ["In Development", null] }))).toEqual({ development: [ref("v1"), ref("v2")], latest: { kind: "none" } });
  });

  it("name every version of a tie, say when a date is missing, and name none when no date can be read", () => {
    expect(versionsNow(true, project({ v1: ["Released", "2026-03-04"], v2: ["Released", "2026-03-04"], v3: ["Released", "2026-01-01"] })).latest).toEqual({ kind: "known", versions: [ref("v1"), ref("v2")], date: "2026-03-04", incomplete: false });
    expect(versionsNow(true, project({ v1: ["Released", "2026-03-04"], v2: ["Released", { no: "invalid" }] })).latest).toMatchObject({ kind: "known", versions: [ref("v1")], incomplete: true });
    expect(versionsNow(true, project({ v1: ["Released", null] })).latest).toEqual({ kind: "undetermined" });
  });

  it("are none while nothing is presented, observed or recorded, and a status that cannot be read counts as neither", () => {
    const none = { development: [], latest: { kind: "none" } };
    expect(versionsNow(false, base())).toEqual(none);
    expect(versionsNow(true, undefined)).toEqual(none);
    for (const status of ["pending", "unsupported", "failed"] as const) expect(versionsNow(true, { ...base(), records: { type: "records", status } })).toEqual(none);
    expect(versionsNow(true, project({ v1: [{ no: "invalid" }, "2026-03-04"] }))).toEqual(none);
    // a snapshot that breaks its contract, in whatever way, names none and does not fail
    for (const broken of [{}, { ...base(), snapshot: 2 }, { ...base(), records: undefined }, { ...base(), knowledge: null }]) expect(versionsNow(true, broken as never)).toEqual(none);
  });
});

describe("the latest release in the tree (FR-020; found after slice 12)", () => {
  const shown = (given: Snapshot): { rows: Array<[string, string | undefined]>; notes: Row["notes"] } => {
    const rows = outlineOf(worldOfArea(true, given.knowledge as never, factsOf(given.records), false), { area: given.knowledge as never, unfolded: new Set(["knowledge/ongoing"]), readme: false });
    return { rows: rows.filter(({ kind }) => kind === "version").map(({ name, latest }) => [name, latest]), notes: rows[0]?.notes };
  };
  const UNSURE = "Some release dates cannot be read, so “latest” may be incomplete.";

  it("is said on the row of the one version that has the latest date, whatever its name", () => {
    expect(shown(project({ v1: ["Released", "2026-03-04"], v2: ["Released", "2026-01-01"], v3: ["In Development", null] }))).toEqual({ rows: [["v3", undefined], ["v2", undefined], ["v1", "the latest release"]], notes: undefined });
  });
  it("is said on the row of every version of a tie, which are named together", () => {
    const tie = "latest releases: v1 and v2";
    expect(shown(project({ v1: ["Released", "2026-03-04"], v2: ["Released", "2026-03-04"], v3: ["Released", "2026-01-01"] }))).toEqual({ rows: [["v3", undefined], ["v2", tie], ["v1", tie]], notes: undefined });
  });
  it("is not sure when a released version's date cannot be read, and is said on no row when none can: a sentence under Ongoing says so, and nothing is guessed", () => {
    expect(shown(project({ v1: ["Released", "2026-03-04"], v2: ["Released", { no: "invalid" }] }))).toEqual({ rows: [["v2", undefined], ["v1", "the latest release"]], notes: [UNSURE] });
    expect(shown(project({ v1: ["Released", null], v2: ["Released", { no: "invalid" }] }))).toEqual({ rows: [["v2", undefined], ["v1", undefined]], notes: ["The latest release cannot be determined."] });
  });
  it("is not spoken of when nothing is released or the records do not say", () => {
    const none = (given: Snapshot): void => { const { rows, notes } = shown(given); expect(rows.every(([, latest]) => latest === undefined)).toBe(true); expect((notes ?? []).join()).not.toContain("latest"); };
    none(project({ v1: ["In Development", null] }));
    none(project({ v1: [{ no: "invalid" }, "2026-03-04"] }));
    for (const status of ["pending", "unsupported", "failed"] as const) none({ ...project({ v1: ["Released", "2026-03-04"] }), records: { type: "records", status } } as Snapshot);
  });
});
