# Public Documentation check, 2026-12-23: Superstories in development (Story v3.1/004, slice 7, PM-1)

Record of the check of the pages whose declared sources Story v3.1/004 changed: the methodology resources and manifest frozen as methodology 3.1.0 (slice 6), the package statement and the label of the new record contract in `rdd validate` (slice 2). `verify-page <page> --record <this file>#<anchor>` cites the sections below.

## Method

- **What changed in the declared sources.** The rules gain the subsection Superstories, the contract row C10 and five pointer sentences; 11 Skills gain a Superstory sentence or step, each beginning with its condition, so that a project without a Superstory follows the same text (NFR-1); the `AGENTS.md` template gains one sentence; the manifest declares methodology 3.1.0 with two new Skills; the package statement names 3.1.0; `rdd validate` gains the label `Superstory (C10)`. No other rule, behavior, availability term, restriction, platform or command changed.
- **What the Documentation describes.** It describes methodology 3.0.0 and the released Toolkit (`documentation.json`, the introduction and Platforms and limitations), which have no Superstories. Its statements about them stay accurate. Superstories exist only in the development state of methodology 3.1.0 and in no released version; every page that mentions them says so, with the term **In development**, as the Product Owner directed on 2026-12-23. Their status is owned by [Platforms and limitations](/docs/reference/platforms/#in-development) and their description by [Superstories](/docs/guides/parallel-work/#superstories).
- **How the pages were checked.** Every page below was searched for statements that the changed sources could contradict: the order or independence of Stories, Story paths and folders, the Stories table, release and rename handling, the number of agent commands and resources, the methodology version, the record contracts and `rdd validate`'s output. Where a statement concerned Superstories, it was added in the development form above; where it concerned methodology 3.0.0 or the released Toolkit, it was kept.
- **Reviewer and limits.** One agent (the builder), not an independent reviewer. Pages were read where these subjects appear, not again in full. The Documentation validator passed after the edits (`npm test -- --workspace public-documentation`).

## introduction

Checked against: all 6 declared sources. 3 equal their verified digests; `packages/methodology/manifest.json` differs by version 3.1.0, two new Skills, new digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## introduction/why-rdd

Checked against: all 4 declared sources. 2 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## introduction/principles

Checked against: all 5 declared sources. 1 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## getting-started

Checked against: all 7 declared sources. 5 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## getting-started/installation

Checked against: all 8 declared sources. 7 equal their verified digests; `tools/distribution/contract/PLATFORMS.md` differs by the bundled-methodology sentence names 3.1.0 and the Claude Code-only testing of Superstories.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## getting-started/new-project

Checked against: all 9 declared sources. 5 equal their verified digests; `packages/methodology/manifest.json` differs by version 3.1.0, two new Skills, new digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-sandbox` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## getting-started/first-story

Checked against: all 10 declared sources. 1 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-reconcile` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill; `rdd-sandbox` differs by the Superstory sentence or step of the Skill; `rdd-specify` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## getting-started/existing-project

Checked against: all 6 declared sources. 5 equal their verified digests; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## concepts/knowledge

Checked against: all 3 declared sources. 0 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-specify` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## concepts/governing-documents

Checked against: all 12 declared sources. 8 equal their verified digests; `packages/methodology/manifest.json` differs by version 3.1.0, two new Skills, new digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-sandbox` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## concepts/roles

Checked against: all 15 declared sources. 6 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-fix` differs by the Superstory sentence or step of the Skill; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-reconcile-fix` differs by the Superstory sentence or step of the Skill; `rdd-reconcile` differs by the Superstory sentence or step of the Skill; `rdd-release-version` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## concepts/versions

Checked against: all 4 declared sources. 2 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: One paragraph: how a release handles a Superstory (stays closed, moves whole, or is divided with one decision), **In development**, in no released version.

Verdict: accurate, under the limits above

## concepts/issues-and-blockers

Checked against: all 3 declared sources. 1 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## story-lifecycle

Checked against: all 9 declared sources. 2 equal their verified digests; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill; `rdd-sandbox` differs by the Superstory sentence or step of the Skill; `rdd-specify` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: One sentence: in the development state a Story can be a part of a Superstory, **In development**, in no released version.

Verdict: accurate, under the limits above

## story-lifecycle/specify

Checked against: all 5 declared sources. 0 equal their verified digests; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-reconcile` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill; `rdd-specify` differs by the Superstory sentence or step of the Skill.

Result: One paragraph: `--superstory <identity>`, in the development state, **In development**, in no released version.

Verdict: accurate, under the limits above

## story-lifecycle/plan

Checked against: all 5 declared sources. 1 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-sandbox` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## story-lifecycle/sandbox

Checked against: all 6 declared sources. 0 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-sandbox` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: One paragraph: the nested case path of a part, **In development**, in no released version.

Verdict: accurate, under the limits above

## story-lifecycle/tasks

Checked against: all 5 declared sources. 1 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## story-lifecycle/implement

Checked against: all 5 declared sources. 1 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## story-lifecycle/reconcile

Checked against: all 4 declared sources. 0 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-reconcile` differs by the Superstory sentence or step of the Skill.

Result: One paragraph: a part's Reconcile also updates its row and the closure, **In development**, in no released version.

Verdict: accurate, under the limits above

## guides/ai-agents

Checked against: all 14 declared sources. 5 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-fix` differs by the Superstory sentence or step of the Skill; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill; `rdd-release-version` differs by the Superstory sentence or step of the Skill; `rdd-specify` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## guides/review-and-approve

Checked against: all 8 declared sources. 1 equal their verified digests; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-fix` differs by the Superstory sentence or step of the Skill; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-sandbox` differs by the Superstory sentence or step of the Skill; `rdd-specify` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## guides/fix-a-bug

Checked against: all 5 declared sources. 1 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-fix` differs by the Superstory sentence or step of the Skill; `rdd-reconcile-fix` differs by the Superstory sentence or step of the Skill.

Result: One paragraph: a listed fix waits its turn, one implementation at a time, **In development**, in no released version.

Verdict: accurate, under the limits above

## guides/testing

Checked against: all 6 declared sources. 3 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-release-version` differs by the Superstory sentence or step of the Skill.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## guides/parallel-work

Checked against: all 14 declared sources. 6 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-fix` differs by the Superstory sentence or step of the Skill; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill; `rdd-release-version` differs by the Superstory sentence or step of the Skill; `rdd-specify` differs by the Superstory sentence or step of the Skill.

Result: The sentence that the methodology has no mechanism ordering one Story behind another now names methodology 3.0.0 and points to Superstories; a new section `superstories` describes them as **In development**, in no released version, not shown by Studio, verified with Claude Code only, in prepared sessions and on one small real project, not with OpenAI Codex or on a large project.

Verdict: accurate, under the limits above

## guides/versions

Checked against: all 6 declared sources. 3 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-release-version` differs by the Superstory sentence or step of the Skill.

Result: One paragraph: the one copy-or-leave decision for a divided Superstory, **In development**, in no released version.

Verdict: accurate, under the limits above

## guides/product-methodology

Checked against: all 6 declared sources. 4 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## guides/updating

Checked against: all 5 declared sources. 4 equal their verified digests; `AGENTS.md` differs by one sentence of §3 on Superstories.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## studio

Checked against: all 19 declared sources. 18 equal their verified digests; `tools/distribution/contract/PLATFORMS.md` differs by the bundled-methodology sentence names 3.1.0 and the Claude Code-only testing of Superstories.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## studio/visual-world

Checked against: all 3 declared sources. 2 equal their verified digests; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## studio/terminals

Checked against: all 18 declared sources. 17 equal their verified digests; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## reference/cli

Checked against: all 18 declared sources. 16 equal their verified digests; `apps/cli/src/commands/validate-output.ts` differs by the label `Superstory (C10)` for warnings of the new contract; `packages/methodology/manifest.json` differs by version 3.1.0, two new Skills, new digests.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## reference/skills

Checked against: all 21 declared sources. 8 equal their verified digests; `packages/methodology/manifest.json` differs by version 3.1.0, two new Skills, new digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-fix` differs by the Superstory sentence or step of the Skill; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-plan` differs by the Superstory sentence or step of the Skill; `rdd-reconcile-fix` differs by the Superstory sentence or step of the Skill; `rdd-reconcile` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill; `rdd-release-version` differs by the Superstory sentence or step of the Skill; `rdd-sandbox` differs by the Superstory sentence or step of the Skill; `rdd-specify` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: The opening says methodology 3.0.0 has 14 commands and two more are **In development**; two overview rows and a section `superstory-commands` for `/rdd-superstory` and `/rdd-sync-superstory`, **In development**, in no released version.

Verdict: accurate, under the limits above

## reference/agent-integrations

Checked against: all 8 declared sources. 7 equal their verified digests; `packages/methodology/manifest.json` differs by version 3.1.0, two new Skills, new digests.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## reference/project-structure

Checked against: all 18 declared sources. 13 equal their verified digests; `packages/methodology/manifest.json` differs by version 3.1.0, two new Skills, new digests; `AGENTS.md` differs by one sentence of §3 on Superstories; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-sandbox` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: One paragraph: a Superstory's folder and its parts' paths, **In development**, in no released version.

Verdict: accurate, under the limits above

## reference/records

Checked against: all 7 declared sources. 3 equal their verified digests; `DEVELOPMENT_METHODOLOGY.md` differs by the subsection Superstories, row C10 and five pointer sentences; `rdd-implement` differs by the Superstory sentence or step of the Skill; `rdd-register-story` differs by the Superstory sentence or step of the Skill; `rdd-tasks` differs by the Superstory sentence or step of the Skill.

Result: A section `superstory` gives the record of a Superstory hub (C10), **In development**, in no released version. The validation section, which names the methodology versions `rdd validate` reads in the released Toolkit, stays accurate.

Verdict: accurate, under the limits above

## reference/platforms

Checked against: all 11 declared sources. 10 equal their verified digests; `tools/distribution/contract/PLATFORMS.md` differs by the bundled-methodology sentence names 3.1.0 and the Claude Code-only testing of Superstories.

Result: A summary row and the section `in-development` now state that Superstories are **In development**, only in the development state of methodology 3.1.0, in no released version, not shown by Studio, verified with Claude Code only and not with OpenAI Codex or on a large project; `methodology-version` says that 3.1.0 is in development in the repository and bundled by no released Toolkit. The page's statements about the released Toolkit and methodology 3.0.0 stay accurate.

Verdict: accurate, under the limits above

## reference/troubleshooting

Checked against: all 33 declared sources. 32 equal their verified digests; `apps/cli/src/commands/validate-output.ts` differs by the label `Superstory (C10)` for warnings of the new contract.

Result: no statement of the page is affected: what it says holds for methodology 3.0.0 and the released Toolkit, and it says nothing that the Superstory additions contradict. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: the Fundamental changes of the Story (2026-12-23)

After `/rdd-reconcile` of Story v3.1/004 updated Fundamental knowledge, `impact` listed the 28 pages below. The Fundamental changes state the development state (methodology 3.1.0, Superstories) beside the unchanged facts of the published Toolkit 3.0.0. Each page was searched for the statements these changes could affect (the bundled version and its counts of commands, resources and package entries; Codex verification; updates; initialization; record reading; Studio's records), and the lines found are named below, under the method and limits of the [method above](#method).

## Reconcile: introduction

Checked against: all 6 declared sources. 4 equal their verified digests; `methodology/distributed-methodology.md` differs by methodology 3.1.0 with Superstories in the development state only, and its acceptance; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex.

Result: Line 41 says the Documentation describes methodology 3.0.0, which stays true; the page says nothing about Codex results or Superstories. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: introduction/why-rdd

Checked against: all 4 declared sources. 3 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex.

Result: Line 45 names the two supported agents; the new Codex limitation concerns only Superstories, which the page does not mention. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: getting-started

Checked against: all 7 declared sources. 3 equal their verified digests; `methodology/distributed-methodology.md` differs by methodology 3.1.0 with Superstories in the development state only, and its acceptance; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state.

Result: Line 7 names the supported agents and platforms; nothing about the bundled version, initialization or the package count. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: getting-started/installation

Checked against: all 8 declared sources. 3 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Line 30 says the package holds methodology 3.0.0 and 14 agent commands, true of the published package; the page installs the published package only. Updates, initialization and Studio are mentioned without the changed facts. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: getting-started/new-project

Checked against: all 9 declared sources. 5 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set.

Result: Lines 54 and 66 show `rdd init` of the published Toolkit (methodology 3.0.0, 14 agent commands), still accurate for it; no validation statement about Superstories. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: getting-started/existing-project

Checked against: all 6 declared sources. 3 equal their verified digests; `methodology/distributed-methodology.md` differs by methodology 3.1.0 with Superstories in the development state only, and its acceptance; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state.

Result: Line 24 compares with the bundled 3.0.0 of the published Toolkit; line 83 on migration is unchanged by this Story. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: concepts/governing-documents

Checked against: all 12 declared sources. 7 equal their verified digests; `methodology/distributed-methodology.md` differs by methodology 3.1.0 with Superstories in the development state only, and its acceptance; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Line 64 says 14 agent commands, true of 3.0.0; lines 38, 39 and 58 on templates, governing documents and `rdd update` are unchanged in substance. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: concepts/roles

Checked against: all 15 declared sources. 13 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: No statement about agent verification, versions or Studio's records that the changes touch. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: concepts/versions

Checked against: all 4 declared sources. 3 equal their verified digests; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state.

Result: Line 62, added in slice 7, states Superstory release handling as in development; initialization is not described here beyond the first version, whose form is unchanged. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: story-lifecycle

Checked against: all 9 declared sources. 8 equal their verified digests; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Line 81, added in slice 7, states the nested part as in development; nothing about Studio's records message. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: guides/ai-agents

Checked against: all 14 declared sources. 11 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 8, 60 and 78 on installed commands and records are unchanged in substance; no Codex verification claim about Superstories. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: guides/testing

Checked against: all 6 declared sources. 4 equal their verified digests; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state.

Result: Its statements on test records (lines 60 and 150 to 163) are unaffected by the update and initialization changes. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: guides/parallel-work

Checked against: all 14 declared sources. 11 equal their verified digests; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: The section `superstories` (lines 99 to 110) already states the development state, the Claude Code-only verification and that Studio does not show Superstories; line 91 names the published 3.0.0. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: guides/versions

Checked against: all 6 declared sources. 4 equal their verified digests; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set.

Result: Line 86 describes the release decision of 3.0.0; line 96 states the Superstory decision as in development; nothing about validation counts. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: guides/product-methodology

Checked against: all 6 declared sources. 4 equal their verified digests; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set.

Result: Lines 63, 64 and 148 concern product obligations, `AGENTS.md` and `rdd update` without the changed facts. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: guides/updating

Checked against: all 5 declared sources. 1 equal their verified digests; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Line 16 says updating to the bundled 3.0.0 is checked by the Toolkit's tests, true of the published Toolkit; the 3.1.0 counts concern the development state only. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: studio

Checked against: all 19 declared sources. 16 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 110 and 161 on records and agents are unchanged in substance; Superstories are not mentioned and the published Studio has none. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: studio/visual-world

Checked against: all 3 declared sources. 2 equal their verified digests; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Line 106 says records are read as the project's declared version defines them, which the nested reading under 3.1.0 follows. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: studio/knowledge

Checked against: all 15 declared sources. 14 equal their verified digests; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 155 and 221 on released versions and record formats are unaffected. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: studio/terminals

Checked against: all 18 declared sources. 15 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 9 and 174 to 179 on release counts of Stories not closed hold for the published Studio; the inclusion of nested Stories applies only to the development state. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/cli

Checked against: all 18 declared sources. 13 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 69 and 104 show the published Toolkit's `rdd init` (14 agent commands, methodology 3.0.0), still accurate for it. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/skills

Checked against: all 21 declared sources. 17 equal their verified digests; `methodology/distributed-methodology.md` differs by methodology 3.1.0 with Superstories in the development state only, and its acceptance; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Line 1 names methodology 3.0.0's 14 commands and the two in development; the section `superstory-commands` states their status. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/agent-integrations

Checked against: all 8 declared sources. 3 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 13 and 23 say 14 agent commands, true of 3.0.0; line 92 on checked Claude Code versions is unchanged. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/project-structure

Checked against: all 18 declared sources. 11 equal their verified digests; `methodology/distributed-methodology.md` differs by methodology 3.1.0 with Superstories in the development state only, and its acceptance; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 5, 15, 58, 78 and 113 describe a project of the published Toolkit (14 commands, methodology 3.0.0); line 158 states the Superstory folder as in development. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/records

Checked against: all 7 declared sources. 5 equal their verified digests; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 12 and 178 name the versions whose records the published Toolkit reads; the section `superstory` (line 145) states C10 as in development, consistent with the new validation knowledge. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/platforms

Checked against: all 11 declared sources. 4 equal their verified digests; `methodology/distributed-methodology.md` differs by methodology 3.1.0 with Superstories in the development state only, and its acceptance; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/distribution.md` differs by the development-state package holds 281 entries and methodology 3.1.0; the published 3.0.0 is unchanged; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Line 3 and the methodology-version section describe the published 3.0.0 and say 3.1.0 is in development; lines 39 and 111 state Superstories' status and their Claude Code-only verification; line 74 on Codex is unchanged. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/troubleshooting

Checked against: all 33 declared sources. 28 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/methodology-updates.md` differs by the update ends at 3.1.0 in the development state, its counts, and the update from 3.0.0 on a private build; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state; `product/project-validation.md` differs by the reading of Superstory hubs and nested Stories under the 3.1.0 contract set; `product/studio.md` differs by the records message carries nested Stories and no Superstory; Studio has no Superstory display.

Result: Lines 145, 195, 308 and 387 show messages of the published Toolkit with methodology 3.0.0, still accurate for it. The page was not edited.

Verdict: accurate, under the limits above

## Reconcile: reference/glossary

Checked against: all 3 declared sources. 1 equal their verified digests; `product/agent-integrations.md` differs by one limitation: the 3.1.0 sessions ran with Claude Code only, none with Codex; `product/project-initialization.md` differs by the initial-version form pinned to 3.1.0 (form unchanged) and 16 Skills in the development state.

Result: Line 23 (14 commands) and lines 107 and 112 (bundled methodology 3.0.0) describe the published Toolkit; line 87 states Superstory as in development. The page was not edited.

Verdict: accurate, under the limits above
