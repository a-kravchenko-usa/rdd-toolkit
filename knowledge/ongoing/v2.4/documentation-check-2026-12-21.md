# Public Documentation verification, 2026-12-21 (pre-release actualization, PM-1)

Record of the page-by-page check of all 40 public pages against their declared sources, made during the documentation actualization the Product Owner authorized on 2026-12-21. It is standalone documentation maintenance, not a Story. `verify-page <page> --record <this file>#<anchor>` cites the sections below. Related Issue: [`Q-054`](./ISSUES.md).

## Method

- **Order.** Fundamental Knowledge was reviewed and corrected first, then each page was checked against its declared sources as they stood after that, on the working tree over commit `e20773a`.
- **Reviewers.** Six independent AI reviewers (P1 to P6), each responsible for its own pages, read every assigned page in full. Each section states which sources were read in full, which only in the parts a page rests on, and what could not be verified. The coordinating agent read `reference/platforms` and most of `guides/testing` in full again and scanned all pages for stale version and status statements.
- **Version baseline.** The pages now describe methodology `3.0.0`, which the Toolkit bundles. They described `2.2.0` with `3.0.0` as an annotated development state. Nothing is described as released. The distinction between the verified package (Story `v2/012`) and the development state stays for product capabilities. No availability term, definition or publication restriction was changed in this check; the Product Owner's later decision on one capability is recorded in the sections it affects.
- **Limits.** This was a reading and command-line check on macOS. No real agent was run, Studio was not opened in a browser, and no package was built or installed. By-hand and real-agent statements rest on their existing records.
- **After the page checks** one declared source changed: the statement in `knowledge/fundamental/product/methodology-updates.md` on whether `rdd init --agent` takes `.rdd/update.lock`. Two reviewers (P4, P6) had reported it as contradicting the code and other documents, and their pages were checked against the correct behavior.

Abbreviations: `R/` is `packages/methodology/resources/`; `S/` and "Skill x" are `R/_claude/skills/`; `F` is `knowledge/fundamental/product`; "Core" is `R/DEVELOPMENT_METHODOLOGY.md.resource`, "Testing" is `R/TEST_METHODOLOGY.md.resource`, "Constitution" is `R/AGENTS.md.resource`. The Core and Testing resources are byte-identical to the root documents and were read through those; the Constitution was read through the root copy and a complete diff.

## Pre-publication correction of methodology 3.0.0

On 2026-12-21, after the checks below, four wording corrections were made to methodology `3.0.0` on the Product Owner's authorization (Issue [`Q-033`](./ISSUES.md)): the status `Not Completed`, the full Story path after `--story`, the `checkpoint:` line, and proposal mode by `--propose` or an unambiguous natural-language request. They changed `DEVELOPMENT_METHODOLOGY.md` and the Skills `rdd-register-story`, `rdd-migrate` and `rdd-reconcile`, which 31 pages declare. All pages were searched for statements that restate the four passages. Corrected: `story-lifecycle/reconcile`, `reference/skills` and `concepts/roles` (proposal mode in words) and `reference/project-structure` (the size and digest in the manifest example). No other page states the changed text.

The 12 pages refreshed earlier are among the 31, so their recorded digests are out of date again. Every page's digest is therefore refreshed after the commit. A fifth correction followed on the Product Owner's decision: the agent that receives the explicit decision to skip Sandbox records `Skipped`, during Plan or in the Sandbox stage, without a separate `/rdd-sandbox` invocation (`DEVELOPMENT_METHODOLOGY.md`, `rdd-plan`). All pages that mention skipping were checked: `story-lifecycle/plan` and `story-lifecycle/sandbox` now state it, `reference/project-structure` has the new size and digest, and the others already agree.

## Availability terms (Product Owner decision, 2026-12-21)

After the page checks below, the Product Owner approved new definitions: **Available** is implemented and available in the version being described; **Available with limitations** is implemented, with explicitly stated limitations; **In development** is an implementation that is not yet complete. Publication, delivery, platform support and verification coverage are separate.

- Reclassified from **In development**: the OpenAI Codex integration and dropping an image on a terminal (**Available with limitations**), and adding an agent integration to an initialized project (**Available**). Nothing described is **In development** now; the section `#in-development` of `reference/platforms` stays and says so.
- The pages describe the current version instead of an earlier "verified package"; the qualifier "in the development state" was removed. `reference/platforms` says that the version is not published and that its final release package has not been verified.
- Unchanged: installation is **Not available**, migrating existing knowledge is **Experimental**, Linux is Beta, no browser is supported.
- Evidence: the built command line run in a scratch project on 2026-12-21 (`rdd init --agent` for `codex` and then `claude-code`, `rdd adopt --agent` refused, `rdd agents` with both agents), and the package statement for the limitations.

This section supersedes the statements about availability terms in the page records below.

## Source changes after the page checks

Reviewed on 2026-12-21, at commit `4894c7d`, before the digests were refreshed; the substantive page checks below were reused and not repeated. The declared sources changed after those checks are:

- **Methodology `3.0.0` wording** (the Core and the Skills `rdd-register-story`, `rdd-migrate`, `rdd-reconcile` and `rdd-plan`; the manifest): reviewed as described above; the size and digest of the manifest example in `reference/project-structure` equal the manifest.
- **The package statement and `product/distribution.md`:** customer-facing wording and fewer disclosures. The pages that declare them were corrected with the same facts.
- **`product/studio.md`, `agent-integrations.md` and `cli.md`, `rdd studio --help` and `run.ts`:** corrections toward the code, and context reporting switched off. No page describes context reporting or a theme setting; the pages' statements on `flock`, `ps` and adding an integration agree with them.
- **`docs/preparing-an-existing-project.md`:** an integration can be added with `rdd init --agent`; `getting-started/existing-project` says the same.

No page needed a further correction.

## Source digests

`verify-page` was run on 2026-12-21 for all 40 pages, one page at a time, at commit `4894c7d`, with these commands:

```text
node tools/presentation/dist/cli.js verify-page introduction --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#introduction
node tools/presentation/dist/cli.js verify-page introduction/why-rdd --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#introductionwhy-rdd
node tools/presentation/dist/cli.js verify-page introduction/principles --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#introductionprinciples
node tools/presentation/dist/cli.js verify-page getting-started --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#getting-started
node tools/presentation/dist/cli.js verify-page getting-started/installation --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#getting-startedinstallation
node tools/presentation/dist/cli.js verify-page getting-started/new-project --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#getting-startednew-project
node tools/presentation/dist/cli.js verify-page getting-started/first-story --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#getting-startedfirst-story
node tools/presentation/dist/cli.js verify-page getting-started/existing-project --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#getting-startedexisting-project
node tools/presentation/dist/cli.js verify-page concepts/knowledge --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#conceptsknowledge
node tools/presentation/dist/cli.js verify-page concepts/governing-documents --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#conceptsgoverning-documents
node tools/presentation/dist/cli.js verify-page concepts/roles --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#conceptsroles
node tools/presentation/dist/cli.js verify-page concepts/versions --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#conceptsversions
node tools/presentation/dist/cli.js verify-page concepts/issues-and-blockers --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#conceptsissues-and-blockers
node tools/presentation/dist/cli.js verify-page story-lifecycle --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#story-lifecycle
node tools/presentation/dist/cli.js verify-page story-lifecycle/specify --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#story-lifecyclespecify
node tools/presentation/dist/cli.js verify-page story-lifecycle/plan --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#story-lifecycleplan
node tools/presentation/dist/cli.js verify-page story-lifecycle/sandbox --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#story-lifecyclesandbox
node tools/presentation/dist/cli.js verify-page story-lifecycle/tasks --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#story-lifecycletasks
node tools/presentation/dist/cli.js verify-page story-lifecycle/implement --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#story-lifecycleimplement
node tools/presentation/dist/cli.js verify-page story-lifecycle/reconcile --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#story-lifecyclereconcile
node tools/presentation/dist/cli.js verify-page guides/ai-agents --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidesai-agents
node tools/presentation/dist/cli.js verify-page guides/review-and-approve --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidesreview-and-approve
node tools/presentation/dist/cli.js verify-page guides/fix-a-bug --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidesfix-a-bug
node tools/presentation/dist/cli.js verify-page guides/testing --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidestesting
node tools/presentation/dist/cli.js verify-page guides/parallel-work --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidesparallel-work
node tools/presentation/dist/cli.js verify-page guides/versions --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidesversions
node tools/presentation/dist/cli.js verify-page guides/product-methodology --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidesproduct-methodology
node tools/presentation/dist/cli.js verify-page guides/updating --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#guidesupdating
node tools/presentation/dist/cli.js verify-page studio --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#studio
node tools/presentation/dist/cli.js verify-page studio/visual-world --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#studiovisual-world
node tools/presentation/dist/cli.js verify-page studio/knowledge --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#studioknowledge
node tools/presentation/dist/cli.js verify-page studio/terminals --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#studioterminals
node tools/presentation/dist/cli.js verify-page reference/cli --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referencecli
node tools/presentation/dist/cli.js verify-page reference/skills --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referenceskills
node tools/presentation/dist/cli.js verify-page reference/agent-integrations --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referenceagent-integrations
node tools/presentation/dist/cli.js verify-page reference/project-structure --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referenceproject-structure
node tools/presentation/dist/cli.js verify-page reference/records --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referencerecords
node tools/presentation/dist/cli.js verify-page reference/platforms --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referenceplatforms
node tools/presentation/dist/cli.js verify-page reference/troubleshooting --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referencetroubleshooting
node tools/presentation/dist/cli.js verify-page reference/glossary --record knowledge/ongoing/v2.4/documentation-check-2026-12-21.md#referenceglossary
```

Then `node tools/presentation/dist/cli.js impact` should list no page.

## introduction

Reviewer P1.

Checked against: `packages/methodology/resources/AGENTS.md.resource` and `DEVELOPMENT_METHODOLOGY.md.resource` (in full); `knowledge/fundamental/product/agent-integrations.md` (in full); `knowledge/fundamental/product/cli.md` (in full); `knowledge/fundamental/methodology/distributed-methodology.md` (part: distribution, versions, Core access, locations, gates); `packages/methodology/manifest.json` (version and first entries). Code consulted: `rdd --help` output.

Result: "describes methodology 2.2.0" -> 3.0.0. The two knowledge layers, the Story and Bug Fix lifecycles, reconciliation, Product Owner authority and what the CLI does agree with the sources; no other change.

Not verifiable: that the linked GitHub repository is open to the public. The address equals this repository's configured remote; its visibility was not checked. The statement about how fast an agent can write a feature is illustrative.

Verdict: accurate after correction

## introduction/why-rdd

Reviewer P1.

Checked against: `AGENTS.md.resource`, `DEVELOPMENT_METHODOLOGY.md.resource`, `TEST_METHODOLOGY.md.resource` (in full); `knowledge/fundamental/product/agent-integrations.md` (in full).

Result: Costs said that a specification and a plan are read and approved before code -> a specification, a plan and a task list (the Tasks approval gate). Verification cost named only slice checks -> also one run of the ordinary tests after the last slice, except for a documentation-only Story (Full Tests). The table of mechanisms, the stop after a check fails twice, the fit and the agent statuses agree with the sources. Availability terms unchanged.

Not verifiable: the problems described and the cases where RDD does not fit are reasoning, not measured facts; the page says that nothing about speed or productivity was measured. The example is labeled illustrative.

Verdict: accurate after correction

## introduction/principles

Reviewer P1.

Checked against: `AGENTS.md.resource`, `DEVELOPMENT_METHODOLOGY.md.resource`, `TEST_METHODOLOGY.md.resource`, and the Skills `rdd-plan` and `rdd-tasks` (all in full).

Result: no change needed. The quotation from the constitution is exact (section 1). Checked one by one: Product Owner authority; the repository and not a chat as project state (section 4); separation of verified facts and plans; a slice complete only after passing checks with recorded evidence; a file's existence is not approval; a checked slice is recorded, not verified; results only for executed tests; the audit outcomes and closure only by the Reconcile stage; one source per fact; progressive loading "never trade correctness for token savings"; escalation, and the stop after two failed attempts during Implement.

Not verifiable: the reasons given for each principle (for example that two copies of a fact can drift) are explanation, not sourced rules.

Verdict: accurate

## getting-started

Reviewer P1.

Checked against: `AGENTS.md.resource`, `DEVELOPMENT_METHODOLOGY.md.resource` (in full); `knowledge/fundamental/product/distribution.md`, `project-adoption.md`, `project-initialization.md`, `agent-integrations.md` (in full); `distributed-methodology.md` (part, as for `introduction`).

Result: "approve each stage's result" was wrong, because Implement and, by default, Reconcile have no approval gate -> the specification, the plan and the task list are each approved, or changes requested, before code is written. The unpublished state, platform, agent and Experimental statements, and the adoption condition (at least one governing document identical to the bundled one) agree with the sources. Availability terms unchanged.

Not verifiable: nothing beyond the limits that the linked platforms page states.

Verdict: accurate after correction

## getting-started/installation

Reviewer P1.

Checked against: `knowledge/fundamental/product/agent-integrations.md`, `cli.md`, `distribution.md`, `project-adoption.md`, `project-initialization.md` (in full); `methodology-updates.md`, `studio.md` and `tools/distribution/contract/PLATFORMS.md` (parts: opt-in updates; Studio platforms, Linux, Git, launcher and limitations, by search; installation, verified platforms, Linux and isolation). Code consulted: `rdd --version`, `rdd --help`, and `rdd agents` with and without an agent on the search path.

Result: bundled methodology 2.2.0 with 13 agent commands -> 3.0.0 with 14, with a link to its verification limits. Version `0.0.0` -> the development state prints `2.2.0`, the verified package reported `0.0.0`. Claude Code "needed for `rdd agents`" -> that command runs without it and reports `not found`. "Tested with Git 2.54.0 only" -> limited to macOS, because the Linux container checks used the containers' Git. No fenced block or install command; the guarded callout is unchanged.

Not verifiable: the recorded platform, Node.js and file-system results were taken from the sources, not repeated.

Verdict: accurate after correction

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## getting-started/new-project

Reviewer P1.

Checked against: `agent-integrations.md`, `cli.md`, `distribution.md`, `project-initialization.md` (in full); `project-validation.md` (part: scope, order, findings); `packages/methodology/manifest.json` (version and first entries); `AGENTS.md.resource`, `DEVELOPMENT_METHODOLOGY.md.resource`, Skill `rdd-sandbox` (in full). Executed in empty scratch folders: `rdd init --dry-run --agent claude-code`, `rdd init --agent claude-code`, `rdd validate` (also after editing `AGENTS.md`), `rdd agents`, and `rdd init` in folders with a `README.md` and with a different `AGENTS.md`. `rdd agent claude-code` was not run.

Result: counts 43 -> 47; methodology 2.2.0 -> 3.0.0; 13 -> 14 agent commands; the quoted output now equals the executed output apart from the declared shortening and the example path. The page now says that its output is the development state's, that the verified package does not register `v1` (the code was added in commit `63b6197`, after that package's commit `c881aaf`), and that two empty `.gitkeep` files are created.

Not verifiable: Claude Code's own trust questions and discovery of the commands rest on recorded checks.

Verdict: accurate after correction

## getting-started/first-story

Reviewer P1.

Checked against: `AGENTS.md.resource`, `DEVELOPMENT_METHODOLOGY.md.resource`, `TEST_METHODOLOGY.md.resource` and the Skills `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` and `rdd-register-story` (all in full). The page quotes no `rdd` command output; the one CLI command it names, `rdd agent claude-code`, was not run.

Result: added what 3.0.0 requires and the page lacked: Full Tests after the last slice, without approval, before Implement is `Completed`; its evidence as a condition of Reconcile; in the task-list example, a duration estimate for the slice and the `After All Slices` section. Added the assumption that the example project has a typecheck and tests, and what applies where it has none. Stage states, approvals, file names, hub table, the Skipped rule and the stop after two failures agree with the Skills.

Not verifiable: agent responses and excerpts are illustrative and labeled so; this tutorial was not executed with a real agent.

Verdict: accurate after correction

## getting-started/existing-project

Reviewer P1.

Checked against: `docs/preparing-an-existing-project.md`, `DEVELOPMENT_METHODOLOGY.md.resource` (section 7), `agent-integrations.md`, `project-adoption.md`, `project-initialization.md` (in full); `distributed-methodology.md` (part, as for `introduction`). Also the RB-005 record in `tests/status/TEST-STATUS-by-hand.md`. Executed: `rdd init` and `rdd adopt` on an initialized project, `rdd adopt --confirm --agent claude-code` with one identical document followed by `rdd init --agent claude-code`, and `rdd adopt` with no identical document.

Result: compared with "2.2.0" -> 3.0.0. "Bringing a project that cannot be adopted to the bundled methodology is Not available" -> adopting it is Not available; preparation, initialization and migration are the way, and Experimental. "No Toolkit command installs" the commands of an integration recorded without files -> completing it is In development. "Report it as already initialized" -> without `--agent`. The stages, reserved decisions, agent requirements and the limits of the protected-file check agree with the sources. Guarded phrases kept; no fenced block.

Not verifiable: how a real agent carries out a migration; the page says that this acceptance is unfinished.

Verdict: accurate after correction

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## concepts/knowledge

Reviewer P2.

Checked against: `R/AGENTS.md.resource` (all; sections 3, 4 and 10 carry most statements), `R/DEVELOPMENT_METHODOLOGY.md.resource` (all; sections 1, 2, 3 stage 6, 4 and 7), `S/rdd-specify/SKILL.md.resource` (all). No code consulted.

Result: no change needed. The two layers, contents of Fundamental and Ongoing, the four kinds of information, reconciliation of Stories and Documented Fixes, removal or discarding of fix workspaces, tag resolution (`unknown tag: <tag>`, child before parent, halt on ambiguity), progressive context loading and the integrity rules agree with these texts. The migration sentence keeps the term Experimental and agrees with Core section 7.3.5 (verified facts and confirmed intent only). The example tree matches the version and Story layout of Core section 1; its product files are invented.

Not verifiable: how an agent actually loads context; the page says what the methodology instructs.

Verdict: accurate

## concepts/governing-documents

Reviewer P2.

Checked against: `knowledge/fundamental/methodology/distributed-methodology.md` (the parts on what is distributed and on versions), `knowledge/fundamental/product/cli.md` (searched for templates and Skills only), `knowledge/fundamental/product/methodology-updates.md` (nearly all; not its last sections), `knowledge/fundamental/product/project-initialization.md` (what init creates and the first version), `knowledge/fundamental/product/project-validation.md` (all), `knowledge/fundamental/product/studio.md` (Working Tree Review and document writes), `packages/methodology/manifest.json` (version and first entries; the 14 Skill folders were listed), `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource`, `R/TEST_METHODOLOGY.md.resource` (all), `S/rdd-reconcile-methodology/SKILL.md.resource`, `S/rdd-sandbox/SKILL.md.resource` (all). Also `R/PRODUCT_METHODOLOGY.md.resource` (undeclared; heading only). Code: `packages/core/src/update/decide.ts` (template and conflict rules), `apps/studio/src/server/workingTree/git.ts` and `eligibility.ts` (restore to HEAD, delete untracked).

Result: 13 agent commands -> 14. Other statements agree: template and governing kinds, `resource-modified`, refusal of the whole update on a conflict, the two placeholder sections, order of authority, the Discard Changes exception.

Not verifiable: none beyond the general limit on agent behavior.

Verdict: accurate after correction

## concepts/roles

Reviewer P2.

Checked against: `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource`, `R/TEST_METHODOLOGY.md.resource` (all); all of `S/` `rdd-fix`, `rdd-implement`, `rdd-plan`, `rdd-reconcile`, `rdd-reconcile-fix`, `rdd-reconcile-methodology`, `rdd-register-version`, `rdd-release-version`, `rdd-tasks`; `S/rdd-migrate/SKILL.md.resource` (beginning only; the migration sentence rests on Core sections 7.1 and 7.6.4); `knowledge/fundamental/product/agent-integrations.md` (searched) and `knowledge/fundamental/product/studio.md` (searched): no statement was found to rest on `studio.md`. Also `S/rdd-rename-version` (undeclared; beginning and sections 4 to 7).

Result: Release Blocker settlement "considering a fix verified" -> accepting the verification evidence. Rename row: version hedge removed. Testing row split and completed with approvals the page lacked: a full regression suite between slices, more than ten minutes for a slice, remaining Full Tests failures, Release Tests, the list of complex infrastructure tests, Commit Gate runs over ten minutes. Both constitution quotations are exact.

Not verifiable: the table is presented as the reserved decisions; I compared it with the listed sources but cannot prove that it is exhaustive.

Verdict: accurate after correction

## concepts/versions

Reviewer P2.

Checked against: `knowledge/fundamental/product/project-initialization.md` (first version of a new empty project), `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource` (sections 1, 6 and 7.9 in particular), `R/TEST_METHODOLOGY.md.resource` (all three). Also, undeclared: `S/rdd-release-version`, `S/rdd-register-version` (all), `S/rdd-rename-version` (beginning and sections 4 to 7), and `knowledge/fundamental/methodology/distributed-methodology.md` for the version that introduced the rename command.

Result: the rename section said that the described methodology is 2.2.0 with 13 commands and that 3.0.0 is only a development state -> the command is part of the described methodology, with its unchanged support term "In development" linked to Platforms and limitations; projects on a methodology before 2.3.0 do not have it. Statuses, hub fields, choice of version, inheritance, destination of a release, Story dispositions, renumbering, fix workspaces and Story 000 agree with the Core.

Not verifiable: whether the rename command behaves as described with an agent was not checked here.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

## concepts/issues-and-blockers

Reviewer P2.

Checked against: `R/AGENTS.md.resource` (section 9), `R/DEVELOPMENT_METHODOLOGY.md.resource` (section 1, registries, Known Behavior, withdrawal and record contracts; section 6, inheritance), `R/TEST_METHODOLOGY.md.resource` (section 7); all three read completely. No code consulted.

Result: settlement of a Release Blocker: "verified in the environment approved for release verification, or an equivalent delivery context" (rule of 2.2.0) with the present rule as a development-state note -> only the present rule: the Product Owner accepts appropriate verification evidence within the version concerned, or a resolution is carried forward when a release is recorded; release, publication, installation or delivery is not a condition. The authority table was aligned. Statuses, Known Behavior, withdrawal, identity and the registry example agree with the Core; both example states have the contracted form.

Not verifiable: "never reused" for identifiers is not a literal sentence of the Core; it follows from one identity per problem and stable identifiers.

Verdict: accurate after correction

## story-lifecycle

Reviewer P2.

Checked against: `R/DEVELOPMENT_METHODOLOGY.md.resource`, `R/TEST_METHODOLOGY.md.resource` (all); all of `S/` `rdd-implement`, `rdd-plan`, `rdd-register-story`, `rdd-sandbox`, `rdd-specify`, `rdd-tasks`; `knowledge/fundamental/product/studio.md` (searched; no statement was found to rest on it). Also `S/rdd-reconcile` (undeclared; all) and the diagram file `story-lifecycle.svg`.

Result: Implement `Completed` "every parent slice is complete" -> also requires that Full Tests has passed, was skipped for a documentation-only Story, or left only failures the Product Owner decided on. The gate list gained Full Tests after the last slice, without approval. Commands, outputs, the five states, gates, loops, folder contents and registration agree with the sources.

Not verifiable: the tip that a disagreement costs least at a gate is reasoning, not a sourced fact. "A Story is closed only when Reconcile is `Completed`" is the Core's sentence for ordinary Stories; Story 000 closes by its own record, which this page does not mention.

Verdict: accurate after correction

## story-lifecycle/specify

Reviewer P2.

Checked against: `R/DEVELOPMENT_METHODOLOGY.md.resource` (all; stages 0 to 2), and all of `S/rdd-specify/SKILL.md.resource`, `S/rdd-register-story/SKILL.md.resource`, `S/rdd-plan/SKILL.md.resource`, `S/rdd-reconcile/SKILL.md.resource`. No code consulted.

Result: no change needed. Both invocation forms, version resolution, number allocation, accepted stage states for a registered Story, the twelve specification sections, the `FR-` and `AC-` identifiers, coverage self-check, the approval gate, the return to `In Progress` on changes and the boundaries agree with the Skill. The rule that later corrections go through Plan agrees with `S/rdd-plan`.

Not verifiable: the example requirement and criterion are invented, and introduced as an example.

Verdict: accurate

## story-lifecycle/plan

Reviewer P2.

Checked against: `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource`, `R/TEST_METHODOLOGY.md.resource` (all; Testing sections 1 to 3 and "Stack independence" in particular), `S/rdd-plan/SKILL.md.resource`, `S/rdd-sandbox/SKILL.md.resource` (all).

Result: two development-state hedges removed, so that mapping verification to the affected surface, keeping slice checks apart from Full Tests and commit, push and release checks, and not requiring a check the stack lacks are stated as the rules. After a refinement, Sandbox is reset to "`Not Started`" -> "`Not Started`, or `In Progress` within an implementation iteration". The Test Pyramid table, the 3 to 6 scenario budget, the four kinds, the scenario format and the revision rules agree with the sources.

Not verifiable: "End-to-end here includes simulator and browser scenarios": Testing names simulator in the budget and browser tests only in its circuit-breaker rule; kept as a reasonable reading.

Verdict: accurate after correction

## story-lifecycle/sandbox

Reviewer P2.

Checked against: `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource` (all; stages 3 and 5), and all of `S/rdd-sandbox/SKILL.md.resource`, `S/rdd-implement/SKILL.md.resource`, `S/rdd-plan/SKILL.md.resource`, `S/rdd-tasks/SKILL.md.resource`.

Result: during an iteration "Sandbox `In Progress` and Implement `In Progress`, paused" -> Sandbox and Tasks `In Progress`, Implement `In Progress`, paused. The development-state hedge before the state table was removed; the four rows equal the Core's table. Added that Full Tests runs once more when all slices are complete again. Boundaries, variants, skipping, the Plan loop, authorization by the Product Owner only and selective revision of tasks agree. The `visual` block is true and unchanged.

Not verifiable: the page also relies on Testing for the repeated Full Tests, which it does not declare; the Core states that earlier evidence is stale.

Verdict: accurate after correction

## story-lifecycle/tasks

Reviewer P2.

Checked against: `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource`, `R/TEST_METHODOLOGY.md.resource` (all), `S/rdd-tasks/SKILL.md.resource`, `S/rdd-implement/SKILL.md.resource` (all).

Result: the `03-tasks.md` example lacked parts of the 3.0.0 structure -> its Verify line names runnable checks and one duration estimate, and `## After All Slices` states the Full Tests estimate. Verify is described as the narrowest exact checks with one estimate. Development-state hedge removed. Added: a full regression suite, or more than ten minutes for a slice, is presented separately, and approving the task list otherwise authorizes neither; Full Tests needs no approval. Slicing, declarations, coverage and the gate agree with the Skill.

Not verifiable: file names and durations in the example are invented.

Verdict: accurate after correction

## story-lifecycle/implement

Reviewer P2.

Checked against: `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource`, `R/TEST_METHODOLOGY.md.resource` (all; Testing sections 4 to 6 and 8), `S/rdd-implement/SKILL.md.resource` (all), `S/rdd-register-story/SKILL.md.resource` (all).

Result: Implement was `Completed` "when every parent slice is complete", with Full Tests as a development-state note -> Full Tests runs once after the last slice in both modes, without approval, and Implement is `Completed` only when it has passed, was skipped with its recorded reason, or its remaining failures were decided by the Product Owner. Planned checks are stated as maximum and minimum, with the rule for a missed surface; broad runs and more than ten minutes need approval; without a reporting mechanism, runs are recorded in the Story; resuming can start at Full Tests. The cycle, circuit breaker, review and boundaries agree.

Not verifiable: the log example is invented and introduced as an example.

Verdict: accurate after correction

## story-lifecycle/reconcile

Reviewer P2.

Checked against: `R/AGENTS.md.resource`, `R/DEVELOPMENT_METHODOLOGY.md.resource` (all; stage 6 and the record contracts), `S/rdd-implement/SKILL.md.resource`, `S/rdd-reconcile/SKILL.md.resource` (all).

Result: Full Tests evidence, given as a development-state addition -> one of the entry conditions: passed, skipped with its recorded reason, or remaining failures decided by the Product Owner. The five audit outcomes, stopping of closure, updates to Fundamental, trackers, `--propose` as read-only until approval, contents of `04-reconcile.md`, closure by the `6. Reconcile` cell alone and the prohibited closing line agree with the sources.

Not verifiable: the audit example is invented and introduced as an example.

Verdict: accurate after correction

## guides/ai-agents

Reviewer P3.

Checked against: F/agent-integrations, F/project-adoption, F/project-validation (complete), F/studio.md (relevant parts only, by search); R/AGENTS, R/DEVELOPMENT_METHODOLOGY, R/TEST_METHODOLOGY (complete); Skills rdd-fix, rdd-implement, rdd-plan, rdd-register-story, rdd-release-version, rdd-specify, rdd-tasks (complete). Code consulted in part: `packages/agents/src/claude-code-reporting.ts`, `packages/agents/src/claude-code-settings.ts`, `apps/studio/src/server/commands.ts`, `apps/studio/src/server/terminal/shell.ts`.

Result: "a Studio command never adds a configuration argument" -> in the development state it may pass a session-only `--settings` value for unfinished context reporting, only when no status line is configured, which Studio checks in the Claude Code settings files. The instruction-loading finding named an internal Issue as tracked -> an accepted known limitation, nothing corrected. "Studio never sends anything for you" (images) -> it does not submit the request.

Not verifiable: whether the present four imports of `CLAUDE.md` load in every environment; the page says this was not checked. No agent was started for this review.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** the context-reporting statements were removed, because Studio no longer attaches it. Checked against `apps/studio/src/server/run.ts` and `commands.ts`: without the `reporting` hook, which the shipped command never gives, no agent settings file is read, no `--settings` is passed and no folder is made. Earlier statements of this section about context reporting describe the state before that change.

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## guides/review-and-approve

Reviewer P3.

Checked against: R/DEVELOPMENT_METHODOLOGY, R/TEST_METHODOLOGY and Skills rdd-fix, rdd-implement, rdd-plan, rdd-sandbox, rdd-specify, rdd-tasks. All were read completely.

Result: "when every parent slice is complete, the agent reports the Story ready for Reconcile" -> Full Tests runs first, and the Story is ready when it passed, was skipped for a documentation-only Story or the Product Owner decided about what remains. The Tasks approval -> does not cover a full regression suite or a verification above ten minutes that was not presented separately; the slice checklist now names narrowest checks and duration estimates. Added two decisions during implementation: broader or longer verification, and a Full Tests failure the Story did not cause. The other gates and reserved decisions: no change needed.

Not verifiable: how a real agent presents its requests.

Verdict: accurate after correction

## guides/fix-a-bug

Reviewer P3.

Checked against: R/AGENTS, R/DEVELOPMENT_METHODOLOGY (section 4), R/TEST_METHODOLOGY (sections 4, 5, 6, 8), Skills rdd-fix and rdd-reconcile-fix. All were read completely.

Result: "no planned `SC-*` scenarios and no Parent-Slice Gate" -> also no Full Tests (TEST_METHODOLOGY section 4). "Results are recorded like every test run" -> without a reporting mechanism they go into the workspace or the Direct Fix's report (section 8.1). The two kinds of fix, the two-attempt limit, expected behavior, registration of an Issue before a workspace, reconciliation and workspace removal: no change needed.

Not verifiable: how a real agent carries out these instructions; the page describes them as instructions.

Verdict: accurate after correction

## guides/testing

Reviewer P3.

Checked against: R/TEST_METHODOLOGY, R/DEVELOPMENT_METHODOLOGY, R/AGENTS, Skill rdd-release-version, F/methodology-updates (complete), F/project-initialization (nearly complete: very long lines were cut). Also consulted: Skill rdd-rename-version (complete, undeclared).

Result: every "development state, not the 2.2.0 described" passage was removed and the 3.0.0 rules are stated as the rules. "Onion verification" -> Commit Gate with three rings; Onion Testing is the parent-slice level. "Complete release checks" -> Release Tests, with approval, scope and listed extra checks. Completed: stack independence, test classes, the ten-minute rule with its estimate and reruns, a change that can affect every test, reuse of results at both Git gates, recording before a reporting mechanism exists, Nightly Net's use of the Commit Gate, and Release Blocker settlement by accepted evidence (the older rule about a release environment was removed).

Not verifiable: how a real agent follows the rules.

Verdict: accurate after correction

## guides/parallel-work

Reviewer P3.

Checked against: F/methodology-updates (complete), F/project-initialization (nearly complete: very long lines were cut), F/cli.md (nearly complete: very long lines were cut), F/studio.md (relevant parts only, by search); R/AGENTS, R/DEVELOPMENT_METHODOLOGY, R/TEST_METHODOLOGY (complete); Skills rdd-fix, rdd-implement, rdd-plan, rdd-register-story, rdd-register-version, rdd-release-version, rdd-specify (complete). Also consulted: Skill rdd-rename-version (undeclared) and, in disposable projects, the refusal of a confirmed `rdd update` while `.rdd/update.lock` exists.

Result: two passages said that renaming a version belongs only to a development methodology and not to the one described -> it is part of the described methodology, the capability keeps the term **In development**, and renaming is coordinated like other version transitions. Session identity, the Orchestrator, worktree and branch rules, merging of test status and the Studio statements: no change needed.

Not verifiable: behavior of several real agents working at once.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

## guides/versions

Reviewer P3.

Checked against: F/project-initialization (nearly complete: very long lines were cut), F/project-validation (complete); R/AGENTS, R/DEVELOPMENT_METHODOLOGY (sections 1, 6, 7.9); Skills rdd-register-version and rdd-release-version (complete). Also consulted: Skill rdd-rename-version (complete, undeclared) and `rdd init` in an empty disposable folder, which registered `v1`.

Result: "the described methodology has 13 commands without rename" -> `/rdd-rename-version` is part of the methodology from 2.3.0 on, keeps the term **In development**, was checked with a real Claude Code only, in disposable projects, and is not in the verified package. The introduction now covers all three version commands and the exception that a rename repairs links in Fundamental. Added what a rename keeps. Registration, inheritance, Story and fix-workspace migration and the release choices: no change needed.

Not verifiable: the rename checks themselves; their description rests on recorded evidence, not on a new run.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

## guides/product-methodology

Reviewer P3.

Checked against: R/PRODUCT_METHODOLOGY, R/DEVELOPMENT_METHODOLOGY (Product Methodology Integration), R/AGENTS, Skill rdd-reconcile-methodology, F/methodology-updates, F/project-validation. All were read completely. The installed template was also seen in a project made with `rdd init` in a disposable folder: it holds only the heading.

Result: no change needed. The empty template, the subordination to the constitution, RDD Core and testing governance, the parts of an obligation, its use at each stage, the treatment of conflicts, the `/rdd-reconcile-methodology` command and the statement that a customized file is never overwritten by an update agree with the sources.

Not verifiable: how faithfully an agent applies an obligation.

Verdict: accurate

## guides/updating

Reviewer P3.

Checked against: F/methodology-updates, F/project-validation (complete), F/distribution (nearly complete: very long lines were cut), F/studio.md (relevant parts only, by search), R/AGENTS (complete). Also consulted: R/DEVELOPMENT_METHODOLOGY, R/TEST_METHODOLOGY, `apps/cli/test/update-scenarios.test.ts` (parts), and the development CLI run on disposable copies of the captured 2.0.0 and 2.1.0 projects: preview, confirmation, repetition, a customized `AGENTS.md`, a conflict, a changed plan and an existing lock.

Result: the example 2.1.0 to 2.2.0 (13 replaced) -> 2.1.0 to 3.0.0 (15 replaced, 1 created), with observed output. "What was verified" -> automated tests in the development state, not the verified package. Added: an update goes directly from any earlier recorded version; two expected `version-not-bundled` notices; what a customized `AGENTS.md` keeps and which sections to bring up to date; Full Tests for a Story in progress; record-format warnings. The unavailable adoption case is stated exactly.

Not verifiable: updates from 2.2.0, 2.3.0 and 2.4.0 were not run in this review.

Verdict: accurate after correction

## studio

Reviewer P5.

Checked against: read fully: `knowledge/fundamental/product/studio.md`, `visual-world.md`, `agent-integrations.md`, `distribution.md` (all under `knowledge/fundamental/product/`), `tools/distribution/contract/PLATFORMS.md`, `apps/cli/src/commands/studio-output.ts`, `packages/presentation/src/commands/PaperComposer.tsx`, `StoryBoard.tsx`, `composer.ts`, `guided.ts`, `apps/studio/src/page/documents/DocumentWorkspace.tsx`, `editor-config.ts`, `apps/studio/src/page/search/SearchForm.tsx`, `apps/studio/src/page/workingTree/ReviewWindow.tsx`, `words.ts`, `packages/presentation/src/foundation/chrome/cloud/Cloud.tsx`, `packages/agents/src/claude-code.ts`. `KiteSearch.tsx` was read nearly in full. Only the Studio parts of `knowledge/fundamental/product/cli.md` were read. Code consulted: `App.tsx`, `server/launcher/service.ts`, the launcher and stop words, `faces.tsx`, `packages/agents/src/claude-code-settings.ts`.

Result: a failed "Create again" clears the launcher's record -> the record stays as it was. The list of what Studio reads and leaves behind now includes Claude Code's settings files and the private context-reporting folder. The started programs now include Linux `flock`, the agent's version query and the file manager. Engine tests in Chromium and WebKit, and recorded real-agent commands, are now mentioned.

Not verifiable: the by-hand results (launcher, hostile output, Linux desktop) rest on recorded reports; nothing was run.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** the context-reporting statements were removed, because Studio no longer attaches it. Checked against `apps/studio/src/server/run.ts` and `commands.ts`: without the `reporting` hook, which the shipped command never gives, no agent settings file is read, no `--settings` is passed and no folder is made. Earlier statements of this section about context reporting describe the state before that change.

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## studio/visual-world

Reviewer P5.

Checked against: read fully: `knowledge/fundamental/product/visual-world.md` and `knowledge/fundamental/product/studio.md`. `packages/methodology/resources/DEVELOPMENT_METHODOLOGY.md.resource` was compared by `diff` with the repository's `DEVELOPMENT_METHODOLOGY.md` (identical); its record contracts, stage states and rename rules were read as the relevant parts. Code consulted: `packages/presentation/src/world/ongoing.ts`, `tree-words.ts`, `shortcuts.ts`, `packages/presentation/src/commands/rename.ts`, and `packages/methodology/src/records/contracts.ts` (searched for versions only).

Result: "`rdd update` brings it to 2.2.0" -> "to a later version", since the update goes to the bundled version. The Rename Version pencil's hedge about 2.2.0 being the described methodology -> "In development", needing methodology 2.3.0 or later. Everything else needed no change.

Not verifiable: the drawn appearance (shapes, colors, motion, contrast figure) was compared with Fundamental and code only, not seen in a browser. Screen readers remain unchecked, as the page says.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

## studio/knowledge

Reviewer P5.

Checked against: read fully: `knowledge/fundamental/product/studio.md`, `visual-world.md`, `packages/agents/src/claude-code.ts`, `PaperComposer.tsx`, `StoryBoard.tsx`, `composer.ts`, `guided.ts`, `DocumentWorkspace.tsx`, `editor-config.ts`, `SearchForm.tsx`, `ReviewWindow.tsx`, `workingTree/words.ts`, `Cloud.tsx` and `apps/cli/src/commands/studio-output.ts`; `KiteSearch.tsx` nearly in full. Code consulted: `apps/studio/src/page/documents/protocol.ts` (words only), `copy-content.ts`, `packages/presentation/src/preview/Preview.tsx`, `windows/DocumentWindows.tsx`, `search/words.ts`.

Result: saving shortcut Command-S -> also Control-S on Linux (the binding is `Mod-s`). "All or nothing" saving now says how it was tested, and that power loss and a system crash were not tested. The verification sentence now names the automated tests of selected parts in Chromium and WebKit. The quoted read-only message, protected names, autosave timing, conflict actions and search limits matched and were left alone.

Not verifiable: the 0.4 ms figure is a single recorded measurement and was not repeated. The Linux shortcut follows from the key binding and was not pressed on Linux. Input methods and screen readers remain unchecked.

Verdict: accurate after correction

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## studio/terminals

Reviewer P5.

Checked against: read fully: `knowledge/fundamental/product/agent-integrations.md`, `distribution.md`, `studio.md`, `visual-world.md`, `packages/agents/src/claude-code.ts`, `PaperComposer.tsx`, `StoryBoard.tsx`, `composer.ts`, `guided.ts`, `DocumentWorkspace.tsx`, `editor-config.ts`, `SearchForm.tsx`, `ReviewWindow.tsx`, `workingTree/words.ts`, `Cloud.tsx`, `studio-output.ts`; `KiteSearch.tsx` nearly in full. Only relevant parts of `DEVELOPMENT_METHODOLOGY.md.resource` were read (identical to the repository copy). Code consulted: `TerminalWindow.tsx`, `ArrangeControl.tsx`, `arrange.ts`, `SessionsWindow.tsx`, `commands/controller.ts`, `RenameForm.tsx`, and the image entries of `tests/status/TEST-STATUS-by-hand.md`.

Result: "no real-agent run of a methodology command is recorded" -> `/rdd-register-version` with Claude Code and `/rdd-plan` with Codex are recorded. Records need methodology 2.2.0 -> 2.2.0 or later. Board label "Needs your direction" -> "Needs you". Image checks now include the simulated-drag run with both agents. Refusals of a terminal or large paste are silent. Context reporting is described without Story labels; internal identifiers were removed; the rename hedge was replaced.

Not verifiable: by-hand and real-agent results rest on records; no agent, Git discard or browser was run.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

**Later the same day (Product Owner decision):** the context-reporting statements were removed, because Studio no longer attaches it. Checked against `apps/studio/src/server/run.ts` and `commands.ts`: without the `reporting` hook, which the shipped command never gives, no agent settings file is read, no `--settings` is passed and no folder is made. Earlier statements of this section about context reporting describe the state before that change.

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## reference/cli

Reviewer P4.

Checked against: read all: `apps/cli/src/commands/agent.ts`, `validate-output.ts`; `packages/agents/src/claude-code.ts`; `product/` `agent-integrations.md`, `cli.md`, `methodology-updates.md`, `project-adoption.md`, `project-initialization.md`, `project-validation.md`. Parts: `update.ts` (start), `studio.ts` (help text), `product/studio.md`, `packages/methodology/manifest.json` (version and count). Source not read, behavior exercised instead: `adopt.ts`, `agents.ts`, `init.ts`, `init-output.ts`, `validate.ts`. Help of all seven commands compared with the page; `init`, `adopt`, `validate`, `update`, `agents` and refusals of `agent` run, with exit codes.

Result: 13 -> 14 commands; dry-run sample 43 -> 47 to create; "Already initialized with" 2.2.0 -> 3.0.0; intact resources 18 -> 19; `v1` registration marked as development state; `--agent` on an initialized project: refusal limited to the verified package; second `rdd agents` line for Codex stated; private context-report files added to the Studio row; record codes limited to 2.2.0 or later.

Not verifiable: Studio was not started, so its exit codes and port behavior rest on its help and Fundamental; a confirmed update between two versions was not run; the verified package itself was not run.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** the context-reporting statements were removed, because Studio no longer attaches it. Checked against `apps/studio/src/server/run.ts` and `commands.ts`: without the `reporting` hook, which the shipped command never gives, no agent settings file is read, no `--settings` is passed and no folder is made. Earlier statements of this section about context reporting describe the state before that change.

## reference/skills

Reviewer P4.

Checked against: read all: 13 of the 14 Skills under `packages/methodology/resources/_claude/skills/` (including the undeclared `rdd-rename-version`), and `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` (byte-identical repository copies) and `AGENTS.md` (repository copy plus its differences); `methodology/distributed-methodology.md`; `product/agent-integrations.md`, `project-initialization.md`. Parts: Skill `rdd-migrate` (about the first 60 of 153 lines; the page gives no invocation, and its entry also rests on Core section 7, read in full); `product/studio.md`; `packages/methodology/manifest.json` (version and count).

Result: 13 -> 14 commands; `/rdd-implement` completes after the slices -> after Full Tests passes, is skipped for a documentation-only Story, or is dispositioned, and it asks before a full run between slices or more than ten minutes; `/rdd-tasks` states checks and estimates; `/rdd-reconcile` requires the Full Tests result; `/rdd-reconcile-fix` does not withdraw a Release Blocker; `/rdd-rename-version` states In development at the section's start, with added name rules and refusals. The other entries: no change needed.

Not verifiable: how real agents follow these instructions; none has run on the final 3.0.0 text.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

## reference/agent-integrations

Reviewer P4.

Checked against: read all: `product/` `agent-integrations.md`, `methodology-updates.md`, `project-adoption.md`, `project-initialization.md`, `project-validation.md`; `packages/agents/src/claude-code.ts`, `claude-code-invocation.ts`. Parts: `product/studio.md` (commands, context reporting, images), `claude-code-settings.ts`, `packages/methodology/manifest.json` (version and count); by-hand records of instruction loading and of the Ubuntu run. Experiments: detection output, prompt refusal, installed files and their count.

Result: 13 -> 14 commands; "no command has been sent from Studio to a real agent" -> one was, `/rdd-register-version` to Claude Code 2.1.353 with Haiku and effort `low`, from a later development package on Ubuntu, none from the verified package; instruction-loading cause "not established" -> unknown, accepted by the Product Owner, nothing corrected; context reporting restated as unfinished, session only, nothing shown, and not used when a status line may exist; internal Story and Issue identifiers removed.

Not verifiable: how Claude Code itself treats imports, personal skills and the user-level `CLAUDE.md` rests on Fundamental and earlier observations; context reporting with a real Claude Code started from Studio's page has no recorded check known to this reviewer.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** the context-reporting statements were removed, because Studio no longer attaches it. Checked against `apps/studio/src/server/run.ts` and `commands.ts`: without the `reporting` hook, which the shipped command never gives, no agent settings file is read, no `--settings` is passed and no folder is made. Earlier statements of this section about context reporting describe the state before that change.

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## reference/project-structure

Reviewer P4.

Checked against: read all: `methodology/distributed-methodology.md`; `product/` `agent-integrations.md`, `cli.md`, `distribution.md`, `methodology-updates.md`, `project-adoption.md`, `project-initialization.md`, `project-validation.md`; resources `DEVELOPMENT_METHODOLOGY.md` and `TEST_METHODOLOGY.md` (through the byte-identical repository copies), `AGENTS.md` (repository copy plus its differences), Skills `rdd-reconcile-methodology`, `rdd-register-version`, `rdd-sandbox`, `rdd-tasks`. Parts: `product/studio.md`, `product/visual-world.md` (search only), `packages/methodology/manifest.json` (version and count). Experiment: files and manifest written by `rdd init`.

Result: 13 -> 14 commands; manifest example replaced with the versions, sizes and checksums of a real run; empty Fundamental folder -> holds an empty `.gitkeep` in the development state, as does `v1/stories/`; manifest and `update.lock` also used by `rdd init --agent` on an initialized project in the development state; `/rdd-rename-version` marked In development; testing-record rule stated plainly as the 3.0.0 rule.

Not verifiable: leftovers after a crash (`update.lock`, temporary files) were not produced; they rest on Fundamental.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

## reference/records

Reviewer P4.

Checked against: read all: resource `DEVELOPMENT_METHODOLOGY.md` (byte-identical repository copy, the record contracts C1 to C9 compared element by element), `product/project-validation.md`, Skills `rdd-implement`, `rdd-register-story`, `rdd-register-version`, `rdd-tasks`. Parts: `product/studio.md`. Experiment: the hub written by `rdd init` and the warning for a lower-case status; both have the form shown on the page.

Result: "only methodology 2.2.0" -> 2.2.0, 2.3.0, 2.4.0 and 3.0.0, the formats unchanged; `Formerly` line: hedge about unreleased methodology removed, command marked In development; "no real agent has yet written records under 2.2.0" -> removed as false, with a link to the evidence limits on Platforms; intact resources in the sample 18 -> 19, with the integration named. All contract forms and terms: no change needed.

Not verifiable: that agents keep records in form; the page calls it a requirement, not a verified guarantee. Of the four warning codes only `record-invalid` was produced by experiment.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

## reference/platforms

Reviewer P4.

Checked against: read all: `knowledge/fundamental/methodology/distributed-methodology.md`; `knowledge/fundamental/product/` `agent-integrations.md`, `cli.md`, `distribution.md`, `methodology-updates.md`, `project-adoption.md`, `project-initialization.md`, `project-validation.md`. Nearly all: `tools/distribution/contract/PLATFORMS.md`. Parts the statements rest on: `product/studio.md`; `product/visual-world.md` (search only). Also `tests/status/TEST-STATUS-by-hand.md` (Q-003, RB-004, RB-005, Q-069, Ubuntu records) and Git history (`v1` registration, commit 63b6197, is not in the verified package's commit c881aaf).

Result: described methodology 2.2.0 -> 3.0.0, with the limit that no agent ran on its final text; "Toolkit reports 0.0.0" -> only the verified package does; `rdd agents` needs Claude Code -> it does not; effort `low` not exercised -> exercised once; "no automated check drives a browser" -> Chromium and WebKit engines on development builds, none on the installed package; hostile output "not in a browser" -> one by-hand Chrome run; instruction loading -> accepted, cause unknown, nothing corrected; first version -> absent from the verified package; record checks 2.2.0 only -> four versions; real-agent records "none" -> two very small Stories; unadoptable project -> Experimental route. No availability term changed.

Not verifiable: by-hand results rest on the Product Owner's reports; Chrome and image-drop browser versions were not recorded.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## reference/troubleshooting

Reviewer P6.

Checked against: Declared sources read in full: `apps/cli/src/commands/{adopt-output,agent-selection,agent,init-output,studio-output,studio,update-output,validate-output}.ts`, `apps/cli/src/parse.ts`, `apps/studio/src/page/components.tsx`, `apps/studio/src/server/{claim,gate,headers,opener,session}.ts`, `knowledge/fundamental/product/{agent-integrations,cli,methodology-updates,project-adoption,project-initialization,project-validation}.md`, `packages/agents/src/{claude-code,detection,session}.ts`, `packages/core/src/initialization/project-manifest.ts`, `packages/core/src/working-directory.ts`. Relevant parts only: `apps/cli/src/commands/update.ts`, `apps/studio/src/page/WorldLayout.tsx`, `apps/studio/src/server/{run,server}.ts`, `knowledge/fundamental/product/studio.md` (terminals, launcher, Linux), `packages/core/src/update/apply.ts`, `packages/schemas/src/project.ts`. Also undeclared code for terminals, images, launcher, commands and init completion. Command-line messages were partly reproduced in scratch projects.

Result: Quoted messages compared with their strings. Corrected: supported integration ids, the refusal of `--agent` in an initialized project, version examples, Codex detection, the unexplained instruction-loading case, silent terminal refusals, missing launcher and lock messages, internal identifiers.

Not verifiable: No Studio, real agent, Linux desktop or installed package was run; statements about the verified package rest on Fundamental Knowledge and the earlier source. The instruction-loading cause is unknown.

Verdict: accurate after correction

**Later the same day (Product Owner decision, customer-facing policy):** internal identifiers, individual test narratives and development history were removed. No availability status, restriction or section identifier changed and no new verification was made; the remaining statements were compared with the earlier text of the page, `tools/distribution/contract/PLATFORMS.md` and the declared Fundamental documents.

## reference/glossary

Reviewer P6.

Checked against: Declared sources: `knowledge/fundamental/product/agent-integrations.md` and `project-initialization.md`, read in full; `visual-world.md`, only its opening, Fundamental city and part of its Ongoing city sections. Undeclared: the methodology 3.0.0 resources (`DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, the Skills), relevant parts; Studio's page source for the launcher, the letter and the terminal clouds; and the public pages the entries link to. The remaining world objects were compared with the public visual-world page, not separately with its source.

Result: Corrected: 14 agent commands; Onion verification replaced by Onion Testing, and the Commit Gate defined; Full Tests, Release Tests, Parent-Slice Gate, circuit breaker, Release Blocker settlement and version entries stated by methodology 3.0.0; Archive cloud moved to the RDD Studio table; Rename Version pencil, letter and terminal cloud entries corrected.

Not verifiable: Studio's page was not run, so visual entries rest on documents and source.

Verdict: accurate after correction

**Later the same day (Product Owner decision):** `/rdd-rename-version` with Studio's Rename Version control is stated as **Available with limitations** instead of In development. Checked against `knowledge/fundamental/product/agent-integrations.md` (17 runs with a real Claude Code on macOS, none with Codex) and `distributed-methodology.md`; usage instructions unchanged; no new verification was made.
