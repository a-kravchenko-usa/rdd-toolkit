import type { AreaViewNode, Snapshot } from "@rdd-toolkit/core/browser";
import { base } from "../fixtures/snapshot/snapshots.js";

// Story v3.2/002: synthetic projects for the Workbench's tests, one with every kind of entry and state, and any number of generated ones. Names are invented.

export const folder = (name: string, children: readonly AreaViewNode[] = []): AreaViewNode => ({ name, type: "directory", children });
export const file = (name: string, size = 12): AreaViewNode => ({ name, type: "file", size });
export const V = "knowledge/ongoing/v2";
const REASONS = ["missing", "unreadable", "invalid", "ambiguous"] as const;
const TERMS = ["Not Started", "In Progress", "Awaiting Approval", "Completed"] as const;

export const snapshot = (ongoing: readonly AreaViewNode[] | undefined, fundamental: readonly AreaViewNode[] | undefined, records: object): Snapshot =>
  ({
    ...base(),
    knowledge: { presence: "present", node: folder("knowledge", [...(fundamental === undefined ? [] : [folder("fundamental", fundamental)]), ...(ongoing === undefined ? [] : [folder("ongoing", ongoing)])]) },
    records: { type: "records", status: "read", development: false, versions: [], stories: [], ...records },
  }) as Snapshot;

const version = (path: string, status: unknown, released: unknown = null, issues: unknown = { open: 0 }, blockers: unknown = { open: 0 }) => ({ path, status, released, issues, blockers });
const DONE = ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"];

/** Every kind of entry and state that the world knows. */
export const everything = (): Snapshot =>
  snapshot(
    [
      folder("v1", [file("v1.md"), file("ISSUES.md"), folder("stories", [folder("001-first", [file("001-first.md"), file("01-spec.md")])])]),
      folder("v10", [file("v10.md"), folder("stories", [file(".gitkeep", 0)])]),
      folder("v2", [
        folder("fixes", [folder("Q-001-slow", [file("notes.md")])]),
        folder("stories", [
          folder("000-migration", [file("000-migration.md")]),
          folder("001-lantern", [folder("notes", [file("a.md"), file("b.txt")]), file("001-lantern.md"), file("01-spec.md"), file("02-plan.md"), file("02b-sandbox-notes.md"), file("03-implementation-log.md"), file("03-tasks.md"), file("04-reconcile.md"), file("data.json"), file("other.md")]),
          folder("002-bare", []),
          folder("003-suite", [folder("001-pool", [file("001-pool.md")]), folder("002-metrics", [file("002-metrics.md"), file("01-spec.md")]), file("003-suite.md")]),
          folder("004-broken", [file("004-broken.md")]),
          folder("005-lost", [folder("001-inner", [file("001-inner.md")])]),
          file("README.md"),
        ]),
        file("ISSUES.md"), file("RELEASE-BLOCKERS.md"), file("plan.txt"), file("v2.md"),
      ]),
      folder("v9", [file("v9.md")]),
      folder("vX", [file("vX.md")]),
      folder("not-a-version", [file("x.md")]),
      { name: "closed", type: "directory", unreadable: true },
      { name: "deep", type: "directory" },
      { name: "link", type: "symbolic" },
      file("stray.md"),
    ],
    [folder("product", [file("overview.md")]), folder("show-runners", []), file("README.md")],
    {
      versions: [
        version("knowledge/ongoing/v1", "Released", "2026-03-04"), version("knowledge/ongoing/v10", "In Development"), version(V, "In Development", null, { open: 2, unknownRows: "ambiguous" }, { open: 1 }),
        version("knowledge/ongoing/v9", "Released", { no: "invalid" }, { no: "missing" }, { no: "unreadable" }), version("knowledge/ongoing/vX", { no: "ambiguous" }, null, { open: 0, unknownRows: "invalid" }),
      ],
      stories: [
        { path: "knowledge/ongoing/v1/stories/001-first", stages: DONE, slices: { no: "missing" } },
        { path: `${V}/stories/001-lantern`, stages: ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"], slices: [true, true, false] },
        { path: `${V}/stories/002-bare`, stages: [0, 1, 2, 3, 4, 5].map(() => ({ no: "missing" })), slices: { no: "missing" } },
        { path: `${V}/stories/003-suite/001-pool`, stages: DONE, slices: [true] },
        { path: `${V}/stories/003-suite/002-metrics`, stages: ["Completed", "Awaiting Approval", "Not Started", "Not Started", "Not Started", "Not Started"], slices: { no: "missing" } },
        { path: `${V}/stories/004-broken`, stages: ["Completed", { no: "invalid" }, "Not Started", "Not Started", "Not Started", "Not Started"], slices: { no: "missing" } },
        { path: `${V}/stories/005-lost`, stages: [0, 1, 2, 3, 4, 5].map(() => ({ no: "missing" })), slices: { no: "missing" }, hub: "missing" },
      ],
      superstories: [
        {
          path: `${V}/stories/003-suite`, closed: null,
          parts: [
            { part: { number: "001", name: "pool" }, status: "Completed" }, { part: { number: "002", name: "metrics" }, status: "Paused" }, { part: { number: "003", name: "boards" }, status: "Proposed" },
            { part: { number: "004", name: "alerts" }, status: "Not Started" }, { part: { no: "invalid" }, status: "Not Started" },
          ],
        },
      ],
    },
  );

/** A project of its own for each seed: folders, files, versions, Stories and records in any combination. */
export function generated(seed: number): Snapshot {
  let state = (seed + 1) * 2654435761;
  const next = (below: number): number => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) ^ Math.imul(state ^ (state >>> 13), 3266489909);
    return (state >>> 0) % below;
  };
  const pick = <T,>(from: readonly T[]): T => from[next(from.length)]!;
  const some = <T,>(from: readonly T[], keep: number): T[] => from.filter(() => next(10) < keep);
  const reason = () => ({ no: pick(REASONS) });
  const sorted = (nodes: AreaViewNode[]): AreaViewNode[] => nodes.sort((a, b) => (a.name < b.name ? -1 : 1));
  const generic = (depth: number): AreaViewNode[] =>
    sorted(some(["alpha", "beta", "gamma"], 5).map((name): AreaViewNode => (next(8) === 0 ? { name, type: "directory", ...(next(2) === 0 ? { unreadable: true } : {}) } : folder(name, depth > 0 ? generic(depth - 1) : []))).concat(some(["one.md", "two.txt", ".gitkeep", "three.md"], 5).map((name) => file(name, name === ".gitkeep" ? next(2) : 9)), next(9) === 0 ? [{ name: "link", type: "symbolic" } as AreaViewNode] : []));
  const [versions, stories, superstories]: [object[], object[], object[]] = [[], [], []];
  const story = (path: string, name: string, deep: boolean): AreaViewNode => {
    const at = `${path}/${name}`;
    if (deep && next(4) === 0) {
      const parts = some(["001-pool", "002-metrics", "003-boards"], 7);
      const rows = ["001-pool", "002-metrics", "003-boards", "004-alerts"].map((part) => ({ part: next(9) === 0 ? reason() : { number: part.slice(0, 3), name: part.slice(4) }, status: next(9) === 0 ? reason() : pick(["Proposed", "Not Started", "In Progress", "Paused", "Completed", "Removed"]) }));
      superstories.push({ path: at, closed: pick([null, "2026-05-05", reason()]), parts: next(8) === 0 ? reason() : rows });
      return folder(name, sorted([...parts.map((part) => story(at, part, false)), file(`${name}.md`)]));
    }
    if (next(10) > 0) stories.push({ path: at, stages: [0, 1, 2, 3, 4, 5].map((stage) => (next(12) === 0 ? reason() : stage === 2 && next(3) === 0 ? "Skipped" : pick(TERMS))), slices: next(3) === 0 ? reason() : some([true, false, true], 8) });
    return folder(name, sorted([...some([`${name}.md`, "01-spec.md", "02-plan.md", "02b-sandbox-notes.md", "03-tasks.md", "03-implementation-log.md", "04-reconcile.md", "more.md", "data.json"], 6).map((one) => file(one)), ...(next(4) === 0 ? [folder("notes", generic(0))] : [])]));
  };
  const count = () => (next(6) === 0 ? reason() : { open: next(4), ...(next(5) === 0 ? { unknownRows: pick(REASONS) } : {}) });
  const ongoing = some(["v1", "v1.1", "v10", "v2"], 7).map((name): AreaViewNode => {
    const path = `knowledge/ongoing/${name}`;
    if (next(9) > 0) versions.push(version(path, pick(["Released", "In Development", "In Development", reason()]), pick([null, "2026-04-04", reason()]), count(), count()));
    const names = some(["001-lantern", "002-harbor", "003-orchard", "plain"], 7);
    return folder(name, sorted([...some([`${name}.md`, `${name}.md`, "ISSUES.md", "RELEASE-BLOCKERS.md", "extra.md"], 8).filter((one, at, all) => all.indexOf(one) === at).map((one) => file(one)), ...(next(5) > 0 ? [folder("stories", names.length === 0 ? [file(".gitkeep", 0)] : names.map((one) => story(`${path}/stories`, one, true)))] : []), ...(next(3) === 0 ? [folder("fixes", some(["Q-001-slow", "RB-002-lost"], 6).map((one) => folder(one, [file("notes.md")])))] : [])]));
  });
  const status = pick(["read", "read", "read", "read", "read", "pending", "unsupported", "failed"]);
  const made = snapshot(next(12) === 0 ? undefined : sorted([...ongoing, ...generic(1)]), next(12) === 0 ? undefined : generic(2), { versions, stories, ...(superstories.length === 0 ? {} : { superstories }) });
  return status === "read" ? made : ({ ...made, records: { type: "records", status } } as Snapshot);
}
