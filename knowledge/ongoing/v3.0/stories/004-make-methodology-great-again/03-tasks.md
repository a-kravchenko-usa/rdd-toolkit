# 004-make-methodology-great-again — Tasks (Vertical Slices)

**Inputs:** [01-spec.md](./01-spec.md) with amendment 1 and [02-plan.md](./02-plan.md) with section 11, all approved on 2026-12-21; "plan N" and "spec N" refer to their sections. Sandbox is skipped, also for implementation iteration 1 ([notes](./02b-sandbox-notes.md)).

**Order:** 1 → 2 → 3 → 6 → 4 → 5, then Full Tests.

**Implementation iteration 1 (revision of 2026-12-21).** Slice 6 is added. It is the rework slice for what the iteration affects in slice 1 (rule text) and slice 3 (the candidate); neither is reopened, and their evidence stays as recorded. Slices 4 and 5, not started, are revised.

## Rules for every slice

- **This Story runs under the new rules (FR-032).** A slice's checks below are the minimum and the maximum. No full regression suite runs between slices. Past ten minutes of a slice's cumulative verification, ask before anything further. Record the checks run and the time spent in `03-implementation-log.md`.
- **Commands:** tests run through `npm test` so that they are recorded, one reporter run at a time. A filter that matches nothing passes, so check the recorded test count.
- **Approval of this breakdown** authorizes no full regression suite between slices, no over-ten-minute slice run, not a Codex run and not the freeze (slice 4).
- **No commit** between the first text edit of slice 1 and the freeze of slice 4 (plan 1), so no committed state holds diverging copies. A commit is separate from every slice and runs its own gate.
- **Data and classifications:** no user data or project-defined classification is affected. **Show-Runners:** none are configured, and no slice has a user interface.
- **Scenarios:** no `SC-*`. The Test Pyramid Gate allows zero E2E scenarios for rule text, versioned data and internal tooling.

## Slice List

- [x] **1. The new rules in this repository**
  - **Scope:** `TEST_METHODOLOGY.md`, `AGENTS.md` §7, `DEVELOPMENT_METHODOLOGY.md` §3, the Skills `rdd-plan`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` and `rdd-sandbox` in both Skill folders, PM-1 and `README.md` (plan 2). After this slice, agents in this repository work under the new rules.
  - **Dependencies:** None
  - **Requirements:** FR-001 to FR-012, FR-014 to FR-021, FR-026, FR-027, FR-033, FR-034; BR-1 to BR-4; AC-001 to AC-008, AC-010 to AC-013, AC-016, AC-017, AC-023 (repository copy)
  - **Data & Classifications:** None
  - **Cross-Cutting:** NFR-1 to NFR-3. The exact `AGENTS.md` text of plan 2.3 (P-1). The text to be distributed names no workspace, tool or command of this repository. PM-1: the wording change of D-6 only; the pages are slice 5.
  - [x] **1.1 Canonical rules:** `TEST_METHODOLOGY.md` §4 to §8 (plan 2.1 and 2.2)
  - [x] **1.2 References and iteration states:** `AGENTS.md` §7 and the Core stages 2, 4, 5 and 6 (plan 2.3 and 2.4)
  - [x] **1.3 Skills:** the five Skills in `.claude/skills/`, then the same bytes in `.agents/skills/` (plan 2.5)
  - [x] **1.4 Other documents:** the PM-1 clause and the `README.md` line (plan 2.6)
  - [x] **1.5 Read-through:** answer each case of spec 11 and each conflict of spec 7 from the final text, naming the deciding sentence; compare the commit, push and iteration texts with `300df7e`; search the in-scope files for "Onion" and for contradictions; record one short table in the implementation log
  - **Verify (after full parent slice):** the read-through of 1.5 and a comparison of the changed text with plan 2; `diff -r .claude/skills .agents/skills`; `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- record-contracts record-format rename-skill migration-skill` (`migration-skill` is an FR-031 item). Estimate: under 1 minute of commands.
  - **Show-Runners (after tests pass):** None (no profile exists; no user-facing change)

- [x] **2. The ordinary test set runs by one recorded command**
  - **Scope:** the separated test files of plan 3.1, `tests/complex-tests.json`, the reporter's `--ordinary` option (`tests/reporter`), the two Vitest projects of `tools/distribution/vitest.config.ts`, and `tests/README.md` (plan 3).
  - **Dependencies:** 1
  - **Requirements:** FR-012 (this repository's list), FR-013; AC-009; FR-014 (what Release Tests means here)
  - **Data & Classifications:** None
  - **Cross-Cutting:** the approved list of 32 files and the Linux container runs (P-2); a further entry needs the Product Owner's approval. Moved tests keep their assertions; old result rows stay in `TEST-STATUS.md`. Private development tooling, outside the product package.
  - [x] **2.1 Separate the mixed files:** first save the full inventory with `vitest list --no-static-parse`, then move the tests unchanged and compare: no test lost or added
  - [x] **2.2 List and command:** the list, its reading and refusals, `--ordinary`, the reporter's tests and `rddTest.extraReads` (plan 3.2)
  - [x] **2.3 Distribution configuration:** the shared-package files and all others as two projects (plan 3.3)
  - [x] **2.4 Guide:** the sections by level, the complex-test rule and Release Tests in `tests/README.md` (plan 3.4)
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; then:
    - `npm test -- --workspace tests/reporter` (whole suite: the runner and its command line change; the new tests cover acceptance and each refusal of plan 3.2)
    - `npm test -- --workspace packages/core -- initial-version`
    - `npm test -- --workspace public-documentation -- declarations` (its affected-selection test imports the reporter)
    - `npm test -- --workspace tools/presentation -- rules manifest-activation`
    - `npm test -- --workspace tools/methodology -- boundary` (it scans the test files of every workspace)
    - `npm test -- --workspace tools/distribution` (whole suite: its test configuration changes; `v2-012-statement` is an FR-031 item)

    Then the AC-009 comparison: the ordinary set and the listed files together equal the full inventory, with no overlap. Estimate: 7 to 9 minutes in total, about 5 of them the distribution suite. Run it last; if the total is about to pass ten minutes, stop and ask.
  - **Show-Runners (after tests pass):** None (no profile exists; no user-facing change)

- [x] **3. A real Codex has run on the `3.0.0` candidate**
  - **Scope:** the candidate in a new folder under `~/rdd-codex-verify/`, its package, the Codex run or runs, and `03-codex-verification.md` (plan 4.1 and 4.2). No file of the distributed methodology in this repository changes.
  - **Dependencies:** 1, 2
  - **Requirements:** FR-022 to FR-025; AC-014, AC-015
  - **Data & Classifications:** None. NFR-4: raw sessions stay outside the repository.
  - **Cross-Cutting:** plan 9: only the project's own instructions reach Codex, and the record says how. **Product Owner gate between 3.1 and 3.2.** On-screen approvals that Codex requests are the Product Owner's to answer.
  - [x] **3.1 Candidate:** copy the working tree, apply the version step of plan 4.3 with `regenerate --version 3.0.0` there, pack and verify the package, present the identities, and stop for the go-ahead
  - [x] **3.2 Runs (after the go-ahead):** the protocol of plan 4.2; a second fresh project if the first run shows no obstruction
  - [x] **3.3 Record and present:** `03-codex-verification.md`, the link from `Q-028`, and the result for the Product Owner. `Q-028` stays `Open` until they decide
  - **Verify (after full parent slice):** in the candidate copy, the package `verify` command and `verify --development-copy --include-templates` (only the known template differences); the record holds every item of plan 4.2 and no personal path or credential. Estimate: under 5 minutes of commands. The Codex runs are an experiment, not a test run, and have no basis for an estimate.
  - **Show-Runners (after tests pass):** None (no profile exists)

- [x] **6. A project without testing infrastructure is not stopped (`Q-028`)**
  - **Scope:** the exact text of plan 11.1 in `TEST_METHODOLOGY.md` and in the Skills `rdd-implement` and `rdd-fix` in both Skill folders, then a rebuilt candidate with that text in a new folder, `~/rdd-codex-verify/v2.4-004/candidate-2/`. The first candidate stays as the evidence of slice 3. No file of the distributed methodology in this repository changes.
  - **Dependencies:** 1, 3
  - **Requirements:** FR-035 to FR-038, FR-027; AC-025 to AC-028
  - **Data & Classifications:** None
  - **Cross-Cutting:** plan 11: `AGENTS.md`, the RDD Core, project initialization and the Toolkit's behavior do not change; no text names an agent or a tool of this repository. PM-1: the pages are slice 5. No Codex run.
  - [x] **6.1 Rules:** the opening sentence, the stack paragraph and the two §8.1 bullets
  - [x] **6.2 Skills:** `rdd-implement` and `rdd-fix` in `.claude/skills/`, then the same bytes in `.agents/skills/`
  - [x] **6.3 Read-through:** match each recorded `Q-028` stop, and a project with tests but no mechanism, to the sentence that now lets it proceed; search the governing documents and Skills for a remaining requirement of a generated report or a stack-specific tool; record one table in the implementation log
  - [x] **6.4 Candidate:** version step of plan 4.3 in the new copy, build, pack, verify, new identities
  - [x] **6.5 Present:** the corrected text, the evidence and its limit, for your settlement of `Q-028` and approval of the identities. You decide whether further verification is needed
  - **Verify (after full parent slice):** the read-through of 6.3 and a comparison of the changed text with plan 11.1; `diff -r .claude/skills .agents/skills`; `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- record-contracts record-format rename-skill migration-skill`; in the candidate copy, build, the package `verify` command and `verify --development-copy --include-templates` (only the known template differences). No new test: the changed behavior is an agent's. Estimate: under 5 minutes of commands.
  - **Show-Runners (after tests pass):** None (no profile exists; no user-facing change)

- [x] **4. Methodology `3.0.0` distributed by the Toolkit**
  - **Scope:** the nine changed resources and the version step in `packages/methodology`, `packages/core`, `packages/agents`, the pinned tests and the tests that use `3.0.0` as an unknown or later version (plan 4.3). Earlier versions, historical fixtures and this repository's `.rdd/manifest.json` do not change (P-4).
  - **Dependencies:** 6, and the Product Owner's decisions below
  - **Requirements:** FR-028, FR-029; AC-018, AC-019, AC-024
  - **Data & Classifications:** None (versioned distributed resources)
  - **Cross-Cutting:** independent versioning; NFR-2. **Before any repository file changes:** the correction of slice 6 is accepted, the Product Owner has settled `Q-028`, and they have approved the resource-set and structure rule set identities of the second candidate. PM-2 does not apply.
  - [x] **4.1 Freeze (after approval):** resources, manifest, ledger, rule and contract sets, initial-version constant, agent baseline; equal to the second candidate byte for byte
  - [x] **4.2 Pinned expectations:** change each one individually, searching both written forms (`2.4.0` and `2\.4\.0`)
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; then, one run each with `npm test -- --workspace <ws> -- <filters>`:
    - `packages/methodology`: `test/records.test`
    - `packages/core`: `initial-version records-project validation-records`
    - `packages/agents`: `claude-code-baseline`
    - `tools/methodology`: `accepted-version accepted-structure-rules record-contracts distributed-copy`
    - `tools/distribution`: `methodology-content test/matrix.test migration-contract migration-boundary`
    - `apps/studio`: `records-delivery commands- context-scenarios`
    - `apps/cli`: `test/update-scenarios test/update-process test/init-initial-version test/completion-scenarios test/migration-update-scenarios`

    Then `node tools/methodology/dist/cli.js verify --development-copy --include-templates` (only the known template differences), and a read-only comparison showing earlier ledger entries, rule sets and historical fixtures byte-identical to `300df7e`. Estimate: 5 to 7 minutes in total; if it approaches ten, stop and ask.
  - **Show-Runners (after tests pass):** None (no profile exists; no user-facing change beyond distributed rule text)

- [x] **5. Public Documentation states the new rules**
  - **Scope:** the pages of plan 5 in `public-documentation/`. No page or section identifier is removed or renamed; `#onion` stays.
  - **Dependencies:** 4
  - **Requirements:** FR-027, FR-030, FR-034 to FR-038 (public pages); AC-017, AC-020, AC-023 (public pages)
  - **Data & Classifications:** None
  - **Cross-Cutting:** PM-1: development state is distinguished from released; no availability term or publication restriction changes; no digest is refreshed, and `Q-054` stays `Open`. Fundamental Knowledge is updated at Reconcile, not here.
  - [x] **5.1 Rule pages:** `guides/testing`, `story-lifecycle/plan`, `tasks`, `implement`, `reconcile` and `sandbox`, `reference/glossary`, `reference/project-structure`. They include the reporting applicability and stack independence of amendment 1
  - [x] **5.2 Version statements:** `reference/skills`, `reference/platforms` and other pages that would become false about the bundled version
  - [x] **5.3 Read and change only if contradicting:** `story-lifecycle`, `guides/review-and-approve`, `guides/fix-a-bug`, `guides/versions`, `concepts/roles`, `concepts/versions`, `reference/records`, `getting-started/first-story`
  - **Verify (after full parent slice):** `npm test -- --workspace public-documentation` (whole suite: it is the Documentation validator that PM-1 requires; `real-content` is an FR-031 item); `node tools/presentation/dist/cli.js impact`, with the affected pages recorded. Estimate: under 1 minute of commands.
  - **Show-Runners (after tests pass):** None (no profile exists)

## After All Slices

- **Full Tests:** `npm test -- --ordinary`, once, after slice 5 has passed its gate. Estimate: 12 to 15 minutes. It needs no approval (D-1), counts toward no slice's ten minutes and is not a check of slice 5. Failures, the gate for Implement `Completed` and the record follow `TEST_METHODOLOGY.md` §5 as written by slice 1. The documentation-only exception does not apply. Report the FR-031 items in the log (AC-021), and record this run with the slices' times (AC-022). `Q-018` (leftover `apps/cli` processes) is open: check for them after the run.

## Coverage

| Requirements and criteria | Slice |
|---|---|
| FR-001 to FR-011, FR-015 to FR-021, FR-026, FR-033; AC-001 to AC-008, AC-010 to AC-013, AC-016 | 1 |
| FR-012; FR-014 | 1 (rule), 2 (this repository) |
| FR-013; AC-009 | 2 |
| FR-022 to FR-025; AC-014, AC-015 | 3 |
| FR-028, FR-029; AC-018, AC-019, AC-024 | 4 |
| FR-035 to FR-038; AC-025 to AC-028 | 6 (repository and candidate), 4 (distributed copy), 5 (pages), and Fundamental at Reconcile |
| FR-027, FR-034; AC-017, AC-023 | 1 (repository), 4 (distributed copy), 5 (pages), and Fundamental at Reconcile |
| FR-030; AC-020 | 5, and Reconcile |
| FR-031; AC-021 | 1, 2 and 5 run the items; reported in the log |
| FR-032, FR-010; AC-022 | Every slice, and Full Tests |
| `SC-*` | None planned |
| PM-1 | 1 (wording), 5 (updates and validator); impact re-run and confirmation at Reconcile |
