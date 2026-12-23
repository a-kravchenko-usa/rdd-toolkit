import type { AreaViewNode, Snapshot } from "@rdd-toolkit/core/browser";

// Story v3/005, Slice 7 (FR-056): synthetic snapshots. One accepted base, one refusing fixture per rule of the contract `snapshot` 1, and
// the pairs that later slices draw transitions from. Names and paths are invented; no project stands behind them.

const folder = (name: string, children: readonly AreaViewNode[]): AreaViewNode => ({ name, type: "directory", children });
const file = (name: string, size = 12): AreaViewNode => ({ name, type: "file", size });

const STORY = "knowledge/ongoing/v2/stories/001-lantern";

/** A complete snapshot: both cities, one version in development with one Story, records read. */
export function base(): Snapshot {
  return {
    snapshot: 1,
    methodology: { declared: "2.2.0", bundled: "2.2.0", development: false },
    knowledge: {
      presence: "present",
      node: folder("knowledge", [
        folder("fundamental", [folder("product", [file("overview.md", 40)]), file("readme.md")]),
        folder("ongoing", [
          folder("v1", [file("v1.md")]),
          folder("v2", [
            file("ISSUES.md"),
            file("RELEASE-BLOCKERS.md"),
            folder("stories", [folder("001-lantern", [file("001-lantern.md", 300), file("03-tasks.md", 120)])]),
            file("v2.md", 210),
          ]),
        ]),
      ]),
    },
    records: {
      type: "records",
      status: "read",
      development: false,
      versions: [
        { path: "knowledge/ongoing/v1", status: "Released", released: "2026-03-04", issues: { open: 0 }, blockers: { open: 0 } },
        { path: "knowledge/ongoing/v2", status: "In Development", released: null, issues: { open: 2, unknownRows: "ambiguous" }, blockers: { no: "unreadable" } },
      ],
      stories: [{ path: STORY, stages: ["Completed", "In Progress", "Skipped", "Not Started", "Awaiting Approval", { no: "invalid" }], slices: [true, false] }],
    },
  };
}

/** A mutable deep copy of the base, for building a fault into it. */
type Loose = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- fixtures put values of the wrong type where the rules look
function broken(change: (snapshot: Loose) => void): unknown {
  const snapshot: Loose = structuredClone(base());
  change(snapshot);
  return snapshot;
}

const unread = (status: "pending" | "unsupported" | "failed"): Snapshot => ({ ...base(), methodology: { declared: null, bundled: "2.2.0", development: null }, records: { type: "records", status } });

/** A tree of exactly `count` entries below the area's node, in one folder, sorted. */
export function withEntries(count: number): Snapshot {
  const children = Array.from({ length: count }, (_, index) => file(`f${String(index).padStart(6, "0")}.md`));
  return { ...base(), knowledge: { presence: "present", node: folder("knowledge", children) } };
}

/** A tree whose deepest entry lies exactly `levels` levels below the area's node. */
export function withLevels(levels: number): Snapshot {
  let node: AreaViewNode = file("deepest.md");
  for (let level = levels - 1; level >= 1; level--) node = folder(`level-${level}`, [node]);
  return { ...base(), knowledge: { presence: "present", node: folder("knowledge", [node]) } };
}

/** Snapshots that break nothing. */
export const accepted: ReadonlyArray<readonly [string, unknown]> = [
  ["a complete snapshot with read records", base()],
  ["records pending", unread("pending")],
  ["records unsupported", unread("unsupported")],
  ["records failed", unread("failed")],
  ["no versions known to the producer", { ...base(), methodology: { declared: null, bundled: null, development: false } }],
  ["development records", broken((s) => ((s.records.development = true), (s.methodology.development = true)))],
  ["an absent area", { ...base(), knowledge: { presence: "absent" } }],
  ["a link in place of the area", { ...base(), knowledge: { presence: "symbolic" } }],
  ["a file in place of the area", { ...base(), knowledge: { presence: "not-directory" } }],
  ["an incomplete area", broken((s) => (s.knowledge.incomplete = { notRead: ["knowledge/ongoing/v1"], more: 3 }))],
  ["an unreadable folder, a link, another entry type and hidden names", broken((s) => (s.knowledge.node.children = [{ name: "a", type: "directory", unreadable: true }, { name: "b", type: "symbolic" }, { name: "c", type: "other" }, { name: "d", type: "directory", hidden: 2, children: [] }]))],
  ["names that differ only in letter case", broken((s) => (s.knowledge.node.children = [{ name: "Notes.md", type: "file" }, { name: "notes.md", type: "file" }]))],
  ["names with control and direction-formatting characters", broken((s) => (s.knowledge.node.children = [{ name: "a‮b.md", type: "file" }]))],
  ["every reason class in every place a fact stands", broken((s) => {
    s.records.versions = ["missing", "unreadable", "invalid", "ambiguous"].map((reason) => ({ path: `knowledge/ongoing/${reason}`, status: { no: reason }, released: { no: reason }, issues: { no: reason }, blockers: { open: 1, unknownRows: reason } }));
    s.records.stories = ["missing", "unreadable", "invalid", "ambiguous"].map((reason) => ({ path: `knowledge/ongoing/${reason}/stories/001-a`, stages: Array(6).fill({ no: reason }), slices: { no: reason } }));
  })],
  ["Superstories in every form, and every reason a hub cannot be used (Story v3.1/005)", broken((s) => {
    s.records.superstories = [
      { path: "knowledge/ongoing/v2/stories/002-harbour", closed: null, parts: ["Proposed", "Not Started", "In Progress", "Paused", "Completed", "Removed", { no: "invalid" }].map((status, i) => ({ part: { number: `00${i + 1}`, name: "a-part" }, status })) },
      { path: "knowledge/ongoing/v2/stories/003-harbour", closed: "2026-12-23", parts: [{ part: { no: "invalid" }, status: "Completed" }] },
      { path: "knowledge/ongoing/v2/stories/004-harbour", closed: { no: "missing" }, parts: { no: "ambiguous" } },
      { path: "knowledge/ongoing/v2/stories/005-harbour", closed: null, parts: [] },
    ];
    s.records.stories = ["missing", "unreadable", "ambiguous", "neither"].map((hub) => ({ ...s.records.stories[0], path: `knowledge/ongoing/v2/stories/001-${hub}`, hub }));
  })],
  ["no versions and no Stories", broken((s) => ((s.records.versions = []), (s.records.stories = [])))],
  ["exactly 20,000 entries", withEntries(20_000)],
  ["exactly 32 levels", withLevels(32)],
];

/** The base with one Superstory of one part, and a fault built into it. */
const superstory = (change: (one: Loose) => void): unknown => broken((s) => {
  s.records.superstories = [{ path: "knowledge/ongoing/v2/stories/002-harbour", closed: null, parts: [{ part: { number: "001", name: "moves" }, status: "Paused" }] }];
  change(s.records.superstories[0]);
});

/** One refusing fixture per rule: it breaks that rule and no other, at the path given. */
export const refused: ReadonlyArray<readonly [rule: string, path: string, fixture: () => unknown]> = [
  ["S1-snapshot", "$", () => null],
  ["S1-version", "$.snapshot", () => broken((s) => (s.snapshot = 2))],
  ["S1-area", "$.knowledge", () => broken((s) => (s.knowledge = []))],
  ["S1-presence", "$.knowledge.presence", () => broken((s) => (s.knowledge.presence = "maybe"))],
  ["S1-node-presence", "$.knowledge.node", () => broken((s) => (s.knowledge.presence = "absent"))],
  ["S1-incomplete", "$.knowledge.incomplete", () => broken((s) => (s.knowledge.incomplete = { notRead: [], more: -1 }))],
  ["S1-entry", "$.knowledge.node.children[0]", () => broken((s) => (s.knowledge.node.children = ["fundamental"]))],
  ["S1-name", "$.knowledge.node.children[0].name", () => broken((s) => (s.knowledge.node.children = [{ name: "", type: "file" }]))],
  ["S1-type", "$.knowledge.node.children[0].type", () => broken((s) => (s.knowledge.node.children = [{ name: "a", type: "socket" }]))],
  ["S1-size", "$.knowledge.node.children[0].size", () => broken((s) => (s.knowledge.node.children = [{ name: "a", type: "file", size: -1 }]))],
  ["S1-unreadable", "$.knowledge.node.children[0].unreadable", () => broken((s) => (s.knowledge.node.children = [{ name: "a", type: "directory", unreadable: false }]))],
  ["S1-hidden", "$.knowledge.node.children[0].hidden", () => broken((s) => (s.knowledge.node.children = [{ name: "a", type: "directory", hidden: 0 }]))],
  ["S1-children", "$.knowledge.node.children[0].children", () => broken((s) => (s.knowledge.node.children = [{ name: "a.md", type: "file", children: [] }]))],
  ["S1-order", "$.knowledge.node.children[1]", () => broken((s) => (s.knowledge.node.children = [{ name: "b.md", type: "file" }, { name: "a.md", type: "file" }]))],
  ["S1-duplicate", "$.knowledge.node.children[1]", () => broken((s) => (s.knowledge.node.children = [{ name: "a.md", type: "file" }, { name: "a.md", type: "file" }]))],
  ["S1-entries", "$.knowledge.node", () => withEntries(20_001)],
  ["S1-levels", `$.knowledge.node${".children[0]".repeat(33)}`, () => withLevels(33)],
  ["S2-records", "$.records", () => broken((s) => (s.records = { type: "facts", status: "read" }))],
  ["S2-status", "$.records.status", () => broken((s) => (s.records.status = "half"))],
  ["S2-development", "$.records.development", () => broken((s) => (s.records.development = "yes"))],
  ["S2-versions", "$.records.versions", () => broken((s) => (s.records.versions = {}))],
  ["S2-stories", "$.records.stories", () => broken((s) => (s.records.stories = null))],
  ["S2-path", "$.records.versions[0].path", () => broken((s) => (s.records.versions[0].path = ""))],
  ["S2-version-status", "$.records.versions[0].status", () => broken((s) => (s.records.versions[0].status = "Shipped"))],
  ["S2-release-date", "$.records.versions[0].released", () => broken((s) => (s.records.versions[0].released = "4 March 2026"))],
  ["S2-registry", "$.records.versions[0].issues", () => broken((s) => (s.records.versions[0].issues = { open: 1.5 }))],
  ["S2-stages", "$.records.stories[0].stages", () => broken((s) => (s.records.stories[0].stages = ["Completed"]))],
  ["S2-stage-term", "$.records.stories[0].stages[0]", () => broken((s) => (s.records.stories[0].stages[0] = "Skipped"))],
  ["S2-slices", "$.records.stories[0].slices", () => broken((s) => (s.records.stories[0].slices = [true, "yes"]))],
  ["S2-superstories", "$.records.superstories[0]", () => superstory((one) => (one.path = ""))],
  ["S2-closure", "$.records.superstories[0].closed", () => superstory((one) => (one.closed = "Closed"))],
  ["S2-parts", "$.records.superstories[0].parts[0]", () => superstory((one) => (one.parts[0].note = "waits for Q-001"))],
  ["S2-part", "$.records.superstories[0].parts[0].part", () => superstory((one) => (one.parts[0].part.name = "moves (paused)"))],
  ["S2-part-status", "$.records.superstories[0].parts[0].status", () => superstory((one) => (one.parts[0].status = "Paused (2026-12-23)"))],
  ["S2-hub", "$.records.stories[0].hub", () => broken((s) => (s.records.stories[0].hub = "invalid"))],
  ["S3-methodology", "$.methodology", () => broken((s) => (s.methodology = null))],
  ["S3-declared", "$.methodology.declared", () => broken((s) => (s.methodology.declared = 2))],
  ["S3-bundled", "$.methodology.bundled", () => broken((s) => (s.methodology.bundled = ""))],
  ["S3-development", "$.methodology.development", () => broken((s) => (s.methodology.development = "no"))],
  ["S3-declared-unread", "$.methodology.declared", () => ({ ...unread("unsupported"), methodology: { declared: "9.9.9", bundled: "2.2.0", development: null } })],
  ["S3-development-unknown", "$.methodology.development", () => ({ ...unread("failed"), methodology: { declared: null, bundled: "2.2.0", development: false } })],
  ["S3-development-read", "$.methodology.development", () => broken((s) => (s.methodology.development = null))],
];

/** Pairs of accepted snapshots that differ in one way (FR-056), for the transitions of later slices. */
export const pairs: Readonly<Record<"entryAdded" | "entryRemoved" | "entryMoved" | "stageAdvanced" | "versionReleased", { readonly before: Snapshot; readonly after: Snapshot }>> = {
  entryAdded: { before: base(), after: broken((s) => s.knowledge.node.children[0].children.push({ name: "tour.md", type: "file", size: 7 })) as Snapshot },
  entryRemoved: { before: base(), after: broken((s) => s.knowledge.node.children[0].children.pop()) as Snapshot },
  entryMoved: {
    before: base(),
    after: broken((s) => {
      const area = s.knowledge.node.children[0].children;
      const [moved] = area.splice(1, 1);
      area[0].children.push(moved);
    }) as Snapshot,
  },
  stageAdvanced: { before: base(), after: broken((s) => (s.records.stories[0].stages[1] = "Completed")) as Snapshot },
  versionReleased: { before: base(), after: broken((s) => ((s.records.versions[1].status = "Released"), (s.records.versions[1].released = "2026-06-21"))) as Snapshot },
};
