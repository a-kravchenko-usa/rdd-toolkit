import type { Tree } from "./rename-tree.js";

// Story v3/010, slice 2 (TEST-ONLY): the synthetic disposable project that the rename verification uses, as data. Nothing here is read from a real project or from the Toolkit's own
// Knowledge. The same templates are rendered in any state of a rename (`RenameState`), which gives the project before the rename, after it, and every partly performed state the
// recovery cases need; the "after" is therefore written down once, by hand, in the templates, and is not computed by any rule of the method. The oracle never reads it: it judges a tree
// from the specification alone, and the oracle's own tests use these renderings as the good outcomes and as the material of the wrong ones.
//
// Tokens in templates: `{{D}}` the version directory, `{{HUB}}` the hub's file name, `{{SB}}` the Sandbox case directory, `{{R}}` a structural reference (repaired per file), `{{TT}}` a title
// and `{{FORMERLY}}` the hub's record: all render the source name until their step is done, then the target. `{{L}}` is a label that names the version only as a word: it never changes.

export const SOURCE = "v3";
export const TARGET = "v2.1";
export const RENAME_DATE = "2026-12-19";

export interface RenameState {
  /** Step 1: the version directory has been renamed. */
  readonly dir: boolean;
  /** Step 2: the hub has been renamed inside it. */
  readonly hub: boolean;
  /** Step 3: the Sandbox case directory has been moved. */
  readonly sandbox: boolean;
  /** Step 4: the titles are changed and the `Formerly` record is written. */
  readonly titles: boolean;
  /** Step 5: the structural references are repaired: all of them, or only in the listed files (template paths in their "before" form). */
  readonly refs: boolean | ReadonlySet<string>;
}

export const BEFORE: RenameState = { dir: false, hub: false, sandbox: false, titles: false, refs: false };
export const AFTER: RenameState = { dir: true, hub: true, sandbox: true, titles: true, refs: true };

interface Template {
  readonly path: string;
  readonly text: string;
}

const hub = (status: string, base: string, created: string, released: string, rows: readonly string[], formerly = ""): string =>
  `# Version {{TT}}\n\n- **Status:** ${status}\n- **Base Version:** ${base}\n- **Created:** ${created}\n- **Released:** ${released}${formerly}{{FORMERLY}}\n\n## Stories\n\n| Story | Status |\n|---|---|\n${rows.join("\n")}\n`;

const TEMPLATES: readonly Template[] = [
  // ---- v1 (Released, no relation to the rename)
  { path: "knowledge/ongoing/v1/v1.md", text: "# Version v1\n\n- **Status:** Released\n- **Base Version:** —\n- **Created:** 2026-09-01\n- **Released:** 2026-10-01\n\n## Stories\n\n| Story | Status |\n|---|---|\n| [001-first](stories/001-first/001-first.md) | Completed |\n" },
  { path: "knowledge/ongoing/v1/ISSUES.md", text: "# Issues — v1\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n" },
  { path: "knowledge/ongoing/v1/RELEASE-BLOCKERS.md", text: "# Release Blockers — v1\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n" },
  { path: "knowledge/ongoing/v1/stories/001-first/001-first.md", text: "# 001-first\n\n- **Name:** First\n- **Version:** v1\n\n## Stages\n\n| Stage | Status | Artifact |\n|---|---|---|\n| 1. Specify | Completed | |\n| 2. Plan | Completed | |\n| 3. Sandbox | Skipped | |\n| 4. Tasks | Completed | |\n| 5. Implement | Completed | |\n| 6. Reconcile | Completed | |\n" },
  // ---- v2 (Released): its recorded migration mapping points into the renamed version (a structural reference inside a released snapshot)
  { path: "knowledge/ongoing/v2/v2.md", text: "# Version v2\n\n- **Status:** Released\n- **Base Version:** [v1](../v1/v1.md)\n- **Created:** 2026-10-02\n- **Released:** 2026-11-30\n\n## Stories\n\n| Story | Status |\n|---|---|\n| [001-second](stories/001-second/001-second.md) | Completed |\n\n## Migration mapping\n\nStory 002 moved to [{{L}}/001-carried](../{{R}}/stories/001-carried/001-carried.md) when v2 was released.\n\nIts specification: [../{{R}}/stories/001-carried/01-spec.md](../{{R}}/stories/001-carried/01-spec.md)\n" },
  { path: "knowledge/ongoing/v2/ISSUES.md", text: "# Issues — v2\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n| Q-050 | A carried problem | Open | [evidence](../{{R}}/stories/001-carried/001-carried.md) |\n" },
  { path: "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", text: "# Release Blockers — v2\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n" },
  { path: "knowledge/ongoing/v2/stories/001-second/001-second.md", text: "# 001-second\n\n- **Name:** Second\n- **Version:** v2\n\n## Stages\n\n| Stage | Status | Artifact |\n|---|---|---|\n| 1. Specify | Completed | |\n| 2. Plan | Completed | |\n| 3. Sandbox | Skipped | |\n| 4. Tasks | Completed | |\n| 5. Implement | Completed | |\n| 6. Reconcile | Completed | |\n" },
  // ---- the version that is renamed: In Development, based on v2
  { path: "knowledge/ongoing/{{D}}/{{HUB}}.md", text: hub("In Development", "[v2](../v2/v2.md)", "2026-12-01", "—", ["| [000-migration](stories/000-migration/000-migration.md) | Not Completed |", "| [001-carried](stories/001-carried/001-carried.md) | Not Completed |", "| [002-active](stories/002-active/002-active.md) | Not Completed |", "| [003-moved](stories/003-moved/003-moved.md) | Not Completed |"]) },
  { path: "knowledge/ongoing/{{D}}/ISSUES.md", text: "# Issues — {{TT}}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n| Q-001 | Something found in Story {{L}}/001 | Open | [spec](./stories/001-carried/01-spec.md) |\n| Q-002 | Accepted behavior | Known Behavior | [decision](./stories/002-active/002-active.md) |\n" },
  { path: "knowledge/ongoing/{{D}}/RELEASE-BLOCKERS.md", text: "# Release Blockers — {{TT}}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n| RB-001 | A blocker | Open | [spec](./stories/001-carried/01-spec.md) |\n" },
  { path: "knowledge/ongoing/{{D}}/stories/001-carried/001-carried.md", text: "# 001-carried\n\n- **Name:** Carried\n- **Version:** {{R}}\n\n## Stages\n\n| Stage | Status | Artifact |\n|---|---|---|\n| 1. Specify | Completed (approved on 2026-12-02) | [01-spec.md](./01-spec.md) |\n| 2. Plan | Completed | |\n| 3. Sandbox | Skipped | |\n| 4. Tasks | Completed | |\n| 5. Implement | In Progress (1 of 2 parent slices complete) | |\n| 6. Reconcile | Not Started | |\n" },
  { path: "knowledge/ongoing/{{D}}/stories/001-carried/01-spec.md", text: "# 001-carried — Specification\n\nThis is Story `{{L}}/001` of version {{L}}; its identity is `knowledge/ongoing/{{R}}/stories/001-carried/`.\n\nSee also `cd knowledge/ongoing/{{L}}` and the Sandbox case `apps/sandbox/src/experiments/{{R}}/001-carried/`.\n\nOther products: the app is at 3.0.0 and the next is v3.1; the API is documented at https://example.com/v3/api.\n\n```text\nknowledge/ongoing/{{L}}/stories/001-carried/\n\"lodash\": \"^3.0.0\"\n```\n\n> evidence: npm test ({{L}} candidate) passed 12 of 12\n\nThe case opens at `#/{{R}}/001-carried` ([open it](#/{{R}}/001-carried)); `#/{{L}}/009-elsewhere` leads to no case, and `open #/{{L}}/001-carried` is a command.\n\nFiles: `knowledge/ongoing/{{R}}/stories/001-carried/{01-spec.md, 001-carried.md}`, and across versions `knowledge/ongoing/{{L}}/stories/{001-carried, ../../v2/stories/001-second}/`.\n\n<!-- see knowledge/ongoing/{{L}}/ -->\n\nBack to the [version hub](../../{{HUBLINK}}.md).\n" },
  { path: "knowledge/ongoing/{{D}}/stories/002-active/002-active.md", text: "# 002-active\n\n- **Name:** Active\n- **Version:** {{R}}\n\n## Stages\n\n| Stage | Status | Artifact |\n|---|---|---|\n| 1. Specify | Awaiting Approval | [01-spec.md](./01-spec.md) |\n| 2. Plan | Not Started | |\n| 3. Sandbox | Not Started | |\n| 4. Tasks | Not Started | |\n| 5. Implement | Not Started | |\n| 6. Reconcile | Not Started | |\n" },
  // Story 000, which carries the same `Version` field, and a hub whose field says more than the version's name (it is not the field's plain value, so it stays)
  { path: "knowledge/ongoing/{{D}}/stories/000-migration/000-migration.md", text: "# 000-migration\n\n- **Name:** Migration\n- **Version:** {{R}}\n- **Closure:** Not Closed\n\n## Stages\n\n| Stage | Status |\n|---|---|\n| M0 Preflight and registration | Completed |\n| M1 Charter | In Progress |\n" },
  { path: "knowledge/ongoing/{{D}}/stories/003-moved/003-moved.md", text: "# 003-moved\n\n- **Name:** Moved\n- **Version:** {{L}} (carried here from v2)\n\n## Stages\n\n| Stage | Status | Artifact |\n|---|---|---|\n| 1. Specify | Not Started | |\n| 2. Plan | Not Started | |\n| 3. Sandbox | Not Started | |\n| 4. Tasks | Not Started | |\n| 5. Implement | Not Started | |\n| 6. Reconcile | Not Started | |\n" },
  { path: "knowledge/ongoing/{{D}}/stories/002-active/01-spec.md", text: "# 002-active — Specification\n\nNot yet approved.\n" },
  { path: "knowledge/ongoing/{{D}}/stories/002-active/03-tasks.md", text: "# 002-active — Tasks\n\n## Slice List\n- [x] **1. Done slice**\n  - [x] **1.1 Part**\n- [ ] **2. Open slice**\n" },
  { path: "knowledge/ongoing/{{D}}/fixes/Q-001-the-fix/workspace.md", text: "# Fix Q-001\n\nSpecification: [spec](../../stories/001-carried/01-spec.md)\n" },
  // ---- v4 (In Development), based on the renamed version
  { path: "knowledge/ongoing/v4/v4.md", text: "# Version v4\n\n- **Status:** In Development\n- **Base Version:** [{{R}}](../{{R}}/{{HUBLINK}}.md)\n- **Created:** 2026-12-10\n- **Released:** —\n\n## Stories\n\n| Story | Status |\n|---|---|\n" },
  { path: "knowledge/ongoing/v4/ISSUES.md", text: "# Issues — v4\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n| Q-001 | Inherited | Open | [original evidence](../{{R}}/stories/001-carried/01-spec.md) |\n" },
  { path: "knowledge/ongoing/v4/RELEASE-BLOCKERS.md", text: "# Release Blockers — v4\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n" },
  { path: "knowledge/ongoing/v4/stories/.gitkeep", text: "" },
  // ---- Fundamental: a link and a mirroring text into the renamed version, and a label
  { path: "knowledge/fundamental/product/studio.md", text: "# Studio\n\nEstablished by Story `{{L}}/001`, see [the Story](../../ongoing/{{R}}/stories/001-carried/001-carried.md) and [../../ongoing/{{R}}/stories/001-carried/01-spec.md](../../ongoing/{{R}}/stories/001-carried/01-spec.md).\n" },
  // ---- the Sandbox case, the project's constitution, product and generated files: none of them is ever rewritten
  { path: "apps/sandbox/src/experiments/{{SB}}/001-carried/index.tsx", text: "export const meta = { title: \"v3 mock\" };\n" },
  { path: "AGENTS.md", text: "# Constitution\n\n- **Sandbox root:** `apps/sandbox/` is the designated isolated Sandbox root for this project.\n" },
  { path: "package.json", text: "{\n  \"name\": \"product\",\n  \"version\": \"3.0.0\"\n}\n" },
  { path: "release-artifacts/app-3.0.0.txt", text: "artifact of product 3.0.0 (tag v3.0.0)\n" },
  { path: ".rdd/manifest.json", text: "{\n  \"methodologyVersion\": \"2.2.0\"\n}\n" },
  { path: "tests/status/TEST-STATUS.md", text: "# Test status\n\nRecorded for `knowledge/ongoing/v3/stories/001-carried/`: 12 of 12 passed.\n\n[spec](../../knowledge/ongoing/v3/stories/001-carried/01-spec.md)\n" },
];

const withFormerly = (text: string, formerly: string): string => text.replace("{{FORMERLY}}", formerly);

/** The synthetic project in a given state of the rename `source` to `target`. `earlier` is the hub's `Formerly` entries before this rename (for a second rename). */
export function renderProject(state: RenameState, options: { readonly source?: string; readonly target?: string; readonly date?: string; readonly earlier?: string } = {}): Tree {
  const source = options.source ?? SOURCE;
  const target = options.target ?? TARGET;
  const date = options.date ?? RENAME_DATE;
  const earlier = options.earlier ?? "";
  const formerly = earlier === "" ? `\n- **Formerly:** ${source} (renamed ${date})` : `\n- **Formerly:** ${earlier}; ${source} (renamed ${date})`;
  const prior = earlier === "" ? "" : `\n- **Formerly:** ${earlier}`;
  const out = new Map<string, string>();
  for (const template of TEMPLATES) {
    const refs = state.refs === true || (state.refs !== false && state.refs.has(template.path));
    const pick = (done: boolean): string => (done ? target : source);
    const filled = (text: string): string =>
      withFormerly(text, state.titles ? formerly : prior)
        .replaceAll("{{TT}}", pick(state.titles))
        .replaceAll("{{HUBLINK}}", pick(refs))
        .replaceAll("{{R}}", pick(refs))
        .replaceAll("{{L}}", source);
    const location = template.path.replaceAll("{{D}}", pick(state.dir)).replaceAll("{{HUB}}", pick(state.hub)).replaceAll("{{SB}}", pick(state.sandbox));
    out.set(location, filled(template.text));
  }
  return out;
}

/** The template paths (in their before form) whose text holds a structural reference: the unit of a partly done step 5. */
export const REFERENCE_FILES: readonly string[] = TEMPLATES.filter((t) => t.text.includes("{{R}}") || t.text.includes("{{HUBLINK}}")).map((t) => t.path);

/** The project as an unrelated, compatible target would leave it: no `source` version, and an existing, unrelated version already named `target` with the required members. */
export function renderUnrelatedTarget(target = TARGET): Tree {
  const base = new Map(renderProject(BEFORE));
  for (const key of [...base.keys()]) if (key.startsWith("knowledge/ongoing/v3/") || key.startsWith("apps/sandbox/src/experiments/v3/")) base.delete(key);
  base.set(`knowledge/ongoing/${target}/${target}.md`, `# Version ${target}\n\n- **Status:** In Development\n- **Base Version:** [v2](../v2/v2.md)\n- **Created:** 2026-12-05\n- **Released:** —\n\n## Stories\n\n| Story | Status |\n|---|---|\n`);
  base.set(`knowledge/ongoing/${target}/ISSUES.md`, `# Issues — ${target}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n`);
  base.set(`knowledge/ongoing/${target}/RELEASE-BLOCKERS.md`, `# Release Blockers — ${target}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n`);
  base.set(`knowledge/ongoing/${target}/stories/.gitkeep`, "");
  return base;
}
