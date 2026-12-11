# 007-visual-world-foundation

- **Name:** Visual World Foundation
- **Version:** v2

## Relevant tags

- `+product/studio.md` (what Studio does today and must keep; the page's "provisional layout" this Story supersedes)
- `+technical/studio.md` (the page, the content security policy, the channel, the guards the foundation joins)
- `+technical/workspace-architecture.md` (the Sandbox depends on nothing and nothing depends on it; the page imports no Sandbox)
- `+technical/build-and-tooling.md` (React and Vite in both apps; the page's asserted style transforms)
- `+product/distribution.md` and `+technical/distribution.md` (the package excludes the Sandbox; the statement says only what was verified)
- `+testing/test-infrastructure.md` (guards, suites and the proportionate verification)
- `+product/visual-world.md` and `+technical/visual-world.md` (created at Reconcile: what Studio shows of the visual world, the shared foundation, its approved values, departures and limits; how it is built)
- `+technical/project-observation.md` (the observed view Studio keeps showing unchanged, and the input the later data Stories will feed the world from; added at Plan)

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (revision 2, approved by the Product Owner 2026-12-10) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (revision 2, approved by the Product Owner 2026-12-10 with clarifications C-1 to C-5) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-10: the approved visual exploration is already complete) | |
| 4. Tasks | Completed (revision 2, approved by the Product Owner 2026-12-10; the breakdown is approved, not implemented) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (3 of 3 parent slices complete; next action: /rdd-reconcile) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-11) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-10: registered and specified by `/rdd-specify`** (new Story in v2, the only version `In Development`; the next number after Story 006). Corresponds to roadmap Story 014 (a roadmap identifier only). Raw discovery notes are in [research-notes.md](./research-notes.md).
- **Product Owner constraints recorded as given (the invocation):** Story 006 stays paused before Slice 5 and is not resumed or modified; the approved Sandbox prototype is the design baseline; one shared implementation of the reusable visual functionality for Studio and the Sandbox, production never depending on the Sandbox; preserve appearance, physical architectural symbolism, navigation, animations, lighting and interactions; reuse the existing Studio application, no new application; real Fundamental and Ongoing data integration stays in its own subsequent Stories; no further Sandbox polishing; no unnecessary framework, dependency, speculative abstraction or extensive testing campaign; technical architecture and module organization are decided at Plan.
- **Specification revision 2 is approved and Specify is `Completed` (Product Owner, 2026-12-10).** 26 FR, 29 AC (every FR covered), 9 BR, 7 NFR; only OQ-3 remains open, deferred to Plan. No Product Methodology obligation applies (`PRODUCT_METHODOLOGY.md` holds none); no `Known Behavior` decision applies.
- **Approval decisions (spec section 12):** the baseline is confirmed as the `04-two-cities` experiment plus the `03-world-layout` modules it consumes. **D-1 (OQ-1, Option A):** production presents a truthful, unpopulated world until the data-integration Stories: no project objects, no sample content. **D-2 (OQ-2):** Theme and the season switch are production controls; the time-of-day slider stays Sandbox tuning. **D-3 (OQ-3):** resolved during Plan. **D-4 (OQ-4):** historical experiments are preserved without further feature development. **D-5 (OQ-5):** the Product Owner commits the baseline manually before Implement; the agent commits nothing. **D-6:** FR-025 and AC-025 clarified: avoiding unnecessary idle rendering does not prohibit the baseline's intentional ambient or state-driven animations; reduced motion is preserved and extends to ambient animations. **D-7:** `rdd validate` is unavailable here and that limitation is accepted (the repository is not initialized to enable it); Story 006 stays paused and untouched; methodology 2.2.0 stays unfrozen.
- **Roadmap note:** the roadmap lists Story 013a (here Story 006) as the prerequisite of this Story; the Product Owner directed this Story while Story 006 stays paused, and this Story reads no records, so no technical dependency exists.
- **Next:** `/rdd-plan` (not started). Plan must resolve OQ-3 and pin the baseline in the version the Product Owner commits.
- **2026-12-10: plan revision 1 written ([02-plan.md](./02-plan.md)), awaiting Product Owner approval.** The Product Owner's architectural direction (given with `/rdd-plan`) was applied: analyze the Sandbox, transfer the reusable visual functionality into production, have the Sandbox consume the same implementation, and make no visual redesign.
  - **Architecture:**
    - The foundation lives in `apps/studio/src/page/world/` (folders `layout`, `primitives`, `look`, `objects`, `scene`, `motion`, `chrome`; one entry, one stylesheet, one table of approved values).
    - The Sandbox imports it through one bridge file; nothing in production references the Sandbox.
    - `WorldSkin` is kept as the one polymorphism point.
    - Objects take their state as an input (a `WorldObject` union), so classification and mock states stay in the Sandbox.
    - Navigation is extracted into one hook.
    - All scripted motion goes through one scheduler.
    - No new dependency, workspace or server change.
  - **Story 006** is neither read nor touched; the drawing-state vocabulary maps one-for-one to its terms for the later data Stories.
  - **Verification:** user-facing classification; 6 by-hand scenarios in Safari (SC-001 to SC-006); automated checks VC-01 to VC-17; 3 parent slices (the foundation consumed by the Sandbox; Studio adopts it; closing checks).
  - **For the Product Owner:**
    - PD-1: the foundation's location;
    - PD-2: the arrangement that answers OQ-3;
    - PD-3: the unpopulated world is the baseline's open country, at rest;
    - PD-4: the approved values are the code's (journey 200 ms and threshold 50 px, not the README's 1.9 s and 300 px);
    - PD-5: departures DEP-1 to DEP-5;
    - PD-6: transfer and Sandbox refactor done together in slice 1;
    - plan interpretations PI-1 to PI-3 of AC-025(b), AC-018 and AC-023.
  - **Sandbox is recommended `Skipped`.** It stays `Not Started` until the Product Owner decides.
  - **Observed, not changed:** the Studio document controller's `close()` discards without saving. The plan adds a guarded close for the window (FR-013) and leaves `close()` as it is for its existing history use.
  - No Issue or Release Blocker is registered. Nothing was implemented or committed.
- **2026-12-10: the Product Owner approved the plan with clarifications. Plan is `Completed` (revision 2); Sandbox is `Skipped`.**
  - **Approved:** the architecture, the three parent slices, PD-1 to PD-6, PI-1 and PI-3. Contrast adjustments (DEP-5) stay subject to the Product Owner's approval, each one, before they are applied.
  - **Clarifications applied in revision 2** ([02-plan.md §1.1](./02-plan.md)):
    - **C-1:** recognition failure uses the generic fallback, while a recognized object with unavailable or malformed state keeps its specialized geometry in a neutral state. A drawing that throws is redrawn neutral before the generic last resort.
    - **C-2:** PI-2 and VC-11 were revised and no longer claim that a static server render proves client-side error-boundary behavior. Verification is the boundary's logic called directly, a structural check of the layout, and one targeted manual check in SC-005 (a Sandbox-only "simulate a scene failure" control). No browser testing framework.
    - **C-3:** the intentional ambient and state-driven animations are preserved; only idle scripted rendering is excluded.
    - **C-4:** the Knowledge window and the production layout are provisional until the real-data Stories, with no scope expansion.
    - **C-5:** verification stays proportional: existing tests and guards extended, six PO scenarios, no new campaign.
  - **Open point carried to roadmap Story 016 (not decided here):** the version craft is the one baseline object with no neutral drawing. An unknown version state draws the baseline's rocket, unchanged (BR-6); nothing in Studio draws a version in this Story.
  - **Boundaries kept:** the Product Owner commits the baseline manually before Implement, and the agent commits nothing. Story 006 stays paused and untouched.
  - Tasks was not started in that session.
- **2026-12-10: tasks breakdown written ([03-tasks.md](./03-tasks.md), revision 1), awaiting Product Owner approval.** Tasks is `Awaiting Approval`; nothing is implemented.
  - **Slices:** the plan's three approved parent slices, in order: **1** the foundation moved into `apps/studio/src/page/world/` and consumed by the Sandbox (seven code checkpoints, gate VC-01 to VC-09 and VC-12 foundation part, scenario SC-003); **2** Studio adopts the world (five checkpoints, gate VC-10 to VC-14, VC-16, VC-17, scenarios SC-001, SC-002, SC-004, SC-005); **3** closing checks: the built page, the package and the records (VC-15, final VC-16, SC-006, one full `npm test` with the Product Owner's agreement).
  - **Coverage:** all 26 FR, 29 AC, 6 scenarios and 17 checks are assigned (checked mechanically against the spec and plan).
  - **Entry condition:** slice 1 does not start until the Product Owner has committed the baseline (D-5); sub-slice 1.1 records the commit, the approved values and the baseline test run.
  - **Stop points for the Product Owner:** any unlisted departure, any new dependency, any test that could pass only by weakening an assertion, any approved value that differs from the plan's table, and the one consolidated contrast review (see below).
  - **Show-Runners:** none apply (`knowledge/fundamental/show-runners/` does not exist); by-hand scenarios are the Product Owner's, in Safari, recorded in `tests/status/TEST-STATUS-by-hand.md`.
  - No Issue or Release Blocker is registered. No source file was changed.
- **2026-12-10: the Product Owner approved the tasks breakdown. Tasks is `Completed` (revision 2); Implement is `Not Started` and was not started.**
  - **Approved unchanged:** the three parent slices and the scope. Preserved: the approved visual baseline, existing functionality and resource discipline.
  - **Contrast review consolidated (refines plan DEP-5):** failing pairs are recorded while building and adjust nothing; one consolidated proposal (grouped by token, with its effect on the Sandbox) is presented after slice 2's code is complete and before its by-hand scenarios; the Product Owner decides it as a whole and the approved changes are applied once and recorded as the departure DEP-5. If nothing fails, no review is needed. Recorded in [03-tasks.md](./03-tasks.md) (Conventions, 1.7, 2.4).
  - **Boundaries kept:** the Product Owner commits the Sandbox baseline manually before Implement and the agent commits nothing; slice 1 does not start before it. Story 006 stays untouched.
- **2026-12-10: `/rdd-implement` started; slice 1 code is complete and its gate is stopped by the circuit breaker** ([03-implementation-log.md](./03-implementation-log.md)).
  - Entry gate passed: Specify, Plan, Tasks approved; Sandbox skipped; the Product Owner's baseline commit is `c461a41` with `apps/sandbox` clean at it; baseline runs recorded (Sandbox 108 of 108; Studio page, boundary and gate set 405 of 405).
  - Slice 1 (the foundation moved into `apps/studio/src/page/world/`, the Sandbox consuming it through one bridge): all seven sub-slices are coded. Build, typecheck and lint pass; the Sandbox suite passes (86 of 86, 22 tests moved unchanged to Studio).
  - **Stopped:** one new guard test (VC-01) failed twice (a defect in the guard's own matching rule, not in product code); a third attempt needs the Product Owner's direction. Product code and the other 508 tests of the set are unaffected.
  - **Contrast:** the only pairs below their thresholds are the light placeholder cloud's plus (1.78 to 1) and outline (1.60 to 1) on the sky; recorded for the single consolidated review, nothing adjusted.
  - Nothing committed. Story 006 untouched.
- **2026-12-10: the Product Owner authorized exactly one additional attempt of the VC-01 guard; it passed.** The guard now resolves each import against its directory and requires containment in `src/page/world`; the earlier boundary guarantees and the two-failure history are preserved in the log. The rest of slice 1's automated gate also passed (Studio set 509 of 509, `tools/distribution` 584 of 584, the CLI's Studio tests that need no pseudo-terminal 115 of 115). **Slice 1 awaits SC-003 by the Product Owner; slice 2 does not start before it.** The contrast findings stay recorded for the consolidated review after slice 2.
- **2026-12-10: slice 1 is complete.** The Product Owner ran SC-003 and it **passed** (recorded in `tests/status/TEST-STATUS-by-hand.md`, browser not stated). Implement is `In Progress`; slice 2 starts.
- **2026-12-10: slice 2 code is complete and its automated gate passed** (Studio set 530 of 530, Sandbox 86, distribution 584, the CLI's Studio tests 115). Studio now opens in the world: the open country, a chip bar, the Knowledge window, the document window with a guarded close, and the terminal cloud, all hosting the existing capabilities unchanged. **The consolidated contrast review is ready for the Product Owner's one decision** (five token groups, options A and B, in the log); nothing is applied before it. The Product Owner's scenarios SC-001, SC-002, SC-004 and SC-005 follow it.
- **2026-12-10: the Product Owner approved the consolidated contrast review, option A; all five adjustments were applied once** (DEP-5; the log lists each token). Only the affected checks were rerun (Studio's foundation and layout tests 114 of 114, the Sandbox 86 of 86, build exit 0). **Slice 2 awaits the Product Owner's scenarios SC-001, SC-002, SC-004 and SC-005.**
- **2026-12-10: slice 2 is complete.** The Product Owner ran SC-001, SC-002, SC-004 and SC-005 and all four **passed** (recorded in `tests/status/TEST-STATUS-by-hand.md`, browser not stated). Slice 3 starts; the Product Owner authorized one full `npm test`.
- **2026-12-10: slice 3's checks are done; SC-006 and the departure list await the Product Owner.** The package holds the same three page files and nothing of the Sandbox (830,088 bytes, 191 entries, the extra six being Story 006's records modules). The authorized full `npm test` ran once: **4,071 executed, 4,068 passed, 3 failed**, all known and unrelated: two are Issue `Q-017` (the Sandbox's `cities.ts` names a methodology file, a baseline file; the decision Q-017 asks for is the Product Owner's) and one is a registered flaky test of Core (`initialization-faults`, timeout under load, passed in isolation). Not a complete passing run, and not claimed as one. A duplicate (`levelKey`) was found and removed. See the log.
- **2026-12-10: SC-006 passed except one finding, corrected; the Product Owner's targeted confirmation is pending.** The document window could not be moved (the baseline's window never could; only the cloud could): a press on a window's title bar now moves it (`moveRect`, `dragHandleOf`, a handle on `TitleBar`), reusing the cloud's clamping; resizing, limits, stacking and editing are unchanged. Targeted checks only (Studio 186 of 186, Sandbox 86 of 86, build, typecheck, lint exit 0). New register entry Dev-h (the Knowledge window and the Sandbox's document window move the same way). Implement stays `Awaiting Approval` until the confirmation.
- **2026-12-10: the Product Owner confirmed the document window's movement and accepted SC-006, including the movement correction (Dev-h).** Recorded in `tests/status/TEST-STATUS-by-hand.md`; no test was run and nothing was committed. **The final departure list awaits the Product Owner's acceptance** (AC-027); then slice 3 is ticked and Implement is marked `Completed`.
- **2026-12-10: Implement is `Completed`.** The Product Owner approved the entire departure list (DEP-1 to DEP-5, Dev-a to Dev-h), satisfying AC-027; slice 3 is complete. All three parent slices are complete with their gates: SC-003, SC-001, SC-002, SC-004, SC-005 and SC-006 passed (by hand, browser not stated, in `tests/status/TEST-STATUS-by-hand.md`), the authorized full `npm test` ran once (4,071 executed, 4,068 passed, 3 known unrelated failures: Issue `Q-017` twice and one registered flaky Core test), nothing committed or pushed. **Ready for `/rdd-reconcile`** (not invoked). Open for Reconcile: the unverified-in-browser scope under `RB-002`/`Q-007`, Q-017's decision (the Product Owner's), the version craft's neutral-state open point for roadmap Story 016, and the Fundamental knowledge to update (listed in the log).
- **2026-12-11: reconciled and closed by `/rdd-reconcile`** ([04-reconcile.md](./04-reconcile.md)). Every FR, AC and scenario is Implemented, Implemented with a stated limit (a real scene failure in Studio, a screen reader and any browser but the Product Owner's unrecorded one were not verified; the package statement was not regenerated) or Changed with approval (window movement by the title bar, Dev-h); none is Partial, Deferred or Dropped. Fundamental gained `product/visual-world.md` and `technical/visual-world.md` and updated `product/studio.md`, `technical/studio.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `testing/test-infrastructure.md` and its README; the Sandbox's README was corrected. No Issue or Release Blocker was registered or changed (Issue `Q-017` gained a pointer; `RB-001` and `RB-002` remain open). **Closure is not release approval.**
