# 004-linux-studio-support

- **Name:** Linux Studio Support
- **Version:** v2.2

## Relevant tags

- `+product/studio.md`
- `+technical/studio.md`
- `+technical/project-observation.md`
- `+product/distribution.md`
- `+technical/distribution.md`
- `+product/agent-integrations.md`
- `+testing/test-infrastructure.md`
- `+product/public-documentation.md`
- `+technical/project-initialization.md`
- `+technical/methodology-updates.md`
- `+product/cli.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-20) | [01-spec.md](./01-spec.md), [01a-research.md](./01a-research.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-20) | [02-plan.md](./02-plan.md), [02a-planning-evidence.md](./02a-planning-evidence.md) |
| 3. Sandbox | Skipped (explicitly, by the Product Owner on 2026-12-20) | |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-20) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (8 of 8 parent slices complete; the Product Owner accepted SC-002 on 2026-12-20 with one documented exception, Q-052) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-20) | [04-reconcile.md](./04-reconcile.md), [04a-documentation-check.md](./04a-documentation-check.md) |

## Key Decisions / Open Questions

- **Specified and approved 2026-12-20:** 20 functional requirements (`FR-001` to `FR-020`), 21 acceptance criteria. Scope is Linux compatibility only: Debian and Ubuntu, x64 and arm64, glibc; no Windows (not even preparation), no new features, no abstraction layer.
- **Findings that shaped the scope** ([01a-research.md](./01a-research.md)): the macOS-only open flags have no Linux equivalent in Node and the link-refusing one lets a link through on Linux; Linux filesystems reuse inode numbers after delete and recreate, which two existing Core tests already show failing outside any platform gate; Git is always reported absent on Linux; node-pty 1.1.0 has no Linux build.
- **Decisions approved by the Product Owner on 2026-12-20** (section 12 and 13 of the specification; clarifications recorded in section 13): **D-1** support matrix (recommended Debian 12 and Ubuntu 24.04 LTS); **D-2** source of the Linux terminal binary (recommended node-pty 1.2.0-beta.19 with its package exception, macOS terminal regression rerun); **D-3** native x64 CI by manual dispatch (recommended); **D-4** a by-hand Linux desktop check as the condition of any desktop or browser claim (recommended); **D-5** ownership of the agent report channel's Linux behavior while Story 003 is unfinished (recommended: this Story).
- **Product Methodology:** PM-1 applies (platform facts, user-visible statements); impact pages named in the specification, section 11. PM-2 does not apply.
- **Issue pointers:** none registered; `Q-007` and the deferred Linux matrix (D-11 of Story v2/012) are related.
- **Planned and approved 2026-12-20** ([02-plan.md](./02-plan.md)): no own native code; `flock` on a held descriptor for exclusivity and ownership; component-by-component opens through `/proc/self/fd`; one watch per observed folder; held descriptors against inode reuse; node-pty `1.2.0-beta.19` (no stable successor exists). Six scenarios (`SC-001` to `SC-006`).
- **Found at Plan:** Linux reuses a finished terminal's name at once, so ending processes by name alone could reach another terminal (plan §3); coarse change times on the target kernels could hide an external edit from a save (plan §2.4).
- **Decided by the Product Owner on 2026-12-20** (plan §11): residuals `L-1`, `L-2`, `L-3`, `L-5`, `L-6` accepted; outdated test expectations may be updated (plan §7); macOS implementation preserved wherever possible; the approved verification matrix only; Sandbox skipped.
- **`L-4` resolved:** on Linux an automatically opened launch address is accepted only over a connection owned by the user running Studio (plan §3). No new authentication design; `--no-open` is the fallback where the check cannot be made.

- **Tasks approved by the Product Owner on 2026-12-20:** all eight parent slices; AC-013 is verified by running the report suite on Ubuntu 24.04 without repeating the full Debian suites (slice 6); the V3 native CI and V4 desktop checkpoints are confirmed. Execution constraints: slices 1 to 6 run autonomously with verification at parent-slice boundaries only; no repository edits during recorded test runs; stop at the slice 7 checkpoint with push-and-dispatch instructions; no commit, push or publish without explicit authorization; no claim of a tier that was not run.

- **V3 skipped by the Product Owner on 2026-12-20:** the native GitHub Actions verification (decision D-3) was not performed, by decision; native x64 and native arm64 are claimed nowhere. The `initialization-faults` failures on Linux, the Linux-specific test adaptations and the Linux `LC_CTYPE` value were accepted the same day.
- **SC-002 desktop acceptance, 2026-12-20:** accepted by the Product Owner on an Ubuntu 24.04.5 arm64 VM (Firefox 155.0.1 Snap) with one documented exception: dragging an image onto the agent's terminal failed, root cause unknown. Registered as Issue `Q-052` (non-blocking, not investigated in this Story); image drag and drop is not claimed verified on Linux, and the failure is not generalized to other environments. Implement is `Completed`; Reconcile is not started.

- **Reconciled 2026-12-20** ([04-reconcile.md](./04-reconcile.md)): the Product Owner declared **Linux support Beta**, documented with its verified environments and limitations in Fundamental ([product/studio.md](../../../../fundamental/product/studio.md#linux-beta-story-v22004)) and on the public Platforms page; evidence kept apart by tier (V1 containers, V2 emulated x64, V4 one Firefox desktop VM); native x64 (V3) not performed; the workflow file unchanged. Outcomes: AC-001, AC-007, AC-009, AC-015 and scenario SC-001 **Changed** (approved) by the V3 decision, SC-002 **Partial** with `Q-052` (kept Open, non-blocking); the rest Implemented. New Issues `Q-053` (the package statement lags) and `Q-054` (page digests not refreshed, no commit authorized). Release Blockers of v2.2 still open: `RB-003`, `RB-004`, `RB-005`, none of this Story.

- **Post-Reconcile factual correction (Product Owner, 2026-12-20; the Story stays closed, no stage reopened):** the drop of step 4b was made on a regular shell terminal in which the Product Owner had started Claude Code by hand, not on a terminal that a Studio command started. Under Story `v2.1/011`'s eligibility rule only a terminal that a Studio command started with an agent that declares an image mechanism takes a dropped image, so nothing was expected to attach there: the observation is not a defect. The Product Owner reproduced the same behavior on macOS and confirmed that a drop works on a terminal that a Studio command started (on macOS, in Safari; versions not stated). Step 4b is therefore **Not verified**: no image was dropped on an eligible terminal on Linux, and image drag and drop on Linux is claimed neither as working nor as failing. SC-002 stays **Partial** (approved); `Q-052` is closed as an invalid defect report (`Resolved`). Records corrected: the by-hand record, [03-implementation-log.md](./03-implementation-log.md#post-reconcile-correction-of-sc-002-step-4b-2026-12-20), [04-reconcile.md](./04-reconcile.md#7-post-reconcile-correction-2026-12-20), Fundamental and the public Documentation.
