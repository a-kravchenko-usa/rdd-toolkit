import type { FolderNode } from "../folders.js";

// The ribbon's contents as plain data: what is in the current Ongoing directory, as modules. No React, no drawing, so it is testable.
//
// A directory module and a Markdown module share one external size (the ribbon decides it); this file only says WHAT they are. A Story
// directory (a numbered folder directly under `stories`) additionally carries five stage indicators. They are MOCK: derived from which
// of the five phase documents the mock tree holds, never from a real project.

export const STAGES = ["specify", "plan", "tasks", "implement", "reconcile"] as const;
export type StageName = (typeof STAGES)[number];
export type StageState = "done" | "active" | "pending";

export interface DirModule {
  kind: "dir";
  id: string;
  name: string;
  folders: number;
  files: number;
  /** No subfolders and no Markdown files: it cannot be entered (as in the Launch Site, an empty directory stays shut). */
  empty: boolean;
  /** Present for a Story directory only: one state per stage. Ordinary directories never carry progress information. */
  stages?: readonly StageState[];
}

export interface DocModule {
  kind: "doc";
  id: string;
  name: string;
}

export type RibbonModule = DirModule | DocModule;

const PHASE = /^0([1-5])-/;
const STORY_NAME = /^\d{3}-/;

/** A Story directory is a numbered folder directly inside a folder called `stories`. */
export const isStoryDirectory = (parentName: string | undefined, name: string): boolean => parentName === "stories" && STORY_NAME.test(name);

/**
 * Mock stage states from the phase documents a Story folder holds: the documents 01..n (consecutively) have been produced, so the stages
 * before the last are done, the last is under way, and the rest are pending. With all five documents the Story is closed: all done.
 */
export function storyStages(folder: FolderNode): StageState[] {
  const present = new Set(folder.files.map((file) => PHASE.exec(file.name)?.[1]).filter((digit): digit is string => digit !== undefined).map(Number));
  let produced = 0;
  while (present.has(produced + 1)) produced += 1;
  return STAGES.map((_, index): StageState => (index < produced - 1 ? "done" : index === produced - 1 ? (produced === STAGES.length ? "done" : "active") : "pending"));
}

/** A word for a Story's mock progress, for the module's second line. */
export function stageSummary(stages: readonly StageState[]): string {
  if (stages.every((stage) => stage === "done")) return "closed";
  const active = stages.indexOf("active");
  return active === -1 ? "not started" : STAGES[active]!;
}

/** The modules of a directory, in ribbon order: subdirectories first, then Markdown files (as the Launch Site orders its objects). */
export function modulesOf(folder: FolderNode): RibbonModule[] {
  const dirs = folder.children.map((child): DirModule => {
    const module: DirModule = {
      kind: "dir",
      id: child.id,
      name: child.name,
      folders: child.children.length,
      files: child.files.length,
      empty: child.children.length === 0 && child.files.length === 0,
    };
    if (isStoryDirectory(folder.name, child.name)) module.stages = storyStages(child);
    return module;
  });
  const docs = folder.files.map((file): DocModule => ({ kind: "doc", id: file.id, name: file.name }));
  return [...dirs, ...docs];
}
