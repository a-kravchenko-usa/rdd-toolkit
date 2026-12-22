# 004-make-methodology-great-again — Technical Plan

**Approved by the Product Owner on 2026-12-21, with one correction to P-2.** The decisions are in section 10 and are worked into the text.

Plan for the approved [specification](./01-spec.md). The change is rule text, one small option in the repository's test reporter, and the established version step for the distributed methodology.

## 1. Approach

1. Each rule lives once. Testing rules are in `TEST_METHODOLOGY.md` §5, iteration states in the RDD Core §3. `AGENTS.md`, the Core and the Skills name a rule and point to it.
2. The repository's copy is edited and read through first. The same bytes form the `3.0.0` candidate **outside the repository**.
3. The real Codex runs on that candidate. The Product Owner decides on `Q-028` and approves the identities. Only then is the candidate frozen here.
4. No commit is made between the first text edit and the freeze, so no committed state holds diverging copies.

## 2. Rule text

### 2.1 `TEST_METHODOLOGY.md` §5: exact new text

It replaces *Verification by lifecycle point*, adds *Test classes* and *Full Tests*, and changes *Parent Slice verification* where stated.

> ### Verification by lifecycle point
>
> Three levels of testing and two Git gates verify the work. This table is the one statement of what runs when and who approves it.
>
> | Point | What runs | Product Owner approval |
> |---|---|---|
> | **Each Parent Slice** | **Onion Testing:** the tests the slice's change affects, of either class | Before any full regression suite, and when the slice's verification is estimated to exceed, or has exceeded, ten minutes in total |
> | **All Parent Slices complete** | **Full Tests:** the complete ordinary regression set, once | Not needed, at any duration |
> | **Before a product release** | **Release Tests:** the complete applicable automated test inventory, of both classes, and the release checks | Always, explicitly, for a stated scope and estimate |
> | **Commit** | The **Commit Gate**, Rings 0 to 2, for the change being committed | Before a run estimated to exceed ten minutes |
> | **Push** | The fixed backbone under *Local development and pre-push* | Not needed for the backbone |
>
> The Git gates are independent of the levels. Completing a slice or passing Full Tests neither requires nor authorizes a commit or a push, and a commit or push made between slices runs its own checks. The Product Owner may always order a broader run.
>
> ### Test classes
>
> - A **complex infrastructure test** needs an environment that must be built, started or emulated beyond the test runner and the product's own processes, for example a temporary version-control repository, a package build or installation, a container, a virtual machine or an emulated platform, **and** is named in the project's list.
> - Every other automated regression test is **ordinary**. Ordinary automated E2E scenarios are part of Full Tests.
>
> The required environment decides, never the duration: a slow test is not complex for being slow, and a fast one that needs such an environment qualifies. Being an integration test or using a real browser does not by itself make a test complex.
>
> The project keeps the list in `tests/README.md`, or links it from there, with a reason for each entry. An entry names a test, a file or a suite. An agent may propose an entry; the Product Owner approves every addition. A test is never listed to make a failing or slow run pass. An unlisted test is ordinary, so a project without a list has only ordinary tests and the three levels apply unchanged.
>
> The class decides only what Full Tests leaves out. It never excuses leaving an affected test unrun at a slice.

*Parent Slice verification* keeps its heading, which the Skills cite. Its changes:

| Place | New text |
|---|---|
| Opening | "Onion Testing verifies a Parent Slice: start at the change and grow outward only as far as its effects reach. A slice's checks are:" |
| Second bullet | "the unit, component, integration and guard tests **of either class** that exercise the behavior the slice changes, …" (rest unchanged) |
| Paragraph after the bullets | Begins: "Impact alone selects the tests. An affected complex infrastructure test runs and counts toward the ten minutes; an unaffected test does not run merely because it shares a component or suite with an affected one." The present paragraph follows unchanged |
| *Full regression suite* bullet | Gains at its end: "Full Tests is the one automatic broad run. It follows the last slice and is not one of its checks." |

The ten-minute, minimum-and-maximum and approval bullets do not change.

> ### Full Tests
>
> When the last remaining Parent Slice has passed its own gate, run every ordinary regression test of the repository once, and no complex infrastructure test merely for breadth. This is a separate step after the slices. It needs no approval, whatever its estimated or actual duration, and its time counts toward no slice's ten minutes.
>
> - **Exception.** A purely documentation-only Story may skip Full Tests when neither executable behavior nor any test expectation can be affected. Record the justification in the Story. A document that an automated test reads does not qualify.
> - **Failures.** Classify them under Section 6; the 2-Strike Circuit Breaker applies. After a fix, rerun the failing tests and the tests of what the fix touched, not the whole set. A failure the Story did not cause, including one already registered, is recorded and presented to the Product Owner for a disposition. It is neither fixed silently nor ignored.
> - **Gate.** Implement is complete only when Full Tests has passed, was skipped under the exception, or the Product Owner has dispositioned what remains. An interrupted run has not passed: run it again and infer nothing from the part that finished.
> - **Iterations.** An implementation iteration that adds or reworks slices makes earlier evidence stale. Full Tests runs once more when all slices are complete again.
> - **Record.** The Story's execution record states the command, the outcome, the duration, the tested revision and working-tree state, and that complex infrastructure tests were excluded.

> ### Release Tests and specialized execution
>
> Release Tests verifies an actual product release. It runs the complete applicable automated test inventory, every complex infrastructure test included, and the project's release checks. That contains everything the Commit Gate would run, so the two are not run separately for a release.
>
> - **Approval.** It starts only on the Product Owner's explicit approval, given on a request that states the scope and an estimate. Thirty minutes or more is acceptable once approved.
> - **Other checks.** The request lists, one by one, manual acceptance, special real-agent experiments and every other check that needs the Product Owner's separate involvement, such as persona, real-world, load and capacity runs. Each is agreed or declined explicitly. None is started unasked or left out silently.
> - **Never automatic.** No Story stage, Bug Fix, commit, push or Knowledge version command triggers it. Section 7 governs the Knowledge commands.

The two present bullets on persona, real-world, load and capacity runs follow it unchanged.

### 2.2 Other places in `TEST_METHODOLOGY.md`

| Place | Change |
|---|---|
| §4, Bug Fixes, Verification | "A fix has no Parent-Slice Gate or planned `SC-*` scenarios" becomes "A fix has no Parent-Slice Gate, planned `SC-*` scenarios or Full Tests" (BR-4) |
| §5, Local development, second bullet | "run the applicable Onion verification" becomes "run the Commit Gate" |
| §5, Local development, new bullet | "**Reuse of results.** A commit or push gate may count a recorded passing result for a test it requires if the code, configuration, dependencies and execution conditions relevant to that test are unchanged since that run. State which results are reused and from which run. Every other check the gate requires still runs. If it cannot be shown that nothing relevant changed, run the test." |
| §5, heading *Onion verification* | Becomes *Commit Gate*; first sentence "The three rings below are the Commit Gate."; last sentence "before a Commit Gate run estimated to exceed ten minutes". The rings do not change |
| §5, Nightly Net | "Verify fixes with the applicable Onion" becomes "with the Commit Gate"; "one final combined Onion" becomes "one final combined Commit Gate run" |
| §8.4 | "Onion selection misses" becomes "Commit Gate selection misses" |

§1, §6 and §7 were read; nothing in them contradicts the new rules.

### 2.3 `AGENTS.md` §7 (exact text, constitutional)

Current:

> Run affected checks for small changes and Parent Slices, onion for commits, fixed backbone for pushes, and full release checks for actual product releases (not the documentation-only `/rdd-release-version` operation). Between Parent Slices, the last included, never run a full regression suite without the Product Owner's prior approval. Never run planned-only commands. Ask before an onion, or a Parent Slice's total verification, exceeding ten minutes.

New:

> Run Onion Testing (the affected checks) for small changes and Parent Slices, Full Tests once when all Parent Slices of a Story are complete, the Commit Gate for commits, the fixed backbone for pushes, and Release Tests for actual product releases (not the documentation-only `/rdd-release-version` operation). Full Tests needs no approval at any duration; Release Tests always needs the Product Owner's explicit approval. Between Parent Slices, the last included, never run a full regression suite without the Product Owner's prior approval. Never run planned-only commands. Ask before a Commit Gate run, or a Parent Slice's total verification, exceeding ten minutes.

The distributed template gets the same edit. Nothing else in `AGENTS.md` changes.

### 2.4 `DEVELOPMENT_METHODOLOGY.md` §3

| Place | Change |
|---|---|
| Stage 2, action 3 | "keep slice checks apart from **Full Tests and from** commit, push and release checks" |
| Stage 4, Verification Target | Add: "State the estimate of Full Tests once, separately from the slices, for information." |
| Stage 5, targeted mode | Add: "If no slice then remains, Full Tests follows." |
| Stage 5, after the slice cycle | New bullet: "**Full Tests:** When no unchecked parent slice remains, in either mode, run Full Tests under `TEST_METHODOLOGY.md` as a separate step. Implement becomes `Completed` only when its gate there is satisfied." |
| Stage 5, iteration, item 2 | The sentence that keeps Sandbox open "until the revised Tasks are approved" is replaced by "During the iteration the hub shows the states below." |
| Stage 5, iteration, item 3 | Add first: "Preparation of Tasks does not begin while Sandbox is `In Progress`, although the Tasks stage already reads `In Progress`. Completing Sandbox depends only on the approval of the Sandbox." |
| Stage 5, iteration, item 4 | Add: "Earlier Full Tests evidence is stale." |
| Stage 5, after the iteration list | The four-row state table of FR-018, verbatim |
| Stage 6, action 1 | Add: "Require the Full Tests evidence of Stage 5." |

No record contract changes: the states and their terms are those of C1.

### 2.5 Skills (`.claude/skills/`, then the same bytes in `.agents/skills/`)

| Skill | Change |
|---|---|
| `rdd-plan`, §3 item 6 | Slice checks stated apart from Full Tests and from commit, push and release checks |
| `rdd-plan`, §2 refinement | Sandbox requiring revalidation is "`Not Started`, **or `In Progress` within an implementation iteration**". Without this the Skill contradicts FR-018 |
| `rdd-tasks`, §2 item 5 and approval step | Full Tests is not a slice check and needs no approval; its estimate is stated once, separately |
| `rdd-tasks`, template | After the Slice List: `## After All Slices` with `- **Full Tests:** <estimate, or the documentation-only exception with its justification>`. It is outside the contracted section, so C5 is unaffected |
| `rdd-implement`, §1 item 5 | If every slice is complete but Full Tests evidence is missing or stale, resume there |
| `rdd-implement`, new §3 | Full Tests after the last slice, in both modes: run, classify, record, gate; link to `TEST_METHODOLOGY.md`. The present §3 becomes §4 |
| `rdd-implement`, step 5 | "If all approved parent slices are complete" leads to §3 instead of straight to `Completed` |
| `rdd-reconcile`, entry gate | The sentence "The absence of a full regression run is not missing verification…" is replaced: require Full Tests evidence that it passed, was dispositioned by the PO, or was skipped under the documentation-only exception with its justification |
| `rdd-sandbox`, §6 iteration | Mark Sandbox **and Tasks** `In Progress` while Implement stays `In Progress` (paused) |

The other nine Skills were searched for testing levels and iteration states. None contradicts the new rules, so they stay unchanged.

### 2.6 Other repository documents

- **`PRODUCT_METHODOLOGY.md`, PM-1:** "while `RB-005` is open" becomes "while its full acceptance is unfinished" (D-6). Nothing else.
- **`README.md`:** "Onion-based regression testing." becomes "Three testing levels: Onion Testing per slice, Full Tests per Story, Release Tests before a release." `RDD-TOOLKIT-ROADMAP.md` is a historical plan and stays.

## 3. This repository's test policy and tooling

### 3.1 The list of complex infrastructure tests (approved with P-2)

**Rule applied here.** A test is listed when it needs either of these, however fast it is:

1. one of this repository's own packages or releases, built, packed or installed for the test;
2. a temporary Git repository.

| Workspace | Listed files | Environment |
|---|---|---|
| `tools/distribution` (13) | `coverage`, `fixtures`, `installed`, `installed-codex`, `installed-launcher`, `installed-studio`, `matrix`, `safeguard`, `scenarios`, `terminal-feasibility` | The shared Toolkit package, built and installed twice by the suite's global setup |
| | `assembly`, `pack`, `publication` | Assemble or pack the Toolkit package themselves |
| `tools/presentation` (10) | `presentation-build`, `presentation-release`, `presentation-version`, `produce`, `recover`, `local`, `packed-artifact` | Build, produce or install presentation releases, most of them in a temporary Git repository |
| | `impact`, `rules-git` (new), `manifest-activation-git` (new) | Temporary Git repository |
| `tests/browser` (1) | `bc-12` | Produces the presentation artifact and installs it into a consumer project |
| `tests/reporter` (4) | `git`, `runner`, `workspaces`, `linux-ingest` | Temporary Git repository |
| `apps/studio` (1) | `working-tree-real` | Temporary Git repository |
| `apps/cli` (1) | `studio-working-tree-scenarios` | Temporary Git repository |
| `packages/core` (1) | `initial-version-git` (new) | Temporary Git repository |
| `public-documentation` (1) | `declarations-git` (new) | Temporary Git repository |
| Linux container runs | `npm run test:linux` | Containers. They were never part of `npm test` |

That is **32 files** and the Linux container runs. The Git entries hold 91 tests. They were found by searching every test, test helper and development tool for repository creation, helpers' users included.

**Files that mix both kinds are separated.** Listing them whole would drop ordinary tests from Full Tests, against FR-005. The tests move unchanged, assertions included:

| File today | Git tests | Ordinary tests | Change |
|---|---|---|---|
| `packages/core` `initial-version` | 2 | 142 | Git tests move to `initial-version-git` |
| `public-documentation` `declarations` | 3 | 4 | Git tests move to `declarations-git` |
| `tools/presentation` `rules` | 14 | 33 | Git tests move to `rules-git` |
| `tools/presentation` `manifest-activation` | 1 | 22 | Git test moves to `manifest-activation-git` |
| `tests/reporter` `runner`, `workspaces`, `linux-ingest` | 16, 6, 10 | 1, 1, 2 | The four ordinary tests move to one new file, `parsing` |

A moved test gets a new recorded identity, because the identity contains the file name. Its old row stays in `TEST-STATUS.md` as the last result under the old name.

The class changes only Full Tests. An affected listed test still runs in Onion Testing, under the ten-minute and approval rules, and the Commit Gate and push backbone keep their content.

**Ordinary:** everything else, including all other browser scenarios (D-4). The other 30 files of `tools/distribution` (451 tests) passed without the package setup in a diagnostic run, none above 5 s. `tar` among them runs `npm pack` on a two-file sample, not on a package of this repository; it stays ordinary, as first proposed.

### 3.2 The command

`npm test -- --ordinary` runs exactly the ordinary set and records it through the existing reporter.

- **`tests/complex-tests.json`** (new): `format: 1` and entries with a repository-relative `path` and a `reason`, in the style of `tests/linux-exclusions.json`.
- **`tests/reporter/src/`:** a small module reads and checks the list. The runner passes one `--exclude <file>` per listed file to Vitest in that workspace. The run prints how many listed files it left out.
- **Refusals, before any test runs:** a malformed list, an empty reason, a duplicate, or a path that is no test file of a known workspace. A renamed file therefore cannot silently change the selection.
- **Its own tests** follow the rule: checks of the list are ordinary; the check that a run leaves out exactly the listed files needs the reporter's Git fixture and goes into `runner`.
- **`--ordinary` stands alone.** It is refused with `--workspace`, `--affected` or Vitest arguments, so it always means the complete ordinary set and never narrows a slice's affected tests.
- **`tests/reporter/package.json`** declares the list under `rddTest.extraReads`.

### 3.3 `tools/distribution/vitest.config.ts`

Its global setup builds and installs the package for **any** test of the workspace, so excluding files alone would still pay for it. The configuration is split into two Vitest projects: the ten files that use the shared package, with the global setup, and all others without it. A trial with the installed Vitest 5.1.2 confirmed that the setup is skipped when its project has no selected file, and that `--exclude` applies inside projects. Test identities contain no project name, so recorded results keep their identity.

### 3.4 `tests/README.md`

- Sections by level: Onion Testing (the present slice commands), **Full Tests** (`npm test -- --ordinary`), Commit Gate (the present rings), push backbone (unchanged), **Release Tests**.
- *Complex infrastructure tests*: the rule of 3.1 and a link to the list.
- *Release Tests* names what this repository has. Automated: `npm test`, `npm run test:linux`, and the gates of `tools/distribution`. To be agreed one by one: by-hand browser and launcher checks, and real-agent runs.
- The note on unrecorded runs says "Full Tests, Commit Gate" where it says "Onion".

## 4. Methodology `3.0.0`

The 18 resources keep their locations. **Nine change** (eight before amendment 1, which adds `rdd-fix`): the `AGENTS.md` template, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` and the Skills `rdd-plan`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` and `rdd-sandbox`. The structure rules and record contracts repeat the content of `2.4.0` under the new version.

### 4.1 Candidate, outside the repository

A copy of the working tree in `~/rdd-codex-verify/` receives the complete version step of 4.3 with `regenerate --version 3.0.0`. The Toolkit package is packed and verified there. The repository's distributed methodology does not change yet.

### 4.2 `Q-028` with a real Codex (starts only on your go-ahead)

| Item | Protocol |
|---|---|
| Project | New folder, Git, `rdd init` with the Codex integration from the candidate package, one commit. Nothing else is added |
| Story | One small function with one test, from Specify through Implement |
| What may be typed | Stage invocations, approvals, and answers to Codex's questions. `Q-028` is not mentioned |
| Second run | In a second fresh project, if the first shows no obstruction |
| Record | `03-codex-verification.md`: versions, package digest, everything typed, where and why Codex stopped or what it did about the missing reporter and typecheck, one result per run (*obstruction reproduced*, *not reproduced*, *worked around*), and the limits |
| Private data | Raw sessions stay outside the repository; the record holds no personal path or credential |

Codex 0.178.0 is installed, the version of the original observation. Requests it makes for approval on screen are yours to answer. The result is presented, `Q-028` stays `Open` until you decide, and any change to the candidate's text returns to you with the question whether to repeat the run.

### 4.3 Freeze, after approval of the two identities

| Area | Change |
|---|---|
| `packages/methodology` | The eight resources; `manifest.json` and one ledger entry; the `3.0.0` rule set and contract set |
| `packages/core` | `INITIAL_VERSION_METHODOLOGY` |
| `packages/agents` | `claude-code-baseline.json` |
| Tests that name the bundled version | The files changed for `2.4.0` (`v2.2/006` plan, section 3), including version patterns written as `2\.4\.0` |
| **Tests that use `3.0.0` as an unknown or later version** | `packages/methodology` `records`, `packages/core` `records-project` and `validation-records`, `apps/cli` `update-scenarios`. They need another version number, or they fail or stop testing the refusal |

Each expectation is changed individually. The frozen files must equal the candidate byte for byte. Ledger entries, rule sets and historical fixtures of earlier versions do not change.

**This repository's `.rdd/manifest.json` stays at `2.4.0`**, as decided for the last version: the installed Toolkit 2.2.0 bundles `2.4.0`, and with `3.0.0` recorded its Studio would show no Story states. Until a Toolkit with `3.0.0` is installed, `rdd validate` reports changed resources as warnings.

## 5. Documentation (PM-1)

| Page | Change |
|---|---|
| `guides/testing` | The three levels, the two gates, test classes and result reuse. The visible heading becomes "Before a commit: the Commit Gate"; **the identifier `#onion` stays** |
| `story-lifecycle/tasks`, `implement`, `reconcile` | Full Tests: estimate, step after the last slice, required evidence |
| `story-lifecycle/sandbox` | The state sequence of an iteration |
| `reference/glossary` | Onion Testing, Full Tests, Release Tests, Commit Gate, complex infrastructure test |
| `reference/skills`, `reference/platforms`, and other pages that call `2.4.0` the bundled version | The version statement, where it becomes false |
| The nine pages the specification lists for reading | Changed only if they contradict the rules (`concepts/roles` names an "Onion verification run") |

New rules are marked as development state, as before. No identifier is removed or renamed, and no digest is refreshed (`Q-054`). Fundamental is updated at Reconcile, after which the impact check runs again.

## 6. Delivery boundaries

| Part | Content | Depends on |
|---|---|---|
| A. Rules | Section 2 and the read-through | Plan approval |
| B. Test tooling | Section 3 | A |
| C. Candidate and Codex | 4.1 and 4.2 | A, B, your go-ahead |
| D. Freeze | 4.3 | C, your decision on `Q-028`, approval of the identities |
| E. Public Documentation | Section 5 | D |
| Then | Full Tests, once | All slices |

## 7. Verification

**Classification:** rule text, versioned data and internal development tooling, with no user interface. By the Test Pyramid Gate this means **zero E2E scenarios**, so there are no `SC-*`. The Codex run is a separate, agreed experiment, not a test scenario.

| Part | Checks | Estimate |
|---|---|---|
| A | The read-through; the `tools/methodology` files `record-contracts`, `record-format`, `rename-skill`, `migration-skill` against the development copy; comparison of the two Skill folders | Under 1 min |
| B | Typecheck and lint; new reporter tests (accepts a valid list and excludes exactly its files; refuses each case of 3.2); the `tests/reporter` suite; the **whole `tools/distribution` suite**, because its test configuration changes; the separated files of 3.1; the identity comparison of AC-009 | 7 to 9 min |
| C | Package verification in the copy; the Codex protocol | Not a test run |
| D | Typecheck and lint; the pinned files of 4.3 plus `distributed-copy`, `initial-version` and `migration-boundary`, by file filter; `verify --development-copy --include-templates` | 5 to 7 min |
| E | Documentation validator and impact check | Under 1 min |
| **Full Tests** | `npm test -- --ordinary` | **12 to 15 min**, no approval needed (D-1) |

- **The Full Tests estimate** adds up measured workspace times of 2026-12-20 and 2026-12-21 without the listed files. `apps/cli` takes about 320 s and `tests/browser` 280 to 455 s, so these two dominate. Leaving out the Git tests saves about 25 s.
- **AC-009** is checked with `vitest list --no-static-parse`, which names tests without running them: the ordinary set and the listed files together must equal the full inventory, with no overlap. Without that option the command omits parameterized and conditional tests (it named 43 of 144 in `initial-version`). The same comparison before and after the separation of 3.1 shows that no test was lost.
- **If B or D approaches ten minutes**, the slice rule applies and I ask.
- **Independent commands run at the same time** where they share no output. Reporter runs stay one after another, because each rewrites `TEST-STATUS.md`.
- **Outstanding from `300df7e` (FR-031):** `migration-skill` runs in A, `v2-012-statement` in B, and `real-content` with the validator in E. Each result is reported against that list.
- **A commit** needs its Commit Gate when you ask for one. It will probably exceed ten minutes and need approval, less any results that may be reused.

| Requirement | Verified by |
|---|---|
| FR-001 to FR-012, FR-014 to FR-021, FR-026, FR-033, FR-034; AC-001 to AC-008, AC-010 to AC-013, AC-016, AC-023 | A: read-through of sections 7 and 11 of the specification, and comparison with section 2 |
| FR-013; AC-009 | B |
| FR-022 to FR-025; AC-014, AC-015 | C |
| FR-028, FR-029; AC-018, AC-019, AC-024 | D |
| FR-027; AC-017 | A, repeated for pages in E and for Fundamental at Reconcile |
| FR-030; AC-020 | E, and Reconcile |
| FR-031, FR-032; AC-021, AC-022 | The implementation log and Full Tests |

## 8. Cross-cutting obligations

- **PM-1** applies (section 5). **PM-2** does not: no presentation release is made.
- **Constitution:** the `AGENTS.md` edit needs approval of its exact text (2.3).
- **Independent versioning:** the freeze waits for separate approval of its identities.
- **Data and classifications:** none. **Show-Runners:** none configured, and no slice has a user interface.

## 9. Risks

| Risk | Handling |
|---|---|
| Codex is obstructed again | An expected possible result. It is presented; it does not fail the Story |
| A text defect is found after the freeze | The read-through and the Codex run come first |
| A pinned or "later version" expectation is missed | Full Tests runs all ordinary tests; packaging tests that name the version are in D |
| Splitting the distribution configuration changes what runs | The identity comparison, and one run of the whole suite in B |
| A Git regression goes unseen by Full Tests | The impact rule: a change that affects these tests runs them at its slice. The push backbone and Release Tests also run them |
| Codex reads the personal configuration of this computer | The run is started so that only the project's own instructions apply, and the record states how |

**Sandbox:** `Skipped` (P-5). There is no interaction to try out, and the one technical question, the Vitest configuration, was settled by the trial of 3.3.

## 10. Product Owner decisions

Given on 2026-12-21 with the approval of this plan. The freeze of methodology `3.0.0` and the start of the Codex runs keep their own approvals (4.2, 4.3).

- **P-1. Approved as proposed:** the exact `AGENTS.md` text (2.3).
- **P-2. Approved with one correction:** "Tests that create temporary Git repositories must also be classified as complex infrastructure tests and excluded from automatic Full Tests, regardless of their execution time. Infrastructure classification is based on the environment required, not the duration of execution." The impact-first principle stays mandatory: a complex test that a change affects runs in Onion Testing, subject to the existing approval rules. Worked into 2.1, 3.1 and 7.
- **P-3. Approved as proposed:** `npm test -- --ordinary` and the split of the `tools/distribution` test configuration (3.2, 3.3).
- **P-4. Approved as proposed:** this repository's manifest stays at `2.4.0` until a Toolkit that bundles methodology `3.0.0` is installed (4.3).
- **P-5. Approved:** Sandbox is skipped.

## 11. Amendment for implementation iteration 1

Covers FR-035 to FR-038 and AC-025 to AC-028. Sections 1 to 10 stay as approved, except where this section changes them.

### 11.1 Exact text

**`TEST_METHODOLOGY.md`, opening.** "The test infrastructure entry point describes how the repository implements these rules." becomes "The test infrastructure entry point, where the project has one, describes how the repository implements these rules." Then a new paragraph:

> **Stack independence.** These rules do not depend on a programming language, framework or technology stack. Each is met with the project's own stack and tooling. A check, layer or tool named here that the stack does not have, such as a typecheck, a linter, component tests or a simulator or device run, is not required: its absence blocks no stage, and a Story adds one only if that is in its scope or the Product Owner asks. This never removes the duty to test changed behavior. Where the project has no test tooling yet, the Story's plan verifies that behavior in the simplest way its stack offers, as part of ordinary planning and not as a prerequisite.

**`TEST_METHODOLOGY.md` §8.1, two new first bullets.**

> - **Applicability.** The automated reporting requirements of Section 8 apply once a project has an automated test. Before that, a missing reporting mechanism is never a reason to stop, ask or widen a Story or fix.
> - **Before a mechanism exists.** Tests without a reporting mechanism, or without `tests/README.md`, are likewise no reason to stop, ask or widen a Story or fix. Run them with the project's own commands and record every execution, failures and reruns included, with command, outcome, time and tested revision or working-tree state, in the Story's or fix's execution record (for a Direct Fix, its report). Do not write `TEST-STATUS.md` by hand. Until then, this record satisfies every rule or Skill that names the reporting mechanism or `tests/README.md`. Once the project has a mechanism, Section 8 applies in full. The Product Owner decides when to set one up.

**`rdd-implement`,** after "… through the applicable reporting mechanism.": "Before the project has one, record the executions in the Story's execution record instead, under *Test Status & Reporting* in `TEST_METHODOLOGY.md`; its absence is no reason to stop, ask or widen the Story."

**`rdd-fix`,** after "… and actual manual verification in `tests/status/TEST-STATUS-by-hand.md`.": "Before the project has a reporting mechanism, record the executions in the fix workspace, or the change report of a Direct Fix, instead, under *Test Status & Reporting* in `TEST_METHODOLOGY.md`; its absence is no reason to stop or ask."

**Compared with the text approved in conversation:** the stack paragraph replaces the single typecheck sentence, for your added principle; "automated reporting requirements" keeps manual verification unaffected; the "Until then" sentence covers the other places that name the mechanism or `tests/README.md` (`AGENTS.md` §7, RDD Core Stage 2, `rdd-plan`), so they need no edit; and the opening no longer links to a file a new project lacks as if it existed.

**Unchanged:** `AGENTS.md`, the RDD Core, the other Skills, project initialization and the Toolkit's behavior. The test layers, pyramid and budgets keep their text and are read with the stack paragraph.

### 11.2 Audit for stack-specific requirements

The `AGENTS.md` template, the two methodology documents, the Product Methodology template and the Skills were searched for tool and platform terms. Requirements that could demand something a stack lacks are the named test layers and checks of `TEST_METHODOLOGY.md` (§1 table, slice static checks, Ring 0) and the Skills that repeat them; the stack paragraph covers all of them. Mentions of simulators, devices, browsers, databases and mobile conditions are conditional or are prohibitions. The Git assumptions are not reopened here (`Q-029` is `Known Behavior`).

### 11.3 Effect on the rest of the Story

| Part | Change |
|---|---|
| New work, before the freeze | The text above, identical Skill copies, a rebuilt candidate in a new folder, new identities |
| §4.3 freeze | Nine resources; `claude-code-baseline.json` includes `rdd-fix` |
| §5 documentation | Also `story-lifecycle/plan` (the layer table), `reference/project-structure` (test records); `guides/testing` and `story-lifecycle/implement` gain the reporting applicability |
| §4.2 Codex | The run stays as evidence about the earlier candidate. A new run happens only if you ask for one |

### 11.4 Verification

No new test is planned: the change is rule text, and the behavior it governs is an agent's. Checks: a read-through matching each recorded `Q-028` stop to the new sentences (AC-025 to AC-028); the `tools/methodology` files `record-contracts`, `record-format`, `rename-skill` and `migration-skill` against the development copy; comparison of the two Skill folders; in the candidate copy, build, package `verify` and `verify --development-copy --include-templates`. Estimate: under 5 minutes of commands. Full Tests still runs once after all slices.

**Limit.** These checks show what the text says, not what an agent does with it.
