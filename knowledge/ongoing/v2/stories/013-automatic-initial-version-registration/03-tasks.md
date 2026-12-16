# 013-automatic-initial-version-registration — Tasks (Vertical Slices)

Sources: [01-spec.md](./01-spec.md), [02-plan.md](./02-plan.md) (PD-1 to PD-5, A-1 option a). Sandbox skipped. Scenario steps and oracles stay in [Plan section 5](./02-plan.md#5-verification); approved test and fixture changes stay in [Plan section 6](./02-plan.md#6-affected-existing-tests-and-fixtures).

## Slice List

- [x] **1. Core registers v1 safely when asked to**
  - **Scope:** Plan sections 1 and 2: `initial-version.ts`, its use in `engine.ts`, strict seed directories in `apply.ts` (PD-4), request and result types, and the `incomplete` conflict with its CLI wording (the CLI's conflict switch is exhaustive, so it must compile in this slice). Declare the new shipped file in the distribution inventory and update the three 205-to-206 assertions (group A). `rdd init` does not set the option yet, so its behavior does not change in this slice.
  - **Dependencies:** None
  - **Requirements:** FR-001 to FR-011, FR-014, FR-017; AC-004 to AC-009, AC-011 (Core behavior); NFR-1, NFR-2, NFR-3; BR-1 to BR-4
  - **Data & Classifications:** Five user-owned filesystem entries under `knowledge/ongoing/v1/`; no classification applies.
  - **Cross-Cutting:** Methodology `2.2.0` pin and its guard (PD-3); existing no-clock guard unmodified (PD-2); no new filesystem-port operation; adoption, update, validation and records sources untouched. Product obligations: none active.
  - [x] **1.1 Seed text, date validation and state classification, with unit and guard tests**
  - [x] **1.2 Planning and apply integration: eligibility, `register`, `incomplete`, strict directories**
  - [x] **1.3 Inventory entry and its count assertions**
  - **Verify (after full parent slice):** `npm run typecheck`; `npm test -- --workspace packages/core`; `npm test -- --workspace tools/distribution -- inventory assembly publication`. Unlocks SC-002, SC-003 (steps 1 to 3, injected faults), SC-005, SC-006, plus the Core unit, guard, records and access-bound checks of Plan section 5.2.
  - **Show-Runners (after tests pass):** None. No Show-Runner profiles are configured, and this slice has no user-facing change.

- [x] **2. `rdd init` leaves a new empty project ready for its first Story**
  - **Scope:** The CLI supplies the local date, prints the registration line and the two help lines (Plan section 3). In the same slice, the remaining approved changes that switching on makes necessary: group A init assertions, group B (the manifest pause point, including the assertion that `v1.md` was already published), group C (mask only `Created`), group D (fixtures remove the seeded `v1`). README paragraph. CLI update and validate checks and the Studio availability check of Plan section 5.2.
  - **Dependencies:** 1
  - **Requirements:** FR-012, FR-013, FR-015, FR-016, and end-to-end verification of FR-001 to FR-011 and FR-014; AC-001 to AC-004, AC-006, AC-008, AC-010 to AC-018; NFR-3
  - **Data & Classifications:** Same entries as slice 1, now created by the shipped command; no classification applies.
  - **Cross-Cutting:** Migration and Adopt behavior preserved; no new flag; no change to any methodology resource, Skill, ledger identity or the preparation procedure; group E tests unmodified. Product obligations: none active.
  - [x] **2.1 Switch on in the command: date, output, help**
  - [x] **2.2 Approved test and fixture changes, groups A to D**
  - [x] **2.3 Scenario tests, update, validate and Studio checks, README**
  - **Verify (after full parent slice):** `npm run lint`; `npm run typecheck`; one full `npm test`, which is also the Story's Onion (all rings, all workspaces) so no separate Onion run follows it. Unlocks SC-001, SC-003 (step 4, real signals), SC-004. Confirm AC-017 from the diff: no distributed methodology file, Skill, ledger identity or `docs/preparing-an-existing-project.md` changed.
  - **Show-Runners (after tests pass):** None. The slice is user-facing, but no Show-Runner profiles are configured in this project.

## Coverage

| Item | Slice |
|---|---|
| FR-001 to FR-011, FR-014 | 1 delivers, 2 verifies end to end |
| FR-012, FR-013, FR-015, FR-016 | 2 |
| FR-017 | 1 and 2 (diff check in 2) |
| AC-005, AC-007, AC-009 | 1 |
| AC-004, AC-006, AC-008, AC-011 | 1 and 2 |
| AC-001 to AC-003, AC-010, AC-012 to AC-018 | 2 |
| SC-002, SC-005, SC-006 | 1 |
| SC-001, SC-004 | 2 |
| SC-003 | 1 (injected faults), 2 (real signals) |

## Execution

After approval of this breakdown, `/rdd-implement` runs both slices in order without a Product Owner stop between them. The only gates are the two **Verify** lines above; sub-slices have none.

**Test budget.** The full `npm test` of slice 2 is expected to exceed ten minutes: in the recorded clean run of 2026-12-15, test files started over a span of 11 min 37 s. Approval of this breakdown includes approval to run it once without asking again.

Execution stops for the Product Owner only when:

- the two-strike circuit breaker of `TEST_METHODOLOGY.md` §4 is reached;
- a group E test, or any test or fixture outside groups A to D, would have to change;
- the work would need a change to approved behavior, to a plan decision, to methodology `2.2.0` or to Migration or Adopt behavior;
- another material conflict, security concern or missing authority appears.

Not part of this Story: building or qualifying the internal `v2` release candidate (after Reconcile, separately), and any commit, push or publication.
