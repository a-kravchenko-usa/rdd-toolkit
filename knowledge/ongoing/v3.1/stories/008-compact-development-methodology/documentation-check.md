# Public Documentation check, 2026-12-23 (PM-1)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page. Sources as of commit `e806584`.

## Method

- **What changed in the sources.** The core, `TEST_METHODOLOGY.md` and 14 commands of methodology 3.1.0, with its manifest: the moved steps, the decided differences (D-01 to D-77, [inventory](./02a-rule-inventory.md#4-differences-between-the-core-and-the-commands)) and the three added rules.
- **How the pages were checked.** Every page was searched for each thing that the changes could contradict: where the rules are, projects without commands, variants, what Specify reads and accepts, tags, worktrees and coordination, defects of form, release, rename, removal, fixes, proposal mode, gates, Show-Runners, numbers, interrupted work. The matching passages were read and compared with the new sources. The pages edited here were read in the edited parts and around them; `parallel-work`, `governing-documents`, `sandbox`, `specify`, `ai-agents`, `migration`, `agent-integrations` and `skills` in full.
- **Rule for the wording.** The Documentation describes the published methodology 3.0.0. What 3.1.0 changes is marked **In development**. No availability term, publication restriction, page or section identifier was changed or removed; one section identifier is new (`methodology-3-1`).
- **Limits.** One agent, not an independent reviewer. Pages without a match were not read in full.

## introduction

Changed: `manifest.json`, `DEVELOPMENT_METHODOLOGY.md`. Introduces RDD, the Toolkit and the methodology version in general. No statement on where rules stand or how long the Core is. Accurate; not edited.

## introduction/why-rdd

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`. Reasons and limits of RDD. Nothing in it depends on the moved steps or a decided difference. Accurate; not edited.

## introduction/principles

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-plan`, `rdd-tasks`. States principles (approval, evidence, knowledge, small slices). All stay in the core. Accurate; not edited.

## getting-started

Changed: `DEVELOPMENT_METHODOLOGY.md`. A list of steps with links. Accurate; not edited.

## getting-started/new-project

Changed: `manifest.json`, `DEVELOPMENT_METHODOLOGY.md`, `rdd-sandbox`. Files, the Sandbox root that the Product Owner approves, the sections to fill in. Unchanged rules. Accurate; not edited.

## getting-started/first-story

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-implement`, `rdd-plan`, `rdd-reconcile`, `rdd-register-story`, `rdd-sandbox`, `rdd-specify`, `rdd-tasks`. Walks through each stage and its approval. The approval of the task list was already described (D-01). Sandbox is skipped in it, so D-47 does not touch it. Accurate; not edited.

## getting-started/existing-project

Changed: `DEVELOPMENT_METHODOLOGY.md`. Adoption, and the migration stages with their approvals. The stages moved unchanged. Accurate; not edited.

## getting-started/migration

Changed: `DEVELOPMENT_METHODOLOGY.md`, `rdd-migrate`. Compared with the moved section 7 and the corrected steps: approvals, removal only on an explicit statement (D-62), takeover, undo only before `rdd init` (D-75), no change of code. Accurate; not edited.

## concepts/knowledge

Changed: `DEVELOPMENT_METHODOLOGY.md`, `rdd-specify`. Kinds of knowledge, tags, loading of context. "The child takes precedence" holds before and after D-21. Accurate; not edited.

## concepts/governing-documents

Changed: `manifest.json`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-sandbox`. Edited: a paragraph under "Agent commands" on the shorter Core of 3.1.0. The table row on the Core stays true.

## concepts/roles

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-fix`, `rdd-implement`, `rdd-migrate`, `rdd-plan`, `rdd-reconcile-fix`, `rdd-reconcile`, `rdd-release-version`, `rdd-tasks`. Who decides what. The reserved decisions stay in the core. Accurate; not edited.

## concepts/versions

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`. Edited: in 3.1.0 recording a release also repairs links in Fundamental knowledge (D-15). Inheritance and the copy-or-leave decision are unchanged.

## concepts/issues-and-blockers

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`. Statuses, authority, Known Behavior, withdrawal. All stay in full in the core. Accurate; not edited.

## story-lifecycle

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-implement`, `rdd-plan`, `rdd-register-story`, `rdd-sandbox`, `rdd-specify`, `rdd-tasks`. Overview of the stages, registration and identity. Accurate; not edited.

## story-lifecycle/specify

Changed: `DEVELOPMENT_METHODOLOGY.md`, `rdd-plan`, `rdd-reconcile`, `rdd-register-story`, `rdd-specify`. Edited: 3.1.0 accepts `Awaiting Approval` (D-19), lets the agent read inside the affected modules (D-45), and a Story can also be relocated by turning it into a Superstory (D-09).

## story-lifecycle/plan

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-plan`, `rdd-sandbox`. The plan content, the Test Pyramid Gate, revisions, the brief for substantial work. D-04 and D-41 contradict nothing in it. Accurate; not edited.

## story-lifecycle/sandbox

Changed: `DEVELOPMENT_METHODOLOGY.md`, `rdd-implement`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`. Edited: one variant is enough in 3.1.0 (D-47), and the state `Awaiting Approval` and the condition for `Completed` in an iteration (D-03, D-52). Technical trials were already described (D-06).

## story-lifecycle/tasks

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-implement`, `rdd-tasks`. Gate with coverage and approval (D-01), and the reason for `None` (D-42), were already described. Accurate; not edited.

## story-lifecycle/implement

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-implement`, `rdd-register-story`. Order of a slice, review, stops, Full Tests. The steps moved with their wording. Accurate; not edited.

## story-lifecycle/reconcile

Changed: `DEVELOPMENT_METHODOLOGY.md`, `rdd-implement`, `rdd-reconcile`. Proposal mode changes nothing before approval (D-02): already described so. Accurate; not edited.

## guides/ai-agents

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-fix`, `rdd-implement`, `rdd-plan`, `rdd-register-story`, `rdd-release-version`, `rdd-specify`, `rdd-tasks`. Edited: projects without commands, and reading the command again after a shortened context.

## guides/review-and-approve

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-fix`, `rdd-implement`, `rdd-plan`, `rdd-sandbox`, `rdd-specify`, `rdd-tasks`. What to check at each gate; "if the agent built variants" holds with D-47. Accurate; not edited.

## guides/fix-a-bug

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-fix`, `rdd-reconcile-fix`. Edited: a Direct Fix registers no Issue for the corrected defect unless you ask (D-22).

## guides/testing

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-release-version`. Edited: the rule *Computer load*, as it stands in `TEST_METHODOLOGY.md` of 3.1.0.

## guides/parallel-work

Changed: `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-fix`, `rdd-implement`, `rdd-plan`, `rdd-register-story`, `rdd-release-version`, `rdd-specify`. Edited: the shared working folder for documents, the offer of separate sessions (stated as not tried with an agent) and the step on worktrees. `rdd-superstory` is a declared source now.

## guides/versions

Changed: `DEVELOPMENT_METHODOLOGY.md`, `rdd-release-version`. Edited: the exception for links in Fundamental knowledge (D-15), and that an unfinished transition is completed (D-17).

## guides/product-methodology

Changed: `DEVELOPMENT_METHODOLOGY.md`. Obligations and `/rdd-reconcile-methodology`, whose text did not change. Accurate; not edited.

## studio/visual-world

Changed: `DEVELOPMENT_METHODOLOGY.md`. How records are drawn. The record contracts are unchanged. Accurate; not edited.

## studio/terminals

Changed: `DEVELOPMENT_METHODOLOGY.md`. Which commands Studio sends. Unchanged. Accurate; not edited.

## reference/cli

Changed: `manifest.json`. Changed source: the manifest only. No command of the Toolkit changed. Accurate; not edited.

## reference/skills

Changed: `manifest.json`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-fix`, `rdd-implement`, `rdd-migrate`, `rdd-plan`, `rdd-reconcile-fix`, `rdd-reconcile`, `rdd-register-story`, `rdd-release-version`, `rdd-sandbox`, `rdd-specify`, `rdd-tasks`. Edited: where the rules are in 3.1.0, `Awaiting Approval` for `/rdd-specify --story` (D-19), one Sandbox variant (D-47).

## reference/agent-integrations

Changed: `manifest.json`. Edited: how a project without commands gets them, and that no real Codex has run with the rules of 3.1.0.

## reference/project-structure

Changed: `manifest.json`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `rdd-sandbox`, `rdd-tasks`. Edited: the row on `DEVELOPMENT_METHODOLOGY.md` says that the detailed steps are in the commands.

## reference/records

Changed: `DEVELOPMENT_METHODOLOGY.md`, `rdd-implement`, `rdd-register-story`, `rdd-tasks`. Edited: a mere defect of form does not hold up a command in 3.1.0 (D-26). The formats and terms are unchanged.

## guides/updating

Not named by the impact check. Edited on the plan: the section "What methodology 3.1.0 changes", with the case of an own version of a command. The statements on `rdd init`, `rdd update` and "Not managed after the update" were tried in slice 9 and in session S6.

## reference/glossary

Not named by the impact check. Edited on the plan: the entry "RDD Core".

## reference/platforms

Not named by the impact check. Edited: the item on methodology 3.1.0. No availability term changed: the version was already **In development**.
