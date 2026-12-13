// Story v2/010 Sandbox case: MOCK DATA ONLY. A fictional project's Ongoing city, the Story commands, the adapter's declared choices and
// the conversations Studio would have started. Nothing here reads a real project, runs a command or starts an agent.

import type { StageStatus, StoryStages, WorldObject } from "../../../world.js";

/** A stage as the record contract writes it (C1), in the hub's row order: Specify, Plan, Sandbox, Tasks, Implement, Reconcile. */
export type Recorded = "Not Started" | "In Progress" | "Awaiting Approval" | "Completed" | "Skipped";

export type CommandId = "rdd-specify" | "rdd-plan" | "rdd-sandbox" | "rdd-tasks" | "rdd-implement" | "rdd-reconcile" | "rdd-fix" | "rdd-register-version";

/** What the adapter would declare (plan PD-2): ids and labels only. */
export const MODELS = [
  { id: "opus", label: "Opus" },
  { id: "sonnet", label: "Sonnet" },
  { id: "haiku", label: "Haiku" },
] as const;
export const EFFORTS = [
  { id: "low", label: "low" },
  { id: "medium", label: "medium" },
  { id: "high", label: "high" },
  { id: "max", label: "max" },
] as const;

export type ConversationState = "running" | "reserved" | "ended-normally" | "ended-forcibly";
export interface Conversation {
  id: string;
  label: string;
  started: CommandId;
  state: ConversationState;
  exit?: string;
}

/** The conversations this mock Studio "started" (FR-013). */
export const CONVERSATIONS: readonly Conversation[] = [
  { id: "c2", label: "Terminal 2", started: "rdd-specify", state: "ended-normally", exit: "exit code 0" },
  { id: "c4", label: "Terminal 4", started: "rdd-plan", state: "running" },
  { id: "c5", label: "Terminal 5", started: "rdd-tasks", state: "ended-forcibly", exit: "closed while running" },
];

export const stateWords = (c: Conversation): string => {
  switch (c.state) {
    case "running": return `${c.label} is still running Claude Code: end it first (for example with /exit), then continue its conversation`;
    case "reserved": return `${c.label} is already being continued`;
    case "ended-normally": return `ended by itself${c.exit === undefined || c.exit === "exit code 0" ? "" : ` (${c.exit})`}`;
    case "ended-forcibly": return `ended forcibly (${c.exit ?? "by a signal"}): its last turn may be incomplete`;
  }
};
export const canContinue = (c: Conversation): boolean => c.state === "ended-normally" || c.state === "ended-forcibly";

// ---- the mock Ongoing city --------------------------------------------------------------------------------------------------------

const term: Record<Exclude<Recorded, "Skipped">, StageStatus> = { "Not Started": "not-started", "In Progress": "in-progress", "Awaiting Approval": "awaiting-approval", Completed: "completed" };
const st = (...rows: Recorded[]): readonly Recorded[] => rows;

/** The six recorded rows as the foundation draws them: five floors, and the Sandbox socket unless it was skipped. */
export function drawn(rows: readonly Recorded[] | undefined): StoryStages | undefined {
  if (rows === undefined) return undefined;
  const f = (r: Recorded): StageStatus => (r === "Skipped" ? "completed" : term[r]);
  const [spec, plan, sandbox, tasks, impl, rec] = rows as [Recorded, Recorded, Recorded, Recorded, Recorded, Recorded];
  return { floors: [f(spec), f(plan), f(tasks), f(impl), f(rec)], ...(sandbox === "Skipped" ? {} : { sandbox: f(sandbox) }) };
}

export interface MockStory { id: string; name: string; stages: readonly Recorded[] | undefined }
export interface MockVersion { id: string; status: "In Development" | "Released" | undefined; stories: readonly MockStory[] }

export const VERSIONS: readonly MockVersion[] = [
  {
    id: "v1",
    status: "Released",
    stories: [{ id: "001-csv-import", name: "001-csv-import", stages: st("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed") }],
  },
  {
    id: "v2",
    status: "In Development",
    stories: [
      { id: "001-offline-sync", name: "001-offline-sync", stages: st("Completed", "Completed", "Completed", "Completed", "In Progress", "Not Started") },
      { id: "002-team-invites", name: "002-team-invites", stages: st("Awaiting Approval", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started") },
      { id: "003-export-reports", name: "003-export-reports", stages: st("Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started") },
      { id: "004-dark-mode", name: "004-dark-mode", stages: st("Completed", "Completed", "Not Started", "Not Started", "Not Started", "Not Started") },
    ],
  },
  { id: "v3", status: undefined, stories: [] },
];

export type PlaceId = "root" | "v2" | "v2/stories" | "v1/stories" | "v3/stories" | `story/${string}`;

export interface MockEntry {
  id: string;
  name: string;
  kind: "folder" | "file";
  object?: WorldObject;
  /** An action, not a file or folder (FR-009). */
  action?: "new-story" | "new-version" | "unbuilt-workshop";
  /** Where entering a folder leads. */
  to?: PlaceId;
  /** A real fixes/ workshop: carries the Repair Workshop action. */
  workshop?: true;
  /** A Story hub: the control console. */
  story?: MockStory;
  docs?: number;
}

export function entriesOf(place: PlaceId): MockEntry[] {
  if (place === "root") {
    return [
      ...VERSIONS.map((v): MockEntry => ({ id: v.id, name: v.id, kind: "folder", object: { kind: "headquarters" }, to: `${v.id}/stories` as PlaceId, docs: 30 })),
      { id: "@action/new-version", name: "New Version", kind: "folder", action: "new-version", object: { kind: "launchpad" }, docs: 10 },
      { id: "@action/fix", name: "Report a defect", kind: "folder", action: "unbuilt-workshop", docs: 10 },
    ];
  }
  if (place === "v2") {
    return [
      { id: "v2/v2.md", name: "v2.md", kind: "file", object: { kind: "version-craft", state: "in-development" } },
      { id: "v2/stories", name: "stories", kind: "folder", object: { kind: "factory" }, to: "v2/stories", docs: 40 },
      { id: "v2/fixes", name: "fixes", kind: "folder", object: { kind: "repair-workshop" }, workshop: true, docs: 6 },
      { id: "v2/ISSUES.md", name: "ISSUES.md", kind: "file", object: { kind: "notice-board", open: 3 } },
    ];
  }
  const storiesOf = /^(v\d+)\/stories$/.exec(place);
  if (storiesOf !== null) {
    const version = VERSIONS.find((v) => v.id === storiesOf[1])!;
    const sites = version.stories.map((s): MockEntry => ({ id: `${version.id}/stories/${s.id}`, name: s.name, kind: "folder", object: { kind: "construction-site", stages: drawn(s.stages) }, to: `story/${version.id}/${s.id}`, docs: 12 }));
    // FR-005: the Ghost Building stands only where the version is RECORDED In Development
    return version.status === "In Development" ? [...sites, { id: `@action/new-story/${version.id}`, name: "New Story", kind: "folder", action: "new-story", object: { kind: "ghost-building" }, docs: 12 }] : sites;
  }
  const story = /^story\/(v\d+)\/(.+)$/.exec(place);
  if (story !== null) {
    const version = VERSIONS.find((v) => v.id === story[1])!;
    const s = version.stories.find((x) => x.id === story[2])!;
    const base = `${version.id}/stories/${s.id}`;
    return [
      { id: `${base}/${s.id}.md`, name: `${s.id}.md`, kind: "file", object: { kind: "control-console", stages: drawn(s.stages) }, story: s },
      { id: `${base}/01-spec.md`, name: "01-spec.md", kind: "file", object: { kind: "target-monument" } },
      { id: `${base}/02-plan.md`, name: "02-plan.md", kind: "file", object: { kind: "drafting-station" } },
    ];
  }
  return [];
}

export const versionOfPlace = (place: PlaceId): MockVersion | undefined => {
  const m = /^(?:story\/)?(v\d+)/.exec(place);
  return m === null ? undefined : VERSIONS.find((v) => v.id === m[1]);
};

/** FR-005's words for a stories level with no Ghost Building. */
export function placementWords(place: PlaceId): string | undefined {
  const m = /^(v\d+)\/stories$/.exec(place);
  if (m === null) return undefined;
  const v = VERSIONS.find((x) => x.id === m[1])!;
  if (v.status === "In Development") return undefined;
  return v.status === "Released" ? `No New Story action: ${v.id} is recorded Released` : `No New Story action: ${v.id}'s status cannot be read`;
}

export const storyPath = (place: PlaceId): string | undefined => {
  const m = /^story\/(v\d+)\/(.+)$/.exec(place);
  return m === null ? undefined : `knowledge/ongoing/${m[1]}/stories/${m[2]}`;
};
