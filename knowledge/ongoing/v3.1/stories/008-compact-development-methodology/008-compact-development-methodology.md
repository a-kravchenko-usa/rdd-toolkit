# 008-compact-development-methodology

- **Name:** Compact Development Methodology
- **Version:** v3.1

## Relevant tags

- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+product/methodology-updates.md`
- `+technical/methodology-updates.md`
- `+product/agent-integrations.md`
- `+product/project-initialization.md`
- `+product/project-adoption.md`
- `+product/public-documentation.md`
- `+technical/project-initialization.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-23) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-23, with one addition) | [02-plan.md](./02-plan.md), [02a-rule-inventory.md](./02a-rule-inventory.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-23) | |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-23) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | In Progress (9 of 10 parent slices complete; next action: page verification of slice 10, then Full Tests) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Not Started | |

## Key Decisions / Open Questions

- **2026-12-23, given by the Product Owner with the request:** the core still describes the whole methodology, briefly; details live only in the commands; rules needed without a command, and rules several commands share, stay in full. Migration moves first, with its wording unchanged. An inventory of every rule with three marks, differences decided by the Product Owner, and a check in reverse at the end. Delivery through `rdd update`, the same for Claude Code and Codex, in methodology `3.1.0`. Settles `Q-077`.
- **2026-12-23, order of work** (Product Owner): this Story is implemented last, after [005](../005-superstory-in-studio/005-superstory-in-studio.md), [001](../001-existing-project-migration/001-existing-project-migration.md), [006](../006-toolkit-changelog/006-toolkit-changelog.md) and [007](../007-theme-switch-in-studio/007-theme-switch-in-studio.md).
- **2026-12-23, question 1, projects without commands** (Product Owner): they get the short core, which says where the details are. The advice must really work (tried: [specification, section 10](./01-spec.md#10-edge-cases)), and the agent stops only when a command's detailed steps are needed and missing.
- **2026-12-23, specification written** and presented. Target: from 99,162 to about 49,000 to 56,000 characters (estimate). Open questions: none.
- **2026-12-23, specification approved by the Product Owner**, including the new paragraph of [section 13](./01-spec.md#13-text-for-approval) and the five choices of [section 12](./01-spec.md#12-decisions-and-open-questions).
- **2026-12-23, Story 001 does not hold this Story up** (Product Owner): they close it soon by their own decision, without its remaining agent sessions.
- **2026-12-23, no Codex session** (Product Owner). Reconcile and the public Documentation say that no real Codex has run with these rules.
- **2026-12-23, the six agent sessions** of [section 14](./01-spec.md#14-proposed-agent-sessions) are **not approved yet**: the Product Owner decides on them with the plan. Next stage: Plan, when the Product Owner starts it.
- **2026-12-23, plan and inventory written** and presented. 1,005 rules: 515 stay, 219 are already in a command, 271 move; none dropped, four merged. 77 differences between the core and the commands wait for the Product Owner ([inventory, section 4](./02a-rule-inventory.md#4-differences-between-the-core-and-the-commands)). Proposed place of the migration rules: the file of `/rdd-migrate`, as its section 7. Related records: `Q-077`, `Q-029` (Known Behavior, cited in D-54), `Q-076` (unchanged).
- **2026-12-23, differences decided by the Product Owner:** 74 of 77 as recommended. D-26: a mere defect of form never blocks a command; the agent corrects it when that is unambiguous and asks only when it cannot tell what a needed record says. D-45: Specify may read inside the target modules for facts, without technical decisions. D-47: one Sandbox variant is enough unless the Product Owner asks for more or the choice is really open. The marks are now 515 stay, 217 already in a command, 273 move.
- **2026-12-23, plan approved by the Product Owner**, with the four merges, the place of the migration rules and the short new texts. Added by them: the beginning of `/rdd-migrate` names what a long session must never forget ([plan, section 2](./02-plan.md#2-where-the-migration-rules-live)). Sandbox skipped.
- **2026-12-23, the six agent sessions approved** to run during Implement. Any further session needs the Product Owner's approval first, except the one repeat of a failed session ([plan, section 6](./02-plan.md#6-agent-sessions-approved-for-implement)). This replaces the entry "not approved yet" above.
- **2026-12-23, the limit on agent sessions changed** (Product Owner, with the start of Tasks): "after a correction, a failed session may run again once without asking me. If it fails again, stop and ask." The comparison run on the old text stays. This replaces the corresponding sentences of [plan, section 6](./02-plan.md#6-agent-sessions-approved-for-implement) and of the entry on the six sessions above. The Product Owner also confirmed the three interpretations reported after the plan: the wording "Remove no document or other file of the project", the old-text run as the allowed repeat, and how D-26 applies.
- **2026-12-23, tasks written** and presented: ten slices. Found while splitting: `tools/distribution/test/matrix.test.ts`, a complex infrastructure test, pins the methodology identity and runs at the freeze; the public pages can be confirmed only after their sources are committed.
- **2026-12-23, tasks approved by the Product Owner:** the ten slices, including the reverse check of slice 6 and the six agent sessions of slice 7 as runs over ten minutes.
- **2026-12-23, to avoid needless stops during Implement** (Product Owner):
  1. Before slice 8, stop and show in short: the result of the reverse check, the results of the sessions, the size before and after, and everything still open. The Product Owner approves the new identity then.
  2. The changelog entry is already approved with the specification and the plan. Ask only if it is no longer true.
  3. In slice 10, commit what the page verification needs without asking again. Leave other Stories' files out. Never push.
- **2026-12-23, one rule added by the Product Owner, exact text approved:** *Computer load*, for `TEST_METHODOLOGY.md` under "Local development and pre-push" ([specification, section 15](./01-spec.md#15-added-rule-computer-load)). It is their explicit exception to "no new rules" and to leaving that file alone; nothing else in it changes. It is added in slice 5, separately from the compaction, so that the reverse check covers the old rules only, and goes into the same frozen `3.1.0`. Changelog, under "New": "Test runs leave part of your computer free unless you allow more." No additional agent session. A conflict with an existing rule is shown to them instead of changing the text; none was found. Specification, plan and tasks are updated on their instruction and stay approved.
- **2026-12-23, change of this repository's test configuration authorized by the Product Owner**, because it does not meet the added rule yet: a direct change of its own, at the start of Implement and before slice 1, not now, because Story 007 is running tests in this folder. Their conditions, and how Full Tests are compared afterwards, are in the [plan, section 9](./02-plan.md#9-added-rule-computer-load).
- **2026-12-23, a second rule added by the Product Owner, exact text approved:** *Separate sessions*, for the Skill `rdd-superstory` in both Skill folders, where the parts have just been approved ([specification, section 16](./01-spec.md#16-added-rule-separate-sessions)). It is their explicit exception to "no new rules". Step of its own in slice 5 (5.3), in the same frozen `3.1.0`, outside the reverse check; the core does not grow for it. Changelog, under "New": "When you create a Superstory, an agent that can work in separate sessions now offers to prepare its Stories in parallel." The public page about Superstories is updated. No additional agent session: the Product Owner will see it when they create the next Superstory. Specification, plan and tasks are updated on their instruction and stay approved.
- **2026-12-23, both questions on *Separate sessions* decided by the Product Owner:** the core's sentence becomes "It also works sequentially in one chat."; the approved text stays unchanged.
- **2026-12-23, a third rule added by the Product Owner, exact text approved:** *Shared working copy for documents*, one sentence for section 5 of the core ([specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)), although the core grows a little for it. For sessions that change code the existing rule stays. Step 5.3, outside the reverse check, in the same frozen `3.1.0`; the public page about parallel work gets it. A contradiction with another rule is shown to them instead of changing either text. Specification, plan and tasks are updated on their instruction and stay approved.
- **2026-12-23, the contradiction between that sentence and the Superstory rules decided by the Product Owner, exact text approved** for the core, right after "and the version's row.": "In a working copy shared under §5, the coordinating session makes these changes; when there is none, each session changes only its own row and line." Handled like the third rule, in step 5.3. The limit that Sandbox prototypes are not covered is accepted. No question is open. Specification, plan and tasks are updated and stay approved.
- **2026-12-23, last change before Implement, exact texts approved by the Product Owner:** *Separate sessions* gets, after "and you bring its questions here.", two sentences (the sessions start in the same working copy, and one question also covers switching off separate copies that an environment forces); the core's sentence in section 5 gets, after "may share one working copy", the words ", also with the one session that is changing code" ([specification, sections 16](./01-spec.md#16-added-rule-separate-sessions) and [17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)). It replaces every earlier version of this change. Reason: Claude Code forces background sessions into separate worktrees by default, and the user should be asked once. Specification, plan and tasks are updated on their instruction and stay approved.
- **2026-12-23, one point open for the Product Owner:** whether "shared files … go through one coordinating session" also binds the session that is changing code, whose commands write Fundamental, the registries and the test status ([specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents), "Open point"). To be decided before step 5.3; it does not hold up the start.
- **2026-12-23, checked before Implement:** Stories 005, 001, 006 and 007 read `6. Reconcile: Completed` in their hubs and `Completed` in the version's hub (BR-5 met). The core and the 16 commands still equal the values in the inventory.
- **2026-12-23, Implement started; the open point decided** (Product Owner): the text for section 5 of the core gets, at its end, exactly: "The session that is changing code also writes the files its commands require; new numbers and commits still go through the coordinating session when there is one." ([specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)). No question of the specification is open.
- **2026-12-23, conditions for this Implement** (Product Owner): slices 1 to 7 without a stop between them; stop before slice 8. A new difference, or a rule that would be lost or changed, is collected for them and never decided by the agent. A failure that is clearly a mistake in a test just written may be corrected and rerun up to two more times without asking, and is recorded; for a real failure the normal limit stays. Story 003 is left alone. No commit before slice 10, never a push.
- **2026-12-23, slices 1 to 7 done, stopped before slice 8 as agreed.** The [log](./03-implementation-log.md) holds the reverse check, the sessions, the size and four collected questions. Not committed.
- **2026-12-23, answers before slice 8** (Product Owner):
  1. Who writes the Superstory hub: the approved sentence in "Superstories" becomes exactly "In a working copy shared under §5, the coordinating session makes these changes, but the session that is changing code writes its own part's row and line and what follows from them; when there is no coordinating session, each session changes only its own row and line."
  2. Two migration rules are added to section 7 of the core, one sentence each, in the words of the original rules: a lock left behind (§7.7.3) and who changes a confirmed intent (§7.3.4). The two others stay only in `/rdd-migrate`.
  3. The old tension about the migration lock is registered as an Issue and stays out of this Story.
  4. S6 is good enough.
  5. The independent agent reads the final text once more. If it finds no missing or changed rule, **the identity that results from exactly these changes is approved**, and slices 8 to 10 and Full Tests follow without waiting. A lost word may be corrected and checked again; a decision stops the work before the freeze.
  - Refusing a second `npm test` in this repository is accepted. No push, no Reconcile.
- **2026-12-23, final reading:** no missing rule. Finding 95 (my wording) corrected and confirmed. Finding 92, a conflict inside the new sentence on the Superstory hub, waits for the Product Owner; nothing is frozen ([final reading](./03b-final-reading.md)).
- **2026-12-23, finding 92 and 91 decided** (Product Owner): the sentence in "Superstories" ends "when there is no coordinating session, each session does so for its own part.", and the other reads "A Superstory also works sequentially in one chat." **Identity approved: `acc879d7469ab1510f7d8c6df94f42ae964d7abbca6d60d4c75587fe46936688`.** A lost or misspelled word that changes no meaning may be corrected, checked again and frozen with the resulting identity; anything that changes a meaning stops the work.
