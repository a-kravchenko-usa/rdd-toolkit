import { registerFile, type FolderNode, type WorldEntry } from "../folders.js";

// Mock `knowledge/ongoing/v1/` for the Ongoing area: the current version, a `stories` folder with many Story folders (some with nested
// folders, a few empty), Markdown files at the version and Story levels. Fictional; nothing is read from a real project. Ids start with
// "@ongoing" so they never clash with the Fundamental tree. The same two sample documents back every Markdown file (folders.ts).

type Part = Dir | string; // a string is a Markdown file
interface Dir { name: string; parts: Part[] }
const d = (name: string, ...parts: Part[]): Dir => ({ name, parts });

const STORY_FILES = ["01-specification.md", "02-plan.md", "03-tasks.md", "04-implementation.md", "05-reconciliation.md"] as const;
/** A Story folder: its first `files` phase documents, then whatever else it holds. */
const story = (name: string, files: number, ...more: Part[]): Dir => d(name, ...STORY_FILES.slice(0, files), ...more);

const stories: Part[] = [
  story("001-project-foundation", 5, d("evidence")),
  story("002-studio-shell", 5),
  story("003-knowledge-navigation", 5, d("sandbox", d("radial-carousel", "notes.md", "decision.md"), d("planet-roll", "notes.md")), d("reviews", "show-runner-1.md", "show-runner-2.md")),
  story("004-terminal-integration", 5, d("reviews", "show-runner-1.md")),
  story("005-document-viewer", 5, d("sandbox", d("viewer-modes", "notes.md", "decision.md"))),
  story("006-agent-sessions", 4),
  story("007-methodology-updates", 5, d("reviews")),
  story("008-cli-distribution", 5),
  story("009-migration-skill", 3, d("inventory", "units.md", "dispositions.md", d("promoted", "unit-01.md", "unit-02.md", "unit-03.md"))),
  story("010-time-of-day-sky", 2),
  story("011-search-and-filters", 2),
  story("012-skin-system", 3, d("sandbox", d("pastel-isometric", "notes.md"), d("frosted-glass", "notes.md"), d("art-deco-gilt", "notes.md"))),
  story("013-accessibility-pass", 2),
  story("014-offline-resilience", 1),
  story("015-project-health-dashboard", 3, d("reviews", "show-runner-1.md")),
  story("016-release-checklists", 2),
  story("017-onboarding-tour", 1),
  story("018-keyboard-navigation", 2),
  story("019-settings-and-preferences", 1),
  story("020-notifications", 0),
  story("021-export-and-share", 2),
  story("022-performance-budgets", 1, d("measurements", "baseline.md")),
  story("023-localization", 0),
  story("024-plugin-points", 1),
  story("025-crash-recovery", 2),
  story("026-telemetry-opt-in", 0),
  story("027-design-tokens", 1),
  story("028-icon-set", 1),
  story("029-empty-states", 0),
  story("030-error-surfaces", 1),
  story("031-migration-dry-run", 1),
  story("032-documentation-site", 0),
  story("033-launch-readiness", 2, d("checklists", "security.md", "accessibility.md")),
  "README.md",
  "INDEX.md",
];

const version: Dir = d(
  "v1",
  "v1.md", "ISSUES.md", "RELEASE-BLOCKERS.md", "research-notes.md",
  d("stories", ...stories),
  d("fixes", d("P-004-terminal-resize", "01-problem.md", "02-fix.md"), d("P-007-breadcrumb-overflow", "01-problem.md")),
  d("sandbox", d("sandbox-case-01", "README.md", "findings.md"), d("sandbox-case-02", "README.md")),
  d("decisions", "d-001-local-first.md", "d-002-visual-world.md", "d-003-skins-as-layers.md"),
);

function build(spec: Dir, parentId: string): FolderNode {
  const id = `${parentId}/${spec.name}`;
  const kids = spec.parts.filter((part): part is Dir => typeof part !== "string");
  const files = spec.parts.filter((part): part is string => typeof part === "string");
  return { kind: "folder", id, name: spec.name, docs: 0, children: kids.map((kid) => build(kid, id)), files: files.map((name) => registerFile(`${id}/${name}`, name)) };
}

/** The current version's folder: what the rocket stands for. Its contents are the first ring around the launch pad. */
export const ongoingRoot: FolderNode = build(version, "@ongoing");

/** The folder at `path` (names below the version), or undefined. */
export function ongoingNodeAt(path: readonly string[]): FolderNode | undefined {
  let node: FolderNode | undefined = ongoingRoot;
  for (const name of path) node = node?.children.find((child) => child.name === name);
  return node;
}

/** What stands around the rocket for a folder: its subfolders (hangars) first, then its Markdown files (tanks). */
export const ongoingEntries = (folder: FolderNode): readonly WorldEntry[] => [...folder.children, ...folder.files];
