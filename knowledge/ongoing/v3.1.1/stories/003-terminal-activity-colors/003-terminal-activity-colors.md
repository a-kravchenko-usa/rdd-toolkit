# 003-terminal-activity-colors

- **Name:** Terminal Activity Colors
- **Version:** v3.1.1

## Relevant tags

- `+product/studio.md`
- `+product/agent-integrations.md`
- `+product/visual-world.md`
- `+product/public-documentation.md`
- `+technical/studio.md`
- `+technical/visual-world.md`
- `+testing/test-infrastructure.md`
- `+product/cli.md`
- `+product/distribution.md`
- `+technical/distribution.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-25) | [01-spec.md](./01-spec.md), [01a-evidence.md](./01a-evidence.md) |
| 2. Plan | Completed (revision approved by the Product Owner on 2026-12-25) | [02-plan.md](./02-plan.md), [02a-planning-evidence.md](./02a-planning-evidence.md) |
| 3. Sandbox | Completed (approved by the Product Owner on 2026-12-25) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-25) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed; 6 of 6 parent slices, Full Tests 2026-12-25 | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-25) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

### 2026-12-25: accepted and closed

- **Accepted by the Product Owner:** the result, and the one image-drop test that failed once in Full Tests; it stays recorded as flaky.
- **Directed:** `Q-091` stays open; page digests wait for the one check before the release; one commit, no push.
- **Corrected at Reconcile:** two package tests that still expected the old number of files ([04-reconcile.md](./04-reconcile.md#verification)).

### 2026-12-25: implementation completed

- **Six parent slices** done; Full Tests: 7,997 of 7,998 passed, the one failure confirmed flaky ([log](./03-implementation-log.md#full-tests-2026-12-25)). Nothing is committed or pushed.
- **Product Owner direction** for Slices 3 to 6 and Full Tests is quoted in the log.
- **Open:** Issue `Q-091` (older code, two pages and typing). Next: `/rdd-reconcile`, which records the drafted changelog lines.

### 2026-12-25: minimized header changed, Slice 1 complete

- **Changed by the Product Owner:** a minimized terminal's keys and words stay where they are; only its screen starts lower ([notes](./02b-sandbox-notes.md#changed-by-the-product-owner-during-implement-2026-12-25)).
- **Deviation from the plan, accepted:** the new message is named `terminal-activity`.
- **For this run of `/rdd-implement`:** each slice runs only the tests of what it changes; Full Tests is asked first; records are checked with `node apps/cli/bin/rdd.js validate`; no push.

### 2026-12-25: tasks approved, implementation started

- **Approved:** [03-tasks.md](./03-tasks.md), taken from the Product Owner starting `/rdd-implement` in answer to the question whether to approve the breakdown, "including Slice 5's run of about 15 minutes". Full Tests is still asked before it runs.

### 2026-12-25: tasks ready for review

- **Six parent slices** in [03-tasks.md](./03-tasks.md). Put to the Product Owner: Slice 5's verification is estimated at about 15 minutes.
- No Issue or Release Blocker was registered.

### 2026-12-25: revised plan approved, Sandbox completed

- **Approved** by the Product Owner, on the question whether to approve the revised plan and close Sandbox: "Approve both". P-4: assistive technology uses the same words as the screen.

### 2026-12-25: plan and specification revised after Sandbox

- **Specification corrected** on the Product Owner's Sandbox decisions: FR-001, FR-011, FR-016, AC-014, AC-017, section 10, new FR-022 and AC-027, D-9 to D-11. The specification stays approved.
- **Plan revised** (sections 4 to 9), awaiting approval. The earlier plan approval does not cover it.
- **Minimized header fix:** taken as approved, as recorded in [02b-sandbox-notes.md](./02b-sandbox-notes.md#side-fix-the-minimized-header-approved).
- **Open:** [P-4](./02-plan.md#10-decisions), the words for assistive technology.
- No Tasks exist, so nothing downstream is stale. No Issue or Release Blocker was registered.

### 2026-12-25: appearance approved; refinement pending

- **Approved in Sandbox:** ring round the screen, **yellow working and red waiting**, softer shade, the words "Working", "Your turn", "Done", "Done, with error", and the timings. Details in [02b-sandbox-notes.md](./02b-sandbox-notes.md#approved-appearance).
- **Side fix asked:** the keys of a minimized terminal stand clear of its frame. Sketched, awaiting review.
- **Pending refinement:** mapping, words and the side fix return to `/rdd-plan` within this Story, then Sandbox is completed. Tasks do not start before that.

### 2026-12-25: Sandbox ready for review

- **Case:** route `#/v3.1.1/003-terminal-activity-colors`; choices and findings in [02b-sandbox-notes.md](./02b-sandbox-notes.md). Nothing is approved.
- **Open for the Product Owner:** element, mapping, shades, pulse, seconds, words, and whether today's reddish focus ring stays.
- No Issue or Release Blocker was registered.

### 2026-12-25: plan approved

- **Approved:** [02-plan.md](./02-plan.md), with P-1 (the gap in FR-010 is accepted and documented) and P-2 (W-6, one more sentence in Fundamental) as recommended.
- **P-3 changed:** the agent first checks AC-007 with the installed Claude Code against a local fake model, with its own temporary config folder, using none of the Product Owner's Claude allowance. The Product Owner then looks at the colors during ordinary work; no separate session is prepared.
- **Commits of this Story:** only the tests of the changed files and behavior, reusing the slice's results. No whole workspaces and no regression sample. The Product Owner waived that part of the Commit Gate for this Story. The broad checks run once at the end, after asking the Product Owner.
- **No push.**
- **Next stage:** `/rdd-sandbox`, invoked by the Product Owner. Not started.

### 2026-12-25: plan ready for review

- **The main case works.** `git push` with this repository's real pre-push check was run twice against a throwaway local repository, once with every tool really running. No tool takes the keyboard, so the color is not lost ([evidence](./02a-planning-evidence.md#1-the-main-case-git-push-with-this-repositorys-real-pre-push-check)).
- **Design:** the server works out the state, pages only draw it. Sources are one short question to the system each second, only for terminals that are not idle, and the program's own reports. The server answers a program's question for support, also when no page is open.
- **Put to the Product Owner** ([Plan, section 10](./02-plan.md#10-decisions)): P-1, a small gap in FR-010; P-2, one more sentence in Fundamental (W-6); P-3, who tries real Claude Code.
- **Sandbox:** needed, as specified.
- No Issue or Release Blocker was registered.

### 2026-12-25: specification approved

- **Approved:** [01-spec.md](./01-spec.md), with the wording W-1 to W-5 and the recommendations for OQ-1 (the word "monitor" stays and one sentence is added, D-7) and OQ-2 (the dots in the session lists are not part of this Story, D-8). No question is open.
- **Directions of the Product Owner for the next stages:**
  1. **The main case must work:** `git push` in this repository with its real pre-push check (typecheck, lint, fast tests). FR-006 gives no color to a program that takes the keyboard for itself. Plan first checks whether any tool in that check does so. For this it runs only `npm run prepush`, as a hook, against a throwaway local remote, never `origin`. If the color would be lost, a solution comes to the Product Owner before the plan is finished.
  2. **Proportionate verification:** Plan chooses tests by the changed files and behavior, not by whole workspaces. The 2-minute and 10-minute rules (FR-011, AC-010, AC-012) are tested with a fake clock.
  3. **Ask before any test run longer than ten minutes, Full Tests included,** with the reason and the estimate. For this Story this is stricter than `TEST_METHODOLOGY.md`, which lets Full Tests run without approval.
- **Next stage:** `/rdd-plan`, invoked by the Product Owner. Not started.

### 2026-12-25: specification ready for review

- **Decided by the Product Owner:** green ends when the terminal receives the focus (D-1), or after a few seconds if it already has it (D-5); no color under 3 seconds (D-2); programs that take the keyboard for themselves keep the normal look, everything else is red and stops pulsing after about 2 minutes (D-3); green means finished, a known failure is said in words (D-4); the green dot goes and the words say the same as the color (D-6).
- **Sandbox is needed:** the element, shades, speed, times, words and a second mapping (yellow is working, red is waiting).
- **Rule in Fundamental:** the exact new wording was proposed as W-1 to W-5 in [section 11](./01-spec.md#11-dependencies).
- Two questions were put to the Product Owner: OQ-1, the word "monitor" in Studio's statement about terminals; OQ-2, the green dots in the lists of sessions.
- **Sequencing:** separate from Story 002, and never implemented at the same time, because both change the terminal's header.
- No Issue or Release Blocker was registered.
