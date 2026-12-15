# 011-version-release-and-archive

- **Name:** Version Release & Archive
- **Version:** v2

## Relevant tags

- `+product/visual-world.md` (the Ongoing city, version and Story objects, the redrawn objects, the way back, the command actions, navigation, motion, accessibility)
- `+technical/visual-world.md` (the shared foundation, `ongoing.ts` recognition, the Sandbox bridge and guards)
- `+product/studio.md` (records, commands and dispatch, documents and their read-only reasons, disclosures)
- `+technical/studio.md` (the records message, the command and document protocols, Core's contained `readExact` reused for the discard's content identity)
- `+technical/project-observation.md` (the observed names beneath `knowledge/`, which Knowledge Search reads)
- `+methodology/installed-methodology.md` (`/rdd-release-version`, the record contracts)
- `+methodology/distributed-methodology.md` (the unfrozen `2.2.0` contract set)
- `+product/distribution.md` (disclosures that describe the changed behavior)
- `+product/cli.md` (the help of `rdd studio`, process and write boundaries; added at Reconcile)
- `+technical/workspace-architecture.md` (the new Studio modules; added at Reconcile)
- `+technical/distribution.md` (the required-disclosure contract `studio-records` and `studio-documents` change under; added by Plan)
- `+testing/test-infrastructure.md` (synthetic projects, fixture agents, guards)

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (revision 6, approved by the Product Owner on 2026-12-14) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (revision 6, approved by the Product Owner on 2026-12-14) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (iteration 2 accepted by the Product Owner on 2026-12-14 and covered by plan revision 6; iteration 1 approved 2026-12-13) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (revision 3, approved by the Product Owner on 2026-12-14: slices 10 to 14, checkpoints 5 to 7) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (14 of 14 parent slices complete) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (closed 2026-12-14) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-13: registered by `/rdd-specify`** (v2 is the only version `In Development`). This is roadmap Story 018 (roadmap numbers are not Story identities).
- **2026-12-13: Product Owner scope direction:** the roadmap Story is deliberately expanded to explore Studio's visual language (version navigation, Working Tree Review, Knowledge Search, a consolidated Sandbox scene). Working Tree Review and Knowledge Search are mock-data exploration; production integration needs a later explicit Product Owner decision.
- **2026-12-13: revision 1 written; Specify `Awaiting Approval`** ([01-spec.md](./01-spec.md)). Open for the Product Owner: OQ-1 release control and unclosed Stories; OQ-2 read-only archive; OQ-3 one sky satellite and no separate list window; OQ-4 record contracts `2.2.0` before a real-project experiment.
- **2026-12-13: Product Owner approved the specification with clarifications; revision 2 applied; Specify `Completed`.**
  - OQ-1 to OQ-4 approved. No open question remains.
  - Working Tree Review stays mock-only; `AGENTS.md` unchanged; no Git access.
  - Production Working Tree Review or Knowledge Search may be authorized within this Story after Sandbox evaluation, only by explicit amendment (BR-7).
  - The consolidated Sandbox scene is a central requirement (FR-021).
  - For Plan: unsaved text when an open document becomes read-only (FR-019, EC-6).
  - Prerequisite for the future real-project experiment, outside this Story: Story v2/006 and the `2.2.0` freeze.
  - Plan is `Not Started`.
- **2026-12-13: Plan revision 1 written; Plan `Awaiting Approval`** ([02-plan.md](./02-plan.md)).
  - Classification: User-Facing Feature; 6 by-hand scenarios (SC-001 to SC-006) and 17 automated contracts (VC-01 to VC-17).
  - Sandbox is required (FR-021); it decides Part A's appearance and every Part B concept before `/rdd-tasks`.
  - Open for the Product Owner: PD-1 to PD-8 (plan section 10). The most consequential:
    - PD-4: the release sequence plays in the sky and ends as the satellite shortcut;
    - PD-5: a shortcut arrives at Ongoing's root with the version folder selected;
    - PD-6: the server refuses saves beneath a `Released` version, reading the status at each save, and unknown stays editable;
    - PD-7: text held at the release is never saved afterwards.
- **2026-12-13: Product Owner review of plan revision 1: approach approved with amendments; plan revision 2 and spec revision 3 written; Plan `Awaiting Approval`** (final approval pending; plan section 0).
  - PD-1, PD-2, PD-3, PD-6 and PD-8 approved. PD-7 approved with a clarification. PD-4 approved in principle. PD-5 amended.
  - PD-4: the sequence is visible from any city or level. The active-version rocket's placement is not final before the Sandbox. The Product Owner's concept: rocket on the planet's surface, satellite in the sky or orbit, fruit tree on the surface, kite in the sky. All four are evaluated together in the Sandbox. A new rule governs how the sequence ends: its satellite joins the persistent satellite only when that satellite then leads to a version of the batch, so it never misrepresents the latest release.
  - PD-5 amended: both shortcuts arrive **inside** the version folder and open no document. Ongoing's root stays the fallback. Spec revision 3 amends FR-014, AC-013 and EC-7 accordingly ([01-spec.md](./01-spec.md) section 13).
  - PD-6: the existing reader is measured before any Core optimization. The residual race is disclosed without a bound; the earlier 0.4 ms rename measurement does not bound it.
  - PD-7: held text tells saved, unsaved, partly unsaved and unknown outcomes apart. SC-004 made deterministic (a locked Story folder keeps the text unsaved); in-flight cases verified at two new test hold points.
  - Section 2.9 corrected: the Sandbox uses the final Porthole cloud and today's production look as its baseline.
  - Part A and Part B, the seven parent slices, the methodology, the constitution and the Git restriction are unchanged. Sandbox, Tasks and Implement are not started.
- **2026-12-13: Product Owner approved spec revision 3 and plan revision 2; Plan `Completed`.**
  - PD-1 to PD-8 stand as recorded in plan section 10.
  - Next: `/rdd-sandbox` (required, FR-021). It decides Part A's appearance and evaluates Part B, all mock-only. Then the plan is refined in place if the Sandbox requires it, before `/rdd-tasks`.
  - Sandbox is `Not Started`; nothing is committed.
- **2026-12-13: Sandbox iteration 1 built; Sandbox `Awaiting Approval`** ([02b-sandbox-notes.md](./02b-sandbox-notes.md)).
  - Case: `apps/sandbox/src/experiments/v2/011-version-release-and-archive/`, route `#/v2/011-version-release-and-archive`. Mock only.
  - Waiting for the Product Owner: the variant choices and a decision per concept (FR-026).
  - Product Owner feedback the same day: the search window grows out of the search kite (as the v2/010 Kite composer). Applied; waiting for review.
  - Product Owner feedback the same day: kite at the left edge, satellite higher, tree and rocket upright and **only on the root level of either city**, flipping with the planet. Applied; waiting for review.
  - Product Owner feedback the same day: the overall visual language comes before individual symbolism. The case stays as it is while objects are redrawn one at a time in the Architecture Gallery (construction board leftovers removed; version headquarters decided: the AT&T Building, drawn in the Sandbox only; how it reaches Studio is not decided, and this Story's specification does not cover it). Direction: folders are buildings, files are billboards; version hub decided: the stamped permit; Story hub decided: the inspection card; plan file decided: the blueprint drawing sheet; sandbox notes decided: the sketch easel; tasks file decided: the flat checklist station; implementation log decided: the flat open book; reconcile document decided: the large seal; Issues registry decided: the flat notice board; Release Blockers decided: the flat beacon with the open count (new information for Studio's drawing); `fixes` folder decided: the repair shop with an awning; `show-runners` decided: the lookout deck; all twelve applied in the Sandbox to this case and to Two cities, not to Studio. Version folders are the headquarters in this case (decided; bureau and museum removed) and the Release action is a "release" button on the right edge of the version hub (FR-003 needs a correction through `/rdd-plan`). See the Sandbox notes.
  - **Pending refinement:** the root-only rocket changes FR-012, FR-014, AC-011, AC-013, AC-016, EC-10 and plan 2.5, 2.6, SC-001, SC-006. Since the Product Owner kept the gallery's headquarters for version folders and asked for a "release" button on the hub (2026-12-13), also FR-001, FR-002, FR-010, FR-018, FR-021, AC-001, AC-002, AC-008, AC-009, AC-030, EC-1 to EC-5, OQ-3 and plan 2.3, 2.4, 2.6, VC-05, VC-07 (bureaus, museums and the release control are not built), and plan 2.6 and VC-09 (arrival is one direct flip, not a route). `/rdd-plan` is needed after Sandbox approval; neither document is edited yet.
- No Product Methodology obligation applies (it holds only its heading); no Show-Runner profile is configured; no `Known Behavior` decision applies; no Issue or Release Blocker is registered or changed (`RB-001` and `RB-002` stay open).
- **2026-12-13: the Product Owner approved the prototype** ("I like everything in the sandbox case 011-version-release-and-archive") and had it moved into Two cities. Sandbox stays short of `Completed` until `/rdd-plan` has taken in the pending refinement above and in the notes; Tasks are not started.
- **2026-12-13: one fix workspace folder decided: the patched house** (a plaster over a crack carries the problem's number), applied in the Sandbox to the gallery and Two cities, not to Studio. It is outside this Story's specification, like the other redrawn objects.
- **2026-12-13: `/rdd-plan` refinement after the Sandbox; plan revision 3 written; Plan `Awaiting Approval`** ([02-plan.md](./02-plan.md) section 0). The Product Owner named the Architecture gallery and Two cities as the reference for what is left to bring to Studio.
  - Taken in: no bureau or museum (every version folder is the AT&T-like headquarters); the version's status on its hub, the stamped permit; the eleven other redrawn objects; the "release" pill on the permit's right edge; the rocket on its pad on Ongoing's root ground (alive), the satellite under the top edge; one flip for every quick transition (`routeTo` and `arrive` dropped: the existing `go` already turns to any level at once); the launch in three stages with the previous satellite kept until the new one arrives; the way back hung from the screen's left edge.
  - **Specification revision 4 is proposed, not applied** (plan section 0.2): FR-001 to FR-004, FR-009, FR-010, FR-012 to FR-014, FR-018, FR-021, their ACs and ECs, OQ-3, and two new requirements, FR-027 (the redrawn objects) and FR-028 (the way back on the edge), with AC-031 and AC-032. `01-spec.md` stays at revision 3 until the Product Owner approves.
  - Open for the Product Owner: the spec correction; PD-9 (no Part B in production), PD-10 (object kind identifiers kept), PD-11 (an unreadable hub draws the permit "not recorded"), PD-12 (the blockers' number only when exact), PD-13 (the living pad as an ambient animation); and the per-concept decisions still marked pending in the Sandbox notes (FR-026).
  - The seven parent slices are kept; slice 2 becomes "The world's redrawn objects". VC-18 added (the way back); SC-001, SC-002, SC-003, SC-005 and SC-006 updated; SC-004 unchanged.
  - Sandbox stays `Awaiting Approval` until the per-concept decisions are confirmed; no Tasks, Implement or Fundamental change; nothing committed.
- **2026-12-13: Product Owner decisions on plan revision 3; spec revision 4 and plan revision 4 written; Sandbox `Completed`; Plan `Awaiting Approval`** ([02-plan.md](./02-plan.md) section 0).
  - Every visual concept of the Architecture gallery and Two cities approved (Two cities authoritative where it differs from the Story case; the planet texture, navigation, placement, animations and composition preserved). PD-10 to PD-13 approved. R-11 and R-12 accepted for targeted verification in production Studio during Implement.
  - **Working Tree Review and Knowledge Search authorized for production within this Story** (BR-7); PD-9 replaced. Working Tree Review needs an amendment of `AGENTS.md` §6, **proposed in plan section 0.4, not applied**; slice 8 does not start without its approval.
  - Shortcut consistency directed: a shortcut's drawn version, accessible name and destination never differ, including during the release animation, which is preserved (PD-17).
  - [01-spec.md](./01-spec.md) revision 4 applied: the visual amendments (approved) and, written at the Product Owner's direction and awaiting approval, the Part B production requirements (FR-022 to FR-025, new FR-029, AC-033, EC-14 to EC-17) and the shortcut consistency wording (FR-014, FR-015, AC-014).
  - Plan revision 4: new 2.12 (Working Tree Review) and 2.13 (Knowledge Search), the planet's texture, the consistency rule; new messages `tree-*` and `search`; new disclosures `studio-working-tree` and `studio-search`; VC-19 to VC-24; SC-007 and SC-008 (eight scenarios, PD-19); slices 8 and 9 added, slices 1 to 7 kept; PD-14 to PD-19 open.
  - Each Sandbox concept's decision recorded individually in [02b-sandbox-notes.md](./02b-sandbox-notes.md); Sandbox `Completed`.
  - Tasks and Implement not started; nothing committed, pushed or published.
- **2026-12-14: Product Owner decisions on revision 4; `AGENTS.md` §6 amended; spec revision 5 and plan revision 5 written; Plan stays `Awaiting Approval` for PD-16** ([02-plan.md](./02-plan.md) section 0).
  - **The `AGENTS.md` §6 amendment approved and applied**, with the Product Owner's added requirement as its last sentence: Git's absence, a project outside any repository, or a failing Git operation never impairs any other Studio function (plan 0.7). No other constitutional rule changed. Disclosures change in slice 8; Fundamental at Reconcile.
  - The overall direction of spec revision 4 and plan revision 4 approved. PD-14, PD-15, PD-17, PD-18 and PD-19 approved. The nine parent slices, VC-19 to VC-24 and the eight by-hand scenarios approved.
  - **Discard Changes safeguards directed and applied** (spec revision 5, approved):
    - the confirmation names every file it restores, deletes and keeps;
    - never a staged change, an undisplayed or protected file, a link or an unsafe path;
    - refused if anything named changed since, by content;
    - FR-023, FR-029, BR-4, NFR-5, AC-022, AC-034, AC-035, EC-15, EC-18, EC-19.
  - **PD-16 investigated with real Git 2.54.0** in throwaway repositories (plan 0.2):
    - revision 4's hardening still let content filters run (`status`, `diff`, `restore`), and configuration-defined hooks run despite the hook-folder override;
    - switching each configured filter and hook off by name stopped all of them.
  - **Proposed: option A, which needs the Product Owner's decision.** Studio switches off every configured program for its Git runs and refuses what it cannot switch off exactly. Filtered files (for example Git LFS) are listed without a difference and never discarded. Option B: refuse any repository with such configuration.
  - **R-19 settled without a Core change:** Core's `readExact` already gives the SHA-256 content identity under `O_NOFOLLOW_ANY` (plan 0.3).
  - Tasks and Implement not started; nothing committed, pushed or published.
- **2026-12-14: Product Owner final approval; Plan `Completed`.**
  - PD-16 option A approved: configured programs neutralized for Studio's Git runs without modifying the user's Git configuration; fail closed; filtered files listed with their explanation, never diffed or discarded; every discard safeguard, containment and failure isolation preserved; verified against the installed Git by VC-19, VC-20 and VC-24.
  - Accepted residual limits, stated in the UI and the `studio-working-tree` disclosure: the instant between the discard's last check and Git's write, and partial completion of a failed multi-file discard (plan R-16, E-6).
  - R-19 settled without a Core change. Spec revision 5 and plan revision 5 approved, with the nine parent slices, the Sandbox outcome (`Completed`) and the verification contracts.
  - Ready for `/rdd-tasks`; not started. Nothing committed, pushed or published.
- **2026-12-14: `/rdd-tasks` wrote revision 1; Tasks `Awaiting Approval`** ([03-tasks.md](./03-tasks.md)).
  - Nine parent slices with plan §8's numbers, executed 1 to 6, 8, 9, then 7, which closes.
  - Every FR, AC, VC and SC is mapped. Two sequencing adjustments to plan §8: SC-005 step 1 (no slice named) runs at slice 4; the parts of SC-001 step 1 (tree, kite) and SC-007 step 7 (search) that need later features are run at slice 7. VC-17 is assigned to slice 7.
  - No Issue or Release Blocker registered or changed; no product obligation; no Show-Runner profile. Implement is `Not Started`.
- **2026-12-14: Product Owner approved the task breakdown; revision 2 applied; Tasks `Completed`** ([03-tasks.md](./03-tasks.md)).
  - The nine parent slices, execution order, dependencies and verification coverage approved.
  - Four manual verification checkpoints: after slice 2 (visual world), slice 5 (release, shortcuts, animation), slice 8 (read-only archive, Working Tree Review and Discard Changes) and at closing (Knowledge Search, integration). All eight scenarios and every acceptance criterion are kept.
  - Implementation progress is tracked apart from manual acceptance; a slice is checked only when fully verified. Between checkpoints a later slice may start on prerequisites that are implemented and pass their automated verification.
  - Kept: automated verification after every slice, the security stop conditions, the circuit breaker, and explicit authorization for the full test suite.
  - Implement is `Not Started` and does not start automatically; nothing is committed, pushed or published.
- **2026-12-14: `/rdd-implement` built slices 1 and 2 and stopped at Checkpoint 1** ([03-implementation-log.md](./03-implementation-log.md)).
  - Slice 1 complete; slice 2's automated verification passed, its manual acceptance pending.
  - Lettering colours adjusted to meet the 4.5:1 rule of VC-07; `Q-020` registered (the way back's unchanged lettering contrast); one flaky test registered.
  - Nothing committed, pushed or published.
- **2026-12-14: Checkpoint 1 passed** (the Product Owner). Slice 2 complete; implementation continued with slice 3.
- **2026-12-14: slices 3, 4 and 5 built; implementation stopped at Checkpoint 2.** Automated verification passed (2229 of 2229 in the last run); four flaky results registered in `FLAKY.md` along the way; nothing committed.
- **2026-12-14: Checkpoint 2 reported passed.** Slice 4 complete. The release-recording steps show no change on disk, so slices 3 and 5 stay unchecked until they are performed or the Product Owner decides otherwise. Implementation is stopped before slice 6.
- **2026-12-14: Product Owner: start slice 6**; the unperformed Checkpoint 2 steps run at Checkpoint 3. The release animation was accepted.
- **2026-12-14: slice 8 built; implementation stopped at Checkpoint 3.** Automated verification passed (Studio 1515, CLI 719, distribution 588); nothing committed.
- **2026-12-14: Checkpoint 3 accepted on the Product Owner's statement.** The files of the checkpoint's projects showed none of its changing steps; the Product Owner reaffirmed. Slices 3, 5, 6 and 8 complete; slice 9 started.
- **2026-12-14: slices 9 and 7 built; implementation stopped at Checkpoint 4.** Automated verification of the four changed workspaces passed; nothing committed.
- **2026-12-14: search accepted** (SC-008, the Product Owner). Slice 9 complete.
- **2026-12-14: Checkpoint 4 accepted** (the Product Owner). All eight by-hand scenarios are recorded; slice 7 stays open for the full test suite.
- **2026-12-14: Implement completed.** Full `npm test` 4646 of 4646 on the second run (the first found one guard-breaking comment); all eight by-hand scenarios recorded as accepted; nothing committed. Reconcile is not started.
- **2026-12-14: polish after Implement** (Product Owner): a puff on closing a terminal, the letter's cursor after its prefilled text (not reproduced here), the search sail opening at the kite. All three accepted by the Product Owner. Reconcile is held back for more polish.
- **2026-12-14: Sandbox iteration 2** ([notes](./02b-sandbox-notes.md)): three changes built in Two cities, awaiting the Product Owner. If approved, the Story actions button and the stapled document windows need a plan revision; production is unchanged.
- **2026-12-14: Sandbox iteration 2 accepted** (Product Owner). It changes approved behavior, so the plan is revised (`/rdd-plan`) before Tasks. The Product Owner asked for `/rdd-tasks`; it did not run.
- **2026-12-14: plan revision 6 written** (`/rdd-plan`, Product Owner: "Yes, run /rdd-plan"): the four accepted changes, a proposed specification revision 6 (FR-030 to FR-033) not yet written into `01-spec.md`, slices 10 to 14. Awaiting approval.
- **2026-12-14: plan revision 6 and specification revision 6 approved** (Product Owner: "Approve both"). Sandbox iteration 2 completed; Tasks revision 3 started.
- **2026-12-14: Tasks revision 3 written** (slices 10 to 14); awaiting approval.
- **2026-12-14: Tasks revision 3 approved** (Product Owner: "Approve slices"). Implementation of slices 10 to 14 is not started.
- **2026-12-14: slice 10 built; implementation stopped at Checkpoint 5.** The gate passed in all five workspaces; nothing committed.
- **2026-12-14: Checkpoint 5 passed** (the Product Owner). Slice 10 complete; slice 11 started.
- **2026-12-14: slice 11 built; implementation stopped at Checkpoint 6.** Nothing committed.
- **2026-12-14: Checkpoint 6 passed** (the Product Owner). Slice 11 complete; slice 12 started.
- **2026-12-14: slices 12 and 13 built; implementation stopped at Checkpoint 7.** Nothing committed.
- **2026-12-14: Checkpoint 7 accepted on the Product Owner's statement.** Slice 13 complete; slice 14 started.
- **2026-12-14: Implement completed again** (slices 10 to 14). Full `npm test` 4670 of 4670; nothing committed. Reconcile is not started.
- **2026-12-14: Reconciled and closed.** The Product Owner decided two audit findings: a running Git is now ended at shutdown ("Fix before closing"), and EC-23 was corrected to the behavior ("Keep it, fix spec"). Registered: `Q-021`, `Q-022`. `RB-001` and `RB-002` stay open. Nothing committed.
