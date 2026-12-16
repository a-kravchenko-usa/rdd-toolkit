# 013-automatic-initial-version-registration

- **Name:** Automatic Initial Version Registration
- **Version:** v2

## Relevant tags

- `+product/project-initialization.md`
- `+technical/project-initialization.md`
- `+product/project-adoption.md`
- `+product/project-validation.md`
- `+product/cli.md`
- `+product/studio.md`
- `+product/visual-world.md`
- `+product/distribution.md`
- `+technical/distribution.md`
- `+methodology/distributed-methodology.md`
- `+testing/test-infrastructure.md`
- `+README.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner 2026-12-15, with the AC-003 clarification) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the Product Owner 2026-12-15, with A-1 option a and PD-1 to PD-5) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-15: no interactive UI) | |
| 4. Tasks | Completed (approved in full by the Product Owner 2026-12-15) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (2 of 2 parent slices complete, 2026-12-15; the full suite ran 4911 of 4913 and both failures were closed by separate targeted reruns, see the log) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-15) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

**Specification approved by the Product Owner, 2026-12-15**, with these decisions:

- `rdd init` registers `v1` (`In Development`) only for a new empty project, under the conservative eligibility rule of [OQ-1](./01-spec.md#12-open-questions). Always `v1`; no new CLI flag. Migration and Adopt behavior preserved.
- The reading of methodology `2.2.0` in the [specification's dependencies](./01-spec.md#11-dependencies) is approved. Frozen methodology resources are not modified.
- AC-003 clarified: hidden entries the user already had stay untouched; normal installation of managed resources is permitted.
- To be addressed explicitly: interrupted initialization, concurrent runs, partial seed recognition, ambiguous ownership, manifest publication safety. User-owned records are never overwritten. Minimal implementation, no general-purpose registration engine.
- The internal release candidate is built **after** this Story. No digest-bound evidence of Story 012 is transferred to it.

**Plan** ([02-plan.md](./02-plan.md)) **approved by the Product Owner, 2026-12-15:**

- At most five entries added to the existing init plan, opted into only by the `rdd init` command; safety model in [section 2](./02-plan.md#2-safety), affected tests and fixtures in [section 6](./02-plan.md#6-affected-existing-tests-and-fixtures). Sandbox not recommended.
- [A-1](./02-plan.md#8-product-owner-decision-required-a-1) decided as option (a): a rerun that finds the incomplete `v1` in a project that is no longer empty is refused. Applied to the specification with identifiers preserved (FR-009, FR-014, the Edge Cases row, and the consequential wording of FR-007, AC-004 and AC-006). AC-009 now states the safety boundaries of Plan section 2.5.
- PD-1 to PD-5 approved. Test and fixture changes approved for groups A to D of Plan section 6; group E stays unchanged unless separately authorized.
- Input evidence: [impact analysis in Story 012](../012-studio-integration-and-verification/03-implementation-log.md#product-owner-request-outside-the-slices-impact-analysis-of-registering-v1-in-rdd-init-read-only-2026-12-15). Its implementation proposals are not approved decisions.

**Closure, 2026-12-15:** the Product Owner accepted the completed Implementation and its verification results. Audit, evidence and limitations are in [04-reconcile.md](./04-reconcile.md). Reconcile registered [`Q-026`](../../ISSUES.md) (midnight-sensitive test comparisons, Open). No Release Blocker was registered. No release candidate was built.
