# 004-report-a-defect-in-a-version

- **Name:** Report a Defect in a Version
- **Version:** v3.1.1

## Relevant tags

- `+product/studio.md`
- `+product/visual-world.md`
- `+product/public-documentation.md`
- `+technical/studio.md`
- `+technical/visual-world.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-25) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-25) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (the Product Owner's decision, 2026-12-25) | |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-25) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed; 2 of 2 parent slices, Full Tests 2026-12-25 | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-25) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

### 2026-12-25: reconciled and closed

- **Every requirement is implemented** as specified; Fundamental, the public pages and the changelog agree ([04-reconcile.md](./04-reconcile.md)).
- **Not verified:** a real agent taking the version's path as the named version.
- No Issue or Release Blocker was registered. Nothing is committed or pushed.

### 2026-12-25: implementation completed

- **Two parent slices** done, all four scenarios pass in Chromium and WebKit. Full Tests: 8,008 of 8,017 passed; eight of the nine failures were outdated test input, now corrected and passing, and one is a confirmed flaky timeout ([log](./03-implementation-log.md#full-tests-2026-12-25)).
- **Corrected on the way:** a letter that just opened no longer begins with a complaint about a missing description.
- No Issue was registered. Nothing is committed or pushed. Next: `/rdd-reconcile`, invoked by the Product Owner.

### 2026-12-25: tasks approved

- **Approved** by the Product Owner: [03-tasks.md](./03-tasks.md), as presented.
- **Next stage:** `/rdd-implement`, invoked by the Product Owner. Not started.

### 2026-12-25: tasks ready for review

- **Two parent slices** in [03-tasks.md](./03-tasks.md): "Report a defect", then New Story. Estimated checks: 6 and 4 minutes. Full Tests follows once, about 22 minutes.
- No full regression suite and no run over ten minutes is planned within a slice. No Issue or Release Blocker was registered.

### 2026-12-25: plan approved

- **Approved** by the Product Owner: [02-plan.md](./02-plan.md), as presented.
- **Next stage:** `/rdd-tasks`, invoked by the Product Owner. Not started.

### 2026-12-25: plan ready for review

- **Design:** `/rdd-fix` takes a version as its target, so the server's existing status check covers it. One shared function gives the path that a letter carries, to the letter and to the server's refusal of an empty text.
- **Two parent slices** suggested; four browser scenarios (SC-001 to SC-004) and updates of existing tests.
- **Sandbox `Skipped`** by the Product Owner's decision, quoted below.
- No decision is open. No Issue or Release Blocker was registered. Nothing is committed or pushed.

### 2026-12-25: specification approved

- **Approved** by the Product Owner: "agree, go ahead", in answer to the question whether to approve it so that `/rdd-plan` can follow. D-1 to D-7 are approved with it.

### 2026-12-25: specification ready for review

- **Replaces an approved decision:** the workshop at Ongoing's root (Story [v2/010](../../../v2/stories/010-visual-command-integration/01-spec.md), FR-007, AC-007, OQ-2), by the Product Owner's direction. That Story's records stay as they are.
- **For Plan: Sandbox is skipped** by the Product Owner's explicit decision of 2026-12-25: "I already decide to skip Sandbox, because the look exists." Plan records `Skipped`.
- **Skills checked, no change needed:** `rdd-fix` and `rdd-specify` accept an explicitly named version, and a version's path names it ([section 9](./01-spec.md#9-dependencies)). Read, not tried with a real agent.
- **Small details** decided by the agent: D-1 to D-7 in [section 10](./01-spec.md#10-small-details-decided). No question is open.
- No Issue or Release Blocker was registered. Nothing is committed or pushed.
