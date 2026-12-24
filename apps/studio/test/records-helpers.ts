import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { initializeProject } from "@rdd-toolkit/core";

// Story v2/009: builders of the contracted documents and of small synthetic projects for the records delivery's suites. Synthetic names only; nothing
// here is part of the product. The documents follow the record contracts of `DEVELOPMENT_METHODOLOGY.md` (the `2.2.0` set).

export const STAGE_LABELS = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"] as const;

export function storyHub(states: readonly string[], name = "Example Story"): string {
  const rows = STAGE_LABELS.map((label, index) => `| ${label} | ${states[index] ?? "Not Started"} | [x.md](./x.md) |`);
  return ["# Story", "", `- **Name:** ${name}`, "- **Version:** v2", "", "## Stages", "", "| Stage | Status | Artifact |", "|---|---|---|", ...rows, "", "## Key Decisions", ""].join("\n");
}

/** A Superstory hub (C10, Story v3.1/005) with these rows of its parts table. `section` is the heading over the table. */
export function superstoryHub(rows: readonly string[], options: { closure?: string; section?: string; more?: readonly string[] } = {}): string {
  return ["# Superstory", "", "- **Name:** Example Superstory", "- **Version:** v2", `- **Closure:** ${options.closure ?? "Not Closed"}`, "", `## ${options.section ?? "Parts"}`, "", "| Part | Depends on | Status |", "|---|---|---|", ...rows, "", ...(options.more ?? [])].join("\n");
}

export function versionHub(status = "In Development"): string {
  return ["# Version v2", "", `- **Status:** ${status}`, "- **Base Version:** [v1](../v1/v1.md)", "- **Created:** 2026-12-07", "- **Released:** —", "", "## Stories", "", "| Story | Status |", "|---|---|", ""].join("\n");
}

export function registry(rows: readonly string[]): string {
  return ["# Registry", "", "| ID | Summary | Status | Evidence |", "|---|---|---|---|", ...rows, ""].join("\n");
}

/** Parent slices as the contract writes them; a sub-slice is indented and never counted. */
export function tasks(items: readonly string[]): string {
  return ["# Tasks", "", "## Slice List", "", ...items, "", "## Coverage", ""].join("\n");
}

export const slice = (n: number, checked: boolean): string => `- [${checked ? "x" : " "}] **${n}. Slice ${n}**`;

export function write(root: string, relative: string, content: string): void {
  const target = path.join(root, ...relative.split("/"));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

const made: string[] = [];
export const madeRoots = (): string[] => made;

/** A fresh canonical project initialized by Core (a valid manifest, the bundled methodology), declaring `version` when it is given. */
export async function initializedProject(version?: string, prefix = "rdd-studio-rec-"): Promise<string> {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  made.push(root);
  const result = await initializeProject({ root, toolkitVersion: "0.0.0" });
  if (result.status !== "initialized") throw new Error(`the synthetic project was not initialized: ${result.status}`);
  if (version !== undefined) {
    const manifest = path.join(root, ".rdd", "manifest.json");
    const value = JSON.parse(readFileSync(manifest, "utf8")) as Record<string, unknown>;
    value["methodologyVersion"] = version;
    writeFileSync(manifest, `${JSON.stringify(value, null, 2)}\n`);
  }
  return root;
}

/** One version folder `v2` with a hub, the two registries and `count` Stories (`001-s`...), each with a hub and a task list. */
export function writeVersion(root: string, count = 2): void {
  write(root, "knowledge/ongoing/v2/v2.md", versionHub());
  write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |", "| Q-002 | b | Resolved | e |", "| Q-003 | c | Open | e |"]));
  write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", registry(["| RB-001 | a | Open | e |"]));
  for (let i = 1; i <= count; i++) {
    const folder = `${String(i).padStart(3, "0")}-s`;
    write(root, `knowledge/ongoing/v2/stories/${folder}/${folder}.md`, storyHub(["Completed", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"]));
    write(root, `knowledge/ongoing/v2/stories/${folder}/03-tasks.md`, tasks([slice(1, true), "  - [ ] **1.1 Sub**", slice(2, false), slice(3, true)]));
  }
}
