# 006-make-testing-great-again — Specification

## 1. Overview

A targeted correction of the RDD testing rules, so that each stage runs the tests that belong to it. Between Parent Slices an agent verifies the affected surface and nothing broader. Wider verification stays where it belongs: commit, push and release.

The change is to rule text: the governing documents, four Skills, this repository's testing guide and the public Documentation. It adds no lifecycle stage, tool, selector or registry.

## 2. Problem Statement

### What happens

Evidence from this repository's Stories:

| Observation | Source |
|---|---|
| Full `npm test` runs were made after slice 4, after slice 7 and after two correction packages. Each took about 6.5 minutes, so the ten-minute rule never applied | v2.1/001 log, lines 92, 259, 295 and 355 |
| The gate of slice 3 named four workspaces, not a full run. It still executed 3,588 tests in 660 s | v2.1/005 log, line 307 |
| The approved `Verify` named filtered suites. The agent also ran the whole `apps/studio` workspace, in slice 2 and again in slice 3. Each run produced a timing failure in code the slice did not touch, which then had to be investigated | v2.1/011, `03-tasks.md` lines 32 and 47; log lines 23 and 37 |
| A slice gate scheduled a full run (1,361 s). The agent started it without asking, although it exceeded ten minutes | v2.2/005 log, slice 7 |
| The Product Owner had to direct that only targeted checks run, or that the full suite not be repeated | v2/007 log, line 176; v2/010 implementation report, line 25; v2/013 log, line 75 |

### Why it happens

- **RC-1. Onion does not cover slices.** `TEST_METHODOLOGY.md` §5 and `AGENTS.md` §7 attach Onion to commits. The Parent-Slice Gate (§4) says "run the mapped checks" but never says how broad a mapping may be. No rule prohibits a full run between slices.
- **RC-2. The commit baseline is copied into slices.** Ring 0 means "affected workspaces and dependents". Plans and Tasks reuse it as a "Standard gate" for every slice. In this repository `apps/cli` and `tools/distribution` depend on almost everything, so that gate approaches the whole suite each time.
- **RC-3. The ten-minute rule covers only an Onion run.** A slice gate is not called an Onion, so the rule does not clearly apply. A full run estimated under ten minutes needs no approval at all.
- **RC-4. Plan and Tasks have no scope rule.** `rdd-tasks` asks for "exact automated checks" without limiting them. A full run enters `03-tasks.md` as one line among many, and approval of the breakdown then appears to authorize it. The last slice routinely receives one.
- **RC-5. Implement has a minimum but no maximum.** `rdd-implement` says to run the assigned checks. It does not say that adding broader ones is forbidden. The general advice to "widen to the touched feature and neighbors" after a bug has no limit at slice level.
- **RC-6. This repository's guide is wrong.** `tests/README.md` says the whole suite runs "in well under a minute", so "the rings are cheap". The latest full run took 22 min 41 s. It also equates the push backbone ("all repository unit tests") with `npm test`, which includes browser and packaging suites.

`PRODUCT_METHODOLOGY.md` does not contribute: PM-1 asks only for the Documentation validator (about one second) at a slice gate. The repository's and the distributed copies of the affected rules are identical, so every RDD project has RC-1 to RC-5.

## 3. Goals

1. An agent following the rules never runs a full regression suite between slices unless the Product Owner approved that run.
2. The Product Owner does not have to police test scope.
3. Every behavior a slice changes is still tested at that slice, for accepted and refused conditions.
4. A reader can tell from one place what runs at a slice, a commit, a push and a release.

## 4. Scope & Out of Scope

**In scope**

- `AGENTS.md` §7, `DEVELOPMENT_METHODOLOGY.md` (Stages 2, 4 and 5) and `TEST_METHODOLOGY.md`.
- The Skills `rdd-plan`, `rdd-tasks`, `rdd-implement` and `rdd-reconcile`, in `.claude/skills/` and `.agents/skills/`.
- The distributed copies of these resources, as methodology `2.4.0`.
- The approved `Q-059` correction of the Release Blocker settlement rule, exactly as recorded in its registry row (FR-016).
- `tests/README.md`, and the Fundamental and public Documentation pages that restate the changed rules.
- `PRODUCT_METHODOLOGY.md`: checked for consistency; no change is expected.

**Out of scope**

- Test runners, the reporter, automatic test selection, new commands, and making suites faster.
- Fixing known failing or flaky tests.
- The scenario budget, the 2-Strike Circuit Breaker, Nightly Net, the smoke set and the Bug Fix verification rules.
- `Q-028` and `Q-031` (reporting mechanism).
- Rewriting the `03-tasks.md` of existing Stories.

## 5. User Stories

- As a **Product Owner**, I approve a breakdown whose slices carry small, stated checks, and I am asked before anything long or broad runs.
- As an **AI agent**, I know the most I may run at a slice as well as the least.
- As a **team using the distributed methodology**, I get the same rules through the Toolkit.

## 6. Functional Requirements

**Verification by lifecycle stage**

- **FR-001.** `TEST_METHODOLOGY.md` holds one canonical statement of what is verified at each point. Other documents and Skills refer to it and do not restate it in different terms:

| Point | What runs | Product Owner approval |
|---|---|---|
| **Parent Slice** | The slice's mapped checks on its affected surface (FR-003) | When the slice's verification is estimated to exceed, or has exceeded, ten minutes in total, and before any full regression suite |
| **Commit** | The Onion, Rings 0 to 2, for the change being committed | Before a run estimated over ten minutes (unchanged) |
| **Push** | The existing fixed backbone | Not needed for the backbone (unchanged) |
| **Release** | The complete Onion, full regression scope and release checks | Under the Product Owner's authority (unchanged) |

- **FR-002.** Onion Verification is stated as the principle of all incremental verification: start at the change and grow outward only as far as the current stage requires. The rings are no longer described as a commit-only procedure.

**Parent Slice**

- **FR-003.** Slice verification consists of:
  - static checks (such as typecheck and lint) for the affected components and their dependents;
  - the unit, component, integration and guard tests that exercise the behavior the slice changes, including direct consumers of a contract it changes;
  - the `SC-*` scenarios the slice unlocks, and any product obligation due at the slice.

  Depending on a changed component is not by itself a reason to run the dependent's whole suite. Regression samples (Ring 2) belong to the commit (D-1).
- **FR-004.** A **full regression suite** is defined by its effect, not by its command: a run of all, or substantially all, tests of the repository or of the product. Naming every workspace, using an "affected" selector that resolves to nearly everything, or splitting the run into parts does not change what it is.
- **FR-005.** A full regression suite between Parent Slices is prohibited without the Product Owner's prior approval, whatever its estimated duration. The last slice is not an exception (D-2).
- **FR-006.** The ten-minute rule applies to slice verification. The estimate covers the slice's whole verification, not each command. Above ten minutes the agent asks first, stating what would run, why, the estimate and a narrower alternative. The limit also applies to the time actually spent: once the slice's cumulative verification time exceeds ten minutes, any further verification of that slice, reruns included, needs the Product Owner's approval (BR-3).
- **FR-007.** Approval of a broad or long run covers only the run it names. Approval of `03-tasks.md` covers such a run only if the agent presented it separately, with its reason and estimate, when asking for that approval.

**Skills**

- **FR-008.** `rdd-plan` maps verification to the affected surface. It does not define a uniform gate of all affected workspaces and dependents for every slice, and it keeps slice checks apart from commit, push and release checks.
- **FR-009.** `rdd-tasks` gives each parent slice the narrowest checks that prove its requirements, named precisely enough to run as written (suite, file or filter), with one short duration estimate for the slice. A whole component suite needs a stated reason. A full regression suite is not scheduled, except as an exception under FR-007.
- **FR-010.** `rdd-implement` treats the approved `Verify` as both the minimum and the maximum, and does not broaden it on its own.
  - If the actual change reaches a surface the mapping missed, it may add the specific tests for that surface, records what it added and why, and stays within FR-005 and FR-006.
  - After a failure it reruns the failing tests and the tests of what the fix touched. A failure does not justify a full run.
  - If an already approved breakdown schedules a full or over-ten-minute run that was not approved under FR-007, it asks before running it.
- **FR-011.** `rdd-reconcile` does not treat the absence of a full regression run as missing verification when the approved slice checks are complete.

**Consistency**

- **FR-012.** After the change, no statement in the in-scope documents and Skills contradicts FR-001 to FR-011 or leaves the scope of a slice open. This includes the short stage summary in `AGENTS.md` §7. The Product Owner approves the exact `AGENTS.md` text at Plan.
- **FR-013.** `tests/README.md` no longer claims that the whole suite is quick. It shows how to run a slice's narrow checks with the existing commands, and separates slice, commit and push commands (D-4).
- **FR-014.** The repository's own rules and the distributed ones change together and stay identical, except for the existing `AGENTS.md` and `PRODUCT_METHODOLOGY.md` template differences. The distributed change is methodology `2.4.0` (D-3). Versions up to `2.3.0` and the historical fixtures do not change.
- **FR-015.** Fundamental Knowledge and the public Documentation describe the corrected rules, under PM-1.

**Release Blocker settlement**

- **FR-016.** Methodology `2.4.0` and the repository's own copy carry the `Q-059` correction with its approved wording and its recorded list of affected texts. Only the version number differs from that record: `2.4.0` replaces `2.3.1`. Its scope and decisions are not reopened.

## 7. Business Rules

- **BR-1.** A narrower slice gate never excuses an untested change. If a behavior the slice changes has no test, the test is written, whatever the scope limit.
- **BR-2.** Completing a slice does not by itself require a commit Onion. The Onion runs when a commit is actually to be made.
- **BR-3.** A verification command that unexpectedly runs long may finish; it is not stopped at ten minutes, and the overrun is not a violation. Its actual duration counts toward the slice's total. If the total then exceeds ten minutes, the agent starts no further verification of that slice without the Product Owner's approval. It reports what has passed, what remains and the estimate for the rest.
- **BR-4.** The Product Owner may always order a broader run.

## 8. Non-Functional Requirements

- **NFR-1. Less overhead, not more.** The Story corrects existing text. It adds no infrastructure, mechanism, abstraction, record, artifact or approval step beyond those named in section 6. The rule is stated once and referenced elsewhere, and existing wording is replaced where possible rather than added to.
- **NFR-2. Project-neutral.** The distributed text names no workspace, tool or command of this repository.
- **NFR-3. No weaker gates.** Commit, push and release requirements in the methodology keep their present strength.

No user data or project-defined data classification is affected.

## 9. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-001 | `TEST_METHODOLOGY.md` states the slice, commit, push and release requirements in one place; the other in-scope documents and Skills refer to it | FR-001 |
| AC-002 | The Onion section presents Onion as the principle for all incremental verification and says which rings apply at a slice and at a commit | FR-002, FR-003 |
| AC-003 | The text defines a full regression suite by effect and prohibits it between slices, the last slice included, without prior approval, also when it is estimated under ten minutes | FR-004, FR-005 |
| AC-004 | The text applies the ten-minute limit to a slice's total verification, estimated and actual; lets a running command finish; requires approval for anything further once the total is exceeded; and lists what the request contains | FR-006, BR-3 |
| AC-005 | The text says that approving `03-tasks.md` authorizes a broad or long run only if it was presented separately with its reason and estimate | FR-007 |
| AC-006 | `rdd-plan` and `rdd-tasks` contain the scope rules of FR-008 and FR-009, and the `03-tasks.md` template asks for narrow checks and an estimate | FR-008, FR-009 |
| AC-007 | `rdd-implement` states the maximum, the recorded narrow addition, the limit after a failure and the handling of older breakdowns | FR-010 |
| AC-008 | `rdd-reconcile` does not require a full regression run for closure | FR-011 |
| AC-009 | One read-through against the cases in section 10 gives one unambiguous answer for each, with no contradicting statement in any in-scope file. The result is recorded briefly in the Story | FR-012, BR-1 to BR-4 |
| AC-010 | `tests/README.md` holds no false duration claim and gives separate slice, commit and push commands that exist today | FR-013 |
| AC-011 | The existing comparison of the development and distributed copies reports only the known template differences; `.claude/skills/` and `.agents/skills/` are identical; earlier versions and fixtures are unchanged | FR-014 |
| AC-012 | The affected Fundamental and public pages state the corrected rules and the Documentation validator passes | FR-015 |
| AC-013 | The same read-through finds no commit, push or release requirement of the methodology weakened by the testing rules, no project-specific name in the distributed text, and nothing added that NFR-1 excludes | NFR-1 to NFR-3 |
| AC-014 | This Story's own slices are verified under the new rules, with no full regression suite between them unless approved | FR-003, FR-005, FR-006 |
| AC-015 | The texts listed in `Q-059` carry its approved wording in both copies, with no other change to the settlement rules | FR-016 |

## 10. Edge Cases

| Case | Expected answer |
|---|---|
| A slice changes a shared primitive that nearly everything uses | Test the primitive and the direct consumers of the changed contract. The wider effect is covered at commit. If the agent believes a broad run is needed now, it asks |
| The full suite of a small project takes 30 seconds | Still not run between slices by default. The Product Owner can approve it once for the whole Story |
| A component's whole suite is small and is the affected surface | Allowed, with the reason stated in Tasks |
| The slice changes build or test configuration that can affect every test | The agent names the risk and asks for a broad run with an estimate |
| A command estimated at 6 minutes takes 11, and one check remains | The command finishes. The remaining check waits for the Product Owner's approval |
| After 9 minutes of slice verification a test fails, and its rerun takes 20 seconds | The rerun is allowed, because the total stays under ten minutes. The 2-Strike Circuit Breaker applies as before |
| There is no basis for an estimate | The agent says so and starts with the narrowest checks, whose duration informs the next estimate |
| The Product Owner asks for a commit between slices | The commit Onion runs, because a commit is being made |
| A Story approved before this change has a full run in its last slice | The agent asks before running it (FR-010) |

## 11. Dependencies

- **PM-1 Public Documentation currency** applies. The impact check ran on 2026-12-21. It lists 27 pages, all drifted before this Story (`Q-054` covers that backlog); nothing is changed yet.
  - Pages that restate the affected rules: `guides/testing`, `story-lifecycle/plan`, `story-lifecycle/tasks`, `story-lifecycle/implement`, `reference/glossary`. To be checked for wording: `story-lifecycle/reconcile`, `reference/skills`, `guides/review-and-approve`, `concepts/roles`, `getting-started/first-story`.
  - Many more pages declare the changed files as sources and will need page-by-page verification, even where their text stays the same. This is the largest cost of the Story outside the rule text.
- **`Q-059`** is an approved, pending correction to three of the same documents and `rdd-reconcile`. It was waiting for Story `v2.2/005`, which is now closed. This Story delivers it (FR-016).
- **Existing projects** receive the change through `rdd update`. It does not overwrite a customized `AGENTS.md`, so the canonical rule must be complete in `TEST_METHODOLOGY.md`.

## 12. Decisions

The Product Owner approved this specification and all four decisions as recommended on 2026-12-21. No question is open.

- **D-1. No regression sample between slices.** Ring 2 runs in the commit Onion only. Accepted consequence: a surprise in a distant area appears at commit, not at the slice.
- **D-2. No automatic full run in the last slice.** It gets affected-surface checks like any other slice. Accepted consequence: a Story can close without a full run, unless the Product Owner approves one.
- **D-3. One new methodology version, `2.4.0`, that also carries the approved `Q-059` correction**, without expanding its scope or reopening its decisions. `2.3.1` is not used.
- **D-4. The push backbone in `tests/README.md` is corrected to match the methodology:** all repository unit tests, with browser and packaging suites only when affected. The exact workspace list is set at Plan. Accepted consequence: an unaffected browser or packaging failure is found at release or in a requested full run.

Clarifications given with the approval:

- An unexpectedly long command may finish, but once the slice's cumulative verification exceeds ten minutes, further verification needs the Product Owner's approval (FR-006, BR-3).
- The Story stays strictly proportionate: "The correction must reduce development overhead, not create another source of it." (NFR-1)
