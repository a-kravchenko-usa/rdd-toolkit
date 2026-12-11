import type { SymbolKind } from "./symbols.js";

// The SYMBOL MAP of the two-cities world: the second layer between recognising a concept (symbols.ts) and drawing it (symbolShapes.tsx).
// One row per classification: which symbol stands for it and what the symbol says. The renderer looks a symbol up here, so adding a concept
// is one row here, one rule in the classifier and one drawing; an unknown kind simply has no row and is drawn generically.

export type SymbolId =
  | "city-sign"
  | "headquarters"
  | "version-craft"
  | "factory"
  | "construction-site"
  | "cargo-terminal"
  | "control-console"
  | "target-monument"
  | "drafting-station"
  | "glass-laboratory"
  | "tasks-station"
  | "implementation-journal"
  | "acceptance-certificate"
  | "notice-board"
  | "warning-beacon"
  | "ghost-building"
  | "launchpad"
  | "repair-workshop"
  | "repair-bay"
  | "observation-tower"
  | "file-marker"
  | "skyscraper"
  | "billboard";

export interface SymbolEntry {
  symbol: SymbolId;
  /** What the symbol means, in a few words. */
  says: string;
  /** False for the generic fallbacks. */
  reserved: boolean;
}

export const SYMBOL_MAP: Readonly<Record<SymbolKind, SymbolEntry>> = {
  "city-sign": { symbol: "city-sign", says: "the entrance to a city: ONGOING or FUNDAMENTAL", reserved: true },
  version: { symbol: "headquarters", says: "a version: monumental headquarters with a central tower and stepped wings", reserved: true },
  "version-hub": { symbol: "version-craft", says: "the version's hub: a rocket in development, a satellite once released", reserved: true },
  stories: { symbol: "factory", says: "the factory where Stories are produced", reserved: true },
  story: { symbol: "construction-site", says: "one Story: a skyscraper of five floors, built as its stages complete", reserved: true },
  migration: { symbol: "cargo-terminal", says: "Story 000: a logistics terminal moving existing knowledge into RDD", reserved: true },
  "story-hub": { symbol: "control-console", says: "the Story's command console: six stage lamps, Sandbox optional", reserved: true },
  "spec-doc": { symbol: "target-monument", says: "specification: a target monument, the objective defined", reserved: true },
  "plan-doc": { symbol: "drafting-station", says: "planning: an architect's drafting station", reserved: true },
  "sandbox-notes": { symbol: "glass-laboratory", says: "Sandbox notes: a glass research laboratory", reserved: true },
  "tasks-doc": { symbol: "tasks-station", says: "task breakdown: a construction checklist station with mechanical ticks", reserved: true },
  "implementation-log": { symbol: "implementation-journal", says: "implementation log: an open journal on a workbench", reserved: true },
  "reconcile-doc": { symbol: "acceptance-certificate", says: "reconciliation: an inspection certificate with a seal, on a presentation stand", reserved: true },
  issues: { symbol: "notice-board", says: "Issues: a civic notice board with the open Issue count", reserved: true },
  blockers: { symbol: "warning-beacon", says: "Release Blockers: an emergency warning beacon tower", reserved: true },
  "new-story": { symbol: "ghost-building", says: "New Story (mock action): a translucent ghost building with a plus", reserved: true },
  "new-version": { symbol: "launchpad", says: "New Version (mock action): an empty launchpad with a plus", reserved: true },
  fixes: { symbol: "repair-workshop", says: "fix workspaces: a mechanical repair workshop", reserved: true },
  "fix-workspace": { symbol: "repair-bay", says: "one documented Fix: a small service garage", reserved: true },
  "show-runners": { symbol: "observation-tower", says: "Show-Runners: an observation and inspection tower", reserved: true },
  file: { symbol: "file-marker", says: "any other file: a small neutral marker", reserved: false },
  folder: { symbol: "skyscraper", says: "any other folder: the generic skyscraper", reserved: false },
  markdown: { symbol: "billboard", says: "any other Markdown file: the generic billboard", reserved: false },
};

/** The row for a classification, or undefined for a kind this map does not know (which is then drawn generically). */
export const symbolOf = (kind: string): SymbolEntry | undefined => (Object.hasOwn(SYMBOL_MAP, kind) ? SYMBOL_MAP[kind as SymbolKind] : undefined);
