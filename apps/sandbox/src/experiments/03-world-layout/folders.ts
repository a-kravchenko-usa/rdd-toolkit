import { sampleKeys, type SampleKey } from "./documents/samples.js";

// Mock knowledge tree for the world study: several levels deep, with folders of very different sizes and name lengths (a few names
// are far too long on purpose), folders that contain subfolders, Markdown files, both, or nothing at all. Fictional; nothing is read
// from a real project.
//
// A folder is EMPTY when it holds neither subfolders nor Markdown files.

export interface FileNode {
  kind: "file";
  /** Path from the root joined with "/" (the file name is the last part). Unique. */
  id: string;
  name: string;
  /** Which of the two real sample documents backs this file. Random per session, stable until reload. */
  sample: SampleKey;
}

export interface FolderNode {
  kind: "folder";
  /** Path from the root joined with "/" ("" for the root). Unique, and stable across sessions. */
  id: string;
  name: string;
  /** Mock document volume; drives building length within its level. */
  docs: number;
  children: readonly FolderNode[];
  files: readonly FileNode[];
}

/** Anything that stands on the planet: a folder (building) or a Markdown file (billboard). */
export type WorldEntry = FolderNode | FileNode;

interface FileSpec { file: true; name: string }
interface Spec { name: string; docs: number; kids: Spec[]; files: FileSpec[] }
type Part = Spec | FileSpec;

const md = (name: string): FileSpec => ({ file: true, name });
const f = (name: string, docs: number, ...parts: Part[]): Spec => ({
  name,
  docs,
  kids: parts.filter((part): part is Spec => !("file" in part)),
  files: parts.filter((part): part is FileSpec => "file" in part),
});

// The world is the project's `knowledge/fundamental/` folder (the methodology's durable baseline), not `knowledge/` itself: the
// planet and its first level of buildings are fundamental's own contents. (`knowledge/ongoing/` is a sibling and is not part of it.)
const rootParts: Part[] = [
  md("README.md"), md("overview.md"), md("reading-guide.md"), md("contributing.md"),
  md("glossary-of-terms-and-abbreviations-used-across-all-projects.md"),
  f("architecture", 34,
    md("overview.md"), md("principles.md"), md("system-context-and-container-diagrams-explained-for-newcomers.md"),
    f("components", 21,
      md("catalog.md"),
      f("world-renderer", 7, md("README.md"), md("rendering-notes.md")),
      f("document-viewer", 9, md("README.md")),
      f("terminal-panel", 0),
      f("agent-bridge", 8, md("README.md"), md("protocol.md")),
      f("project-state", 6, md("README.md")),
      f("file-watcher", 0),
      f("settings", 0),
      f("skin-registry", 5, md("README.md")),
      f("breadcrumb-navigation", 3, md("notes.md"))),
    f("services", 14,
      md("README.md"),
      f("api-gateway", 6, md("README.md")), f("auth", 0), f("indexing", 7, md("README.md"), md("tuning.md")), f("notifications", 0),
      f("billing-and-subscription-integration", 5, md("README.md"))),
    f("data-flow", 9, md("diagram-notes.md"), md("sequences.md")),
    f("boundaries", 6, md("rules.md")),
    f("deployment-topology", 11, md("overview.md"), f("local", 0), f("staging", 5, md("README.md")), f("production-readiness-checklists", 6, md("checklist.md"))),
    f("decision-records", 18, md("index.md"), md("0001-use-local-first-storage.md"), md("0002-visual-world.md"), md("0003-skins-as-layers.md"))),
  f("domain", 21, md("overview.md"), f("entities", 10, md("README.md")), f("workflows", 12, md("lifecycle.md"), md("approvals.md")), f("invariants", 0), f("terminology", 4, md("terms.md"))),
  f("product", 27, md("vision.md"), md("positioning.md"), f("vision", 3, md("statement.md")), f("personas", 5, md("primary-personas.md")), f("roadmap", 14, md("now-next-later.md")), f("pricing-and-packaging-notes", 6, md("notes.md"))),
  f("design-system", 18,
    md("principles.md"),
    f("tokens", 8, md("colors.md"), md("spacing.md")), f("typography", 5, md("scale.md")), f("iconography", 0), f("motion", 6, md("guidelines.md")),
    f("skins", 9, md("README.md"), f("pastel-isometric", 4, md("spec.md")), f("wireframe", 0), f("art-directions-archive", 11, md("overview.md"), md("directions-1-to-11.md")))),
  f("testing", 31, md("strategy.md"), f("unit", 15, md("conventions.md")), f("integration", 12, md("README.md")), f("journeys", 9, md("catalogue.md")), f("fixtures", 0), f("performance-and-load-testing-guidelines", 5, md("guide.md"))),
  f("operations", 9, md("runbook-index.md"), f("runbooks", 6, md("restart-studio.md"), md("recover-state.md")), f("on-call", 0)),
  f("security", 12, md("policy.md"), f("threat-models", 5, md("studio-local-server.md")), f("policies", 4, md("secrets.md")), f("audits", 0)),
  f("glossary", 3, md("terms.md")),
  f("research", 25, md("summary.md"), f("interviews", 9, md("findings.md")), f("experiments", 12, md("log.md"), md("experiment-template.md")), f("benchmarks", 7, md("results.md")), f("competitive-analysis", 0)),
  f("decisions", 29, md("index.md"), md("log.md"), md("template.md")),
  f("methodology", 24, md("README.md"), f("core", 10, md("rules.md")), f("product-extension", 0), f("testing", 8, md("policy.md"))),
  f("onboarding", 11, md("week-one.md"), md("checklist.md"), md("who-to-ask.md")),
  f("legal", 0),
  f("accessibility", 7, md("checklist.md")),
  f("integrations", 15, md("overview.md"), f("github", 4, md("README.md")), f("slack", 0), f("issue-trackers", 0), f("editor-extensions", 6, md("README.md"))),
  f("observability", 13, md("dashboards.md")),
  f("release-notes", 8, md("v1.md"), md("v2-draft.md")),
  f("agents", 6, md("README.md"), f("planner", 0), f("builder", 5, md("prompt-notes.md")), f("reviewer", 0)),
  f("api-contracts", 22, md("overview.md"), md("versioning-policy.md"), md("errors.md")),
  f("data-model", 19, md("erd-notes.md"), md("migrations.md")),
  f("deployment", 10, md("pipeline.md")),
  f("performance-and-scalability", 14, md("budgets.md")),
  f("internationalization-and-localization-guidelines", 16, md("locale-rules.md"), md("translation-workflow-for-community-contributors.md")),
  f("customer-support-playbooks-and-escalations-archive", 20, md("playbook-index.md")),
  f("templates", 6, md("spec-template.md"), md("plan-template.md")),
  f("tooling", 9, md("scripts.md"), md("lint-rules.md")),
  f("archive", 40, md("2023-retrospective.md"), f("2024", 0), f("2025", 14, md("q1-notes.md"))),
  f("misc", 0),
];

// Random once per page load (stable for the whole session), and both samples are always represented.
const assignments: SampleKey[] = [];
const pickSample = (): SampleKey => {
  const key = sampleKeys[Math.floor(Math.random() * sampleKeys.length)]!;
  assignments.push(key);
  return key;
};

const files = new Map<string, FileNode>();

const join = (parentId: string, name: string): string => (parentId === "" ? name : `${parentId}/${name}`);

function buildFiles(specs: readonly FileSpec[], parentId: string): FileNode[] {
  return specs.map((file): FileNode => {
    const node: FileNode = { kind: "file", id: join(parentId, file.name), name: file.name, sample: pickSample() };
    files.set(node.id, node);
    return node;
  });
}

function buildFolder(spec: Spec, parentId: string): FolderNode {
  const id = join(parentId, spec.name);
  return { kind: "folder", id, name: spec.name, docs: spec.docs, children: spec.kids.map((kid) => buildFolder(kid, id)), files: buildFiles(spec.files, id) };
}

// The root is the project's `fundamental` folder; its id is "" so that every path below it is just names joined with "/".
export const rootFolder: FolderNode = {
  kind: "folder",
  id: "",
  name: "fundamental",
  docs: 0,
  children: rootParts.filter((part): part is Spec => !("file" in part)).map((kid) => buildFolder(kid, "")),
  files: buildFiles(rootParts.filter((part): part is FileSpec => "file" in part), ""),
};

// Both samples must appear somewhere: if chance gave only one, flip the first file of the other kind into place.
if (new Set(assignments).size < sampleKeys.length) {
  const [first, second] = [...files.values()];
  if (first !== undefined) first.sample = "short";
  if (second !== undefined) second.sample = "long";
}

/** The folder at `path` (names from the root), or undefined if it does not exist. */
export function nodeAt(path: readonly string[]): FolderNode | undefined {
  let node: FolderNode | undefined = rootFolder;
  for (const name of path) node = node?.children.find((child) => child.name === name);
  return node;
}

export const pathOf = (id: string): string[] => (id === "" ? [] : id.split("/"));

export const fileById = (id: string): FileNode | undefined => files.get(id);

/** For another mock tree (the Ongoing area): a Markdown file that `fileById` can find, backed by one of the two sample documents. */
export function registerFile(id: string, name: string): FileNode {
  const node: FileNode = { kind: "file", id, name, sample: sampleKeys[Math.floor(Math.random() * sampleKeys.length)]! };
  files.set(id, node);
  return node;
}

/** What stands on the planet for a folder: its subfolders first, then its Markdown files (billboards). */
export const entriesOf = (folder: FolderNode): readonly WorldEntry[] => [...folder.children, ...folder.files];

/** A folder with neither subfolders nor Markdown files. */
export const isEmpty = (folder: FolderNode): boolean => folder.children.length === 0 && folder.files.length === 0;
