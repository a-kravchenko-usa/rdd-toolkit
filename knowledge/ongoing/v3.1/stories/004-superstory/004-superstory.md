# 004-superstory

- **Name:** Superstory
- **Version:** v3.1

## Relevant tags

- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+product/project-validation.md`
- `+technical/project-validation.md`
- `+product/studio.md`
- `+product/visual-world.md`
- `+product/public-documentation.md`
- `+testing/test-infrastructure.md`
- `+technical/distribution.md`
- `+product/distribution.md`
- `+product/methodology-updates.md`
- `+product/project-initialization.md`
- `+technical/project-initialization.md`
- `+product/agent-integrations.md`
- `+README.md`

No explicit `+tag` was passed. All were discovered as affected; the last six were added at Reconcile, which updated them.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-22, with one correction applied first) | [01-spec.md](./01-spec.md), [research-notes.md](./research-notes.md) |
| 2. Plan | Completed (updated plan approved by the Product Owner on 2026-12-22) | [02-plan.md](./02-plan.md), [02-plan-core-text.md](./02-plan-core-text.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-22: no user interface) | |
| 4. Tasks | Completed (breakdown approved by the Product Owner on 2026-12-22) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (6 of 6 parent slices: 1 to 4, 6 and 7; slice 5 cancelled by the Product Owner; Full Tests 7,497 of 7,499, the two failures not caused by this Story and dispositioned by existing Product Owner decisions; see [the log](./03-implementation-log.md#full-tests-2026-12-23)) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-23) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-22, given by the Product Owner with the request:** twelve decisions on structure, hub, order of work, closure, release and commands. The specification incorporates them.
- **2026-12-22, the six questions of the draft decided by the Product Owner**, with three corrections ([section 12](./01-spec.md#12-decisions-and-open-questions)): a part can be paused on the Product Owner's explicit decision, recorded in the parts table; one implementation at a time includes fixes listed in the hub; a part's documents are always checked before its implementation starts or resumes.
- **Studio's display and commands** are a second Story that must ship in the same Toolkit release. It is not registered until the Product Owner asks.
- **Turning a Story into a Superstory** is the last, separable slice and may be dropped if it endangers v3.1.
- **2026-12-22, specification approved by the Product Owner**, including the 6,000-character limit on the growth of `DEVELOPMENT_METHODOLOGY.md`. Correction applied first: a Documented Fix listed in the hub is finished, and frees its place, only after `/rdd-reconcile-fix` has removed its workspace; for a Direct Fix `Resolved` is sufficient (FR-026, FR-029).
- **Still reserved to the Product Owner:** the number of the new methodology version, its identities and the Story 001 cut-off, all at the freeze.
- **2026-12-22, Sandbox skipped by the Product Owner** with the request to plan: the Story has no user interface.
- **2026-12-22, plan approved by the Product Owner** after its update to a new order of work, on the condition that the order causes no real problem; none was found. No requirement changed. All decisions: [plan, section 9](./02-plan.md#9-decisions-of-the-product-owner-2026-12-22).
- **Order of work:** rules, Skills, reading and conversion with verification by real agents first; then the Studio Story, registered only on request; then a private trial of both by the Product Owner; last the freeze and the public Documentation. **This Story stays open until then.** (Changed on 2026-12-23, below.)
- **`AGENTS.md` sentence approved** as in [plan, section 2.2](./02-plan.md#22-agentsmd-the-exact-change-approved-2026-12-22).
- **Real agents approved** for the night of 2026-12-22 within the subscription limits: 31 sessions with prepared states and a real build of a Snake game. A separate charge stops them. Results are kept until the Product Owner has seen them.
- **Dividing a Superstory at a release:** after two failures stop and ask; never copy the whole folder.
- **Private builds** each get their own rising number (`3.0.1`, `3.0.2`, …, below the final one), because `rdd update` does nothing at equal numbers ([plan, section 5.1](./02-plan.md#51-how-to-install-successive-private-builds)).
- **2026-12-22, Tasks presented:** seven parent slices in the order of work (D1 to D7), conversion as separable slice 3, the private trial as repeating slice 5. The distributed `AGENTS.md` template changes in the private builds and at the freeze, not in slice 1. Runs over ten minutes are listed separately in [03-tasks.md](./03-tasks.md#runs-over-ten-minutes-presented-separately).
- **2026-12-22, Tasks approved by the Product Owner:** "I approve the Tasks breakdown in 03-tasks.md." The approval covers the breakdown only; the runs over ten minutes keep their own approvals as listed in [03-tasks.md](./03-tasks.md#runs-over-ten-minutes-presented-separately).
- **2026-12-22, Codex sessions dropped by the Product Owner:** X1 to X3 are removed from this Story (no Codex limits). They block neither slice 4 nor the freeze and are not counted as passed; FR-031 is verified with Claude Code only, and Reconcile and the public Documentation must say that Superstories were not verified with Codex. Recorded in the [plan](./02-plan.md#63-side-cases) and the [Tasks](./03-tasks.md).
- **2026-12-22, Product Owner directions after the stop:** correct the stopped test to the documented order and rerun slice 2; fill the npm cache for `Q-079`; run slice 4; for this run only, a new test whose second failure is its own mistake may be corrected and run once more when the approved specification shows the product is right.
- **2026-12-23, AC-002 correction approved by the Product Owner:** one sentence in the rules and a step Continue in `/rdd-superstory`, existing wording shortened without changing a rule (growth 5,996 of 6,000); step 7 and the continue session rerun on a new build and passed; step 19 recorded as a fixture mistake covered by the real build, not as passed; `Q-080` stays `Open`, outside this Story; the general testing rules stay unchanged, the observation on small projects is recorded in this Story only. Detail: [the log, 4.6](./03-implementation-log.md#46-correction-of-ac-002-approved-by-the-product-owner-2026-12-23).
- **2026-12-23, slice 4 accepted by the Product Owner.**
- **2026-12-23, slice 5 cancelled by the Product Owner:** the private trial is removed from the Tasks, not marked as done. This Story changes only the methodology, and the trial made sense to the Product Owner only together with a visual part, which this Story does not contain. **This Story no longer stays open for a trial or for a Studio Story**: after the freeze (slice 6) come slice 7, Full Tests and Reconcile, all in full. Reconcile says that Superstories were verified with prepared sessions and one small real project, with Claude Code only, and were not tried by the Product Owner or on a large live project. Plan: [section 10](./02-plan.md#10-decisions-of-the-product-owner-2026-12-23).
- **2026-12-23, nesting (Product Owner):** this version allows one level of nesting only. Deeper nesting may become possible one day; this is a direction, not a commitment, and nothing is planned for it.
- **2026-12-23, freeze approved by the Product Owner:** methodology `3.1.0` with resource identity `9ad15ed5…1e2c7`, structural rule identity `9060e6ce…6eaf` and update location set `cb3ab98a…9350`; nothing from Story 001; the specification's line that no Toolkit release contains this Story without the Studio part stays. Frozen in slice 6. Then slice 7, Full Tests and Reconcile, each committed locally with its Commit Gate.
- **2026-12-23, reconciled:** Fundamental updated (13 files), the public pages re-verified (PM-1), no Issue status changed. Superstories were verified with prepared sessions and one small real project, with Claude Code only, and not by the Product Owner, with OpenAI Codex or on a large live project. See [04-reconcile.md](./04-reconcile.md).
