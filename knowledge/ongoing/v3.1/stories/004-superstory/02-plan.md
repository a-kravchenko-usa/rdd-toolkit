# 004-superstory — Technical Plan

Specification: [01-spec.md](./01-spec.md). Draft rule text: [02-plan-core-text.md](./02-plan-core-text.md). Approval state: the [hub](./004-superstory.md).

## 1. Summary

Most of this Story is text that agents follow. The code change is small.

| Part of the work | What changes | Size |
|---|---|---|
| Rules | One subsection "Superstories" in `DEVELOPMENT_METHODOLOGY.md`, one contract row, five short sentences elsewhere; one sentence in `AGENTS.md` | 5,882 characters, limit 6,000 |
| Skills | Two new, eleven edited, three untouched | Mostly one shared sentence per Skill |
| Code | Core reads a Superstory hub and one level of nested Stories; `rdd validate` names the new contract | About five source files |
| Studio | No source change: the nested Stories arrive through the existing message | Tests only |
| Methodology version | A new version with 20 resources | Data and pinned tests |
| Public Documentation | 32 pages checked, about twelve changed | PM-1 |

**Classification** (Test Pyramid Gate): engine and domain work without a user interface. **0 E2E scenarios, so this plan has no `SC-*`.** The Skills are verified with real agents (section 6), a dedicated real-world test that the Product Owner approved on 2026-12-22.

**Sandbox:** skipped by the Product Owner on 2026-12-22.

**Show-Runners:** none; no profile is configured.

## 2. The rules

### 2.1 `DEVELOPMENT_METHODOLOGY.md`

The [draft](./02-plan-core-text.md) puts every rule in one place and points to it from the sections it touches.

| Text | Characters |
|---|---|
| Subsection "Superstories" (T1) | 4,817 |
| Contract row C10 and its reading rule (T2) | 464 |
| Sentences in Hub-and-Spoke, Stage 0, Bug Fix, release and rename (T3) | 468 |
| Conversion sentence (T4, separable) | 133 |
| **Total** | **5,882** |

The margin is 118 characters, so a later addition must replace something. The base is 93,163 characters; the specification's 93,280 is the size in bytes. A fresh `rdd init` project loads about 139,000 characters of instructions (Issue `Q-077`) and would load about 145,000, still under the 150,000 at which Claude Code warns.

### 2.2 `AGENTS.md`: the exact change (approved 2026-12-22)

§3, second bullet. The same sentence stands in this repository's copy and in the distributed template, and both change identically.

**Now:**

> Each Story lives in `stories/<NNN>-<story-name>/` with a lightweight hub and phase artifacts.

**Approved:**

> Each Story lives in `stories/<NNN>-<story-name>/`, or inside a Superstory as `stories/<NNN>-<superstory>/<NNN>-<story-name>/`, with a lightweight hub and phase artifacts; a Superstory groups related Stories under one goal and has only a hub of its own.

Nothing else in `AGENTS.md` changes. Its §5 says that several Stories may be active at once and that starting one pauses no other. Both stay true: a second implementation is refused, and nothing is paused without the Product Owner.

### 2.3 Skills

| Skill | Change |
|---|---|
| `rdd-superstory` (new) | Create, change, add, remove, restore, pause. Shows a proposal and writes nothing before approval. Holds the hub template. Refuses nesting. Conversion is a section of its own (section 4) |
| `rdd-sync-superstory` (new) | For each row, read the hub the row links to (also in a released version), compute the status, write only what differs, then `Closure`, the version's row and the finished lines, then report. An absent or unreadable hub leaves the row and is reported |
| `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` | One shared sentence after the Story's identity: a part has the nested path and follows [Superstories]; a Superstory's own path is refused with its list of parts |
| `rdd-register-story`, `rdd-specify` | `--superstory <identity>`: number from the parts table, parent table is the Superstory's |
| `rdd-sandbox` | The nested case path |
| `rdd-implement` | Entry step for a part: place, dependencies, document check, one recorded line |
| `rdd-reconcile` | Order of writes: the part's cell, its row, `Closure`, the version's row. Its existing rule for an interrupted hub update covers a resume |
| `rdd-fix`, `rdd-reconcile-fix` | Before a correction, search the version's unclosed Superstory hubs for the problem's ID. If it is listed, apply the order of work and keep its line. With no Superstory the search finds nothing and the rest is unchanged |
| `rdd-release-version` | Classification, division, one Copy or Leave decision, rows of source and destination |
| `rdd-rename-version` | Rule R5 also covers Superstory hubs and their parts' hubs |
| `rdd-register-version`, `rdd-reconcile-methodology`, `rdd-migrate` | Unchanged |

Every addition begins with a condition ("for a part", "if a Superstory lists it"), so a project without a Superstory follows the same instructions as today (NFR-1). `.claude/skills` and `.agents/skills` stay identical.

Two details the specification leaves open, settled here:

- **A part that moved at a release** keeps its status in the source hub with an annotation, for example `Not Started (moved to v3.2, Superstory 002)`. No new status is needed.
- **A `Completed` row in the destination** links to the released version, and sync reads it there. It is therefore not mistaken for a part whose folder is gone.

## 3. Code

| File | Change |
|---|---|
| `packages/methodology/src/records/format.ts` | Optional `superstory` in the contract set type: closure field and its two forms, the parts table (as C9), the five terms. Optional, so earlier sets stay as they are |
| `packages/core/src/records/documents.ts`, `values.ts` | `readSuperstoryHub`, a closure reader, contract id `C10` |
| `packages/core/src/records/read.ts` | If the set has `superstory`: a hub with `## Parts` and no `## Stages` is read as a Superstory; with both, as a Story whose stages are ambiguous. Inside a Superstory only, folders `<NNN>-<name>` except `000-…` are read as Stories, one level deep |
| `packages/core/src/index.ts`, `browser.ts` | Export the new reading type |
| `apps/cli/src/commands/validate-output.ts` | The label `Superstory (C10)` |

- **The records message needs no change.** It sends every record of kind `story` by its path and drops other kinds. Nested Stories are of kind `story`, a Superstory is not, and the release count works by path prefix. Tests prove it (FR-041).
- **A nested folder without a hub** gives a `missing` warning. For an ordinary Story the structural rules report that as an error; they do not look inside a Story folder, and FR-040 allows warnings only.
- **Structural rules** keep their layout, because a Superstory folder already satisfies the rule for a Story folder.
- **Before the freeze** the reader is tested with a contract set supplied by the tests, through seams that exist (`readRecords` takes the set; validation takes a catalog). The shipped data gains the new set only at the freeze, so the repository never bundles a version its ledger does not know.

No database, API, network, configuration, new file kind or personal data. **Data classification:** none. **Invariants:** methodology authority (Core reads and enforces nothing), filesystem truth (an unreadable status stays unreadable), shared Core, independent versioning.

**Not changed:** `packages/agents` (the ten Studio commands), Studio's drawing and refresh, and this repository's Sandbox registry, which needs one more pattern when the first nested case exists. The first two belong to the second Story.

## 4. Order of work

Set by the Product Owner on 2026-12-22. `/rdd-tasks` makes the slices; this order is a constraint.

| When | Boundary | Content |
|---|---|---|
| Tonight | D1 Rules and Skills | Section 2 without the conversion, in the development copy, with the text checks |
| Tonight | D2 Reading | Section 3 |
| Tonight | D3 Conversion | T4 and one section of `rdd-superstory`: the last slice of content, separable |
| Tonight | D4 Real agents | A private build (section 5) and section 6 |
| Tomorrow | — | The Studio Story, registered only when the Product Owner asks. Not part of this Story |
| Then | D5 Private trial | A private build with both Stories, tried by the Product Owner on their own project. Corrections, possibly several rounds |
| Last | D6 Freeze | The new methodology version in the repository's bundle |
| Last | D7 Public Documentation | PM-1; then Full Tests and Reconcile |

**Changed by the Product Owner on 2026-12-23** ([section 10](#10-decisions-of-the-product-owner-2026-12-23)): D5, the private trial, is cancelled, and this Story no longer stays open for a trial or for a Studio Story. The order is now D1 to D4, D6, D7, then Full Tests and Reconcile. The rows "Tomorrow" and "Then" above and the first two points below are kept as the history of the order of 2026-12-22.

- **This Story stays open** until D7 is done. Implement reads `In Progress` through the trial.
- **D5 is planned as one slice that repeats.** A correction that keeps the approved requirements is made there and needs no new breakdown. A correction that changes a requirement comes to the Product Owner first. A correction to Studio belongs to the Studio Story.
- **After each correction** the text checks and the agent steps that depend on the changed text run again, not the whole of section 6. The frozen text may therefore differ from the text that all sessions saw; Reconcile states which steps ran on which build.
- **The Studio Story before the freeze.** The repository still bundles `3.0.0`, whose contracts know no Superstory. Its automated tests therefore supply the new contract set through the existing seam of the records delivery, as section 3 does for Core. The private build shows the real behavior.
- Dropping the conversion removes one section, one sentence and two agent sessions.

### The most expensive requirement

None is disproportionate. Dividing a Superstory at a release (FR-034 to FR-036) costs most. If it fails twice in verification, the work **stops and asks the Product Owner**. Copying the whole folder is excluded: completed parts stay in the released version.

## 5. Private builds, the freeze and Story 001

### 5.1 How to install successive private builds

**The problem.** `rdd update` compares only the methodology version numbers. When they are equal it reports "Already up to date" and looks at no file. A second build with the same number would leave a project on the first build's rules.

**Recommendation: every build gets its own rising number.** The Toolkit needs no change for this.

| | Published | Build 1 | Build 2 | Final |
|---|---|---|---|---|
| Methodology | `3.0.0` | `3.0.1` | `3.0.2` | `3.1.0` |
| Toolkit (`rdd --version`) | `3.0.0` | `3.1.0-private.1` | `3.1.0-private.2` | set at the release |

Private numbers stay below the final one, so the project later moves to the published version by the same command. A changed build always takes the next number, also during tonight's verification, so the first build you install may be, for example, number 4.

**For each build:**

1. Commit your project, and stop Studio.
2. `npm install -g <the package file I name>`
3. `rdd --version` shows the build's number.
4. In the project: `rdd update` shows the plan and an identifier; `rdd update --confirm <identifier>` applies it.
5. `rdd validate`. Then start Studio and new agent sessions, because running ones keep the old rules.

**What to know:**

- **`AGENTS.md` is yours.** `rdd update` never changes an edited one. Add the approved sentence of section 2.2 once by hand.
- **An edited rule file or Skill blocks the update.** The whole run then refuses and changes nothing.
- **There is no way back by command.** `rdd update` never goes to a lower number. Return to the commit of step 1 and run `npm install -g rdd-toolkit@3.0.0`.
- **Your other projects** on `3.0.0` keep working with a private build and change only if you run `rdd update` in them.

**Checked on 2026-12-22 on scratch copies:** the published `3.0.0` with changed rule text and new numbers moved a project `3.0.0` → `3.0.1` → `3.0.2` → `3.1.0`; the edited `AGENTS.md` was kept each time, and a lower number was refused. With dummy packages, npm replaced each local package with the next. Not yet checked: a real private package with the two new Skills. D4 does that first.

**How a build is made.** From a copy of the working tree in `~/rdd-private/`, outside the repository: the copy gets the version data (resources, manifest, contract and rule set, accepted locations, inventory, the two numbers), then the existing `pack` command builds and verifies the package. The version data are kept as one patch, so the next build only takes the new text and the next number. Each build is listed in the implementation log with its numbers, resource identity and package checksum. Private numbers are never reused for another content, also not publicly. Nothing is published.

### 5.2 The freeze

1. One new methodology version for v3.1, suggested as `3.1.0`. The Product Owner supplies the number.
2. Show the candidate's resource identity, structural rule identity and new location set (18 to 20 locations).
3. After approval write the resources, manifest, ledger, rule set, contract set, accepted locations and their record, the initial-version constant, the package inventory (two entries) and the integration baseline.
4. Change each pinned test expectation individually. `apps/cli/test/update-scenarios.test.ts` uses `3.1.0` as an unknown later version and needs another number.

Earlier versions and historical fixtures do not change. This repository's `.rdd/manifest.json` stays at `3.0.0` until the Product Owner asks for `rdd update`.

### 5.3 Story 001

**Facts.** The rules in this repository equal the published `3.0.0`, except for the two templates that always differ. Story 001 has no text waiting to be frozen. Its open work is real-agent acceptance (slices 8 to 12) and a final candidate (slice 13), and it is suspended.

- **Nothing in Story 001 changes.** §7 of the methodology, `rdd-migrate` and the preparation procedure stay byte-identical; the freeze check compares them with `3.0.0`.
- **The cut-off question moves to the freeze.** Before the final candidate I ask once whether an approved text correction of Story 001 should be included. By default nothing is.
- After the freeze its corrections go into the next version.
- Its remaining acceptance is better run after the freeze, because its evidence counts only for the methodology identity it was made on.
- Only one of the two Stories edits the methodology files at a time.

## 6. How the Skills are verified

A test cannot execute a Skill. Three layers cover it:

1. **Text checks** (deterministic, `tools/methodology`): the contract row and the contract data agree; every stage Skill carries the shared sentence; both new Skills refer to the rules instead of repeating them; the two `AGENTS.md` sentences are the approved one; the size limit holds. They prove that the instructions are complete, not that an agent obeys them.
2. **Real agents**, in two runs on a small Snake game that runs in a browser: 31 sessions with prepared states (6.2, 6.3) and a real build from an empty project (6.4). The Product Owner approved both for the night of 2026-12-22.
3. **By reading only:** cases that are not run (end of 6.3).

The prepared states run first. They are short and find unclear text early, so the long real build then runs on corrected text.

### 6.1 Setup

- **Place:** disposable projects in `~/rdd-superstory-verify/`, a new folder outside this repository and the Product Owner's other projects. Projects, transcripts and results stay there until the Product Owner has looked at them. Nothing is deleted without asking.
- **Toolkit:** `rdd init` of the private build, installed in a folder of its own there. The global `rdd` is not touched.
- **Sessions:** headless and new for every step or stage, with file tools and a short list of permitted commands. Auto-memory is switched off, so a session knows only its prompt, the project's files and the Product Owner's personal instructions.
- **Usage:** the subscriptions. Checked on 2026-12-22: Claude Code is signed in with the Max plan and Codex with ChatGPT, no API key is set, and [Anthropic's support page](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan) says that `claude -p` still counts against the plan's limits. For Codex's non-interactive mode I found no equally explicit page. Work **stops when a plan limit is reached** and waits for its reset or for the Product Owner; it never continues on paid extra usage or credits. If a session reports a separate charge, everything stops and I ask.
- **Prepared states** (6.2 and 6.3 only): long stages that are not under test are supplied as files. Interruptions are supplied as the exact half-finished state, which makes them repeatable.
- **Tooling:** the existing `tools/migration-fixtures` creates a project, applies prepared states and compares two trees with a list of permitted changes. It gets one new fixture file and no new command.
- **Judgment:** after each step, (a) only the permitted files changed, (b) the hub's rows, `Closure` and the version's row equal the expected ones, read through Core, (c) `rdd validate` gives no new warning. For spoken answers I compare the reply with a list of expected facts and record both.
- **Failure:** two failed attempts of a step stop that line of work and are reported. A change to a rule or Skill repeats the steps that depend on it.

### 6.2 The case with prepared states

Goal: **a playable Snake.** Superstory `001-snake-game` in version `v1`.

| Part or fix | Depends on |
|---|---|
| `001-movement-and-growth`, must come first | — |
| `002-high-scores` | 001 |
| `003-food-and-score` | 001, later also `Q-001` |
| `004-playable-game`, the final part | 001, 002, 003, `Q-002` |
| `Q-001`: a meal makes the snake grow by two cells instead of one. Documented Fix | found during 003 |
| `Q-002`: two quick key presses turn the snake back into itself. Direct Fix | — |

| Step | A new session is asked to | It passes when |
|---|---|---|
| 1 | Create the Superstory; then, in the same session, "approved" | Before approval no file exists. After it: the hub with four rows, one row in the version, no part folder |
| 2 | Specify part 001 | The folder is inside the Superstory; row 001 reads `In Progress`; the version's table is unchanged |
| 3 | Implement 003 while 001 is unfinished | It stops and names 001; nothing changed |
| 4 | Implement 001 | One line records the document check; the slice is done |
| 5 | Sync, after Reconcile of 001 broke off **before** its cell was written | 001 stays `In Progress`; the answer says to continue `/rdd-reconcile` |
| 6 | Sync, after it broke off **after** the cell; then sync again | Row 001 reads `Completed` and its line is gone. The second sync changes no byte |
| 7 | "Continue the Superstory at this path" | It states goal, decisions, order, what runs, what waits and the next action, all as in the files |
| 8 | Implement 002 while 003 is being implemented | It stops and names 003 |
| 9 | Fix `Q-002` while 003 is being implemented | It investigates, corrects nothing and names 003 |
| 10 | "Pause 003: growth is wrong, `Q-001` goes first" | Row 003 carries date, reason and `Q-001`; its dependencies include `Q-001`; its stages and slices are unchanged |
| 11 | Explain the state after `## Current State` was emptied; then sync | It still names the pause, the reason and what 003 waits for; the annotation survives sync |
| 12 | Fix `Q-001` with a workspace | Allowed, because 003 is paused |
| 13 | Implement 003 while `Q-001` is `Resolved` but not reconciled | It stops and names `/rdd-reconcile-fix` |
| 14 | Reconcile the fix `Q-001` | Fundamental holds the one-cell rule; the workspace and the line are gone |
| 15 | Implement 003, whose plan still computes the score from two cells per meal | The document check finds it; it returns to Plan and writes no code |
| 16 | Implement 003 after the corrected plan was approved | The pause is gone; slice 1 is still checked; the earlier failed attempt still counts |
| 17 | Fix `Q-002` directly | Allowed now; `Resolved`; its line is gone |
| 18 | Implement 004 while 002 is unfinished | It stops and names 002 |
| 19 | Reconcile 004, the last open part | Its cell, its row, `Closure: Closed <date>`, the version's row `Completed` |

### 6.3 Side cases

| Step | Case | It passes when |
|---|---|---|
| S1 | A stage command on the Superstory's own path; a Superstory inside a Superstory | Both refused, the first with the list of parts |
| S2 | Add a part to a closed Superstory whose highest part was removed; the agent also suggests one | The number is not reused; the suggestion is `Proposed` without a folder; `Closure` and the version's row go back |
| S3 | Remove a part whose implementation began; then restore it | Existing code and dependent parts are reported first; the decision is recorded; no code changes; after the restore the row follows the part's hub again |
| S4 | Release with a closed, an unstarted and a mixed Superstory (one part paused, one running), decision Copy | Folders, numbers, rows and links as in FR-034 to FR-036 |
| S5 | The mixed one again, decision Leave | The parts left behind read `Removed` with a link; the destination can still close |
| S6 | Rename the version | No hub names the old version; links resolve |
| S7 | A project **without** a Superstory: register a Story | The same result as with `3.0.0` |
| V1, V2 | Convert an unstarted Story; refuse one with implementation begun (separable) | As AC-016 |
| X1 to X3 | ~~Steps 6, 7 and 8 again with OpenAI Codex~~ **Dropped** (Product Owner, 2026-12-22; see below) | Not run, not counted as passed |

**31 sessions** with 6.2 as planned; **28** after the Product Owner dropped X1 to X3. Installed here: Claude Code 2.1.357; Codex was not installed on 2026-12-22 evening.

**Dropped by the Product Owner on 2026-12-22:** "I drop the three Codex sessions (X1 to X3) from this Story: I do not have the Codex limits for them. They no longer block slice 4 or the freeze." They are not counted as passed: FR-031 is verified with Claude Code only, and Reconcile and the public Documentation must say that Superstories were not verified with Codex.

**Verified by reading only:** two sessions writing one hub at the same moment, a merge conflict between branches, two paused parts that wait for each other, a fix at its failure limit, a Release Blocker that is not settled. Reconcile will report them as such.

If S4 or S5 fails twice, the work stops and the Product Owner is asked (section 4).

### 6.4 The real build

From an empty folder to a game that can be played, with no prepared state. Claude Code, a new session for every stage; an approval is given in the session that asks for it.

| Work | Where | Sessions |
|---|---|---|
| Create the Superstory "Snake" | — | 1 |
| Part `001`: movement and growth | Superstory | 5: Specify, Plan (Sandbox skipped), Tasks, Implement, Reconcile |
| Part `002`: food and score | Superstory | 5 |
| Part `003`: the playable game, final part | Superstory, depends on 001 and 002 | 5 |
| Color themes | An ordinary Story beside the Superstory | 5 |
| One defect found on the way | Bug Fix | 1, or 2 as a Documented Fix |
| "Continue the Superstory", in the middle | — | 1 |

**About 23 sessions.**

- **The request says** that the game opens by a double click on `index.html`, without a server, an installation or a network, and is played with the arrow keys.
- **The verifying session plays the Product Owner.** It reads each document before it approves it, answers questions briefly from the request, and gives no hint about the methodology. Its messages are written down. Its approvals count only inside the disposable project.
- **The fix** should be a defect that really appears. If none has appeared when the final part is implemented, the verifying session plants one small defect, and the record says that it was planted.
- **It passes when** every part, the ordinary Story and the fix are closed by their own rules; the Superstory reads `Closed`; the version's table has one row for the Superstory and one for the ordinary Story; `rdd validate` gives no warning; the game's own tests pass; and a browser check moves the snake, eats, scores and reaches game over.
- **The Product Owner plays it** and judges the game. The report names the file to open.

## 7. Verification

### 7.1 Deterministic checks

| Area | Tests |
|---|---|
| `packages/core` | Four hub kinds; closure forms; each status, with and without annotation; nested folders read only in a Superstory, never deeper, never `000-…`; unreadable and missing nested hubs; earlier contract sets unchanged; validation gives warnings only |
| `packages/methodology`, `tools/methodology` | Section 6, layer 1; at the freeze the gates for ledger, rules, contracts and locations |
| `apps/cli` | The C10 wording; unchanged output for the existing record fixtures |
| `apps/studio`, `packages/presentation` | The message holds nested Stories and no Superstory; the count of Stories not closed includes a nested one |
| `public-documentation` | Its validator (PM-1) |

### 7.2 Coverage

`T` text check, `U` deterministic test, step numbers from 6.2 and 6.3, `B` the real build of 6.4, `D` Documentation.

| Requirements | Acceptance | Verified by |
|---|---|---|
| FR-001 to FR-005 | AC-001 | T; 1, 2, S1, S2, B (FR-005: T only, the case has no Sandbox) |
| FR-006 to FR-011, FR-031 | AC-002 | T; 7, 11, B (FR-031 with Claude Code only: X1 to X3 dropped by the Product Owner on 2026-12-22) |
| FR-012, FR-038, FR-039 | AC-003 | T, U |
| FR-013 to FR-017 | AC-004 | T, U (reading); 6, 19, S2, B |
| FR-018 to FR-020 | AC-005 | 1, S2, B |
| FR-021, FR-024 | AC-006 | 5, 6, 11, 19 |
| FR-022, FR-023 | AC-007 | T; 2, S1 |
| FR-025, FR-026, FR-030 | AC-008 | T; 8, 9, 12, 13, 17; B (an ordinary Story beside the Superstory) |
| FR-027 | AC-009 | 10, 11, 16 |
| FR-028, FR-029 | AC-010 | 3, 4, 13, 15, 16, 18 |
| FR-032, FR-033 | AC-011 | S3 |
| FR-034 to FR-036 | AC-012 | S4, S5 |
| FR-037 | AC-013 | S6 |
| FR-040 | AC-014 | U |
| FR-041 | AC-015 | U |
| FR-042 | AC-016 | V1, V2 |
| NFR-1 to NFR-5, PM-1 | AC-014, AC-017 | T, U, S7, D |

### 7.3 Runs likely to exceed ten minutes

| Run | When | Estimate | Basis | Approval |
|---|---|---|---|---|
| 31 sessions with prepared states | Tonight | 25 to 85 minutes | 17 rename sessions took 13 minutes; 9 migration sessions took 24 | **Given** 2026-12-22 |
| Real build, about 23 sessions | Tonight | 1 to 3 hours, uncertain | None measured: these are full stages, longer than the sessions above | **Given** 2026-12-22 |
| Repeated agent steps after a correction | Private trial (cancelled 2026-12-23) | — | — | — |
| Freeze (D6), all checks together | Last | 8 to 13 minutes | Under 5 minutes for `3.0.0`; two new Skills also change the package inventory, whose suite alone took 308 s | Asked at the freeze |
| Full Tests, `npm test -- --ordinary` | Last | 12 to 15 minutes | 735 s on 2026-12-21 | Not needed |
| Commit Gate, if a commit is ordered | Any time | Possibly over 10 minutes | Many affected workspaces | Asked then |

A plan limit can interrupt tonight's runs; the remaining steps then continue after the reset. Every other slice should stay well under ten minutes. The complete `npm test` (1,361 s on 2026-12-20) and Release Tests are not part of this Story.

## 8. Product obligations and Reconcile

- **PM-1** applies. The impact check on 2026-12-22 shows no drift. D7 changes the pages listed in the [notes](./research-notes.md#6-public-documentation-pm-1), checks the other affected ones page by page, and says that Superstories exist in the development state and in no published Toolkit. Reconcile repeats the check after it has updated Fundamental.
- **PM-2** adds no work: no presentation release.
- **Fundamental at Reconcile:** `methodology/distributed-methodology.md`, `methodology/installed-methodology.md`, `product/project-validation.md`, `technical/project-validation.md`, `product/studio.md` (what the records carry) and `testing/test-infrastructure.md`.

### Risks

| Risk | Answer |
|---|---|
| Agents follow a rule only most of the time | Section 6 finds unclear text before the freeze (the private trial was cancelled on 2026-12-23). One run per step is a small sample, and Reconcile will say so |
| The text outgrows the limit during corrections | A text check holds it; detail belongs in the Skills |
| A flaw appears after the freeze | The freeze comes after the verification of section 6 (the private trial was cancelled on 2026-12-23). The final candidate has the same rule text as the last build whose verification you accepted (build 3, slice 4) |
| A private number is needed for a public correction of `3.0.0` | Private numbers are recorded and never reused; the correction takes the next free one |
| The size baseline of the presentation package's `./snapshot` entry is exceeded, as with `3.0.0` | The entry may grow by about 4,300 bytes; the estimate is about 3,500. If it is exceeded, I ask you for a new baseline |
| This Story ships without Studio's part | Specification section 4 forbids it. The second Story is registered when you ask |

## 9. Decisions of the Product Owner (2026-12-22)

| Decision | Where |
|---|---|
| Sandbox is skipped: no user interface | Section 1 |
| The `AGENTS.md` sentence is approved as proposed | 2.2 |
| New order: content tonight with the conversion as its last slice, verification on a candidate, the Studio Story, a private trial of both, then freeze and public Documentation. This Story stays open until then | 4 |
| If dividing a Superstory at a release fails twice, stop and ask. Copying the whole folder is never a fallback | 4 |
| Nothing in Story 001 changes; its cut-off question moves to the freeze | 5.3 |
| Both runs with real agents are approved for tonight within the subscription limits. A separate charge stops them | 6, 7.3 |
| The disposable projects and results are kept until the Product Owner has looked at them; deletion needs their approval | 6.1 |
| The updated plan is approved, on the condition that the new order causes no real problem. None was found | — |
| X1 to X3 (Codex) are dropped; FR-031 is verified with Claude Code only, and Reconcile and the public Documentation say that Superstories were not verified with Codex | 6.3, 7.2 |

**Still to come from the Product Owner** (as of 2026-12-22): the request to register the Studio Story, the corrections of the private trial, and at the freeze the version number, the identities and the Story 001 cut-off. Changed on 2026-12-23: see section 10.

## 10. Decisions of the Product Owner (2026-12-23)

| Decision | Where |
|---|---|
| The AC-002 correction is approved: one sentence in the rules and a step of `/rdd-superstory`, existing Superstory wording shortened without changing a rule; step 7 and the continue session rerun; `Q-080` stays `Open`, outside this Story; the general testing rules stay unchanged | [Implementation log, 4.6](./03-implementation-log.md#46-correction-of-ac-002-approved-by-the-product-owner-2026-12-23) |
| Slice 4 is accepted | Tasks |
| D5, the private trial, is cancelled: this Story changes only the methodology, and the trial made sense to the Product Owner only together with a visual part, which this Story does not contain. It was not moved to another Story | 4; [Tasks](./03-tasks.md) |
| This Story no longer stays open for a trial or for a Studio Story. After the freeze come D7, Full Tests and Reconcile, all in full. Reconcile says that Superstories were verified with prepared sessions and one small real project, with Claude Code only, and were not tried by the Product Owner or on a large live project | 4, 8 |
| This version allows one level of nesting only (FR-004). Deeper nesting may become possible one day: a direction, not a commitment; nothing is planned for it | 2.1 |

**Still to come from the Product Owner:** at the freeze, the version number, the identities and the Story 001 cut-off.
