// EXPLORATION: eight mock Story states, to look at the board in each.

import type { Records } from "../v2/010-visual-command-integration/storyActionRules.js";

export const STATES: readonly { id: string; title: string; records: Records }[] = [
  { id: "specified", title: "Specify approved", records: { marks: ["done", "none", "none", "none", "none", "none"], suggested: ["Plan"], note: "Suggested: Plan" } },
  { id: "planned", title: "Plan approved", records: { marks: ["done", "done", "none", "none", "none", "none"], suggested: ["Sandbox"], note: "Suggested: Sandbox (run it, or tell it to skip)" } },
  { id: "tried", title: "Sandbox completed", records: { marks: ["done", "done", "done", "none", "none", "none"], suggested: ["Tasks"], note: "Suggested: Tasks" } },
  { id: "building", title: "Implementation in progress", records: { marks: ["done", "done", "skipped", "done", "active", "none"], suggested: ["Implement"], note: "Suggested: continue Implement" } },
  { id: "round", title: "Second Sandbox round", records: { marks: ["done", "done", "active", "done", "active", "none"], rounds: { Sandbox: 2 }, iteration: true, suggested: ["Sandbox"], note: "Suggested: continue Sandbox" } },
  { id: "retask", title: "Second round: Tasks again", records: { marks: ["done", "done", "done", "done", "active", "none"], rounds: { Sandbox: 2 }, iteration: true, suggested: ["Tasks"], note: "Suggested: revise Tasks for this round" } },
  { id: "waiting", title: "Plan awaiting approval", records: { marks: ["done", "awaiting", "none", "none", "none", "none"], suggested: [], note: "Plan is awaiting your approval" } },
  { id: "complete", title: "Completed Story", records: { marks: ["done", "done", "done", "done", "done", "done"], suggested: [], note: "Story completed" } },
];
