# 010-rename-in-development-version — Reconciliation (2026-12-19)

Audit of the implemented Story against `01-spec.md` (approved 2026-12-19 with OQ-1 to OQ-4, A-1, A-2, the constitution, recovery and validation clarifications, and the option A correction that added rule R5 and AC-040), `02-plan.md` (approved with P-1 to P-8, refined after the Sandbox, and corrected for R5), `03-tasks.md` (six parent slices, all checked), `02b-sandbox-notes.md` (the prototype approved 2026-12-19) and `03-implementation-log.md`. Default mode: audit and apply, with no routine approval pause.

> **Reopened and closed again (2026-12-19).** The first closure of this Story was premature: it left mandatory PM-1 work undone. At the Product Owner's direction Reconcile was reopened, all 40 affected Documentation pages were verified in full ([04a-documentation-check.md](./04a-documentation-check.md)), 32 were refreshed at once and the remaining eight after Story v3/009 was committed (`dbe3982`), and the Story was closed again. The rows below for FR-033 and AC-038, the registries and the Documentation bullets are updated; the rest of the audit stands. The Story is committed as `c67f4bc`.

Evidence key: **T** automated tests recorded in `tests/status/TEST-STATUS.md` (and described in the implementation log); **O** the test-only outcome oracle; **R** the 17 real Claude Code runs of slice 6 on the exact frozen Skill (judged by the oracle); **B** the browser scenarios SC-001 to SC-005 in Chromium and WebKit; **S** the Sandbox, approved by the Product Owner; **H** by-hand acceptance (RV-1); **D** documentation checks; **C** a code or text inspection.

## Requirement audit

| ID | Outcome | Evidence and notes |
|---|---|---|
| FR-001 command and Skill | Implemented | T `rename-skill.test.ts` (directory, frontmatter name, slash command, the sections), `distributed-copy`; C the Skill, 14th of the bundled Skills |
| FR-002 resolving source and target | Implemented | R S1 (`v2.1` alone), S2 (`v3 to v2.1` among several), S3 (repeated rename); T guard |
| FR-003 refusals (a to e) | Implemented | R X1 to X8 (missing target, several active and no source, source released, target exists, invalid name, migration lock, none in development, ambiguous `v3 v2.1`); O the tree byte-identical after each |
| FR-004 no redundant confirmation | Implemented | R S1 asked nothing |
| FR-005 preflight before the first write | Implemented | R X1 to X8 changed nothing; T guard of the order of the Skill's steps |
| FR-006 refusals change nothing | Implemented | O every refusal run compared on the whole tree |
| FR-007 folder and hub | Implemented | R S1, S2, S3, C1, C2; O |
| FR-008 Sandbox cases | Implemented | R S1 (the case folder moved, with and without one); O |
| FR-009 structural references, items (1) to (6) | Implemented | R S1, S2, S3, C1, C2 (links R1, mirrored text R2, inline-code paths R3, titles and `Formerly` R4, Story hubs' `Version` R5, including Story 000); O (explicit rejection of a stale `Version` field) |
| FR-010 preserved records | Implemented | O identifiers, statuses, stage states, approvals, checkboxes, evidence compared before and after in every success run; Story hubs of other versions byte-identical |
| FR-011 no global replacement | Implemented | O labels such as "Story `v3/002`", fenced code, quoted evidence and look-alike strings preserved in every success run |
| FR-012 what it never touches | Implemented | O package manifests, product versions, tags and sources of the fixture unchanged; R |
| FR-013 `Formerly` record | Implemented | R S3 (a second rename keeps the first entry); O |
| FR-014 not a transition | Implemented | O no Story stage, registry row or status changed; R F1 to F3 (register Story, register version, release afterwards) |
| FR-015 validation and report | **Partial** | R every run's report named source, target, moved items, repairs by class, what was left and the untouched items. The Skill's step that runs `rdd validate` was exercised as unavailable: the agent reported it cannot run the command in these synthetic projects, so **no post-rename `rdd validate` run is recorded**. The oracle supplies the layout and record checks instead (see AC-021) |
| FR-016 interruption, lightweight | Implemented | R C1 (after the folder move), C2 (mid-repair, with some Story hubs repaired and others stale), C3 (an unrelated compatible target left alone and reported); no journal, manifest or lock exists; the Skill refuses to treat a compatible target or the `Formerly` record as evidence |
| FR-017 boundaries | Implemented | T guard (no Git, tests or status regeneration in the Skill's instructions); R no run changed the repository |
| FR-018 methodology text | Implemented | C `DEVELOPMENT_METHODOLOGY.md` (§1 `Formerly`, §6 the command, the Version Operation Boundaries exception) and `AGENTS.md` (three sentences), development and distributed copies equal in step (T `rename-skill.test.ts`, `verify --development-copy`) |
| FR-019 distribution | Implemented | T distribution suites: the Skill resource in the bundle, the manifest, the ledger entry `3299ab4f…ded9a`, the location set; `tools/distribution` 678 of 678 with staging and tarball verification (after the resolution of `Q-045`) |
| FR-020 agent integrations | Implemented, **Claude Code verified for real; Codex deterministic only** | T adapter, availability and init/adopt/update scenarios of `apps/cli` and `apps/studio`; R Claude Code only. No real Codex run was made |
| FR-021 pencil beside the rocket | Implemented | T `rename-pencil.test.tsx`; B SC-001 (one version), SC-002 (a pencil on each entry of the list for several); S; H |
| FR-022 tooltip, hover, access | Implemented | T, B (keyboard, accessible name "Rename Version"); S (hover and focus ring, light and dark) |
| FR-023 the form | Implemented | T `rename.test.tsx`, B SC-001, SC-004 (blank name refused on the page) |
| FR-024 dispatch | Implemented | T `rename-version.test.ts`, `commands-dispatch.test.ts`; B SC-001 (one dispatch with the exact text `<source> to <name>`), SC-005 (two agents, none chosen yet) |
| FR-025 Cancel | Implemented | B SC-002 (Cancel and Escape: the fixture agent's start count stays zero; focus returns) |
| FR-026 after sending | Implemented | B SC-001 (the world shows the new name after a test-side rename of the records, the pencil stands for it, no success sentence ever appears) |
| FR-027 nothing else changes | Implemented | T the existing rocket, release pill and release sequence tests unchanged and green; the pencil is an optional capability of the existing `action` handler (`CONTRACTS.md`), and no handler, window, menu or setting was added (C) |
| FR-028 availability and consumers | Implemented | B SC-003 (a project without the Skill, an unavailable agent, a version not in development, no integration), T consumer without `action` draws none |
| FR-029 limitation | Implemented (no limitation) | The control was built from existing mechanisms; the plan's finding stood |
| FR-030 mandatory Sandbox | Implemented | S `apps/sandbox/src/experiments/v2.1/010-rename-in-development-version/`, approved 2026-12-19 |
| FR-031 approval gate | Implemented | Hub and `02b-sandbox-notes.md` record the approval; production Studio code came after it |
| FR-032 Fundamental | Implemented | This reconciliation (section below) |
| FR-033 public Documentation (PM-1) | Implemented | D the pages named in section 11 were updated at Implement; at Reconcile, after the Fundamental updates, the impact check named 40 pages and **every one was verified in full by independent reviewers and corrected where needed** (14 pages corrected); the validator passes (116 of 116); **all 40 pages were refreshed** individually with `verify-page` (32 at once, eight after Story v3/009's work was committed); the impact check reports no drift ([04a-documentation-check.md](./04a-documentation-check.md)) |
| AC-001 | Implemented | T guard and distributed-copy checks |
| AC-002 | Implemented | R S1 |
| AC-003 | Implemented | R S2 |
| AC-004 to AC-010 | Implemented | R X1 to X8, O |
| AC-011 | Implemented | O the whole-tree digest identical before and after every refusal |
| AC-012 to AC-015 | Implemented | R S1, S2, S3, C1, C2; O (R5 also in AC-014 and AC-016) |
| AC-016 to AC-018 | Implemented | O |
| AC-019 | Implemented | R S3; O |
| AC-020 | Implemented | O, R F1 to F3 |
| AC-021 | **Partial** | `rdd validate` could not be run on a renamed project (see FR-015). Covered instead by the oracle's layout and contract checks, by `apps/cli` validate scenarios of a project made with the bundled `2.3.0`, and by the fact that the command's report states what could not be verified |
| AC-022 | Implemented | R C1, C2, C3 |
| AC-023 | Implemented | R the report's contents in each success run |
| AC-024 | Implemented | R F1 (a Story registered in the renamed version with the next number), F2 (a version based on it), F3 (released) |
| AC-025 | Implemented | T `rename-skill.test.ts`, distributed copy equal |
| AC-026 | Implemented | T `apps/cli` init, adopt-completion and update scenarios on the real bundled Skill; the project manifest and `rdd validate`'s resource expectations |
| AC-027 | Implemented for Claude Code; Codex deterministic | T availability for both integrations; R Claude Code |
| AC-028 | Implemented | B SC-001 to SC-003, T |
| AC-029 | Implemented | T, B, S; **the Product Owner's by-hand look found that the list pencils were invisible (a padding rule), which was fixed and a regression assertion added** (SC-002 now asserts each pencil's glyph has a real size) |
| AC-030 to AC-032 | Implemented | T, B SC-001, SC-002, SC-004 |
| AC-033 | Implemented | B SC-001 |
| AC-034 | Implemented | T, B existing suites |
| AC-035 | Implemented (not triggered) | see FR-029 |
| AC-036 | Implemented | S |
| AC-037 | Implemented | recorded approval before production Studio code |
| AC-038 | Implemented | Fundamental updated (below); public Documentation as FR-033: all pages verified and refreshed |
| AC-039 | Implemented | The Toolkit's own `v3` folder and hub keep their names; every rename test ran on in-memory or temporary synthetic projects and the 17 real runs in scratch directories; no test or run was pointed at the repository's `knowledge/ongoing` (C: the oracle fixture is built from templates; R synthetic projects only) |
| AC-040 | Implemented | R S1, S2, S3, C1, C2 (ordinary Story hubs, Story 000's hub, a repeated rename, recovery, other versions' hubs preserved, a field saying more than the name preserved); O the explicit rejection of stale `Version` metadata (72 oracle tests) |
| SC-001 to SC-005 | Implemented | B Chromium and WebKit (10 of 10 after the list-pencil fix), as planned |

**Deviations from the approved plan:** the first freeze was withdrawn and superseded after the first real-agent run found the stale `Version` field of Story hubs (option A, approved: R5, AC-040, a corrected candidate of the same version `2.3.0`); the list pencils needed a one-rule CSS correction found at the Product Owner's by-hand look; the migration-boundary guard now counts the Story 000 literal once per contract set, as methodology `2.3.0` adds a second set (approved). No requirement was dropped or deferred.

## Registries (`ISSUES.md`, `RELEASE-BLOCKERS.md`)

| ID | Status | Disposition |
|---|---|---|
| `Q-042` | Open | Sandbox registry id regexp does not match `v2.1`; outside this Story, to be fixed separately |
| `Q-043` | Open | Story v3/009's Sandbox case title trips two `tools/methodology` boundary tests; not caused by this Story |
| `Q-044` | Open | 11 `tests/browser` failures with Story v3/009's work in the tree; not caused by this Story |
| `Q-045` | **Resolved** (2026-12-19, Direct Fix outside this Story, evidence recorded) | The five Story v3/006 modules declared in the distribution inventory, three stale presentation assertions corrected, the installed-studio arguments check updated to the adapter's reporting contract; `tools/distribution` 678 of 678 and `tools/presentation` 315 of 315 |
| `Q-046` | **Resolved** (2026-12-19) | registered at the first Reconcile for the pending digest refresh; resolved when all 40 pages were verified and refreshed |
| `Q-036` | **Resolved** (2026-12-19) | the pre-existing Documentation drift of 24 pages, verified and refreshed here |

`RELEASE-BLOCKERS.md`: no Release Blocker was designated, withdrawn or settled by this Story; `RB-003`, `RB-004` and `RB-005` stay as recorded. Story closure is not issue closure and not release approval.

## Fundamental knowledge updated

Verified statements only; nothing promoted from Sandbox or planned work.

- `methodology/distributed-methodology.md`: methodology `2.3.0` (18 resources, 14 Skills, provenance, identity, rule set and location set, acceptance of `2.3.0`, immutability, the initial-version pin).
- `methodology/installed-methodology.md`: the command among the version lifecycle Skills; the development copy's state.
- `product/studio.md`: ten commands; the Rename Version control; dispatch checks.
- `product/visual-world.md` and `technical/visual-world.md`: the pencil, its placement and the implementing modules and tests.
- `technical/studio.md`: the tenth command id and the draft's route through the existing controller.
- `product/agent-integrations.md`: the rename-version command per integration and what was verified (Claude Code only).
- `product/distribution.md` and `technical/distribution.md`: `2.3.0` bundled; the inventory at 227 entries; the five Story v3/006 modules declared by `Q-045`'s Direct Fix; the installed-Studio argument check; the migration-boundary guard.
- `product/methodology-updates.md` and `technical/methodology-updates.md`: the path to `2.3.0`; the third accepted location set.
- `product/project-validation.md` and `technical/project-validation.md`: rule and contract sets for `2.3.0`; validation unchanged by a rename.
- `product/project-initialization.md`, `technical/project-initialization.md` and `technical/workspace-architecture.md`: `2.3.0` as the bundled version and the init pin.
- `testing/test-infrastructure.md`: the Story's suites, the test-only oracle, the real-agent method, and the latest full `npm test` stated as **not green**.
- `README.md`: the index entry and the verification statement.

## Verification, review and obligations

- Typecheck 25 of 25 and lint 15 of 15 after the last change; `tools/distribution` 678 of 678, `tools/presentation` 315 of 315 (one `local.test` failure seen once in a combined run, passed on every rerun, cause not established), `public-documentation` 116 of 116, the rename browser scenarios 10 of 10, and earlier `packages/*`, `apps/*` and `tools/methodology` suites as the log records.
- **The repository's full `npm test` is not green and was not rerun in full after the last fixes.** The one full run (6478 executed, 6461 passed, 17 failed) preceded the list-pencil CSS fix and the `Q-045` resolution; its failures were the known unrelated ones (`Q-044` 11, `Q-043` 2, the `Q-045` presentation 3, and one `packages/core` flaky test already in `tests/status/FLAKY.md`).
- **Real Claude Code, not Codex:** 17 runs, disposable synthetic projects, evidence outside tracked files; bound to the `2.3.0` Skill (`8f954726…8aaf`) and not evidence for any later Skill.
- **Repository-level validation unavailable:** `rdd validate` cannot run in the Toolkit repository, so this Story's hub, tasks, the version hub row and the registries are validated only by the Toolkit's record-contract tests and by hand against the Machine-Readable Record Contracts.
- **Manual acceptance:** the Product Owner's "I approve what I saw" (RV-1) after the list-pencil fix, for two Studio instances (one version, two); the steps, the browser and whether Rename was pressed were not stated; RV-2 (dark theme, keyboard, reduced motion, other viewports, WebKit by hand, a real rename through to the renamed world) not stated.
- Show-Runners: none are configured; no review applies.
- Product Methodology: **PM-1** applied and discharged (all 40 pages verified and refreshed; no drift); **PM-2** not applicable (no presentation release produced).
- Constitution: the three `AGENTS.md` sentences and the Fundamental exception were approved; independent versioning kept (`2.2.0` and earlier untouched, `2.3.0` frozen on the Product Owner's approval); no Git operation, no commit.

## Remaining work and release blockers

- **Local verification only.** Nothing here is release readiness. No candidate package was built; `2.3.0` is bundled in the development state and no released Toolkit installs it.
- Open: `Q-042`, `Q-043`, `Q-044` (not caused by this Story). Open Release Blockers of the version: `RB-003`, `RB-004`, `RB-005`.
- The Toolkit's own `v3` is not renamed; renaming it is a separate dogfooding operation after this Story, at the Product Owner's decision.
- Story v3/006 stays suspended; its Task 7 remains open (its five modules are declared in the distribution inventory by `Q-045`'s fix, independently).
