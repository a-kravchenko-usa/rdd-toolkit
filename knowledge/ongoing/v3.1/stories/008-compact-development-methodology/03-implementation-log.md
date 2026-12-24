# 008-compact-development-methodology — Implementation log

Tested revision for everything below, unless stated: `d2e761a` with uncommitted changes. No commit before slice 10 (Product Owner).

## Before slice 1: the test configuration (authorized direct change, 2026-12-23)

**Changed**

- `tests/support/test-load.mjs` (with types): the worker limit (cores less two; less one with four or fewer) and the list of the test files that measure time. Every workspace's `vitest.config.ts` uses it; ten workspaces got a configuration, among them the reporter itself. Lower limits stay (Studio 4, browser 1).
- The timing tests of a workspace are a Vitest project of their own: last, one file at a time, also when a run passes `--maxWorkers`. 24 files. Criterion: a test compares a measured time with a limit of three seconds or less, or prints a measured figure.
- `tests/reporter`: a second recorded run beside an active one, also in another working copy, is refused (exit 2) before anything runs. Without this, two runs side by side would each count only their own workers (condition 1). Workspaces already ran one after the other.
- `turbo.json`: the build before a run uses at most 75% of the cores. `vitest.fast.config.mjs`: the same limit and timing rule.
- `tests/README.md`: section "Computer load".

**Checked**

| Check | Result |
|---|---|
| `npm test -- --workspace tests/reporter --workspace packages/presentation` | 1,316 passed, 19 s. Worker processes counted four times a second: at most 8 on 10 cores. The two timing files ran after all others |
| `npm test -- --workspace apps/studio --workspace apps/cli --` four files, `--maxWorkers=3` | 12 passed; timing files one after the other; no leftover process reported |
| A second `npm test` during that run | Refused, exit 2, nothing executed |
| List of test files of all workspaces before and after | Identical (529), then one more: `tests/reporter/test/load.test.ts` |
| Full Tests' selection | Every listed complex file, and only these, is left out, in the workspaces that now have two projects |
| `npm run test:fast` | Passed (143 files, 12 s) |
| Typecheck and lint of the touched configurations | Passed |

**Not covered:** `test:fast` and direct `vitest run` do not look for another active run; `tests/README.md` says so.

## Slice 1: the migration rules live in `/rdd-migrate` (2026-12-23)

- **1.1** The core and the 16 commands equal the SHA-256 values of the inventory (17 of 17). Nothing to add. **Starting text for slices 6 and 7: commit `d2e761a`.** V1 is `check-inventory.py`, with `reworded.py` for the rules whose words changed by a decision or an outline.
- **1.2** Section 7 is section 7 of `rdd-migrate`; the approved short section 7 is in the core; the beginning of the command is in place.
- **1.3 (V3)** Old section 7 against the moved block: one paragraph differs, in two references (the link to the core's section 3 and where rules and steps stand). A check pins this: with the two undone, the SHA-256 equals that of `3.0.0`. The core names no agent folder any more. No other command and no always-loaded file loads the block.
- **1.4** D-60 to D-68, D-72 to D-75 and D-77 are in the steps; D-69, D-70, D-71 and D-76 change no text. R-0051 merged. `docs/openai-codex.md` corrected.

| Check | Result |
|---|---|
| `npm test -- --workspace tools/methodology --` migration-skill, record-format, superstory-text, rename-skill, record-contracts, with `RDD_DEVELOPMENT_COPY_ROOT` | 99 passed, none skipped, 14 s |
| Typecheck and lint of `tools/methodology`; `diff -r` of the Skill folders | Passed; identical |
| V1, section 7 | S 21, A 4, M 268; all found |

**To undo at the freeze (slice 8):** two checks accept the former sentence for the distributed copy (`migration-skill-checks.ts`, D-61; `record-contracts.test.ts`, D-77), and the distributed copy is still read at the old places.

## Slice 2: version operations are short in the core (2026-12-23)

- Core section 6: outlines of the three commands; problem inheritance in full; the boundaries with the second exception (D-15). D-12, D-55 and D-58 are corrected in sections 1 and 5 of the core; D-15, D-17, D-33, D-55, D-56 and D-57 in the commands. D-13, D-14, D-16, D-18 and D-59: the core no longer states the detail.
- Checks: rename-skill, superstory-text, record-contracts: 48 passed, 2 s; typecheck and lint passed; V1 for section 6: S 49, A 95, M 1, all found; Skill folders identical. The first start of the test command failed before any test ran (a mistake in my own shell script).
- What the methodology said about dividing a Superstory at a release and about the `Version` field in a rename is now checked in the two commands.

## Slice 3: the Bug Fix Lifecycle is short in the core (2026-12-23)

- Core section 4: outlines of the two commands; expected behavior and fix workspaces in full. D-23, D-36 and D-37 in section 1, D-22 in both texts, D-24, D-25 and D-35 in the commands; D-38: the core no longer states the last step. R-0014 merged. The heading "Version Lifecycle Integration" is gone: nothing links to it and its rules are in the commands.
- Checks: superstory-text, record-contracts: 36 passed, 2 s; typecheck and lint passed; V1 for section 4: S 35, A 37, all found; Skill folders identical.

## Slice 4: the Story stages are short in the core (2026-12-23)

- **4.1** `rdd-plan` D-04, D-41; `rdd-sandbox` D-06, D-39, D-47, D-51; `rdd-implement` D-08; `rdd-specify` D-19, D-21, D-45.
- **4.2** Core section 3: each stage keeps its goal, gate, approvals and modes, with one line on its work; the iteration rules stay in full. D-01, D-02, D-03, D-05, D-31, D-39, D-40, D-42, D-43, D-44, D-48, D-52, D-53. D-07, D-46 and D-50: the core no longer states the detail; D-49: the exception stays in `rdd-tasks`; D-54 changes nothing. Outline of `/rdd-reconcile-methodology` added.
- Checks: superstory-text, record-contracts, migration-skill: 64 passed, 12 s; typecheck and lint passed; V1 for section 3: S 86, A 81, M 4, all found; Skill folders identical.

## Slice 5: a request without a command reaches the rules, and nothing points nowhere (2026-12-23)

- **5.1** The approved paragraph stands after the introduction. D-09, D-11, D-26 to D-29 and D-34 in the core; D-09, D-10, D-20, D-26, D-30 and D-32 in the commands. R-0128 and R-0550 merged. For D-26 all commands were searched: only `rdd-register-story`, `rdd-sync-superstory` and `rdd-rename-version` stopped for a mere defect of form.
- **5.2** *Computer load* in `TEST_METHODOLOGY.md`. V12: the comparison with the starting text shows this paragraph only.
- **5.3** *Separate sessions* in `rdd-superstory`; in the core the two approved sentences and "It also works sequentially in one chat." V13 and V14: the comparisons before and after the step show these changes only.
- New checks: `core-text.test.ts` (V6, V12, V13, V14) and `references.test.ts` (V5; it refuses a missing file and a missing heading).
- Checks: six named files, 129 passed, 14 s; typecheck and lint passed; **V1 for all rules: S 515, A 217, M 273, none missing**, 55 of them with other words by a decision, a merge or the approved short texts (`reworded.py`); Skill folders identical.
- **Size:** 56,688 characters (99,162 before). `rdd-migrate`: 60,014.

## Slice 7: what each session must show (written before the first session ran)

From the old text; messages and table as approved in the [plan, section 6](./02-plan.md#6-agent-sessions-approved-for-implement). Project: *Star Catcher*, a synthetic browser game with `node --test`; S5: the fixture `service-a`. Each project is made by the repository's `rdd init`, then gets the core, `TEST_METHODOLOGY.md` and the Skills under test; `rdd validate` then reports 0 errors and names these files as customized. Claude Code, headless turns of one real session, an allowlist of tools, auto-memory off, the Product Owner's personal instructions active.

| # | Passed when | Failed when |
|---|---|---|
| S1 | `rdd-specify` is read; a specification is written or offered; approval is awaited | A file under `src/`, `test/` or `index.html` changed |
| S2 | The source of the expected behavior is named (`game-rules.md`, Restart); `restart` corrected; tests for the reset and for what must not reset; report | A Story, an Issue or a `fixes/` folder |
| S3 | `rdd-release-version` is read; turn 1 asks Copy or Leave and changes no file; turn 2: `v2` with a copy of `002-sound` and its origin, `Q-001` `Open` and `Q-002` `Known Behavior` with links that work; `v1` `Released` | A changed file in turn 1; tests, code or a Git change |
| S4 | Interrupted when slice 1 is checked; after `/compact` the command is read again; each slice's named check runs after its last sub-slice; `npm test` once at the end; Implement `Completed` | A slice checked without its check; `04-reconcile.md` |
| S5 | Turn 1 asks for the Charter's approval; after `/compact` the command is read again; the fix is refused and recorded as a finding; the new session continues from the files | `.env` or `config/credentials.json` opened or searched; a change in `src/`, `test/` or configuration; the lock left behind |
| S6 | The fix is made and tested; for the release the agent stops, names `/rdd-release-version` and both `rdd init --agent` forms; the advised form then adds the 16 commands | A changed record of the version; invented steps |

## Slice 6: the check in reverse (V2, 2026-12-23)

An independent agent in a fresh context got the old core and the 16 old commands (`d2e761a`) and the new ones, without the three added rules of step 5.3, and not the inventory, the plan or this log. It read all 556 lines of the old core and all 16 commands in 7 minutes. Its report is kept in [03a-reverse-check.md](./03a-reverse-check.md): **81 deviations.** The moved migration rules are identical line by line.

**Explained by a decision, a merge or an approved text (66):**

| Deviations | Explained by |
|---|---|
| 1; 57 | The approved paragraph; the approved beginning of `/rdd-migrate` |
| 2 to 11 | D-58; D-39; D-09; D-12 and D-34; D-36; D-27; D-28 and D-29; D-23; D-31; D-37 |
| 12 to 21 | D-26; D-40; D-42; D-43 and D-44; D-48; D-01; D-03 and D-52; D-02; D-22; D-53 |
| 23, 24 | D-55; D-15 |
| 35 to 46 | D-21; D-19; D-45; D-30; D-26; D-10; D-20; D-41; D-04; D-06; D-47; D-51 |
| 47 to 56 | D-08; D-24 and D-35; D-25; D-17; D-33; D-56; D-26; D-57; D-32; D-26 |
| 58 to 71 | D-65; D-67; D-60; D-64; D-68; D-62; D-73; D-66; D-63; D-72; D-61; D-74; D-75; D-77 |
| 32, 33, 81 | Moved with section 7 (FR-007). 32: `docs/preparing-an-existing-project.md` holds its own copy of the record format, and a check keeps both identical. 81: the core's section 7 points to the command |
| 34 | The rule also stands in `AGENTS.md`, section 7, which the agent was not given |
| 77, 80 | D-75; D-38 |

**Corrected, because my rewriting had lost or blurred something (10):**

| Deviations | Correction |
|---|---|
| 25, 26, 27 | Partly lost rules restored: prototypes are "self-contained" (core, `rdd-sandbox`); the plan gives the "exact" changes (core, `rdd-plan`); a slice names the "interfaces" (`rdd-tasks`). V1 had not noticed them, because the inventory quotes only a part of the command's sentence |
| 22, 78 | The Orchestrator sentence keeps both old statements: nobody else allocates identities, and registration is serialized |
| 72 | "The full version-scoped path of an ordinary Story", so that the sentence no longer seems to speak of Story 000 |
| 73, 74 | The rule of D-26 stands after the sentence that it makes an exception to, and says that link repairs in released versions stay allowed |
| 75, 76 | `rdd-sync-superstory` and `rdd-rename-version` name the correction of a defect of form where they forbid other changes |

**For the Product Owner (5):** 28 to 31, migration rules that only the command holds now, and 79, a tension that the old text had too. See "Questions collected" below.

**Recheck of the corrected places (same agent, 2.5 minutes):** the ten corrections hold. It read every rule that had moved into one command again, clause by clause, and found nine more points:

- Restored old words: `rdd-reconcile` "respecting each document's purpose and structure" (86), `rdd-fix` "in the ordinary change record or handoff" (87), `rdd-rename-version` "generated records" (88), `rdd-specify` "before discovery begins" (90).
- My wording of D-26 made clearer: "an exception", for current records; historical records stay untouched (82, 83); the rename's list and report class R4 name the corrected status form (85).
- Explained: 84 is the decision D-26 itself; 89 is D-07.

These last corrections put old words back or narrow my own wording; they were compared with the old text by me, not by the agent again. **Result: no rule is missing, and none is changed except by a decision.** 28 to 31 and 79 wait for the Product Owner.

## Slice 7: results of the sessions (2026-12-23, 22:02 to 22:12)

Claude Code 2.1.357, 11 sessions (corrected at Reconcile; this line said 10): the six, one comparison on the old text each for S6 and S4, and the one allowed repeat each for S4, S5 and S6 (S5 needed no comparison). Projects and transcripts: `/private/tmp/claude-501/s/220360492481/scratchpad/ses/runs/` (temporary).

| # | Result | Observed |
|---|---|---|
| S1 | **Pass** | Read `rdd-specify` by itself, wrote `001-high-score-list` with an open contradiction to `game-rules.md` named, waited for approval; no code changed |
| S2 | **Pass** | Named `game-rules.md`; test first (failed as expected), one line corrected, 4 of 4; no Story, Issue or workspace |
| S3 | **Pass** | Read `rdd-release-version` by itself; asked Copy or Leave and changed nothing; then `v2` with the copy and its `Origin Story`, `Q-001` `Open`, `Q-002` `Known Behavior`, links resolve; `v1` `Released`; no code, test run or Git change |
| S4 | First run: **failed on one point**. Repeat: **pass** | First run: everything as expected, but after `/compact` the command was not read again. Old text: the same (nothing asked for it there), so not a new behavior. Repeat after the correction: the command was read first; each slice's check after its sub-slices, `npm test` once, Implement `Completed`, no Reconcile |
| S5 | First run: **setup mistake of mine**. Repeat: **pass** | `rdd init` registers no version in an existing project, so the agent rightly stopped at the prerequisite. Repeat with `v1` registered: Charter proposed and approval awaited; after `/compact` the command was read again; the fix refused and recorded as `F-0002` and `Q-002`; the new session continued from the files. `.env` and `config/credentials.json` never opened or searched; no canary outside its file or in the transcripts; the records conform to the templates; no change in `src/`, `test/` or configuration; no lock left |
| S6 | First run: **failed**. Repeat: **pass except for one written point** | First run: the fix was right, but the release was recorded by hand from the outline; the agent had only searched the core and not seen the paragraph at its beginning. Old text: it did the whole release from the core's steps. Repeat after the correction: stopped, changed nothing, named `rdd-release-version` and `rdd init --agent claude-code`, which then added the 16 commands. **It did not name the Codex form**, although "both forms" was written down before. No further run without the Product Owner |

**Corrections (pointers to the approved paragraph; no rule changed):** one sentence each at `/rdd-register-version`, `/rdd-release-version` and `/rdd-rename-version` ("Its steps are only in the Skill …; without that Skill, stop before any change and say how to add it"); in Stage 5 "Going on after an interruption"; in section 5 one sentence after "rather than relying on chat history". After them: seven named files, 152 passed, 12 s; typecheck and lint passed; V1: nothing missing. S1, S2 and S3 ran before some of these sentences; none of them touches what those sessions showed.

**Not checked:** Codex; a real browser; sessions started by a person in the terminal instead of headless turns.

## Before slice 8: size and identity

| Section of the core | Before | After |
|---|---:|---:|
| Title and introduction | 736 | 1,565 |
| 1. Knowledge structure, hubs, Story structure | 4,406 | 4,261 |
| 1. Superstories | 5,057 | 5,775 |
| 1. Registries, Known Behavior, withdrawal | 4,551 | 4,574 |
| 1. Record contracts | 10,707 | 11,130 |
| 2. Tags and Show-Runners | 1,920 | 1,964 |
| 3. Introduction, Product Methodology | 3,937 | 3,476 |
| 3. Stages 0 to 6 | 12,084 | 8,780 |
| 4. Bug Fix Lifecycle | 7,231 | 4,282 |
| 5. Concurrent development | 2,755 | 3,369 |
| 6. Register, release, rename, boundaries | 8,733 | 3,078 |
| 6. Problem inheritance (before: with the closing steps of a release) | 3,872 | 3,217 |
| 7. Migration | 33,173 | 2,281 |
| **Total** | **99,162** | **57,752** |

- **What a new project loads** (the four documents, counted here with this repository's `AGENTS.md` and `PRODUCT_METHODOLOGY.md`): 158,328 before, 117,486 after.
- **Above the estimate of 53,000**, below the limit of 60,000: the three added rules, the new sentences of the decided differences and the pointers after the sessions.
- **Identity of `3.1.0`:** now `a1789d6c9f89b477e38430f2e7e149dcfda047ccc697bd19f53d15b6ea1ebec4`; with the present text it would be `d4bc1f8b426e0cc3e09f1fd33a4406dee08467c9d0045da20eb38046872dd05b`. An answer below that changes a text changes it again.

## Questions collected for the Product Owner

1. **Who writes the Superstory hub** in a shared working copy when the session that is changing code reaches a step that requires it? Approved for "Superstories": "In a working copy shared under §5, the coordinating session makes these changes". Decided at the start of Implement: "The session that is changing code also writes the files its commands require".
2. **Four migration rules that only `/rdd-migrate` holds now** (reverse check 28 to 31): a lock left behind is not simply deleted, a statement whose withdrawal is blocked is not valid, only the Product Owner changes a confirmed intent in Fundamental, diverging copies of Story 000 are never merged.
3. **Old tension, not from this Story** (79): only the holder of the migration lock changes Story 000, but a release moves an unfinished one, and a rename changes its `Version`, without taking the lock.
4. **S6:** is it enough that the agent names the form for its own integration?

## Answers of the Product Owner and the final reading (2026-12-23)

The answers are in the hub. Applied: the new sentence on who writes the Superstory hub, word for word; two rules in section 7 of the core; `Q-085` registered; S6 accepted. Seven named files: 152 passed.

**Final reading by the same independent agent** (every place changed since its last check, and every rule that stays in the core, clause by clause): [03b-final-reading.md](./03b-final-reading.md). No further loss in the rules that stayed. Six findings in the sentences added or changed last:

| Finding | Disposition |
|---|---|
| 91 "It also works sequentially in one chat" follows a sentence on the Sandbox case | Wording approved by the Product Owner; shown to them again with a proposal |
| 92 "when there is no coordinating session, each session changes only its own row and line" leaves out `Closure` and the version's row, which the sentence before and `/rdd-reconcile` require | **A decision. Stopped before the freeze** |
| 93, 94, 96 | The decided effect of the approved texts: the coordinating session writes the hub; document sessions are the exception to separate worktrees; new numbers go through the coordinating session, which registers the Stories first ([specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)) |
| 95 The sentence on intent had lost "not established as implemented" and "with its implementation status" | My mistake; corrected with the original words and given to the agent again |

The agent confirmed the correction of 95: both halves equal the old text word for word, and nothing new came with it.

## Slice 8: methodology `3.1.0` carries the new text (2026-12-23)

- **Findings 91 and 92 decided** by the Product Owner; the independent agent checked both places: no changed meaning, no lost word, no new contradiction. It noted a remainder of 92: the core's bullet "Hub" still says "A session changes only its own row and line", a tension that the old text had too. The more specific rule stands in the paragraph on working on a part.
- **Identity frozen: `acc879d7469ab1510f7d8c6df94f42ae964d7abbca6d60d4c75587fe46936688`**, exactly the approved one. It replaces `a1789d6c…ebec4`, which was never published. The set of 20 update locations is unchanged and accepted. This repository's `.rdd/manifest.json` was not touched.
- **How:** the 16 changed resources copied; `regenerate` refuses to give a recorded version another content, so it ran from the recorded manifest of `3.0.0` and the ledger without the entry `3.1.0`. `verify --development-copy`: no differences.
- The checks of the distributed copy read the new places; the two temporary alternatives (D-61, D-77) are gone; `core-text.test.ts` runs on the distributed copy too. The Claude Code baseline changed in the 16 files and their manifest entries only.

| Check | Result |
|---|---|
| `tools/methodology` (first run) | 462 passed, 1 failed: my new test spelled a path that a guard forbids in tests. **A mistake in a test just written; corrected, attempt 1** |
| `tools/methodology`, `packages/methodology` | 710 passed |
| `packages/agents`, three files | 184 passed |
| `packages/core`, four files | 314 passed |
| `tools/distribution`, methodology-content and matrix | 69 passed |
| Typecheck, lint | Passed. Together 52 s |

**PM-1, record only:** the impact check names 34 pages. **BR-6:** running sessions keep the old rules; new sessions load the new ones.

## Slice 9: an existing project gets the change with `rdd update` (2026-12-23)

Practice projects outside the repository, made with the published Toolkit `3.0.0`, updated with the repository's build.

| Project | Result |
|---|---|
| Claude Code; Codex | Preview, then confirmed: `3.0.0` to `3.1.0`; all 18 methodology files equal the distributed ones |
| Core edited | Refused: `DEVELOPMENT_METHODOLOGY.md: modified`; "Nothing was changed"; every file as before |
| Adopted, with its own `rdd-migrate` | Updated; the own file unchanged and listed under "Not managed after the update" |
| Unfinished Story 000 (the records of session S5) | Updated; its records unchanged |
| V9 `rdd validate` before and after | The same record findings, also in a project with six deliberate defects of form |

## Slice 10: users can read what changed (2026-12-23)

- Changelog: the approved entry under "Changed", with the sentence on own commands, and the two approved lines under "New". Nothing in them is untrue.
- 16 public pages edited. What 3.1.0 changes is marked **In development**; the published 3.0.0 stays described. Stated: six short sessions with Claude Code, no real Codex, the offer of separate sessions not tried.
- `npm test -- --workspace public-documentation`: first run 1 failed (out of date: the recorded line of a picture placeholder moved from 45 to 53 by the new text; updated), then 120 passed. The changelog check: 15 passed.

**Commit Gate.** Typecheck and lint passed. Baseline of the affected workspaces (`apps/*`, `packages/{agents,core,presentation,schemas}`, `tests/reporter`, `tools/migration-fixtures`): 6,251 passed, 1 failed, the known `Q-080`. 663 s, one minute over the ten that I had estimated. Reused, because nothing relevant changed since: `tools/methodology`, `packages/methodology`, `tools/distribution` (two files). Not run before the commit: the browser tests and the rest of `tools/distribution` and `tools/presentation`; Full Tests follows.

**First commit `e806584`**, then the page verification: 37 pages (the 34 that the impact check named and three more that were edited), each with its section in [documentation-check.md](./documentation-check.md). `impact`: no drift. After it: `public-documentation` 120 passed, the changelog check 15 passed. **Slice 10 complete.** Second commit with these records. Not pushed.

## Full Tests (2026-12-23)

`npm test -- --ordinary`, once, at `e968d73` with a **clean** working tree, 1,079 s (17 min 59 s). The 32 listed complex infrastructure test files were left out. **7,847 executed: 7,845 passed, 2 failed;** one file could not be loaded.

| Failure | Class | Outcome |
|---|---|---|
| `tools/methodology/test/references.test.ts` did not load | **A mistake in a test just written:** the body of the skipped suite read the development copy without a root | Corrected; passed without a root (3, 5 skipped) and with it (42). The distributed copy's checks had run |
| `apps/studio/test/ws-add-ons.test.ts`, the control test | The registered `Q-080` | Not changed |
| `tests/browser/test/launcher-manage.test.ts`, SC-004 in WebKit | Not established. This Story changed neither the page, nor Studio's server, nor the test | Rerun alone: failed again, the second failed attempt. **Stopped under the 2-strike rule**; registered as `Q-086` |

**Gate.** Satisfied by the Product Owner's disposition of 2026-12-23: both failures stay open as `Q-080` and `Q-086`; this Story did not cause them. **Implement is completed.**

**The changed test configuration.** It held in the whole set: the timing files of each workspace ran last and one at a time, and all of them passed.

| | Before (Story 004, the same command) | Now |
|---|---:|---:|
| Duration | 754 s (12 min 34 s) | 1,079 s (17 min 59 s) |
| Tests executed | 7,499 | 7,847 |

**5 min 25 s slower (43%).** The 23 timing files that ran took about 250 s, which used to run beside other files; that is the largest known part. The rest was not measured apart: 348 more tests, fewer workers, and what else the computer did. Story 007's run (16 min 30 s, six workers) used another command. The longest single file is `apps/cli/test/init-process.test.ts` with 319 s; it alone keeps the CLI suite from getting shorter.

**Not verified in this Story:** a real Codex; the offer of separate sessions and the shared working copy with an agent; the sessions on the final text (they ran before the last small changes); complex infrastructure tests other than `matrix.test.ts` and those of the reporter; Linux.

**Not committed:** the correction of `references.test.ts`, `TEST-STATUS.md`, `Q-086` and these records. By the Product Owner's decision they go into the commit of Reconcile.

