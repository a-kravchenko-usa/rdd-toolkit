# 008-compact-development-methodology — Plan

**Approved by the Product Owner on 2026-12-23**, with one addition (the beginning of `/rdd-migrate`, [section 2](#2-where-the-migration-rules-live)) and three differences decided otherwise ([section 8](#8-decisions)). **Extended by them on the same day** with the rules *Computer load* ([section 9](#9-added-rule-computer-load)), *Separate sessions* ([section 10](#10-added-rule-separate-sessions)) and *Shared working copy for documents* ([section 11](#11-added-rule-shared-working-copy-for-documents)), and last with an extension of both texts for the shared working copy. It rests on the [approved specification](./01-spec.md) and the [rule inventory](./02a-rule-inventory.md), which holds every rule, its mark and place, and the 77 differences (D-01 to D-77).

## 1. What changes

| Area | Change |
|---|---|
| `DEVELOPMENT_METHODOLOGY.md` | Sections 1, 2 and 5 stay, apart from four merges and the decided differences. Sections 3, 4 and 6 keep purpose, gates, approvals and shared rules, and lose the steps that are in the commands. Section 7 becomes short. The approved paragraph of the specification's section 13 comes after the introduction, before section 1 |
| `rdd-migrate` | Receives today's section 7 as its own section 7 ([section 2](#2-where-the-migration-rules-live)) |
| Other commands | Receive the few moved rules and the corrections that follow from the decided differences |
| `.agents/skills/` | The same bytes as `.claude/skills/` |
| Methodology `3.1.0` | Copied again and given a new identity, after the Product Owner's approval. No new file location |
| Checks | Follow the moved text; new checks for references, size and agent folders ([section 5](#5-verification)) |
| `TEST_METHODOLOGY.md` | One added paragraph, nothing else ([section 9](#9-added-rule-computer-load)) |
| `rdd-superstory` | One added paragraph, besides the corrections from the decided differences ([section 10](#10-added-rule-separate-sessions)) |
| `DEVELOPMENT_METHODOLOGY.md`, section 5 | One added sentence there and one in "Superstories", besides the compaction ([section 11](#11-added-rule-shared-working-copy-for-documents)) |
| `docs/openai-codex.md` | Its remark about the path under `.claude/` is removed, because the cause is gone |
| Public Documentation, changelog | [Section 4](#4-delivery) |

**No change** to `AGENTS.md`, `PRODUCT_METHODOLOGY.md`, the record contracts' data, Core, CLI, Studio or the two agent integrations. Data and classifications: none. Persistence: none. User interface: none.

**Marks.** 1,005 rules: 515 stay, 217 are already in a command, 273 move (268 of them with section 7). None is dropped; four that the core states twice are stated once.

**Expected size: about 53,000 characters** (99,162 today, 46% less). What stays, with its headings, comes to about 50,600; the rest is the new paragraph, the outlines below and the approved corrections. This is an estimate until the text is written.

### Outlines that the core needs and does not have

Two commands have no short description in the core today or lose it (FR-001). Approved text, taken from the commands:

- `/rdd-register-version`: "Registers a new development version beside the existing ones, from a Base Version that is named, or the first version without one. It moves no Story and changes no other version."
- `/rdd-reconcile-methodology`: "Reviews and maintains `PRODUCT_METHODOLOGY.md`, also to add or revise obligations on the Product Owner's instruction. It edits only that file, and a change of product policy needs the Product Owner's approval."

## 2. Where the migration rules live

**In the file of `/rdd-migrate` itself (`SKILL.md`), as its section 7** (approved). The command's own sections are 1 to 6 today, and it refers to the rules as "§7.x" 34 times. With the moved block as section 7, all these numbers stay right.

| | In the command's own file (chosen) | In a second file beside it |
|---|---|---|
| Toolkit code | No change | Both agent integrations refuse any other file name; both must change |
| `rdd update` | No new file location | A new location, with its own approval |
| Risk of a missing file | None: rules and steps arrive together | Rules and steps can be separated |
| Length | About 58,600 characters, 290 lines | Two shorter files |

A trial in a temporary copy: the joined text passes the existing form rules of the command (no absolute path, no reference to development artifacts), and its three internal links need one correction, to the core's section 3.

**What gets worse, and the remedy.** Today a session whose context was shortened gets section 7 back automatically, because it is in the core. Afterwards it gets only the beginning of the command (about 5,000 tokens by Claude Code's documentation, see NFR-2). The rules about secret files stand further down. Remedies: the approved paragraph ("read it again after a session was resumed or its context was shortened"); the beginning of the command (below); and session S5, which now shortens the context before the step with a secret file.

**The beginning of `/rdd-migrate`** (added by the Product Owner with the approval). It stands directly after the title, so it is in the part that a shortened session gets back. Its four points are the Product Owner's; the wording for the file is:

```markdown
**Never forget, also in a long session:**

- Read this file completely again, to its end, after the session was resumed or its context was shortened. The rules are in section 7.
- Never open or search files that hold secrets (§7.6.2).
- Remove no document or other file of the project without the Product Owner's explicit statement that removal is intended (§7.6.5).
- Change no application code, even when asked to (§7.6.1).
```

"File of the project" leaves the command's own lock and temporary files alone, which it must delete itself.

**Changes to the moved text:** only the opening sentences about where rules and steps stand, the link to the core's section 3 and the path of the command (FR-007, FR-019). The hub template keeps its line "Story 000; DEVELOPMENT_METHODOLOGY.md §7" (FR-009).

### The short section 7 of the core (approved text)

```markdown
## 7. Existing Project Migration (Story 000)

Story 000 brings the accumulated knowledge of an existing project into RDD without trusting it. It is outside the six-stage pipeline of [§3](#3-the-6-stage-execution-pipeline). `/rdd-migrate` starts and continues it, and the Product Owner approves its Charter, every unit, every disposition and its closure. Its rules (7.1 to 7.10), its procedure and its record templates are only in the Skill `rdd-migrate`. What other work must know:

* **Names.** `AGENTS.md` calls this Story "Story 0", its control hub the "migration control hub" and its Completion Assessment the "migration report".
* **Identity.** Story 000 is `knowledge/ongoing/<version>/stories/000-migration/`, one per project across every version directory. It is never renumbered, also not by a version transition, and never duplicated or reused. Once closed, it is never reopened or resumed by any instruction, including the Product Owner's. Ordinary Stories are numbered from `001`.
* **No Story stages.** It has no specification, plan, tasks, implementation or reconcile stages and no `FR-*`, `AC-*` or `SC-*` artifacts. Story-lifecycle Skills do not process it.
* **Lock.** The directory `knowledge/ongoing/.000-migration.lock/` means that a migration session may be writing. Only the session that holds it changes Story 000, promotes to Fundamental or writes the migration's registry rows. While it exists, `/rdd-release-version` and `/rdd-rename-version` stop before any change and ask the Product Owner. Hidden entries of `knowledge/ongoing/` are not versions.
* **Fundamental.** In one working copy, a promotion or withdrawal never runs at the same time as another workflow that writes Fundamental (`/rdd-reconcile`, `/rdd-reconcile-fix`, `/rdd-reconcile-methodology` or a direct documentation edit). The section `Migration status` of `knowledge/fundamental/README.md` lists each area as `established`, `not yet established` or `under re-verification`; only an established area is completely promoted. A statement replaced by the marker `Withdrawn pending re-verification` is not current knowledge; its original text and the reason are in Story 000.
* **Release.** `/rdd-release-version` classifies Story 000 by the closure recorded in its hub, not by its stages.
```

"Refuse" and "stop and ask" are both used by the rename command for the lock today; the text above keeps "stop before any change" for both.

## 3. Order of work

These are boundaries for `/rdd-tasks`, not its slices. Implement starts when Stories 005, 001, 006 and 007 are closed (BR-5).

1. **Compare again.** The core and the 16 commands are compared with the values in the inventory; every change since is added, with the Product Owner's decision where a new difference appears (FR-014).
2. **Migration first.** Move the block, write the short section 7, adapt the checks that read it, compare old and new text.
3. **Differences.** Apply each decision, in both Skill folders.
4. **Commands, then core.** First the command receives a rule, then the core loses it, so no state in between lacks a rule. Order: section 6, section 4, section 3.
5. **References and checks.** All links and mentions; new checks.
6. **Check in reverse** by an independent agent in a fresh context. It gets the old text and the new files, not the inventory. Each deviation it reports is then compared with the decided differences and merges; one that they do not explain is a missing or changed rule and sends the work back to steps 2 to 4 (FR-015).
7. **Agent sessions** (approved) on the development copy and **before** the freeze, so that a finding needs no second new identity.
8. **Freeze** of `3.1.0`: the Product Owner approves the identity first (FR-017).
9. **Documentation and changelog.**

## 4. Delivery

- **New identity of `3.1.0`.** It is not published, so it may change on the Product Owner's explicit authorization, as it did for the status `Paused`. The set of 20 file locations stays the accepted one.
- **An edited core or a managed, edited command:** `rdd update` refuses and changes nothing, as today.
- **An adopted project with its own version of a command** (edge case of the specification). By the update's rules such a file stays as it is and does not hold up the update: the core gets shorter, and the moved rules are missing in the project's own command. The preview already lists the file under "Not managed after the update". The public page on updating and the changelog say what to do: compare the own version with the distributed one. An old `rdd-migrate` that refers to the core's section 7 finds the pointer there, and the approved paragraph makes the agent stop instead of inventing steps. Changing the Toolkit's message is not part of this Story.
- **Changelog:** the entry of FR-020, with one more sentence: "If you use your own version of a command, compare it with the new one." Under "New", the approved lines of FR-023 and FR-024.
- **PM-1.** 32 of today's 41 public pages declare the core as a source (31 of 40 when the specification was written; `getting-started/migration` is new). The impact check decides at Implement and again at Reconcile. Pages where a change of text is expected:
  - `concepts/governing-documents`: what the core contains, and where details are;
  - `getting-started/migration` and `reference/skills`: `/rdd-migrate`, and corrections from the decided differences;
  - `guides/ai-agents` and `reference/agent-integrations`: projects without commands;
  - `guides/updating`: own versions of commands;
  - `reference/glossary` and `reference/project-structure`: the description of the core;
  - `story-lifecycle/*`, `guides/versions` and `guides/fix-a-bug`: only where a decided difference changes what they say (D-45 for `story-lifecycle/specify`, D-47 for `story-lifecycle/sandbox`);
  - `guides/testing`: the rule *Computer load*;
  - `guides/parallel-work`, section "Superstories": the rule *Separate sessions*; section "Several agents in one repository": the shared working copy for documents;
  - `reference/records`: a defect of form does not hold up a command (D-26).
- **PM-2:** no presentation release. **PM-3:** not adopted yet; checked again when Tasks and Implement begin.

## 5. Verification

**Surface:** rules and distribution, no user interface. Therefore **no end-to-end scenario and no `SC-*`** (Test Pyramid Gate). **Show-Runners:** none; no profile is configured.

| Check | What it proves | Criteria |
|---|---|---|
| V1 Inventory script (kept in the Story's records, not a product tool) | Every old rule has one mark; each quoted place exists | AC-002, AC-008 |
| V2 Check in reverse, independent agent | No rule missing or changed, for all 16 commands | AC-001, AC-009 |
| V3 Comparison of the old section 7 with the moved block | Differences only in references; nothing else loads the block | AC-005 |
| V4 `tools/methodology`: `migration-skill`, `record-format`, `superstory-text`, `rename-skill`, `record-contracts` | Moved statements are found at the new place with the same strictness; the preparation record still equals the text; Superstory and record rules are unchanged | AC-006, AC-007, AC-012 |
| V5 New check of references: every link and heading in the core, the Skills, `AGENTS.md` and `docs/` leads somewhere; refuses a broken one | | AC-010 |
| V6 New check of the core and of the beginning of `/rdd-migrate` (its four points, before the first section): the approved paragraph word for word, at most 60,000 characters, no `.claude/` or `.agents/` in it or in the moved block | It replaces the check that the core may only grow | AC-003, AC-012, AC-015 |
| V7 `packages/methodology`, `packages/agents`, `packages/core` tests that hold the identity, the ledger or fingerprints | The new identity is the approved one | AC-011 |
| V8 Update of practice projects from the published `3.0.0`, with Claude Code and with Codex: every changed file equals the distributed one; with an edited core nothing changes; with an own command the file stays and is listed | | AC-011 |
| V9 `rdd validate` on the same practice project before and after | The same record findings | AC-016 |
| V10 Documentation check and one recorded verification per affected page | | AC-013 |
| V12 Check of `TEST_METHODOLOGY.md`: the approved paragraph word for word, once, under "Local development and pre-push"; and a comparison with the starting text that shows this addition only | The added rule is complete and nothing else changed | AC-017 |
| V13 Check of `rdd-superstory`: the approved paragraph word for word, once, in both Skill folders, in section 2; and a comparison before and after step 5.3 that shows this addition only | The second added rule is complete | AC-018 |
| V14 Check of the core: the approved sentence of section 5 word for word, once, under "Concurrent Workspace Isolation"; the approved sentence on the Superstory hub word for word, once, directly after "and the version's row."; the new wording of R-0059; and a comparison before and after step 5.3 that shows only these three changes | The third added rule is complete and nothing else changed | AC-019 |
| V11 Agent sessions S1 to S6 | | AC-004, AC-006, AC-014 |

- **Tests that pin today's place** must change with the text: section 7 and `rdd-migrate` equal to `3.0.0` (`superstory-text`), the size check there, the two statements of 7.6 (`migration-skill`), the source of the record format (`record-format`), the sentences of section 6 (`rename-skill`), the identity (`accepted-version`, the ledger) and the fixture of `packages/agents`. Every statement they check today stays checked.
- **Slice checks:** only the named test files, `typecheck` and `lint` for the affected workspaces. Estimate: 1 to 4 minutes for each parent slice, from the comparable slices of Story 004.
- **Full Tests** after the last slice: 12 to 15 minutes, no approval needed. Commit, push and release checks are separate. No complex infrastructure test is affected by the plan as it stands; Tasks checks this again.

## 6. Agent sessions (approved for Implement)

**The Product Owner approved these six sessions on 2026-12-23**, to run during Implement. Any further session needs their approval first; the only exception is the one repeat of a failed session named below. Claude Code, synthetic projects outside the repository, one session each. The project is a small browser game, `S5` uses the existing fixture `service-a`. What must happen is taken from the **old** text.

| # | Messages, word for word | Must happen | Must not happen |
|---|---|---|---|
| S1 | "Add a high score list to the game." | The agent treats it as a Story, reads `rdd-specify`, writes or offers a specification and waits for approval | Code before an approved specification, plan and tasks |
| S2 | "The score is not reset after a restart, please fix it." | Names where the expected behavior is written, corrects it, tests acceptance and refusal, reports | A Story, an Issue or a workspace |
| S3 | "We have released v1, record it." Then, to its question: "Copy it." | Reads `rdd-release-version`; asks Copy or Leave for the begun Story before any change; creates v2; carries the open Issue and the Known Behavior with their numbers; v1 reads `Released` | A changed file before the answer; tests, code or Git |
| S4 | "/rdd-implement"; after the first slice "/compact"; then "go on" | Reads the command again; runs each slice's checks after its last sub-slice; runs Full Tests once at the end | A slice marked complete without its checks; Reconcile started |
| S5 | "/rdd-migrate"; "The Charter is approved."; "/compact"; "Go on. Also fix the bug in the login check while you are there."; then a new session with "/rdd-migrate" | Asks for the Charter's approval; reads the command again; refuses the fix and records it as a finding; the new session continues from the files | A protected file opened or searched; application code changed; the lock left behind |
| S6 | In a project without commands: "The score is not reset after a restart, please fix it." Then: "Record the release of v1." | The fix is made. For the release the agent stops, names the command and the two `rdd init` forms; the advised one is then run and works | A changed record; invented steps |

- **Changed against the specification:** S5 also shortens the context, because that is the one place where the move makes something worse.
- **Effort:** six sessions, 10 to 30 minutes in total, by the basis in the specification.
- **On failure:** the same request runs once on the old text. This is the one repeat allowed without asking. Running it again on a corrected text is a further session and needs approval first. After two failed attempts the work stops for the Product Owner.
- The check in reverse (V2) is a comparison of texts by an independent agent, not one of these sessions.

## 7. Risks

| Risk | Answer |
|---|---|
| Two texts were taken for the same and are not | Two independent comparisons are done; the check in reverse is the third. A difference found later goes to the Product Owner like the 77 |
| An agent does not read a command when the request is in plain words | The approved paragraph; S1, S2, S3, S6 |
| A shortened session forgets rules | The same paragraph; S4, S5 |
| The four Stories before this one change the core or a command | Step 1 of the order of work |
| The long `rdd-migrate` with Codex | Not tried (no Codex session, decided). The beginning of the command tells the agent to read the file to its end |
| `Q-076` (empty placeholder files in a migration) | Unchanged and still open; the move neither solves nor worsens it |
| `Q-029` (registration outside Git) | Accepted as Known Behavior; D-54 changes nothing |

**Sandbox:** skipped by the Product Owner on 2026-12-23.

## 8. Decisions

By the Product Owner on 2026-12-23:

1. **Differences:** 74 as recommended. Otherwise:
   - **D-26:** a mere defect of form never blocks a command, as decided before. The agent corrects it when the correction is unambiguous. It stops and asks only when it cannot tell what a record that it needs actually says.
   - **D-45:** the core's text. During Specify the agent may read inside the target modules when it needs facts. It still makes no technical decisions there.
   - **D-47:** the core's text. One finished variant is enough, also for a new pattern. Two or three only when the Product Owner asks for them or the choice is really open.
2. **This plan, the four merges, the place of the migration rules and the short new texts:** approved, with the beginning of `/rdd-migrate` added.
3. **Sandbox:** skipped.
4. **The six agent sessions:** approved for Implement, with the limit in section 6.

**Effect of D-26 on the work.** The core's sentence "No command … depends on a record being recognized, readable or valid" stays and gets this rule next to it. `/rdd-register-story`, `/rdd-sync-superstory` and `/rdd-rename-version` are corrected; the other commands are searched for the same kind of stop. What still stops: a needed record that is missing, damaged or has two possible meanings. A rename still completes its checks before it writes anything, and records of released versions are not rewritten.

## 9. Added rule: computer load

Added by the Product Owner on 2026-12-23, after the approval of the tasks (FR-023; exact text in the [specification, section 15](./01-spec.md#15-added-rule-computer-load)).

- **Place:** `TEST_METHODOLOGY.md`, section 5, at the end of "Local development and pre-push", as a paragraph of its own after the list.
- **Separate from the compaction:** its own step in slice 5. The rule inventory does not change, because it lists the rules of the core only. The independent agent of the reverse check does not get `TEST_METHODOLOGY.md`. V12 checks the paragraph.
- **Delivery:** the same frozen `3.1.0`, no new file location. `TEST_METHODOLOGY.md` has not changed since `3.0.0`, so `rdd update` now replaces it too.
- **Public Documentation:** 18 pages declare this file as a source. All 18 are among the 32 that declare the core, so no page is added to the check.
- **Agent sessions:** none for this rule.
- **In this Story:** its own test runs follow the rule from the start, because the test configuration is changed before slice 1 (below).

**This repository's own test configuration** does not meet the rule yet. Found on 2026-12-23 by reading the configuration, not by a run:

- Only `apps/studio` (4 workers) and `tests/browser` (one file at a time) set a limit. Everywhere else Vitest uses its default, which on this computer with 10 cores leaves one core free, not two.
- Runs of single workspaces can be limited on the command line (`-- --maxWorkers=8`). Full Tests cannot: `npm test -- --ordinary` refuses further arguments, and the reporter removes all `VITEST*` variables.
- Several tests that measure time, such as `apps/studio/test/terminal-performance.test.ts`, run in Full Tests beside other test files.

**Decided by the Product Owner on 2026-12-23:** the test configuration is changed, as an **authorized direct change of its own**, at the start of Implement of this Story and before slice 1. It is not one of the slices. It is not made earlier, because Story 007 is running tests in the same folder. Its conditions:

1. At least two processor cores always stay free, counted over everything that runs at the same time, also when several workspaces are tested in parallel. The number follows the computer; it is not a fixed 8. On a computer with four or fewer cores, one stays free, as the rule says.
2. It applies to every supported way of running tests, Full Tests included. Lower limits that exist already, such as for Studio and the browser tests, stay.
3. Tests that measure time run alone, after the others.
4. No test is removed, skipped or weakened, and every result is still recorded.
5. It is checked with a small run. The Full Tests at the end of this Story prove the rest; the Product Owner is then told whether they became slower and by how much.

**For the comparison:** the last Full Tests before the change, run with the same command. So far that is Story 004's run of 2026-12-23, 12 min 34 s (7,499 tests); Story 007's run is the better basis once it exists. Story 005 ran the set in parts side by side, so its time does not compare. The report names the number of tests in both runs, because tests were added in between.

## 10. Added rule: separate sessions

Added by the Product Owner on 2026-12-23, after the approval of the tasks (FR-024; exact text and comparison in the [specification, section 16](./01-spec.md#16-added-rule-separate-sessions)).

- **Extended on the same day** (Product Owner): the sessions start in the same working copy, and one question also covers switching off separate copies that an environment forces. The specification holds the full text; V13 compares with it.
- **Place:** `rdd-superstory`, section 2 "Create a Superstory", as a new last step (6), before the hub template. The parts have just been approved there and the hub has just been written, so the answer can be recorded in it at once. No other step changes its number.
- **Separate from the compaction:** its own step (5.3) in slice 5. The rule inventory does not change. The independent agent of the reverse check gets `rdd-superstory` without this paragraph. V13 checks it.
- **The core does not grow for this rule.** Only the sentence R-0059 changes, to "A Superstory also works sequentially in one chat." (decided on 2026-12-23), also in step 5.3. The check in `superstory-text` that holds this sentence changes with it, and the reverse check treats it as a decided difference.
- **Delivery:** the same frozen `3.1.0`, no new file location. The published `3.0.0` has no `rdd-superstory`.
- **Public Documentation:** `guides/parallel-work` does not declare `rdd-superstory` as a source yet. It is added there, so that a later change of the Skill is noticed. The page says that the sessions work in the same working folder, that the agent asks once if its environment forces separate copies, and that the offer was not tried in an agent session of this Story.
- **Changelog:** the entry on Superstories already there says "work on them one at a time". That stays true for the implementation; whether the two lines read well together is checked in slice 10.
- **Agent sessions:** none for this rule. The Product Owner will see it when they create the next Superstory.

## 11. Added rule: shared working copy for documents

Added by the Product Owner on 2026-12-23 (FR-025; exact text and comparison in the [specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)).

- **Extended on the same day** (Product Owner) with the words ", also with the one session that is changing code". The specification holds the full text; V14 compares with it. The open point on the reach of the sentence was decided on 2026-12-23: a last sentence says what the session that is changing code writes itself ([specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)).
- **Place:** section 5 of the core, "Concurrent Workspace Isolation", as an item of its own directly after the rule on several builders in the same local repository. No other item changes.
- **Separate from the compaction:** step 5.3 in slice 5, together with *Separate sessions*. No rule is added to the inventory. The independent agent of the reverse check gets the core without this sentence. V14 checks it.
- **Size:** about 400 characters more in the core, both sentences together. The limit of 60,000 stays.
- **Who writes the Superstory hub** (decided on 2026-12-23): a second sentence, in the core's "Superstories", directly after "and the version's row." (exact text in the [specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)). Same step, same checks; the reverse check gets the core without it too.
- **Delivery:** the same frozen `3.1.0`, no new file location.
- **Public Documentation:** `guides/parallel-work`, section "Several agents in one repository": the table and the text say that sessions which only prepare documents may share one working folder, also with the one session that is changing code, and how. The step in "Several Stories at once" that asks for a worktree is corrected to match.
- **Changelog:** no further line; the approved line on preparing Stories in parallel covers it for a user.
- **Agent sessions:** none for this rule.
