# 001-agent-context-usage-indicator

- **Name:** Agent Context Usage Indicator
- **Version:** v3.2
- **Origin Story:** [v3.1.1/002-agent-context-usage-indicator](../../../v3.1.1/stories/002-agent-context-usage-indicator/002-agent-context-usage-indicator.md) (copied at the release of v3.1.1, 2026-12-28; the source copy remains the historical record). Earlier origin: [v3.1/003-agent-context-usage-indicator](../../../v3.1/stories/003-agent-context-usage-indicator/003-agent-context-usage-indicator.md) (copied at the release of v3.1, 2026-12-24; the source copy remains the historical record). Earlier origin: [v3.0/003-agent-context-usage-indicator](../../../v3.0/stories/003-agent-context-usage-indicator/003-agent-context-usage-indicator.md) (copied at the release of v3.0, 2026-12-22; the source copy remains the historical record). Earlier origin: [v2.2/003-agent-context-usage-indicator](../../../v2.2/stories/003-agent-context-usage-indicator/003-agent-context-usage-indicator.md) (copied at the release of v2.2, 2026-12-21; the source copy remains the historical record). Earlier origin: [v2.1/006-agent-context-usage-indicator](../../../v2.1/stories/006-agent-context-usage-indicator/006-agent-context-usage-indicator.md) (copied at the release of v2.1, 2026-12-20; the source copy remains the historical record)

## Relevant tags

- `+product/agent-integrations.md`
- `+product/studio.md`
- `+technical/studio.md`
- `+product/visual-world.md`
- `+technical/visual-world.md`
- `+technical/workspace-architecture.md`
- `+product/public-documentation.md`
- `+product/distribution.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-17, D-1 to D-4 decided as A) | [01-spec.md](./01-spec.md), [01a-research.md](./01a-research.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-17, with two added verification requirements) | [02-plan.md](./02-plan.md), [02a-planning-evidence.md](./02a-planning-evidence.md) |
| 3. Sandbox | Completed (visual design approved by the Product Owner on 2026-12-17, exactly as presented; case `apps/sandbox/src/experiments/v3.2/001-agent-context-usage-indicator/`, route `#/v3.2/001-agent-context-usage-indicator`) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (breakdown approved by the Product Owner on 2026-12-17: seven parent slices, sequencing, dependencies, coverage and verification) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | In Progress (3 of 7 parent slices complete; next action: Slice 4, when the Product Owner resumes; suspended at a stable checkpoint on 2026-12-17) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Not Started | |

## Key Decisions / Open Questions

### 2026-12-17: Implementation suspended after Slice 3

- **At the Product Owner's direction** (limited allowance), Implement stops at the Slice 3 checkpoint. Scope and verification are unchanged. Nothing is committed.
- **Done:** Slices 1 to 3. **Not started:** Slices 4 to 7. Studio works as before and shows no bar yet.
- **To resume:** `/rdd-implement 002-agent-context-usage-indicator`. Start from [the log's resume section](./03-implementation-log.md#suspended-after-slice-3-2026-12-17).

### 2026-12-17: Tasks approved

- **Approved:** all seven slices, their order, dependencies, coverage and parent-level verification ([03-tasks.md](./03-tasks.md)).
- **Preserved by direction:** the current production header including rename (no effort control, the Sandbox design applied exactly: Slice 4 and rule R-3); the Story v3/005 sequencing (rule R-4); Issue `Q-036` stays separate and is neither repaired nor closed here (Slice 7).
- **Authorized exclusively in Slice 6:** the real-agent checks RA-1 to RA-8, about five short Claude sessions, the two-attempt limit and the Product Owner's visual acceptance (RA-7) unchanged. Implement stops for Product Owner direction if real-agent behavior invalidates an approved architectural assumption or mandatory verification cannot be completed.
- **Attention during Implement:** reporting service security, session isolation, event ordering and performance overhead.
- **Next stage:** `/rdd-implement`, invoked by the Product Owner. Not started.

### 2026-12-17: Sandbox approved and completed

- **Approved exactly as presented:** plain 44 × 6 px bar after the name, colors and 60 % / 80 % thresholds, the plan's tooltip, hidden below the 22 rem step. Looks B and C and the other places and steps were removed from the case.
- **Effort control is not restored.** It appeared in the prototype header but production Studio removed it; the Product Owner confirmed it is not approved and must not return. The bar is integrated into the current production header with all existing controls kept ([notes](./02b-sandbox-notes.md)).
- No change to requirements. The plan's sections 4 and 8 record the outcome.
- **Tasks decomposed:** seven parent slices (adapter capability, reporting service, dispatch and message, the bar in the production header, overhead measurements, real Claude acceptance, documentation and inventory), covering every `FR-*`, `AC-*`, `SC-001` to `SC-006`, `VC-*` and `RA-*`. No Show-Runner profile is configured. **Awaiting the Product Owner's approval of [03-tasks.md](./03-tasks.md). Implementation not started.**

### 2026-12-17: Sandbox prototype ready for review

- **Case:** `apps/sandbox/src/experiments/v3.1.1/002-agent-context-usage-indicator/`, route `#/v3.1.1/002-agent-context-usage-indicator`. Three looks, two places, both themes, header widths, a live contrast table. Nothing is decided yet: see [02b-sandbox-notes.md](./02b-sandbox-notes.md).
- **Finding to settle:** with Claude Code's effort control present, the plan's 22 rem step hides the bar too late (the name is squeezed to about 55 px at a 392 px window). The case offers 22, 27 and 33 rem for the Product Owner to judge.
- No change to `FR-*`, `AC-*` or the plan is proposed so far.

### 2026-12-17: Plan approved

- **E-1 approved:** the private Unix socket, with all proposed security, isolation and cleanup safeguards.
- **E-2 approved:** read-only inspection of Claude Code's settings, exclusively to detect an existing status line.
- **P-1 A:** the linked Git worktree limitation is accepted and documented; version control independence is preserved. Recorded in the specification as an exception to D-2 and AC-018.
- **Sandbox approved,** strictly for the points named in the stage table.
- **Added by the Product Owner:** verify the overhead of the reporting mechanism itself ([Plan 7.5](./02-plan.md#75-overhead-of-the-reporting-mechanism)), and the order of session events, above all on resume ([Plan 7.6](./02-plan.md#76-order-of-sessions-and-turns)).
- **Correction made while adding the second one.** The matching rules first presented could show an old figure after returning to an earlier session. They now also use Claude's session clock, already part of the approved status data. No new event, permission or exception was needed.
- **Next stage:** `/rdd-sandbox`, invoked by the Product Owner. Nothing was started.

### 2026-12-17: Plan ready for review

- **Design.** Claude reports through a session-only `--settings` value to a private local socket. Measurements are matched to their turn by Claude's own turn id, and only a session event can change the session. One small message for each ended turn redraws one bar.
- Put to the Product Owner: E-1, a private socket and temporary folder outside the project; E-2, a read-only check of Claude's settings ([Plan, section 2](./02-plan.md#2-security-and-architectural-exceptions)); P-1, status lines defined only in the main checkout of a linked Git worktree ([section 9](./02-plan.md#9-decisions-at-this-gate)).
- **Sandbox:** recommended, short, for the look only.
- **Sequencing with v3/005:** no dependency; never implemented at the same time as its Slices 17 to 20 ([section 6](./02-plan.md#6-sequencing-with-story-v3005)).
- **Existing Documentation drift** registered separately as [`Q-036`](../../../v2.1/ISSUES.md), with [its record](./documentation-drift.md). Not part of this Story.

### 2026-12-17: specification and research approved

- **D-1 A:** the percentage the agent reports, never a calculation against the model's maximum window.
- **D-2 A:** a user's own status line is preserved; the bar is hidden on a conflict or when the configuration cannot be determined.
- **D-3 A:** Claude Code only. Codex's invocation and behavior unchanged; no app server, transcript parsing or other mechanism.
- **D-4 A:** Claude's session-scoped `--settings`, exclusively for context reporting; no other override and no persistent change.
- **Directions for the Plan:** correct association of late, early and out-of-order reports; no weakening of security, any exception presented for approval; isolated rendering; sequencing with v3/005 without modifying it; acceptance against a real Claude model; the existing public Documentation drift recorded separately and not repaired here.

### 2026-12-17: specification ready for review

- **Claude Code can report reliably**, through its documented status line data and turn events. Verified with the real 2.1.352 against a local mock; no AI request was made.
- **Codex 0.178.0 has no suitable mechanism.** The only complete one needs Studio to run a Codex server for each terminal.
- Four decisions were put to the Product Owner ([section 12](./01-spec.md#12-decisions)).
- **PM-1 applies.** The public Documentation already had drift before this Story ([research, section 4](./01a-research.md#4-public-documentation-impact-pm-1)).
- No Issue or Release Blocker was registered.
