# 005-existing-project-adoption

- **Name:** Existing Project Adoption
- **Version:** v1
- **Status:** Reconciled / Closed

## Relevant tags

- `+product/cli.md`
- `+product/project-initialization.md`
- `+product/agent-integrations.md`
- `+technical/project-initialization.md`
- `+technical/workspace-architecture.md`
- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+testing/test-infrastructure.md`
- `+product/project-adoption.md`
- `+technical/build-and-tooling.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped | — (Product Owner decision, 2026-12-06) |
| 4. Tasks | Completed | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed | [03-implementation-log.md](./03-implementation-log.md); parent slices completed: 7 of 7; next: `/rdd-reconcile` |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-06: reconciled in default mode; Reconcile is `Completed` and the Story status is `Reconciled / Closed`.** All 20 FR, 18 AC and 5 SC audited as Implemented (AC-017 with its evidence kinds kept distinct, no runtime trace of network, other processes or environment reads claimed); the full gate re-verified on the final tree (1,258 of 1,258 passed). Fundamental updated (new `product/project-adoption.md`; `cli`, `project-initialization` (product and technical), `agent-integrations`, `workspace-architecture`, `test-infrastructure`, `distributed-methodology`, `installed-methodology` and the index; also `tests/README.md`). **Issue `Q-004` registered (Open, non-blocking):** the planned extension of `side-effects.test.ts` for `rdd adopt` was not made; equivalent evidence exists and the missing process-level `adopt --help` check is for the Product Owner to add or accept. `Q-003` unchanged; no Release Blocker; no Known Behavior. The unresolved earlier-methodology decision (OQ-3) stays in the roadmap. Closure is not release approval. Nothing is committed or pushed.
- **2026-12-06: implementation of all seven parent slices is complete; Implement is `Completed`.** Final gate: 1,258 of 1,258 tests passed in the full run (before this Story: 1,123), SC-001 to SC-005 passing, build, typecheck and lint clean. Slice 1 stayed behavior-neutral (every existing suite unchanged). Failed attempts: slice 2 once (two defects in new tests, fixed) and slice 4 once (an unrelated timing flake in `packages/agents/test/detection.test.ts`, classified flaky by an unchanged rerun and recorded in the new `tests/status/FLAKY.md`; fixing it is separate work and was not attempted). No Show-Runners apply and no Issue was registered. No real-agent or by-hand check was run. Details in `03-implementation-log.md`. Next stage: `/rdd-reconcile`, not started. Nothing is committed or pushed.
- **2026-12-06: the Product Owner approved `03-tasks.md` (seven parent slices), including their sequencing, dependencies, coverage and parent-level verification gates and the sequencing decision below. Tasks is `Completed`.** The Product Owner directed that Slice 1 stays behavior-neutral: pure moves, no change to any behavior, message or result of `rdd init`, and every existing test passing unchanged and without edited assertions. Next stage: `/rdd-implement`, not started. Nothing is committed or pushed; the Product Owner asked that nothing be committed or pushed.
- 2026-12-06: `03-tasks.md` drafted (seven parent slices); Tasks was `Awaiting Approval`. Next stage after approval: `/rdd-implement`, not started. Nothing is committed or pushed. Breakdown as drafted:
  1. Core sharing refactor, no behavior change (foundation; no scenario).
  2. Core adoption, read-only: inspection, classification, recognition, report and refusal (no scenario).
  3. Core adoption, confirmed: manifest and write, `adoptProject` exported (no scenario).
  4. Agents: the optional unmanaged-file note (no scenario).
  5. `rdd adopt`: report, refusal and confirmed adoption (unlocks SC-001, SC-002, SC-003, SC-005).
  6. Interruption, process-level evidence and installation (unlocks SC-004).
  7. Story-level verification (full gate and audit).
  - Every FR, AC, BR, NFR and SC is mapped (script-checked). No Show-Runners and no Product Methodology obligations apply. No Issue is registered; `Q-002` reused, `Q-003` context only.
  - **Decision for the Product Owner (sequencing, tasks "Conventions"):** plan §7.2 is split into slices 2 and 3 and §7.4 into slices 5 and 6, so the first Core increment has no write path and interruption evidence is its own gate. `adoptProject` is exported in slice 3 and `rdd adopt` registered in slice 5; before then the work is reachable only through `runAdoption` in tests, and the Story is not released between slices. Slice 4 follows plan §7 (depends only on 1) and is placed after the Core slices only because nothing earlier needs it.
- **2026-12-06: the Product Owner approved `02-plan.md` (architecture, PD-1 to PD-6, SC-001 to SC-005, delivery boundaries) and skipped Sandbox, subject to six corrections, all applied in `02-plan.md` revision 2. Plan is `Completed`; Sandbox is `Skipped`.** Next stage: `/rdd-tasks`, not started. Nothing is committed or pushed. Corrections: (1) blocking findings are determined before the manifest is constructed or serialized; (2) the fixed statement `Only verified and recorded resources are managed by the Toolkit. Adoption does not certify that the project is complete, consistent or ready for development.` replaces the "Adoption is partial" line; (3) every Parent Slice gate runs build, typecheck, lint and recorded tests of the affected and dependent workspaces; (4) PD-6 accepted for AC-017, with runtime trace, runtime behavior, static guard and environment-independence evidence kept distinct and no unprovided evidence claimed; (5) an unlisted resource is unmanaged, not necessarily absent, and future validation may inspect and classify its actual state; (6) recognition refusal is described only by the D-1 rule.
  - Approved specification clarifications from these corrections: `01-spec.md` revision 3, C-9 (FR-008), C-10 (FR-018, BR-9, AC-002, AC-003, AC-011), C-11 (FR-010, §11), C-12 (§5, §10, OQ-3), C-13 (AC-017). Requirement identifiers unchanged, none added or removed. The roadmap's OQ-3 record (`RDD-TOOLKIT-ROADMAP.md`, Story 005) was aligned with C-12.
  - Where the 2026-12-06 plan entry below says the plan is awaiting approval, this entry supersedes it.
- **2026-12-06: `02-plan.md` revision 1 written; Plan is `Awaiting Approval`.** Core gains `adoptProject` in `src/initialization/`, reusing init's manifest examination, verified read, source resolution, record builders, serializer and write path after a behavior-neutral refactor (`bundled.ts`, `apply.ts`, `entry-examination.ts`); the CLI adds `rdd adopt`; the port and the manifest format are unchanged. Classification: User-Facing Feature, 5 scenarios (SC-001 to SC-005), every FR, AC, BR and NFR traced (script-checked). Sandbox recommended: Skip. Decisions awaiting Product Owner approval with the plan: PD-1 an invalid existing manifest ends the run at once with `rdd init`'s message; PD-2 guard changes (CLI ships `adopt`; Core lists three entry points; two strengthening rules), no relaxation; PD-3 optional adapter member `unmanagedNote` for the FR-017 pointer statement; PD-4 the report wording (OQ-4); PD-5 refusals print the inspection on stdout, failures do not; PD-6 how AC-017 is verified (guards, fs-trace, tripwire, equality runs). No Issue registered. Nothing is committed or pushed.
- **2026-12-06: the Product Owner approved `01-spec.md` revision 2, including clarifications C-1 to C-8, BR-9 and the roadmap record of OQ-3. Specify is `Completed`.** Next stage: `/rdd-plan`, not started. Nothing is committed or pushed. Where an earlier note below says the specification is awaiting approval, this entry supersedes it.
- 2026-12-06: `01-spec.md` revision 2 written (Specify was `Awaiting Approval`). The Product Owner accepted the scope, D-1 to D-3 and the open questions with clarifications C-1 to C-8, all applied without changing requirement identifiers (new: BR-9). 20 FR, 18 AC, 9 BR, 8 NFR, every FR, NFR and BR traced to at least one AC (script-checked). No manifest format change, no scope expansion. Plan has not started. Nothing is committed or pushed.
  - C-1 report exit 0 is eligibility, not a write guarantee (FR-002); C-2 permitted structural examination and names-only listings versus prohibited Knowledge traversal (FR-005, FR-007, FR-014, AC-012); C-3 `methodologyVersion` names the bundled methodology the recorded resources were verified against, partial coverage must be respected by Stories 006 and 007 (FR-010, BR-1); C-4 a recorded integration satisfies only `rdd agent`'s registration prerequisite (FR-017); C-5 determinism excludes the `Project root:` header across directories (NFR-1); C-6 operations bounded, no listing time or memory claim (NFR-2); C-7 partial adoption never implies completeness or readiness (BR-9, FR-018); C-8 ACs and fixtures aligned.
- **Product Owner decisions applied (2026-12-06, given before drafting):**
  - **D-1 Recognition, partial and verified only:** adopt when at least one `governing` resource is byte-identical to the bundle. The manifest (format 1) records only the identical resources. Customized or different files are untouched, unmanaged and reported. A project in which no `governing` resource matches is refused.
  - **D-2 Confirmation:** `rdd adopt` reports and writes nothing; `rdd adopt --confirm` inspects again and writes the manifest only when nothing blocks. No prompt, no stdin, no digest.
  - **D-3 Writes:** `.rdd/manifest.json` (and `.rdd/` when absent) only. Missing files are reported, never created.
- **Open questions, approved 2026-12-06:** OQ-1 command name `adopt`; OQ-2 an explicitly selected integration with no identical file is recorded with empty `resources` (selection is independent of verified resources and does not establish readiness); OQ-3 earlier-methodology migration stays outside this Story, and the unresolved decision is recorded in the active roadmap (`RDD-TOOLKIT-ROADMAP.md`, Story 005) for consideration before real-world adoption; OQ-4 report wording finalized in Plan.
- **Fundamental statements that Reconcile will have to change (not changed now):** `product/cli.md` ("three product commands", "`rdd init` is the only command that writes", the shipped-command guard), `product/project-initialization.md` and `product/agent-integrations.md` limitations ("adoption ... not provided"), the Fundamental README "Not yet established" list, and `testing/test-infrastructure.md`.
- Product Methodology and Show-Runners: none apply. Issue pointers: none new; `Q-002` (Resolved) reused for the listing rule; `Q-003` (Open) cited in FR-017 as context only; `Q-001` unrelated; no Known Behavior applies.
- 2026-12-06: Story registered in `v1` by `/rdd-specify` (new Story mode); roadmap Story 005 ("Existing Project Adoption").
