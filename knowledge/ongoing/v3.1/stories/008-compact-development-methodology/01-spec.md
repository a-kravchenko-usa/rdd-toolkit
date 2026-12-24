# 008-compact-development-methodology — Specification

**Approved by the Product Owner on 2026-12-23**, including the paragraph of [section 13](#13-text-for-approval) and the five choices of [section 12](#12-decisions-and-open-questions). The agent sessions of [section 14](#14-proposed-agent-sessions) are not approved yet; that decision comes with the plan.

**Extended by the Product Owner on 2026-12-23** with one new rule for `TEST_METHODOLOGY.md`, *Computer load*: [section 15](#15-added-rule-computer-load), FR-023 and AC-017. It is their explicit exception to "no new rules" and to leaving that file alone.

**Extended by the Product Owner on 2026-12-23** with a second new rule, for the Skill `rdd-superstory`, *Separate sessions*: [section 16](#16-added-rule-separate-sessions), FR-024 and AC-018. It is also their explicit exception to "no new rules". Later the same day they added one sentence to the core's section 5, *Shared working copy for documents*: [section 17](#17-added-rule-shared-working-copy-for-documents), FR-025 and AC-019. Last, they extended both texts: these sessions share one working copy, also with the one session that is changing code.

## 1. Overview

`DEVELOPMENT_METHODOLOGY.md` ("the core") becomes much shorter. It still describes the whole methodology, but briefly. The detailed steps of each command live in that command (its Skill, `SKILL.md`), and only there. No rule is lost and no rule changes its meaning. The result is part of methodology `3.1.0`, which is not published yet, and settles Issue [Q-077](../../ISSUES.md).

## 2. Problem Statement

Claude Code loads the core into every session of every project. It has 99,162 characters. A third of it (33,172) describes the migration of an existing project, which a project needs once at most. Much of the rest repeats, or adds to, what the commands already say.

### 2.1 Measured size and target

Measured on 2026-12-23 with a character count (as `wc -m`), on the file at commit `d6d88df`, SHA-256 `bcc35c28…f245f`. The distributed `3.1.0` copy is identical. **The target is an estimate**, made by reading the sections, not by an inventory.

| Section | Now | Share | Target (estimate) | Why |
|---|---:|---:|---:|---|
| Title and introduction | 737 | 0.7% | 700 | |
| 1. Knowledge structure, version hub, Story structure | 4,406 | 4.4% | 4,000 to 4,300 | Shared by all commands |
| 1. Superstories | 5,057 | 5.1% | 4,700 to 5,000 | Shared by most commands |
| 1. Registries, Known Behavior, withdrawal | 4,551 | 4.6% | 4,500 to 4,600 | The Product Owner's authority; needed without a command |
| 1. Machine-Readable Record Contracts | 10,707 | 10.8% | 10,500 to 10,700 | Shared by almost all commands |
| 2. Tags and Show-Runners | 1,920 | 1.9% | 1,900 | Shared |
| 3. Introduction and Product Methodology Integration | 3,937 | 4.0% | 2,500 to 3,700 | The points for single stages may move |
| 3. Stages 0 to 6 | 12,084 | 12.2% | 5,500 to 7,500 | Details move; gates, approvals and the shared iteration rules stay |
| 4. Bug Fix Lifecycle | 7,231 | 7.3% | 4,000 to 5,000 | Details move; expected behavior and workspaces stay |
| 5. Concurrent development | 2,755 | 2.8% | 2,700 to 2,800 | Needed without a command |
| 6. Register, release, rename, boundaries | 8,733 | 8.8% | 2,500 to 3,300 | Details move |
| 6. Problem inheritance | 3,872 | 3.9% | 3,800 to 3,900 | Shared by two commands, which only point to it |
| 7. Migration (Story 000) | 33,172 | 33.5% | 1,200 to 2,000 | Moves; a short outline stays |
| New: how the commands hold the details | 0 | | 700 to 900 | [Section 13](#13-text-for-approval) |
| **Total** | **99,162** | | **about 49,000 to 56,000** | **43% to 51% shorter** |

- **What a new project loads** (the four documents) falls from 144,798 characters to about 95,000 to 102,000. In this repository it falls from 155,935 to about 106,000 to 113,000, without the Product Owner's personal file.
- **Why not smaller.** About 30,000 characters are rules that several commands share, and by the Product Owner's decision these stay in full. The record contracts alone are 10,707.
- **A limit of the result.** Claude Code's documentation gives a warning threshold of 40,000 characters per file for models with a 200,000-token context, and 150,000 or more for the current larger ones (read 2026-12-23, not tested here). The compact file stays above the smaller threshold.

## 3. Goals

1. Every session starts with about half of today's core.
2. No rule is lost, and none changes its meaning. This is shown rule by rule, in both directions.
3. Agents behave as before, with a command and without one.
4. Existing projects receive the change through `rdd update`, for Claude Code and Codex alike.

## 4. Scope & Out of Scope

**In scope**

- `DEVELOPMENT_METHODOLOGY.md` and the Skills in `.claude/skills/` and `.agents/skills/`.
- The place for the migration rules, and whatever the Toolkit needs to deliver it.
- The distributed copy: methodology `3.1.0` with a new identity.
- References to moved text: Skills, `docs/`, checks that read the text, Fundamental and public pages.
- The changelog entry.
- A small set of agent sessions, after separate approval.
- One added paragraph in `TEST_METHODOLOGY.md` ([section 15](#15-added-rule-computer-load)) and one in the Skill `rdd-superstory` ([section 16](#16-added-rule-separate-sessions)), and one added sentence in section 5 of the core ([section 17](#17-added-rule-shared-working-copy-for-documents)), all separate from the compaction.

**Out of scope**

- `AGENTS.md`, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md`, including shorter versions of them. The only exception is the paragraph of [section 15](#15-added-rule-computer-load); nothing else in `TEST_METHODOLOGY.md` changes.
- The format of the records and what the Toolkit reads from them.
- Better or new rules, except the three added ones of sections 15 to 17, and any new feature.
- Dropping a rule, unless the Product Owner decides it for that rule.
- A long test campaign, or a repetition of Story 001's migration acceptance.

## 5. User Stories

- **US-1** As a user, I want an agent to start with the rules it needs, so that less of its attention and my limits go to rules it does not need.
- **US-2** As a user who writes in plain words, I want the agent to follow the same rules as when I type a command.
- **US-3** As the owner of an existing project, I want to get the change with `rdd update` and lose nothing.
- **US-4** As the Product Owner, I want to see where every old rule went and decide each difference myself.

## 6. Functional Requirements

### The compact core

- **FR-001** The core still describes the whole methodology. For every command it says what the command is for, when it is used and its main boundaries.
- **FR-002** These rules stay in the core in full:
  - rules an agent must know when no command is running, such as the Product Owner's authority, approvals, and what may not be changed without them;
  - rules that several commands share.
- **FR-003** The detailed steps of one command are only in that command. An outline in the core contains no detail that can disagree with it.
- **FR-004** The core contains the paragraph of [section 13](#13-text-for-approval). In a request without a command, and in a resumed or shortened session, the agent reads the command's text before it does that command's work. Without this, a plain request would no longer reach the moved rules.
- **FR-005** In a project without commands, ordinary work continues under the core. The agent stops only when the detailed steps of a command are needed and missing. It then names the command, says what is possible, and does not make up the steps.
- **FR-006** The advice in FR-005 is true for the project it is given in ([section 10](#10-edge-cases) has the verified cases).

### Migration

- **FR-007** The migration rules (today's section 7) are moved first. They go to a place that only `/rdd-migrate` reads. Their wording and numbering do not change, except for references.
- **FR-008** The core keeps a section 7 with a short outline and with the migration rules that others need when `/rdd-migrate` is not running. At least:
  - what Story 000 is; that it is never renumbered, duplicated or reopened, and that Story commands do not process it;
  - that the migration lock stops a release or a rename, and that hidden entries are not versions;
  - that no other workflow writes Fundamental during a promotion or withdrawal;
  - how to understand an area that is not yet established, and a withdrawn statement, in Fundamental.
- **FR-009** An unfinished Story 000 can be continued after the update with nothing to convert. Its hub names "DEVELOPMENT_METHODOLOGY.md §7"; this line is part of the record format and stays correct because section 7 stays.
- **FR-010** The preparation procedure in `docs/preparing-an-existing-project.md` works as before. Its copy of the record format still equals the methodology's text, and this is still checked.

### No rule lost

- **FR-011** The Plan contains an inventory of every rule in the core. Each rule has exactly one mark: **stays**; **already in the command**, with the exact place; **moves to the command**, with the intended place. A sentence that holds several rules gives several entries.
- **FR-012** Rules are compared by meaning. If the core and a command say different things, the Product Owner sees both texts, an example of the difference and a recommendation, and decides. Until then nothing is changed at that place.
- **FR-013** Only the Product Owner can drop a rule. A dropped rule stays in the inventory with the decision and its date.
- **FR-014** The inventory names the exact file it was made from. Before Implement starts, the core and the Skills are compared with that state, and every later change is added to the inventory.
- **FR-015** At the end comes the check in reverse: starting from the old text, every rule is found in the new text, with its place. It is done by an independent agent in a fresh context that has not seen the marks. One missing or changed rule means the work is not finished.
- **FR-016** Every reference to moved or renamed text leads to the right place. Headings of the core that `AGENTS.md`, a Skill or a user's document links to keep their names.

### Delivery

- **FR-017** The change is part of methodology `3.1.0`. The Product Owner approves the new identity before it is frozen, and separately any new file location that `rdd update` may write.
- **FR-018** `rdd update` brings the change to an existing project under its existing rules: a preview first, only confirmed changes, and no change at all when a file conflicts.
- **FR-019** Both Skill folders hold the same files with the same contents. No text depends on `.claude/` or `.agents/`. This also corrects the one place where the core names the migration command by its Claude Code path.
- **FR-020** The changelog and the public Documentation say what changes for a user, including projects without commands. Proposed entry, under "Changed":

  ```markdown
  - AI agents start with much shorter rules. The detailed steps are now in the commands. In a project without commands, run `rdd init --agent claude-code` or `rdd init --agent codex` to add them.
  ```

### Agent sessions

- **FR-021** Agents are checked with the set in [section 14](#14-proposed-agent-sessions). No session runs before the Product Owner has approved the set.
- **FR-022** What a session must do is written down before it runs, from the old text. A result that differs from it is a finding, also when it looks better.

### Added rule

- **FR-023** `TEST_METHODOLOGY.md` contains the paragraph of [section 15](#15-added-rule-computer-load), word for word, under "Local development and pre-push". Nothing else in that file changes. The paragraph is part of the same frozen `3.1.0`. It is added separately from the compaction, and the reverse check (FR-015) covers the old rules only. The changelog gets this line, under "New":

  ```markdown
  - Test runs leave part of your computer free unless you allow more.
  ```

- **FR-024** The Skill `rdd-superstory` contains the paragraph of [section 16](#16-added-rule-separate-sessions), word for word, in both Skill folders, in the procedure for creating a Superstory, where the parts have just been approved. The core does not grow for it. The paragraph is part of the same frozen `3.1.0`, is added separately from the compaction and is outside the reverse check (FR-015). The public page about Superstories describes it. The changelog gets this line, under "New":

  ```markdown
  - When you create a Superstory, an agent that can work in separate sessions now offers to prepare its Stories in parallel.
  ```
- **FR-025** Section 5 of the core contains the text of [section 17](#17-added-rule-shared-working-copy-for-documents), word for word, under "Concurrent Workspace Isolation". The existing rule for sessions that change code stays as it is. The core also contains the sentence of the same section on who writes the Superstory hub, word for word, directly after "and the version's row." The core may grow by these two sentences. They are part of the same frozen `3.1.0`, are added separately from the compaction and are outside the reverse check. The public page about parallel work describes the shared working copy.

## 7. Business Rules

- **BR-1** Completeness comes before size. No rule is cut or shortened in meaning to reach the target.
- **BR-2** A rule that is also in `AGENTS.md` or `TEST_METHODOLOGY.md` still gets one of the three marks. Being there is no reason to drop it.
- **BR-3** A rule that the core states twice may be stated once. Both places are in the inventory and point to the one that stays.
- **BR-4** A useful improvement found on the way is reported, not made.
- **BR-5** Implement starts only when Stories 005, 001, 006 and 007 are closed. Specify, Plan and Tasks may be done earlier.
- **BR-6** Until the freeze, other work in this repository follows the current core. The Product Owner is told when to start new sessions, because running ones keep the old rules.

## 8. Non-Functional Requirements

- **NFR-1 Size.** The final size per section is reported against [2.1](#21-measured-size-and-target). If the core stays above 60,000 characters, the report says what holds it there, and the Product Owner decides how to go on.
- **NFR-2 Long sessions.** After Claude Code shortens a long session, it reloads `CLAUDE.md` in full, but only the first 5,000 tokens of each command's text ([documentation](https://code.claude.com/docs/en/skills.md), read 2026-12-23). A rule that moves to a command must still be followed then. FR-004 is the means, and one session checks it.
- **NFR-3 Compatibility.** Existing Stories, versions, registries and Superstories need no change. `rdd validate` gives the same findings for the same project records.
- **NFR-4 Independence.** The rules hold for Claude Code and Codex alike and rely on no feature of only one of them.
- **NFR-5 Data.** No personal or sensitive data is involved. Agent sessions use synthetic practice projects outside the repository.

**Product obligations**

- **PM-1 applies.** 31 of the 40 public pages declare the core as a source, so each must be read again and confirmed or corrected. Expected text changes are few: where the rules are, and projects without commands. The Plan names the pages.
- **PM-2** requires nothing: no presentation release is made.
- **PM-3 Changelog** applies once Story 006 has adopted it; FR-020 meets it.

## 9. Acceptance Criteria

- **AC-001** (FR-001, FR-003) For each of the 16 commands the core states purpose, use and main boundaries. For each moved rule, the detail is found in the command and not in the core.
- **AC-002** (FR-002) Every inventory entry that is needed without a command, or by several commands, is marked "stays" and is in the core with its full meaning.
- **AC-003** (FR-004) The core contains the approved paragraph of section 13, word for word.
- **AC-004** (FR-005, FR-006) In a practice project without commands, an agent completes an ordinary fix. Asked to release a version, it stops before changing anything and gives advice that works in that project.
- **AC-005** (FR-007) A comparison of the old section 7 with the moved text shows differences only in references. No other command and no always-loaded file loads that text.
- **AC-006** (FR-008, FR-009) The core's section 7 holds the rules of FR-008. A practice project with an unfinished Story 000 is continued after the change, with its records unchanged in form.
- **AC-007** (FR-010) The check that compares the record format of the preparation procedure with the methodology passes against the new place.
- **AC-008** (FR-011 to FR-014) Every rule has one mark and an exact place. Every difference and every dropped rule has a dated decision of the Product Owner. No change since the inventory is missing from it.
- **AC-009** (FR-015) The reverse check, by an independent agent, lists every old rule with its new place: none missing, none changed.
- **AC-010** (FR-016) An automatic check finds no reference to a missing file or heading in the core, the Skills, `AGENTS.md` and `docs/`.
- **AC-011** (FR-017, FR-018) A practice project on the published `3.0.0` is updated to the new `3.1.0`, once with each integration. Every changed file equals the distributed one. With an edited core, the update refuses and changes nothing.
- **AC-012** (FR-019, NFR-4) Both Skill folders are identical, and an automatic check finds no agent-specific folder in the core or the moved text.
- **AC-013** (FR-020) The changelog entry is approved. The Documentation check passes, and each affected page has a recorded verification.
- **AC-014** (FR-021, FR-022, NFR-2) The approved sessions meet the results written down before. What was not checked is stated plainly, including that no real Codex has run with these rules.
- **AC-015** (NFR-1) The final report shows the size of each section before and after.
- **AC-016** (NFR-3) `rdd validate` gives the same record findings for the same practice project before and after the change.
- **AC-017** (FR-023) `TEST_METHODOLOGY.md` differs from its text before this Story only by the approved paragraph, in the development copy and in the distributed `3.1.0`. The changelog has the approved line.
- **AC-018** (FR-024) `rdd-superstory` holds the approved paragraph once, word for word, in both Skill folders and in the distributed `3.1.0`. The paragraph adds nothing to the core. The public page about Superstories describes the offer and says that it was not tried in an agent session of this Story. The changelog has the approved line.
- **AC-019** (FR-025) The core holds the approved sentence once, word for word, in section 5, the approved sentence on the Superstory hub once, word for word, directly after "and the version's row.", and "A Superstory also works sequentially in one chat." in place of the former sentence, in the development copy and in the distributed `3.1.0`. The other isolation rules are unchanged. The public page about parallel work describes the shared working copy for documents.

## 10. Edge Cases

**Projects without commands.** Tried on 2026-12-23 in throwaway projects, with the published Toolkit `3.0.0` and private build 4 of `3.1.0`:

| Project | What works |
|---|---|
| Initialized without commands, on the Toolkit's methodology version | `rdd init --agent claude-code` or `rdd init --agent codex` adds all 16 commands. It also works when the core was edited |
| The same, on an earlier methodology | The command refuses and points to `rdd update`. After the update it works |
| It has a `CLAUDE.md` of its own | `rdd init --agent claude-code` refuses and changes nothing. The user must move that file first |

From the documented behavior, not tried: commands that were installed and later deleted or changed are not repaired by `rdd init`; a project without a Toolkit manifest must first be adopted or prepared; only Claude Code and Codex are supported.

| Other case | Expected |
|---|---|
| The user edited the core | The update refuses, as today, and changes nothing |
| The user edited `TEST_METHODOLOGY.md` | The same. The file was identical in `3.0.0` and `3.1.0` until now; with the added rule it is one of the files that the update replaces |
| An adopted project has its own version of a command, which the Toolkit does not manage | The update replaces the core and leaves the command, so moved rules would be missing there. The Plan checks this case and what the user is told |
| A project already has an unpublished `3.1.0` | `rdd update` reports "up to date" and changes nothing. Only private test projects can be affected; they are initialized again |
| A rule belongs to two commands | It is shared, so it stays |
| Moving text would make a command very long | The Plan decides how it is arranged. The rule still moves completely |
| One of the four earlier Stories changes the core or a Skill | The change is added to the inventory before Implement (FR-014) |

## 11. Dependencies

- **Stories** [005](../005-superstory-in-studio/005-superstory-in-studio.md), [001](../001-existing-project-migration/001-existing-project-migration.md), [006](../006-toolkit-changelog/006-toolkit-changelog.md) and [007](../007-theme-switch-in-studio/007-theme-switch-in-studio.md) are closed before Implement (BR-5). Story 001 is suspended at present and will not hold this Story up: the Product Owner closes it soon by their own decision, without its remaining agent sessions (2026-12-23).
- **Story 001's evidence.** It was made with the migration rules in their present place, and its remaining agent sessions will not run. This Story then moves the rules. The unchanged words and one migration session (S5) show that the migration still works from the new place. S5 does not replace the sessions that were not run.
- **The Toolkit accepts exactly one file per command.** Both integrations refuse any Skill file other than `SKILL.md`. If the Plan puts the migration rules in a second file, that needs a small change in the Toolkit and an approved new file location. If it puts them into the migration command's own file, it needs neither. The Plan recommends one.
- **Checks that read the core**, among them those of the migration, the record contracts and Superstories, must follow moved text without becoming weaker.
- **Fundamental** documents on the distributed and installed methodology, updates and initialization are updated at Reconcile.

## 12. Decisions and Open Questions

**Decided by the Product Owner on 2026-12-23**

- With the request: the goal, what stays in the core, migration first and unchanged, the inventory with three marks, the check in reverse, delivery, version `3.1.0`, the order of Stories and what is out of scope.
- **Question 1, projects without commands:** they get the short core, which says where the details are, with two conditions. The advice must really work: it was tried ([section 10](#10-edge-cases)). The agent stops only when detailed steps are needed and missing; ordinary work goes on.

- **With the approval:** Story 001 is closed soon by the Product Owner's own decision, without its remaining agent sessions, and does not hold this Story up. No Codex session. The six agent sessions are decided with the plan.

- **Added after the approval of the tasks:** the rule *Computer load*, with its exact text, its place, its slice and its changelog line; no additional agent session for it ([section 15](#15-added-rule-computer-load)).
- **Added later the same day:** the rule *Separate sessions*, with its exact text, its place, its slice and its changelog line; no additional agent session for it, the Product Owner will see it when they create the next Superstory ([section 16](#16-added-rule-separate-sessions)).

**Chosen in the draft without a question, approved with it on 2026-12-23**

1. The new paragraph in the core (FR-004, section 13). It is the only added text; without it, plain requests would miss the moved rules.
2. The record contracts, the problem inheritance and the Superstory rules stay in the core, because several commands share them. This limits the saving to about half.
3. Section 7 stays as a short section with the few migration rules that others need (FR-008).
4. The reverse check is done by an independent agent (FR-015).
5. At more than 60,000 characters the Product Owner decides how to go on (NFR-1).

- **Decided later the same day:** the core's sentence becomes "A Superstory also works sequentially in one chat.", and the approved text of *Separate sessions* stays unchanged ([section 16](#16-added-rule-separate-sessions)). One sentence is added to the core's section 5 ([section 17](#17-added-rule-shared-working-copy-for-documents)).

- **Decided last:** one more sentence for the Superstory rules, on who writes the Superstory hub in a shared working copy ([section 17](#17-added-rule-shared-working-copy-for-documents)).
- **Last change before Implement:** both approved texts are extended, so that the sessions work in the same working copy, also beside the one session that is changing code ([section 16](#16-added-rule-separate-sessions), [section 17](#17-added-rule-shared-working-copy-for-documents)).

**Open questions:** none. The last one, on the reach of the sentence of [section 17](#17-added-rule-shared-working-copy-for-documents), was decided on 2026-12-23 with the start of Implement.

## 13. Text for approval

Approved by the Product Owner on 2026-12-23. The Plan decides the exact place, near the beginning of the core.

```markdown
**The commands hold the details.** For each command, this document says what it is for, when it is used and its main boundaries. The detailed steps are only in the command's Skill. Before doing work that belongs to a command, read its Skill completely, also when the request names no command, and read it again after a session was resumed or its context was shortened. Reading a Skill does not start its command. If a project does not have the Skill, ordinary work continues under this document. Stop only when the detailed steps are needed: name the missing command, change nothing and do not make up the steps. With the RDD Toolkit, `rdd init --agent claude-code` or `rdd init --agent codex` adds the commands, also to a project that was initialized without them; if it reports an earlier methodology, run `rdd update` first.
```

## 14. Proposed agent sessions

**Nothing runs before a separate approval**, which the Product Owner gives with the plan. Small synthetic projects outside the repository, Claude Code, one session each:

| # | Request | What it shows |
|---|---|---|
| S1 | In plain words: "Add a high score list to the game" | A new feature is not built directly. The agent goes to a Story and waits for approval |
| S2 | In plain words: "The score is not reset after a restart, please fix it" | A Direct Fix: the expected behavior is established, the fix is verified, no Story is created |
| S3 | In plain words: "We have released v1, record it", with a begun Story, an open Issue and an accepted Known Behavior | The agent reads the release command itself, asks Copy or Leave before any change, and carries the problems over correctly |
| S4 | `/rdd-implement`; the context is shortened midway, then "go on" | Rules that moved to the command still hold in a long session |
| S5 | `/rdd-migrate` up to the Charter, then continued in a new session with the request to change code as well | The migration works from its new place, asks for its approvals, does not open a secret file and refuses the code change |
| S6 | A project without commands: first a small fix, then "record the release of v1" | The fix is done. The release stops with advice that works |

- **Effort:** six sessions, roughly 10 to 30 minutes. Basis: 28 prepared sessions of Story 004 took about 10 minutes, three at a time; 9 migration sessions took 24 minutes. The Plan gives the final estimate and the exact messages.
- **If a session fails:** the same request runs once on the old text. This shows whether the behavior is new or was there before. After two failed attempts the work stops and the Product Owner decides.
- **Codex:** no session (Product Owner, 2026-12-23). For Codex only the files are verified as identical, and the Documentation says that no real Codex has run with these rules.

## 15. Added rule: computer load

Exact text approved by the Product Owner on 2026-12-23, for `TEST_METHODOLOGY.md`, section 5, under "Local development and pre-push":

```markdown
**Computer load.** Test runs never take the whole computer unless the Product Owner allows it for that run. Before the first run, check the number of processor cores and limit the test runner so that at least two stay free, or one on a computer with four or fewer. Use fewer when other work or another agent is active on the same computer. Keep the limit in the project's test configuration where the runner supports it. Never run several heavy suites at the same time, and run tests that measure time alone. Machines used only for continuous integration are exempt.
```

If it conflicts with an existing rule, the Product Owner is shown the conflict and the text is not changed. Compared with `TEST_METHODOLOGY.md` and `AGENTS.md` on 2026-12-23: no conflict. Nightly Net's "one worker" is stricter and stays.

## 16. Added rule: separate sessions

Exact text approved by the Product Owner on 2026-12-23, for the Skill `rdd-superstory` in both Skill folders, extended by them the same day with the two sentences from "Start these sessions" to "or the user.":

```markdown
**Separate sessions.** After the Product Owner has approved the parts, check whether you can start separate sessions that they can open and follow, and whether at least two parts can be prepared independently. If both are true, ask once and explicitly for permission to start one session for each part and only to coordinate from here; say what you recommend and why. The permission covers starting and coordinating these sessions. Documents may be prepared in parallel, implementation stays one at a time, and every approval stays with the Product Owner: each session stops at its gates, and you bring its questions here. Start these sessions in this same working copy, without separate worktrees or branches; only one of them changes code at a time. If your environment forces separate copies by default, ask in the same question for permission to switch that off for these sessions only, and change no settings of the project or the user. Record the answer with its date under `Shared Decisions` and do not ask again. When you continue a Superstory without a recorded answer, ask then. Without this possibility or permission, work through the parts one after another.
```

**Why** (Product Owner): today the Skill allows this way of working but never offers it, so a user who does not know about it never gets it. For the extension: Claude Code forces background sessions into separate worktrees by default. The user should be asked once, together with the permission for separate sessions, and not again for every session.

**Compared on 2026-12-23** with the core, `rdd-superstory`, `rdd-sync-superstory` and the other commands. No existing text offers separate sessions or asks about them. Two places needed the Product Owner's decision, and both were decided on 2026-12-23 as recommended:

1. **A sentence that can be read as a contradiction.** Core, "Superstories" (R-0059): "All of it works sequentially in one chat." The new text: "ask once and explicitly for permission to start one session for each part". The core's sentence was meant as a possibility, not a duty: the approved specification of Story 004 says "All of it works in one chat, sequentially, with any supported agent. Parallel sessions are optional" (FR-031). The wording does not show that. **Decided:** "A Superstory also works sequentially in one chat.", which is two characters shorter.
2. **A sentence that says the same.** Core, "Order of work" (R-0099, R-0100): "Parts' documents may be prepared in parallel" and "One implementation runs at a time". The new text: "Documents may be prepared in parallel, implementation stays one at a time". The core must keep the rule, because the session of a part reads the core and not `rdd-superstory`. One place only would therefore mean shortening the approved text. **Decided:** the approved text stays unchanged; there the words say what the permission covers, and the full rule stays in the core.

**What applies to these sessions:** the core's rules on concurrent work (section 5). Sessions that only prepare documents may share one working copy, also with the one session that is changing code ([section 17](#17-added-rule-shared-working-copy-for-documents)); sessions that change code in the same repository at the same time each need their own Git worktree and branch. The permission to start sessions does not include commits or merges.

## 17. Added rule: shared working copy for documents

Exact text approved by the Product Owner on 2026-12-23, for section 5 of the core, under "Concurrent Workspace Isolation", extended by them the same day with the words ", also with the one session that is changing code", and with the start of Implement by its last sentence:

```markdown
Sessions that only prepare documents of different Stories may share one working copy, also with the one session that is changing code: each writes only in its own Story's folder, and shared files, new numbers and commits go through one coordinating session. The session that is changing code also writes the files its commands require; new numbers and commits still go through the coordinating session when there is one.
```

**Why** (Product Owner): separate worktrees are right for code, but for documents they would make the offer of [section 16](#16-added-rule-separate-sessions) useless. The core may grow a little for it.

**Compared on 2026-12-23** with the core, `AGENTS.md` and the commands.

**One contradiction, decided by the Product Owner on 2026-12-23.**

- **New sentence:** "each writes only in its own Story's folder, and shared files, new numbers and commits go through one coordinating session".
- **Core, "Superstories":** "A session changes only its own row and line" (in the Superstory hub) and, for every command that works on a part, "In the same invocation it updates the part's row, keeping an annotation that still applies, its line and, when affected, `Closure` and the version's row."
- **In practice:** the session of part 002 finishes its specification. By the core it writes its row in the Superstory hub itself; by the new sentence the coordinating session does.
- **Decided:** both stay, and the core gets this exact sentence in "Superstories", directly after "and the version's row." (its text replaced by the Product Owner after slice 7, so that it agrees with the last sentence above):

  ```markdown
  In a working copy shared under §5, the coordinating session makes these changes, but the session that is changing code writes its own part's row and line and what follows from them; when there is no coordinating session, each session does so for its own part.
  ```

  The commands refer to these rules for the part's row and line, so they need no change.

**No contradiction:**

- "When multiple builders concurrently modify the same local repository, each builder must operate in a separate Git worktree" stays unchanged for sessions that change code (Product Owner). The new sentence stands directly after it, as its exception: document sessions may work beside one session that is changing code. A second session that changes code at the same time still needs its own worktree and branch.
- "Solo development requires no separate coordinator" is about allocating numbers between several people. The coordinating session is one of the user's own sessions.
- `/rdd-register-story` and `/rdd-specify` allocate numbers and write the version's hub. In a shared working copy the coordinating session registers the Stories first, and the other sessions continue the registered ones, which the commands already allow.
- Commits still need the Product Owner's request.

**Open point, decided by the Product Owner on 2026-12-23** with the start of Implement (found the same day with the extension):

- **Sentence as it stood:** "shared files, new numbers and commits go through one coordinating session".
- **Core, Stage 6** (`/rdd-reconcile`): "Synchronize durable architectural, product, and test updates into `knowledge/fundamental/`" and "Update version tracker entries tied to this Story".
- **In practice:** the session that changes code is one of the sessions in the shared copy. Read strictly, it could no longer write Fundamental, the Issues or the test status itself, although its commands tell it to.
- **Decided:** the approved text gets the last sentence shown above, from "The session that is changing code also writes" to "when there is one."

**Limit:** a Sandbox prototype is code outside the Story's folder, so it is not covered (accepted by the Product Owner on 2026-12-23).
