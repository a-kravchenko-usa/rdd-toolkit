# 006-make-testing-great-again — Tasks (Vertical Slices)

**Inputs:** [01-spec.md](./01-spec.md) and [02-plan.md](./02-plan.md), both approved on 2026-12-21; "plan N" below refers to a section of the plan. Sandbox is skipped.

**Order:** 1 → 2 → 3.

## Rules for every slice

- **This Story runs under the new rules (AC-014).** The checks below are the minimum and the maximum. No full regression suite is run between slices. Past ten minutes of a slice's cumulative verification, ask before anything further. Record the checks run and the time spent in the implementation log.
- **Commands:** tests run through `npm test` so that they are recorded. A filter that matches nothing passes, so check the recorded test count.
- **No full regression suite and no over-ten-minute run is scheduled in this breakdown.** Approving it authorizes none.
- **Commit:** none is needed between slices 1 and 2, and no commit is made between them (plan 1). A commit's Onion is separate and is not part of any slice.
- **Data and classifications:** no user data or project-defined classification is affected. **Show-Runners:** none are configured, and no slice has a user interface.
- **Scenarios:** none. The Test Pyramid Gate allows zero E2E scenarios for rule text and versioned data.
- **Known failures outside this Story:** `Q-061` and `Q-056`. Neither file is in the commands below.

## Slice List

- [x] **1. The corrected rules in this repository**
  - **Scope:** `TEST_METHODOLOGY.md`, `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, the Skills `rdd-plan`, `rdd-tasks`, `rdd-implement` and `rdd-reconcile` in `.claude/skills/` and `.agents/skills/`, and `tests/README.md` (plan 2). `PRODUCT_METHODOLOGY.md` stays unchanged. After this slice, agents in this repository work under the new rules.
  - **Dependencies:** None
  - **Requirements:** FR-001 to FR-013, FR-016 (repository copy); BR-1 to BR-4; AC-001 to AC-010, AC-013, AC-015 (repository copy)
  - **Data & Classifications:** None
  - **Cross-Cutting:** NFR-1 to NFR-3. The exact `AGENTS.md` text of plan 2.3 (P-1). The text that will be distributed names no workspace, tool or command of this repository. PM-1: the page updates and the validator are in slice 3.
  - [x] **1.1 Canonical rule:** `TEST_METHODOLOGY.md` (plan 2.1 and 2.2)
  - [x] **1.2 References:** `AGENTS.md` §7 and the Core stages 2, 4 and 5 (plan 2.3 and 2.4)
  - [x] **1.3 Skills:** the four Skills in `.claude/skills/`, then the same bytes in `.agents/skills/` (plan 2.4)
  - [x] **1.4 `Q-059`:** the approved settlement wording in the four texts of plan 2.5
  - [x] **1.5 Testing guide:** `tests/README.md`, with the push backbone of plan 2.6 (P-2)
  - [x] **1.6 Read-through:** answer each case of spec section 10 from the final text, naming the deciding sentence; search the in-scope files for contradictions, weakened commit, push or release gates, and additions NFR-1 excludes; record one short table in the implementation log
  - **Verify (after full parent slice):** the read-through of 1.6 and a comparison of the changed text with plan 2.1 to 2.5; `diff -r .claude/skills .agents/skills`; `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- record-contracts record-format rename-skill migration-skill`; every workspace and option in the new `tests/README.md` sections checked to exist by reading, without running the push backbone. No `SC-*`. Estimate: under 2 minutes of commands.
  - **Show-Runners (after tests pass):** None (no profile exists; no user-facing change)

- [x] **2. Methodology `2.4.0` distributed by the Toolkit**
  - **Scope:** the seven changed resources and the version step in `packages/methodology`, `packages/core`, `packages/agents` and the pinned tests (plan 3), including `apps/studio/test/rename-skill-support.ts` if its pinned version is affected. Earlier versions, historical fixtures and this repository's `.rdd/manifest.json` do not change (P-3).
  - **Dependencies:** 1
  - **Requirements:** FR-014, FR-016 (distributed copy); AC-011, AC-013, AC-015 (distributed copy)
  - **Data & Classifications:** None (versioned distributed resources; no project or user data)
  - **Cross-Cutting:** independent versioning; NFR-2. **Product Owner gate between 2.1 and 2.2.** PM-2 does not apply.
  - [x] **2.1 Candidate:** copy the resources to a scratch folder outside the repository, run `regenerate --version 2.4.0` there, present the resource-set and structure rule set identities, and stop for approval
  - [x] **2.2 Freeze (after approval):** resources, manifest, ledger, rule and contract sets, initial-version constant, agent baseline
  - [x] **2.3 Pinned expectations:** change each one individually (plan 3)
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; then, one run each with `npm test -- --workspace <ws> -- <filters>`:
    - `packages/methodology`: `test/records.test`
    - `packages/core`: `initial-version`
    - `packages/agents`: `claude-code-baseline`
    - `tools/methodology`: `accepted-version accepted-structure-rules record-contracts distributed-copy`
    - `tools/distribution`: `methodology-content test/matrix.test migration-contract migration-boundary`
    - `apps/studio`: `records-delivery commands- context-scenarios`
    - `apps/cli`: `test/update-scenarios test/update-process test/init-initial-version test/completion-scenarios test/migration-update-scenarios`

    Then `node tools/methodology/dist/cli.js verify --development-copy --include-templates`, expecting only the known template differences. No `SC-*`. Estimate: 4 to 6 minutes in total; if it approaches ten, stop and ask.
  - **Show-Runners (after tests pass):** None (no profile exists; no user-facing change beyond distributed rule text)

- [x] **3. Public Documentation states the corrected rules**
  - **Scope:** the pages of plan 4 in `public-documentation/`. No page or section identifier is removed or renamed.
  - **Dependencies:** 2
  - **Requirements:** FR-015 (public pages); AC-012 (public pages)
  - **Data & Classifications:** None
  - **Cross-Cutting:** PM-1: development state is distinguished from released; no availability term or publication restriction changes. Recorded source digests are not refreshed before a commit and join the `Q-054` backlog. Fundamental Knowledge is updated at Reconcile, not here.
  - [x] **3.1 Rule pages:** `guides/testing`, `story-lifecycle/plan`, `tasks` and `implement`, `reference/glossary`, `concepts/issues-and-blockers`
  - [x] **3.2 Version statements:** `reference/platforms` and the pages that would become false about the bundled version
  - [x] **3.3 Read and change only if contradicting:** `story-lifecycle/reconcile`, `guides/review-and-approve`, `getting-started/first-story`
  - **Verify (after full parent slice):** `npm test -- --workspace public-documentation`; `node tools/presentation/dist/cli.js impact`, with the affected pages recorded. No `SC-*`. Estimate: under 2 minutes of commands.
  - **Show-Runners (after tests pass):** None (no profile exists)

## Coverage

| Requirement | Slice |
|---|---|
| FR-001 to FR-012; AC-001 to AC-009 | 1 |
| FR-013; AC-010 | 1 |
| FR-014; AC-011 | 2 |
| FR-015; AC-012 | 3, and Fundamental at Reconcile |
| FR-016; AC-015 | 1 and 2 |
| AC-013 | 1 (read-through), 2 (distributed text) |
| AC-014 | Every slice (implementation log) |
| `SC-*` | None planned |
| PM-1 | 3 (updates and validator); impact re-run and confirmation at Reconcile |
