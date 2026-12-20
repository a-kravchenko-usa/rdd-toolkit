# 007-agent-session-management

- **Name:** Agent Session Management
- **Version:** v2.1

## Relevant tags

- `+product/agent-integrations.md`
- `+product/studio.md`
- `+technical/studio.md`
- `+product/visual-world.md`
- `+technical/visual-world.md`
- `+technical/workspace-architecture.md`
- `+product/public-documentation.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (reduced scope approved by the Product Owner on 2026-12-18, G-1 to G-4 accepted with their limitations) | [01-spec.md](./01-spec.md), [01a-research.md](./01a-research.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-18, with the Sandbox required and RA-1 authorized; section 2 item 2 refined and approved on 2026-12-18) | [02-plan.md](./02-plan.md), [02a-feasibility-evidence.md](./02a-feasibility-evidence.md), [02b-revised-options.md](./02b-revised-options.md), [02c-first-plan-superseded.md](./02c-first-plan-superseded.md) (superseded) |
| 3. Sandbox | Completed (prototype approved by the Product Owner on 2026-12-18 as presented, cloud on the left; case `apps/sandbox/src/experiments/04-two-cities`, route `#/04-two-cities`) | [02d-sandbox-notes.md](./02d-sandbox-notes.md) |
| 4. Tasks | Completed (breakdown approved by the Product Owner on 2026-12-18: two parent slices, verification, the Sandbox as the visual reference, RA-1 authorization preserved) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (2 of 2 parent slices complete; Slice 1 accepted visually and Slice 2 accepted by the Product Owner on 2026-12-18; ready for `/rdd-reconcile`, which the Product Owner invokes) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (reconciled on 2026-12-18; Fundamental updated, PM-1 pages updated with digests left to `Q-036`, `Q-039` registered) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

### 2026-12-18: Reconciled and closed

- **Fundamental** updated (studio, visual-world, agent-integrations, the technical studio, visual-world and workspace pages, the test infrastructure) and **PM-1** completed as far as this Story can: the pages updated and the validator passing, the source digests left stale under `Q-036`. `Q-039` registers the deferred functions. The full gate and the distribution verification are **not** recorded as passing; the last recorded gate's only failures were the pre-existing `Q-037` and `Q-038`, and `rdd validate` is unavailable in this repository. Details in [04-reconcile.md](./04-reconcile.md). Nothing is committed, pushed or released.

### 2026-12-18: Implementation complete

- **Slice 1** (archive cloud and read-only window) and **Slice 2** (rename through the agent's own command, synchronization with the dispatch form, verification) are complete and accepted by the Product Owner. Gates recorded; no regression of this Story is open; RA-1 passed on a real disposable Claude Code session; the guard amendments, the additive BC-01 baselines, `InlineName` and the protocol names were approved by decision.
- **Next stage:** `/rdd-reconcile`, invoked by the Product Owner. Not started. Nothing is committed or pushed.

### 2026-12-18: Tasks approved

- **Approved as presented:** both parent slices, all parent-level verification, the approved Sandbox as the visual reference, and the existing authorization of RA-1 (one real rename check on one disposable Claude Code session, Slice 2 step 2.4). Scope and boundaries unchanged.
- **Next stage:** `/rdd-implement`, invoked by the Product Owner. Not started.

### 2026-12-18: Tasks awaiting approval (superseded by the approval above)

- **Two parent slices:** 1 the archive cloud and the read-only window (sub-slices 1.1 to 1.3); 2 rename, selector name and verification (2.1 to 2.4, the last with the authorized RA-1). Slice 2 depends on 1. Coverage of every FR, AC and SC checked; PM-1 assigned to both slices; no Show-Runner profile exists. Nothing implemented.

### 2026-12-18: Plan refined, Sandbox completed

- **Plan section 2, item 2** now places the archive cloud to the left of the terminal placeholder by default, with the right as the fallback; approved by the Product Owner. Nothing else in the plan changed.
- **Sandbox `Completed`:** the prototype was approved as presented, with no further iteration.
- **Next:** `/rdd-tasks`, invoked by the Product Owner. Not started.

### 2026-12-18: Sandbox prototype approved; plan refinement pending (done)

- **Approved by the Product Owner** exactly as presented, including the archive cloud on the **left** of the terminal cloud. Case: the existing `04-two-cities`.
- **Pending refinement:** plan section 2, item 2 says "to its right, to its left when the right does not fit"; the approved design is left by default, right as the fallback. Sandbox stays `In Progress` until the plan says so. Next step: the Product Owner invokes `/rdd-plan` for this one-line edit and its approval, then `/rdd-sandbox` records completion; `/rdd-tasks` follows. No FR, AC or SC changes.

### 2026-12-18: Sandbox prototype awaiting approval (superseded)

- **Case:** the existing composition case `04-two-cities` was updated (no new case): archive cloud, Session Management window, 36 sample sessions, inline rename with save and cancel, light and dark, no deferred controls ([notes](./02d-sandbox-notes.md)).
- **Pending plan refinement if approved:** the cloud's default side is left, not right, because the right side collides with the release satellite (one line in plan section 2.2). No FR, AC or SC impact.

### 2026-12-18: Plan approved

- **Approved:** the plan and its two slices ([02-plan.md](./02-plan.md)).
- **Sandbox required:** not skipped; the Product Owner will invoke `/rdd-sandbox` separately and approve the feature visually before `/rdd-tasks`. Required content: archive cloud and its placement, the window with names, agents and existing indicators, inline rename with save and cancel, a scrollable list of at least 30 sample sessions, light and dark themes, no archive, restore or delete controls.
- **RA-1 authorized:** one real rename check on one disposable Claude Code session during implementation.
- **Next:** `/rdd-sandbox`, invoked by the Product Owner. Not started.

### 2026-12-18: Plan awaiting approval (superseded by the approval above)

- **Two slices:** A, the archive cloud and a read-only window over the dispatch form's existing list; B, rename through the adapter's `/rename` declaration, a bounded one-shot runner, one new service method and message pair, the name shown in the window and the letter. No new service, store, dependency, discovery or timer; no constitutional exception, because the agent's own command writes the name.
- **Estimate reassessed from the code:** about 330 production and 500 test lines; about 3.5 days of human-equivalent work (3 to 4.5) and about 4 to 6 hours of agent execution, excluding gate runs and review turnarounds. Sandbox not recommended; the real-agent rename check needs authorization.

### 2026-12-18: Reduced specification approved

- Approved with G-1 to G-4 accepted; Codex discovery, archive, restore and deletion deferred. Plan to be two slices, no new service, store, dependency or discovery.

### 2026-12-18: Scope reduced by the Product Owner (specification now approved)

- **Decided:** archive, restore and permanent deletion are deferred and not researched further; no SDK, no new discovery, no placeholder controls. Scope: the archive cloud, a window over the dispatch form's existing discovery and indicators, and lightweight inline rename through the agent's own command, reflected in the dispatch selector.
- **Verified rename route:** Claude Code's `/rename` in print mode (title written, no model request, about 0.5 s). Codex has none without new discovery.
- **Limitations for approval (spec section 12):** G-1 Codex has no rows and no rename (existing discovery lists only Claude conversations; later increment about 1.5 to 2 days), G-2 renames made inside the agent are not read back, G-3 existing indicators are green, amber and grey, G-4 no rename while a session runs. No concrete blocker for the base scope.
- **Estimate:** about 4.25 working days (3.5 to 5.5).

### 2026-12-18: Plan not approved; lightweight options awaiting a decision (superseded by the reduction above)

- **Product Owner direction:** the SDK (about 390 MB) and about 9.5 days are disproportionate; the specification and the first plan are not approved. Reassess lightly, reduce scope if needed, no hidden aliases, recommend deferral if nothing proportionate exists.
- **Result ([02b](./02b-revised-options.md)):** Codex is fully manageable with no dependency through its own operations. For Claude: running state (`claude agents --json`) and rename (`/rename` in print mode, no model request) are official and light; list and delete have no official lightweight route, and any Claude support, SDK included, needs a narrow constitutional exception for reading and deleting in the agent's folder outside the project (E-1).
- **Options:** A lean full scope about 6 days, 0 MB; B official-only about 4.5 days (misses the objective); C Claude first; D defer. Recommendation: A if E-1 is granted, otherwise D.

### 2026-12-18: First plan (superseded)

- **Feasibility verified on disposable sessions, no blocker:** Claude list, rename, archive, restore and delete work through the Agent SDK; Codex through its App Server; Codex refuses archive and delete of a live session natively (busy and idle); Claude needs Studio's own in-use check from the agent's live-process files ([evidence](./02a-feasibility-evidence.md)).
- **Correction of the research:** the SDK has archive and unarchive, so D-2 (decided A on a wrong premise) is put back to the Product Owner.
- **New decision D-6:** the SDK is proprietary-licensed and installs about 390 MB (a 321 MB platform binary and peers); not approved for production; Slice 4 waits for the decision.
- **Estimate:** about 9.75 working days (range 8 to 12) including verification.
- **No Codex continuation, worktrees, custom storage or persistent services.** Story `v3/006` untouched.

### 2026-12-18: Specification approved

- Approved by the Product Owner with D-1 to D-5 decided as A.

### 2026-12-18: Specification awaiting approval (superseded)

- **Premise corrected by research:** Studio has no discovery of agent-native sessions, only the in-memory conversation book, and Codex cannot be continued from Studio ([research §1](./01a-research.md)).
- **Verified:** Codex 0.178.0 supports list (by project), rename, archive, restore and delete natively, without model requests. Claude Code has no native archive; its rename, list and delete route is the Agent SDK, a new dependency. Active-session protection is not established for Codex and only observed (undocumented) for Claude.
- **Product Owner decisions needed:** D-1 selector scope, D-2 Claude archive and restore, D-3 Agent SDK dependency, D-4 running-state detection, D-5 worktrees ([01-spec.md §12](./01-spec.md)).
- **Product obligation:** PM-1 applies; the impact check is for Plan.
- **Isolation:** Story `v3/006` untouched and suspended.
