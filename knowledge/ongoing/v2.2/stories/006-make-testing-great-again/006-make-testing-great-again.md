# 006-make-testing-great-again

- **Name:** Make Testing Great Again
- **Version:** v2.2

## Relevant tags

- `+testing/test-infrastructure.md`
- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+product/public-documentation.md`
- `+product/methodology-updates.md`
- `+product/project-validation.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-21) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-21) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner decision P-4, 2026-12-21) | |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-21) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (3 of 3 parent slices complete) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-21) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **Root cause** (spec section 2): the methodology defines Onion only for commits and gives the Parent-Slice Gate no upper bound, so Plan and Tasks write broad gates, including full runs, and Implement can add to them.
- **Specification approved by the Product Owner on 2026-12-21**, with D-1 to D-4 as recommended (spec section 12): no Ring 2 between slices; no automatic full run in the last slice; one methodology version `2.4.0` that also carries `Q-059`; the push backbone in `tests/README.md` corrected to match the methodology.
- **Clarified at approval:** a long command may finish, but past ten minutes of cumulative slice verification anything further needs approval. The Story adds no infrastructure, mechanism or unnecessary verification.
- **Plan approved by the Product Owner on 2026-12-21**, with P-1 to P-4 as proposed (plan section 9), including the exact `AGENTS.md` wording: the full rule once in `TEST_METHODOLOGY.md` §5; three delivery parts (rules, methodology `2.4.0`, public pages); no E2E scenario and no full regression run.
- **Limits given with the plan approval:** strictly the approved scope and the targeted verification budget; no additional research, infrastructure changes, unrelated fixes or broad regression testing.
- **Accepted:** this repository's manifest stays at `2.3.0` for now, with the expected `resource-modified` warnings (P-3). The deferred refresh of the public pages' source digests stays tracked under `Q-054`.
- **Product Methodology:** PM-1 applies (spec section 11). PM-2 does not apply. No Show-Runner profiles are configured.
- **Breakdown:** three parent slices (rules, methodology `2.4.0`, public pages), with no full or over-ten-minute run scheduled.
- **Tasks approved by the Product Owner on 2026-12-21**, as written, including the conditional update of `rename-skill-support.ts`. The verification scope and the cumulative ten-minute limit per Parent Slice are binding; no full regression suite or over-ten-minute verification is authorized. The freeze of `2.4.0` keeps its separate approval gate.
- **Issue pointers:** `Q-059` (delivered by this Story, `Resolved`), `Q-054` (public pages awaiting verification, `Open`), `Q-028` and `Q-031` (test reporting; out of scope). No `Known Behavior` decision applies.
- **Methodology `2.4.0` frozen** on the Product Owner's approval of both identities (2026-12-21). All three parent slices are complete. The unrelated test failure `Q-073` was corrected with the Product Owner's approval and is `Resolved`.
