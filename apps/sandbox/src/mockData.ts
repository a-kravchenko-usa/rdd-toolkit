// Mock data only. The Sandbox must never read real project data.
//
// Everything here is fictional and shaped loosely like the kind of knowledge Studio may one day show
// (versions, stories, documents, agents). The shape is a convenience for experiments, NOT a design
// decision: reshape it, add to it or ignore it freely. Nothing here comes from a real project.

export interface MockFolder {
  name: string;
  documents: number;
}

export const mockFolders: readonly MockFolder[] = [
  { name: "architecture", documents: 4 },
  { name: "domain", documents: 7 },
  { name: "operations", documents: 2 },
];

export type MockStage = "specify" | "plan" | "sandbox" | "tasks" | "implement" | "reconcile";
export type MockStatus = "not-started" | "in-progress" | "awaiting-approval" | "completed";

export interface MockDocument {
  path: string;
  title: string;
  words: number;
}

export interface MockStory {
  id: string;
  name: string;
  stage: MockStage;
  status: MockStatus;
  documents: readonly MockDocument[];
}

export interface MockVersion {
  id: string;
  state: "in-development" | "released";
  stories: readonly MockStory[];
}

export interface MockAgent {
  id: string;
  name: string;
  state: "idle" | "working" | "waiting";
}

export interface MockProject {
  name: string;
  versions: readonly MockVersion[];
  agents: readonly MockAgent[];
}

const doc = (path: string, title: string, words: number): MockDocument => ({ path, title, words });

export const mockProject: MockProject = {
  name: "Orbital Garden (fictional)",
  versions: [
    {
      id: "v1",
      state: "released",
      stories: [
        { id: "001", name: "seed-catalog", stage: "reconcile", status: "completed", documents: [doc("001/01-spec.md", "Specification", 3200), doc("001/02-plan.md", "Plan", 4100), doc("001/04-reconcile.md", "Reconciliation", 1800)] },
        { id: "002", name: "watering-schedule", stage: "reconcile", status: "completed", documents: [doc("002/01-spec.md", "Specification", 2700), doc("002/02-plan.md", "Plan", 3500)] },
      ],
    },
    {
      id: "v2",
      state: "in-development",
      stories: [
        { id: "001", name: "greenhouse-sensors", stage: "reconcile", status: "completed", documents: [doc("001/01-spec.md", "Specification", 5100), doc("001/02-plan.md", "Plan", 6200), doc("001/03-tasks.md", "Tasks", 2400), doc("001/04-reconcile.md", "Reconciliation", 2000)] },
        { id: "002", name: "harvest-planner", stage: "implement", status: "in-progress", documents: [doc("002/01-spec.md", "Specification", 4300), doc("002/02-plan.md", "Plan", 5200), doc("002/03-tasks.md", "Tasks", 2100)] },
        { id: "003", name: "soil-report", stage: "plan", status: "awaiting-approval", documents: [doc("003/01-spec.md", "Specification", 3900), doc("003/02-plan.md", "Plan", 800)] },
        { id: "004", name: "pollination-notes", stage: "specify", status: "not-started", documents: [] },
      ],
    },
  ],
  agents: [
    { id: "a1", name: "Planner", state: "idle" },
    { id: "a2", name: "Builder", state: "working" },
    { id: "a3", name: "Reviewer", state: "waiting" },
  ],
};
