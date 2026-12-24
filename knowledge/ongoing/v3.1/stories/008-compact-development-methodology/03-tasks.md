# 008-compact-development-methodology — Tasks (Vertical Slices)

**Approved by the Product Owner on 2026-12-23**, including the runs over ten minutes in slices 6 and 7. **Extended by them on the same day** with the rule *Computer load*: step 5.2, and one line each in slices 6, 8 and 10. **Extended again the same day** with the rules *Separate sessions* and *Shared working copy for documents*: step 5.3, and the same slices. Both texts were extended last, for the shared working copy; the step is the same.

Based on the [approved specification](./01-spec.md), the [approved plan](./02-plan.md) and the [rule inventory](./02a-rule-inventory.md). Sandbox was skipped. **Stories 005, 001, 006 and 007 are closed (checked in their hubs on 2026-12-23), so BR-5 is met. Implement starts when the Product Owner starts it.**

## Rules for every slice

- **No rule is lacking between two steps.** A command receives a rule before the core loses it.
- **Differences:** each slice applies the decisions (D-numbers) named in its scope, as decided in the [inventory, section 4](./02a-rule-inventory.md#4-differences-between-the-core-and-the-commands). A new difference goes to the Product Owner before anything changes there.
- **Both Skill folders** hold the same bytes after every slice (`diff -r .claude/skills .agents/skills`).
- **Checks of the development copy** run only with the root named: `RDD_DEVELOPMENT_COPY_ROOT="$PWD"`. Confirm in the result that they ran and were not skipped. Until slice 8, checks of the distributed copy keep reading the old places.
- **Typecheck and lint:** for the affected workspaces only.
- **Computer load:** every test run follows the added rule. The test configuration holds the limit after the change below; use fewer workers when other work is active.
- A heading that `AGENTS.md`, a Skill or a document links to keeps its name (FR-016).

## Before slice 1: the test configuration (a direct change of its own)

Authorized by the Product Owner on 2026-12-23, with the five conditions of the [plan, section 9](./02-plan.md#9-added-rule-computer-load). It is not a slice and is not counted as one. Do it first when Implement starts, and not while another session runs tests in this folder.

- **Scope:** the test runner's configuration and the reporter in `tests/reporter`, for every supported command in `tests/README.md`, which is updated with it. No product code.
- **Check:** a small run that shows the limit across parallel workspaces, the timing tests alone and last, and every result recorded; the reporter's own tests; the list of tests is the same before and after. Not a full run.
- **Record:** what was changed and checked, in `03-implementation-log.md` under a heading of its own. No changelog entry: users of the Toolkit cannot notice it.

## Slice List

- [x] **1. The migration rules live in `/rdd-migrate`**
  - **Scope:** `DEVELOPMENT_METHODOLOGY.md` section 7, `rdd-migrate` in both folders, [plan, section 2](./02-plan.md#2-where-the-migration-rules-live). D-60 to D-68, D-72 to D-75 and D-77 correct the steps of the command; D-69, D-70, D-71 and D-76 change no text, the step stays as an exception. Merge: R-0051 goes. The remark in `docs/openai-codex.md` is removed. The checks `migration-skill`, `record-format`, `superstory-text` (section 7 and `rdd-migrate` at their new place; the check that the core may only grow is removed) and `rename-skill` follow the text.
  - **Dependencies:** None
  - **Requirements:** FR-007 to FR-010, FR-011, FR-014, FR-019; AC-005, AC-006, AC-007, AC-008
  - **Data & Classifications:** None
  - **Cross-Cutting:** Both agent integrations still get one file for each command. No Toolkit code and no new file location.
  - [x] **1.1 Compare again:** core and 16 commands against the inventory's values; add every later change, with the Product Owner's decision for a new difference. Keep a copy of the starting text outside the repository (or name the commit that holds it) for slices 6 and 7. Write the inventory script (V1) into the Story's folder.
  - [x] **1.2 Move:** section 7 unchanged into the command, the short section 7 into the core, the beginning of `/rdd-migrate`, the three corrected links.
  - [x] **1.3 Compare old and new** section 7 (V3): only references differ; nothing else loads the block.
  - [x] **1.4 Apply the differences** to the steps and adapt the checks.
  - **Verify (after full parent slice):** `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- test/migration-skill.test.ts test/record-format.test.ts test/superstory-text.test.ts test/rename-skill.test.ts test/record-contracts.test.ts`; typecheck and lint of `tools/methodology`; V1 for section 7; V3; `diff -r`. No `SC-*` (no user interface). **Estimate: 2 to 4 minutes.**
  - **Show-Runners (after tests pass):** None: no profile is configured and there is no user interface.

- [x] **2. Version operations are short in the core**
  - **Scope:** Core section 6; `rdd-register-version`, `rdd-release-version`, `rdd-rename-version`. D-12 to D-18, D-33, D-55 to D-59; the write check moves to `rdd-rename-version`; the outline of `/rdd-register-version` ([plan, section 1](./02-plan.md#outlines-that-the-core-needs-and-does-not-have)). Problem inheritance stays in full.
  - **Dependencies:** 1
  - **Requirements:** FR-001 to FR-003, FR-012, FR-013; AC-001, AC-002
  - **Data & Classifications:** None
  - **Cross-Cutting:** The Product Owner's decisions at a release stay as they are, unless a named difference changes them.
  - **Verify (after full parent slice):** `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- test/rename-skill.test.ts test/superstory-text.test.ts test/record-contracts.test.ts`; typecheck and lint of `tools/methodology`; V1 for section 6; `diff -r`. No `SC-*`. **Estimate: 1 to 3 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **3. The Bug Fix Lifecycle is short in the core**
  - **Scope:** Core section 4; `rdd-fix`, `rdd-reconcile-fix`. D-22 to D-25, D-35 to D-38. Merge: R-0014 goes. Expected behavior and fix workspaces stay in full.
  - **Dependencies:** 2
  - **Requirements:** FR-001 to FR-003, FR-012, FR-013; AC-001, AC-002
  - **Data & Classifications:** None
  - **Cross-Cutting:** None.
  - **Verify (after full parent slice):** `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- test/superstory-text.test.ts test/record-contracts.test.ts`; typecheck and lint of `tools/methodology`; V1 for section 4; `diff -r`. No `SC-*`. **Estimate: 1 to 2 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **4. The Story stages are short in the core**
  - **Scope:** Core section 3; `rdd-register-story`, `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`, `rdd-reconcile-methodology`. D-01 to D-08, D-19, D-21, D-31, D-39 to D-54 (D-54 changes nothing). Gates, approvals and the shared iteration rules stay. Moved: one rule to `rdd-implement`, two to `rdd-sandbox`, one to `rdd-specify`. The outline of `/rdd-reconcile-methodology`.
  - **Dependencies:** 3
  - **Requirements:** FR-001 to FR-003, FR-012, FR-013; AC-001, AC-002
  - **Data & Classifications:** None
  - **Cross-Cutting:** No approval gate is added or removed beyond the decided differences.
  - [x] **4.1 Commands receive** their rules and corrections.
  - [x] **4.2 Core is condensed.**
  - **Verify (after full parent slice):** `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- test/superstory-text.test.ts test/record-contracts.test.ts test/migration-skill.test.ts`; typecheck and lint of `tools/methodology`; V1 for section 3; `diff -r`. No `SC-*`. **Estimate: 1 to 3 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **5. A request without a command reaches the rules, and nothing points nowhere**
  - **Scope:** The approved paragraph ([specification, section 13](./01-spec.md#13-text-for-approval)) after the introduction. Superstory and shared differences: D-09 to D-11, D-20, D-26 (also searched in the other commands), D-27 to D-30, D-32, D-34. Merges: R-0128 and R-0550 go. All links and mentions of moved text in the Skills, `AGENTS.md` and `docs/`. New checks in `tools/methodology`: references (V5, refuses a broken one) and core text (V6: the paragraph word for word, at most 60,000 characters, no agent folder in the core or the moved block, the four points of `/rdd-migrate`). Separately, the added rules in `TEST_METHODOLOGY.md` (step 5.2) and in `rdd-superstory` and the core (step 5.3).
  - **Dependencies:** 4
  - **Requirements:** FR-004 to FR-006, FR-016, FR-019, FR-023 to FR-025; AC-002, AC-003, AC-010, AC-012, AC-015, AC-017 to AC-019
  - **Data & Classifications:** None
  - **Cross-Cutting:** `AGENTS.md` itself is not changed. Above 60,000 characters the Product Owner decides how to go on (NFR-1).
  - [x] **5.1 Compaction:** everything in the scope except the three added rules.
  - [x] **5.2 Added rule, separately:** the paragraph *Computer load*, word for word, in `TEST_METHODOLOGY.md` ([plan, section 9](./02-plan.md#9-added-rule-computer-load)), and its check (V12) in `test/core-text.test.ts`. Nothing else in that file changes. If it conflicts with an existing rule, show the Product Owner the conflict and leave the text as it is.
  - [x] **5.3 Second and third added rule, separately:** (a) the paragraph *Separate sessions*, word for word, as step 6 of section 2 of `rdd-superstory` in both Skill folders ([plan, section 10](./02-plan.md#10-added-rule-separate-sessions)); (b) in the core, "A Superstory also works sequentially in one chat." in place of the former sentence, with its check in `superstory-text`; (c) the sentence *Shared working copy for documents*, word for word, in section 5 of the core ([plan, section 11](./02-plan.md#11-added-rule-shared-working-copy-for-documents)); (d) the sentence on who writes the Superstory hub, word for word, in the core's "Superstories" directly after "and the version's row." ([specification, section 17](./01-spec.md#17-added-rule-shared-working-copy-for-documents)). Take (a) and (c) from the specification, sections 16 and 17, as extended on 2026-12-23. The open point of section 17 was decided on 2026-12-23; its sentence is part of (c). Their checks (V13, V14) go into `test/core-text.test.ts`.
  - **Verify (after full parent slice):** `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- test/core-text.test.ts test/references.test.ts test/superstory-text.test.ts test/record-contracts.test.ts test/rename-skill.test.ts test/migration-skill.test.ts`; typecheck and lint of `tools/methodology`; V1 for all rules; V12 (`TEST_METHODOLOGY.md` against its starting text); V13 and V14 (`rdd-superstory` and the core before and after step 5.3); `diff -r`. No `SC-*`. **Estimate: 2 to 4 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **6. An independent agent finds every old rule (check in reverse)**
  - **Scope:** An agent in a fresh context gets the starting text and the new files, not the inventory (V2). Each deviation is compared with the decided differences and merges. One that they do not explain is a missing or changed rule: it goes back to its slice, and the agent checks the corrected places again. Report the size of each section before and after.
  - **Dependencies:** 5
  - **Requirements:** FR-002, FR-011, FR-013, FR-015; AC-001, AC-002, AC-008, AC-009, AC-015
  - **Data & Classifications:** None
  - **Cross-Cutting:** Not one of the six approved sessions. It runs before the freeze. It checks the old rules only: the agent does not get `TEST_METHODOLOGY.md`, whose added rule is checked by V12, and gets `rdd-superstory` without the paragraph *Separate sessions* and the core without the two added sentences (section 5 and "Superstories"), which are checked by V13 and V14.
  - **Verify (after full parent slice):** V2 lists every old rule with its new place, none missing, none changed; the checks of a corrected slice run again. No `SC-*`. **Estimate: 15 to 30 minutes, over ten; a rough figure without a measured basis.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **7. Agents behave as before (six sessions)**
  - **Scope:** S1 to S6 with the messages and expected results of the [plan, section 6](./02-plan.md#6-agent-sessions-approved-for-implement), in synthetic projects outside the repository, on the development copy. Record request, expected and actual result in `03-implementation-log.md`. A correction of the text reruns the checks of its slice.
  - **Limit (changed by the Product Owner on 2026-12-23):** a failed session runs once on the old text for comparison. After a correction it may run once again without asking. If it fails again, stop and ask. Any other further session needs approval first.
  - **Dependencies:** 6
  - **Requirements:** FR-006, FR-009, FR-021, FR-022; AC-004, AC-006, AC-014; NFR-2
  - **Data & Classifications:** None; synthetic data only. `S5` uses the fixture `service-a`, whose protected files are never opened or searched.
  - **Cross-Cutting:** No Codex session. A correction that changes a rule's meaning or a decided text goes to the Product Owner first.
  - **Verify (after full parent slice):** each session meets what was written down before it ran. No `SC-*`. **Estimate: 10 to 30 minutes in total, over ten, without reruns.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **8. Methodology `3.1.0` carries the new text**
  - **Scope:** **Stop before this slice** and show the Product Owner in short: the result of the reverse check, the results of the sessions, the size before and after, everything still open, and the new identity. After approval of the identity, copy the resources, `TEST_METHODOLOGY.md` and `rdd-superstory` with their added rules included; manifest, ledger, the pinned expectations and the fixture of `packages/agents`; checks of the distributed copy move to the new places. The set of file locations stays. PM-1: impact check, record only. Tell the Product Owner to start new sessions (BR-6).
  - **Dependencies:** 7
  - **Requirements:** FR-017, FR-019, FR-023 to FR-025; AC-005, AC-007, AC-011, AC-012, AC-017 to AC-019
  - **Data & Classifications:** None
  - **Cross-Cutting:** Independent versioning; this repository's `.rdd/manifest.json` stays.
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace tools/methodology --workspace packages/methodology` (whole suites, reason: ledger, contract and location gates and pinned resources span both); `npm test -- --workspace packages/agents -- test/claude-code-baseline.test.ts test/claude-code.test.ts test/codex.test.ts`; `npm test -- --workspace packages/core -- test/initial-version.test.ts test/methodology.test.ts test/update-plan.test.ts test/update.test.ts`; `npm test -- --workspace tools/distribution -- test/methodology-content.test.ts test/matrix.test.ts`. `matrix.test.ts` is a complex infrastructure test and is affected, because it pins the identity (the plan expected none). No `SC-*`. **Estimate: 4 to 8 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **9. An existing project gets the change with `rdd update`**
  - **Scope:** Practice projects outside the repository, initialized with the published `3.0.0` and updated with the built Toolkit: with Claude Code and with Codex; with an edited core; with an own version of a command. One has an unfinished Story 000.
  - **Dependencies:** 8
  - **Requirements:** FR-009, FR-018; AC-006, AC-011, AC-016; NFR-3
  - **Data & Classifications:** None; synthetic data only.
  - **Cross-Cutting:** No publication and no change to any of the Product Owner's projects.
  - **Verify (after full parent slice):** V8: every changed file equals the distributed one; with an edited core nothing changes; an own command stays and is listed. V9: `rdd validate` reports the same record findings before and after, and the Story 000 records are unchanged. No `SC-*`. **Estimate: 3 to 6 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [ ] **10. Users can read what changed**
  - **Scope:** Changelog entry of FR-020 with the sentence on own commands ([plan, section 4](./02-plan.md#4-delivery)), already approved with the specification and the plan: ask the Product Owner only if it is no longer true. Under "New", the approved line of FR-023: "Test runs leave part of your computer free unless you allow more." Also under "New", the approved line of FR-024: "When you create a Superstory, an agent that can work in separate sessions now offers to prepare its Stories in parallel." The page `guides/testing` gets the rule *Computer load*; `guides/parallel-work`, section "Superstories", gets the rule *Separate sessions* and `rdd-superstory` as a declared source, its section "Several agents in one repository" gets the shared working copy for documents, also beside the one session that is changing code ([plan, section 11](./02-plan.md#11-added-rule-shared-working-copy-for-documents)), and the page says that the offer was not tried in an agent session of this Story. The public pages named there, page by page with `tools/presentation verify-page`, each affected page with a recorded verification. State that no real Codex has run with these rules.
  - **Dependencies:** 8, 9
  - **Requirements:** FR-020, FR-023 to FR-025; AC-013, AC-014, AC-017 to AC-019
  - **Data & Classifications:** None
  - **Cross-Cutting:** PM-1 in full; a change of an availability term or a published identifier needs the Product Owner's decision. PM-3, once Story 006 has adopted it: entry under "Unreleased", recorded at Reconcile. PM-2: no presentation release. `verify-page` refuses while a declared source has uncommitted changes, so **the sources must be committed first**. The Product Owner authorized this on 2026-12-23: commit what the page verification needs without asking again, with the Commit Gate; leave other Stories' files out; never push.
  - **Verify (after full parent slice):** `npm test -- --workspace public-documentation` (whole suite, reason: it is the Documentation validator); `node tools/presentation/dist/cli.js impact` shows no drift; a changelog check of Story 006 that reads the file. No `SC-*`. **Estimate: 2 to 4 minutes of checks.**
  - **Show-Runners (after tests pass):** None: no profile configured.

## After All Slices

- **Full Tests:** 12 to 15 minutes. The documentation-only exception does not apply: tests read these texts.
- **They also prove the changed test configuration.** Tell the Product Owner whether Full Tests became slower and by how much, compared as the [plan, section 9](./02-plan.md#9-added-rule-computer-load) says. The estimate above was made before the change.

## Coverage

| Slice | Functional requirements | Acceptance criteria |
|---|---|---|
| 1 | FR-007 to FR-011, FR-014, FR-019 | AC-005 to AC-008 |
| 2, 3, 4 | FR-001 to FR-003, FR-012, FR-013 | AC-001, AC-002 |
| 5 | FR-004 to FR-006, FR-016, FR-019, FR-023 to FR-025 | AC-002, AC-003, AC-010, AC-012, AC-015, AC-017 to AC-019 |
| 6 | FR-002, FR-011, FR-013, FR-015 | AC-001, AC-002, AC-008, AC-009, AC-015 |
| 7 | FR-006, FR-009, FR-021, FR-022 | AC-004, AC-006, AC-014 |
| 8 | FR-017, FR-019, FR-023 to FR-025 | AC-005, AC-007, AC-011, AC-012, AC-017 to AC-019 |
| 9 | FR-009, FR-018 | AC-006, AC-011, AC-016 |
| 10 | FR-020, FR-023 to FR-025 | AC-013, AC-014, AC-017 to AC-019 |

No `SC-*` scenarios are planned ([plan, section 5](./02-plan.md#5-verification)).
