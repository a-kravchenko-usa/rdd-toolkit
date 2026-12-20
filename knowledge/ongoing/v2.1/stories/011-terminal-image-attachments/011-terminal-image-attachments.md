# 011-terminal-image-attachments

- **Name:** Terminal Image Attachments
- **Version:** v2.1

## Relevant tags

- `+product/studio.md`
- `+technical/studio.md`
- `+product/agent-integrations.md`
- `+technical/workspace-architecture.md`
- `+product/visual-world.md`
- `+technical/visual-world.md`
- `+product/public-documentation.md`
- `+testing/test-infrastructure.md`
- `+product/distribution.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-19; Option B, decisions D-1 to D-8, drop scenarios verified by hand) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-19: P-1 to P-5 and the exact constitutional wording, with clarifications C-1 to C-3) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (approved by the Product Owner on 2026-12-19: ring cue, top-bar notice, wording; real-agent receipt verified with the accepted ordering limitation D-9) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-19: all six parent slices, to be implemented sequentially, slices 1 to 5 without pauses, slice 6 by hand) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (6 of 6 parent slices complete; accepted by the Product Owner on 2026-12-20 on the real Studio test, two images delivered to Claude Code and described correctly by the model; one accepted verification exception, Q-049; next action: the Product Owner invokes /rdd-reconcile) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (reconciled on 2026-12-20: audit, Fundamental, registries and all 24 affected Documentation pages verified and refreshed; Q-051 resolved; Q-049 and Q-050 remain accepted and non-blocking) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **Decided by the Product Owner on 2026-12-19** ([01-spec.md](./01-spec.md) section 12): D-1 Option B, the image's path is pasted into the agent's session at the drop and the agent's own placeholder does the rest (no footer, thumbnails, removal controls, pending state or Enter handling; Studio never submits); D-2 Claude Code and Codex terminals started through Studio; D-3 the limits of FR-005 (10 MiB per image, 20 images and 100 MiB per terminal, 200 MiB per instance); D-4 a narrowly scoped constitutional exception for Studio-owned private temporary resources, covering Stories 006 and 011 (wording at the Plan, applied only with the Product Owner's approval); D-5 the screenshot-thumbnail drop stays required; D-6 real-agent receipt is verified in the Sandbox; D-7 cleanup at confirmed process end; D-8 the paste is made only when the program has asked for bracketed paste (confirmed with the limits on 2026-12-19).
- **Research.** [01a-research.md](./01a-research.md): both agents were probed on a real pseudo-terminal (Claude Code 2.1.353, Codex 0.178.0). A path alone in a bracketed paste becomes the agent's placeholder in both; Claude Code also takes several paths in one paste, Codex needs one paste per path; common formats PNG, JPEG, GIF, WebP.
- **Verified by the Product Owner, by hand (OQ-5, resolved):** all four drop scenarios passed on 2026-12-19: the floating screenshot thumbnail and an existing Finder file, each in Safari and in Chrome. The result is the Product Owner's report, corroborated in part by the probe log; browser versions were not recorded ([01a-research.md](./01a-research.md) B-3).
- **Open, for the Sandbox:** OQ-6, real-agent receipt of the image (AC-025).
- **Documented limitation:** a drop while the agent shows a dialog or another non-composer screen may not create an attachment; Studio does not detect it (FR-014).
- **Sandbox is required** for the drag cue and the failure feedback before any production code (AC-025).
- **Public Documentation (PM-1):** impact check run, no drift now; `studio/terminals`, `studio`, `reference/troubleshooting`, `guides/ai-agents` expected to change, the other declaring pages to be re-verified at Reconcile ([01-spec.md](./01-spec.md) section 11).
- **Related:** Story [006](../006-agent-context-usage-indicator/006-agent-context-usage-indicator.md) holds the precedent temporary folder, now covered by D-4 (not yet reconciled).
- **Plan (approved by the Product Owner on 2026-12-19):** [02-plan.md](./02-plan.md). Surface: a user-facing feature with a new storage lifecycle; six scenarios SC-001 to SC-006 (SC-006 by hand with the real agents). Eligibility is declared by the adapter (`imageAttachment`), copied onto the session by `commands.ts` and listed to the page as `images`; storage and recovery in `attachments/tree.ts`, with the macOS kernel lock isolated in `attachments/ownership.ts` (verified on this machine to survive SIGKILL); transfer by one new binary frame kind and four text messages on the authenticated channel, no route, no policy change, no timer; the cue and notice overlay the window and never resize it; the Sandbox has two parts (a mock interaction case and a throwaway real-agent receipt probe).
- **Approved at the Plan gate:** P-1 the exact wording of the constitutional exception (applied to `AGENTS.md` as the first act of Implement, not before); P-2 the macOS-only lock; P-3 correcting the stale "types nothing into a running terminal" disclosure sentence in the same edit; P-4 no timer for a stalled transfer; P-5 the throwaway real-agent probe.
- **Clarifications recorded with the approval:** C-1 the lock lives only in `ownership.ts`, no Linux support and no platform abstraction here, so the Linux Studio Support Story can replace that one file; C-2 images are never removed while their agent process may still use them: removal needs a confirmed process end, an unconfirmed end (a forced stop included) leaves them to the next start's recovery; C-3 the real-agent check uses two visually distinct images and requires the model to describe both correctly.
- **Specification amended by the Product Owner's explicit instruction (2026-12-19):** FR-018 and AC-018 (C-2), with a matching edge case; identifiers unchanged.
- **Sandbox (completed 2026-12-19):** [02b-sandbox-notes.md](./02b-sandbox-notes.md). Case `apps/sandbox/src/experiments/v2.1/011-terminal-image-attachments/`, route `#/v2.1/011-terminal-image-attachments`. **Approved by the Product Owner:** drag cue A (the ring), failure notice C (the top bar), the proposed wording, no drop on a wrapped cloud, the notice's dismissal (next key, its close control, next drop; no timer), the refusing cursor, and the dialog-limitation wording; the rejected variants were removed. The diagnostics, counters and simulation controls are Sandbox-only and not for production.
- **Real-agent receipt (authorized and run by the agent in disposable sessions, 2026-12-19):** a single image reaches the model and is described correctly by Claude Code 2.1.353 and Codex 0.178.0; two images pasted back to back both reach the model in both agents. **Accepted limitation (D-9):** Claude Code attached the two images in a different order from the paste order when they were pasted back to back (observed twice; deleting the last placeholder then left the wrong image); a 250 or 1000 ms pause gave the pasted order in the runs made, which is an observation and no guarantee; Codex kept the order in one run. No mitigation is implemented and no further investigation is done in this Story.
- **Unfinished verification, recorded in the notes:** a large first image with a pause (interrupted at the Product Owner's instruction), Codex with a pause or a deleted placeholder, and the same check through Studio's own page after implementation.
- **Amended on the Product Owner's explicit instruction at the Sandbox close (2026-12-19), identifiers unchanged:** spec `AC-014`, `AC-025`, D-9 and the edge case "Several images dropped at once"; plan `SC-006` expected result and risk R-13. No `FR-*` changed. **Tasks is the next stage and has not been started.**
- **Tasks (2026-12-19, awaiting approval):** [03-tasks.md](./03-tasks.md). Six parent slices: 1 authority and eligibility (the approved exception applied to `AGENTS.md` first, the adapter declaration, `images` in the list); 2 private storage, ownership and recovery (`attachments/` with the lock isolated in `ownership.ts`, the confirmed-end rule); 3 the server takes an image and delivers its path (transfer, delivery, wiring, fixtures, disclosure edits; unlocks SC-002, SC-004 and the server side of SC-005); 4 drop an image in the page (ring cue and top-bar notice as approved; unlocks SC-001, SC-003, SC-005); 5 documentation of the behavior and its two limits (PM-1); 6 acceptance with the real agents through Studio (SC-006, second part, by hand). Every `FR-*`, `AC-*` and `SC-*` is covered. No Show-Runner profile is configured, so each slice assigns `None`. No change to the specification, plan or Sandbox notes was needed.

- **Implement (2026-12-20):** all six parent slices complete. The Product Owner approved the implementation on the real Studio test (two images delivered to Claude Code, both described correctly by the model); the browser, Codex and the screenshot thumbnail were not stated and are not claimed. Accepted verification exception: `tools/presentation` UT-R7 `ENOTEMPTY`, deferred and **not passing**, `Q-049`. Deviations recorded in the [implementation log](./03-implementation-log.md) (frame-rate guard 1024/2048, two extra notice classes, notice phrasing, ring and notice over the whole window) were accepted by the Product Owner on 2026-12-20 provided the security guarantees, limits and coverage hold. Pre-existing failures met by the full suite: `Q-043`, `Q-044`. Reconcile not started.

- **Reconciled (2026-12-20):** [04-reconcile.md](./04-reconcile.md) audits every FR, AC and SC (Partial: AC-002, AC-025 and SC-006 through the real Studio, `Q-050`; AC-026, `Q-051`), updates Fundamental, registers `Q-049` to `Q-051` and verifies all 24 affected public pages ([04a-documentation-check.md](./04a-documentation-check.md); seven corrected). The digests were refreshed after the Product Owner authorized the commits; the Story is closed.
