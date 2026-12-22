# 004-make-methodology-great-again

- **Name:** Make Methodology Great Again
- **Version:** v2.4

## Relevant tags

- `+testing/test-infrastructure.md`
- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+product/public-documentation.md`
- `+product/methodology-updates.md`
- `+product/agent-integrations.md`
- `+product/project-initialization.md`
- `+product/distribution.md`
- `+product/project-validation.md`
- `+technical/distribution.md`
- `+technical/methodology-updates.md`
- `+technical/project-initialization.md`
- `+technical/project-validation.md`
- `+technical/workspace-architecture.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-21, with amendments; amendment 1 approved on 2026-12-21) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved on 2026-12-21; section 11 approved on 2026-12-21 for implementation iteration 1) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-21: P-5, and again for implementation iteration 1) | [notes](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved on 2026-12-21; revision for implementation iteration 1 approved on 2026-12-21) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (6 of 6 parent slices; Full Tests: 7,230 passed, 1 failed, the failure settled by the approved new recorded size and a passing rerun of its file) | [log](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-21) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **Specification approved by the Product Owner on 2026-12-21, with amendments:** "I approve the specification with these amendments." Full decisions: [specification, section 12](./01-spec.md#12-product-owner-decisions).
  - D-1: Full Tests is automatic, without the ten-minute threshold. D-2: Git gates may reuse results while nothing relevant changed. D-3: the commit mechanism is renamed "Commit Gate"; "Onion Testing" means only affected-surface verification.
  - D-4: a real browser alone does not make a test complex; the exact list is approved during Plan. D-5: Release Tests covers the complete automated inventory; other checks are listed and agreed. D-6: PM-1 wording approved.
  - D-7: `Q-028` is verified with a real Codex on the final candidate, before the freeze. D-8: purely documentation-only Stories may skip Full Tests, with the justification recorded.
- **Methodology version `3.0.0`** (Product Owner, 2026-12-21), not `2.5.0`. The development version stays v2.4; the move to v3.0 happens at the public release and is outside this Story.
- **Plan approved by the Product Owner on 2026-12-21, with one correction.** Full decisions: [plan, section 10](./02-plan.md#10-product-owner-decisions).
  - P-1: the exact `AGENTS.md` text. P-3: `npm test -- --ordinary` and the split of the `tools/distribution` test configuration. P-4: this repository's manifest stays at `2.4.0` until a Toolkit bundling `3.0.0` is installed. P-5: Sandbox is skipped.
  - P-2, corrected: tests that create temporary Git repositories are complex infrastructure tests too, however fast. The required environment decides the class, not the duration. An affected complex test still runs in Onion Testing.
- **Tasks presented on 2026-12-21:** five slices, then Full Tests ([breakdown](./03-tasks.md)). Approval of the breakdown authorizes neither the Codex runs nor the freeze.
- **Breakdown approved by the Product Owner on 2026-12-21:** "I approve the complete task breakdown for Story 004 — Make Methodology Great Again. All five Parent Slices, their verification scopes, execution order, and the final automatic Full Tests run are approved as documented. Preserve all established Product Owner approval gates and verification limits." The go-ahead for the Codex runs, the decision on `Q-028` and the approval of the `3.0.0` identities are still to be given.
- **Implementation, 2026-12-21:** slices 1 and 2 are complete and the `3.0.0` candidate is built ([log](./03-implementation-log.md)).
- **Codex verification, 2026-12-21:** on the candidate, Codex stopped at Plan to ask about the missing reporting mechanism: obstruction reproduced, one run ([record](./03-codex-verification.md)). `Q-028` stays `Open`.
- **Implementation iteration 1, authorized by the Product Owner on 2026-12-21:** correct the cause of `Q-028` before the freeze, stack-agnostic ([record](./02b-sandbox-notes.md)).
- **Amendment 1 and plan section 11 approved on 2026-12-21**, and Sandbox skipped for the iteration.
- **Revised breakdown approved by the Product Owner on 2026-12-21:** "I approve the revised task breakdown, including the execution order, verification scopes, estimates, and approval gate between Slices 6 and 4." Slice 6 only; no Codex run.
- **Slice 6 complete, 2026-12-21:** corrected rules and a second candidate ([log](./03-implementation-log.md#slice-6--a-project-without-testing-infrastructure-is-not-stopped-q-028)). No Codex run.
- **Product Owner, 2026-12-21:** `Q-028` settled as `Resolved`, with the limitation that no real agent has run on the corrected text; no further Codex run required. The Direct Fix interruption observation stays in the [log](./03-implementation-log.md), outside the scope.
- **Freeze approved, 2026-12-21:** "I explicitly approve freezing methodology 3.0.0 with the following identities": resource set `c26652e5cad6614168e1df528db844c7bc7551bd979e062ff5cd3d15cbe4651e`, structure rule set `e523d4688612fcdce93a1ab9f21a5125d654960dd20cc822bf70234e1eedb888`. Then slice 5 and Full Tests; no Reconcile, commit, push or release.
- **Slice 4 complete:** methodology `3.0.0` frozen as approved.
- **Slice 5 complete:** public Documentation updated.
- **Full Tests:** 7,230 passed, 1 failed (`./snapshot` size limit, caused by the added `3.0.0` record contract set). The Product Owner approved the new recorded size (42,914 bytes, 12,531 compressed) on 2026-12-21; the rerun of that test file passed (16 of 16). No deduplication and no follow-up Issue, by the same decision.
- **Implement:** `Completed` on 2026-12-21.
- **Reconciled on 2026-12-21** on the Product Owner's request: every requirement and criterion Implemented; Fundamental updated; `Q-028` `Resolved`, `Q-033` and `Q-054` stay `Open` ([reconciliation](./04-reconcile.md)).
- **After closure, 2026-12-21, final freeze identity approved:** before any publication, the five Skill-versus-Core differences of [`Q-033`](../../ISSUES.md) were corrected in methodology `3.0.0` on the Product Owner's authorization, outside this Story. "The Product Owner approves the final methodology 3.0.0 freeze identity": resource set `c3f4856d81a28c726ce81ff95c9f2fac0b9895ea64cf03789ba8466216bf3845`. It replaces the first identity recorded above, which stays as history. The structure rule set is unchanged. This Story's outcome and evidence are unchanged.
- **Supersedes in part** decision D-2 of Story [v2.2/006](../../../v2.2/stories/006-make-testing-great-again/006-make-testing-great-again.md): a Story no longer closes without a broad regression run (conflict C-1). No full run is added to the last slice.
- **Issue pointers:** `Q-033` (item 14 is delivered here), `Q-028` (re-verified here with Codex; settlement is the Product Owner's), `Q-054` (stays `Open`). `Q-029`, `Q-031`, `Q-010` and `Q-071` are out of scope.
- **Product Methodology:** PM-1 applies; PM-2 does not. No Show-Runner profiles are configured.
- **Outstanding from commit `300df7e`:** its changed tests and the Documentation validator were not run, by direction. They stay outstanding until a recorded run (FR-031).
