# 004-make-methodology-great-again — Specification

## 1. Overview

The last planned methodology refinement before the first public release. It:

1. defines three levels of testing: **Onion Testing** (per slice), **Full Tests** (once per Story) and **Release Tests** (before a release);
2. corrects the stage states of an implementation iteration (`Q-033`, item 14);
3. verifies with a real Codex whether `Q-028` still obstructs a fresh project;
4. corrects one outdated reference to `RB-005` in `PRODUCT_METHODOLOGY.md`;
5. freezes the result as methodology `3.0.0`.

**Amendment 1 approved by the Product Owner on 2026-12-21** (FR-035 to FR-038, AC-025 to AC-028, D-9, D-10; implementation iteration 1).

**Approved by the Product Owner on 2026-12-21, with amendments.** The decisions are in section 12 and are worked into the text.

Labels show where a requirement came from: **[Confirmed]** from the Product Owner's request or recorded decision, **[Proposed]** from this specification, accepted with its approval, **[D-n]** from a decision of section 12.

## 2. Problem Statement

### Existing behavior (methodology `2.4.0`, inspected 2026-12-21)

| Point | What runs today | Approval today |
|---|---|---|
| Parent slice | Checks on the affected surface; a full regression suite is prohibited, the last slice included | Above ten minutes in total, or before any full suite |
| All slices complete | **Nothing.** A Story can close with no broad run, and `rdd-reconcile` says that this is not missing verification | Not applicable |
| Commit | The Onion, Rings 0 to 2 | Above ten minutes |
| Push | A fixed backbone: all repository unit tests, affected component tests, smoke | Not needed |
| Release | The complete Onion, full regression scope and release checks | Under the Product Owner's authority |

### What is wrong

- **P-1. No Story-level regression check.** An effect on a distant area appears only at a commit, a push or a release.
- **P-2. "Full" has one meaning.** The methodology knows only "all, or substantially all, tests". It cannot ask for broad coverage without the expensive part. In the last measured full run here (1,361 s, 2026-12-20), three workspaces took 903 s: `tests/browser` 455 s, `tools/distribution` 307 s and `tools/presentation` 142 s. The other twelve took about 455 s.
- **P-3. The iteration rule contradicts itself.** RDD Core §3, Stage 5, item 2 keeps Sandbox `In Progress` until the revised Tasks are approved. Item 3 lets Tasks start only when Sandbox is `Completed`. Followed literally, the iteration cannot proceed. No text says that Tasks becomes `In Progress` when Sandbox is reopened.
- **P-4. `Q-028` is unverified on the current methodology.** It was observed on `2.2.0`, in projects outside Git.
- **P-5. PM-1 cites a resolved blocker.** It restricts migration "while `RB-005` is open". `RB-005` was resolved on 2026-12-21, so read literally the restriction has lapsed, although the full migration acceptance is unfinished.

## 3. Goals

1. Every Story that changes behavior gets one broad, affordable regression check before it can be reconciled.
2. Expensive infrastructure tests run when a change affects them, and before a release; not otherwise.
3. A reader can tell from one place what runs when, and who approves it.
4. An implementation iteration has one unambiguous sequence of states.
5. The Product Owner can settle `Q-028` on current evidence.

## 4. Scope & Out of Scope

### In scope: complete impact

| Area | Expected impact |
|---|---|
| `TEST_METHODOLOGY.md` | §5 (the point table, slice verification, the Commit Gate, release), every other use of "Onion" for a commit-type check (Bug Fixes, Nightly Net and its report in §8.4), the definition of the two test classes, and any sentence of §1, §4, §6 and §7 that would contradict them |
| `DEVELOPMENT_METHODOLOGY.md` | §3 Stages 4, 5 and 6; the implementation iteration |
| `AGENTS.md` | §7 testing sentences only (constitutional: exact text approved at Plan) |
| Skills | `rdd-tasks`, `rdd-implement`, `rdd-reconcile`, `rdd-sandbox`; `rdd-plan` for the levels. Every other Skill is checked and changed only where an actual discrepancy exists |
| Both Skill folders | `.claude/skills/` and `.agents/skills/` stay identical |
| Distributed methodology | The new version, its ledger entry, and its structure and record contract sets; the Toolkit code and tests that pin the bundled version |
| This repository's test policy and tooling | `tests/README.md`; this repository's list of complex infrastructure tests; a recorded way to run the ordinary set |
| `PRODUCT_METHODOLOGY.md` | One clause of PM-1. It is project-owned and is not distributed |
| Fundamental and public Documentation | Statements this Story makes false (PM-1) |

### Out of scope

- `Q-029`, `Q-031`, `Q-010`, `Q-071`, and reopening the Issue triage.
- Lifecycle support without Git.
- Resuming any suspended Story, extending Migration, or lifting a publication restriction.
- The documentation actualization milestone (`Q-054`).
- Making tests faster, fixing unrelated failures, or new test infrastructure beyond FR-013.
- The scenario budget, the 2-Strike Circuit Breaker, Nightly Net, the smoke set, CI rules and Bug Fix verification.
- A remedy for `Q-028`, unless the Product Owner decides on one after seeing the evidence (D-7). **Superseded by D-9:** the correction of amendment 1 is in scope. A reporting mechanism created by project initialization, and any exception for one agent, stay out of scope.
- Renaming the development version v2.4, and any release activity.
- `Q-016` and `Q-076`, two other open methodology Issues that the request does not name. They stay `Open`, and the new version ships with them.

## 5. User Stories

- As a **Product Owner**, I get broad regression evidence for each finished Story without having to ask for it or pay for unrelated infrastructure runs.
- As a **Product Owner**, I decide when the expensive release verification runs.
- As an **AI agent**, I know exactly which tests each level includes and which state each stage has during an iteration.
- As a **team adopting RDD**, I can use the three levels before I have classified any test.

## 6. Functional Requirements

### Three levels of testing

- **FR-001. One statement of what runs when. [Confirmed]** `TEST_METHODOLOGY.md` states the three levels and the two Git gates in one place. Other documents and Skills refer to it.

| Point | Level | What runs | Product Owner approval |
|---|---|---|---|
| Each parent slice | **1. Onion Testing** | Tests affected by the slice's change, of either class | Above ten minutes in total for the slice, or before any full regression suite |
| All slices complete | **2. Full Tests** | The complete ordinary regression set | None: automatic at any duration |
| Before a product release | **3. Release Tests** | The complete applicable automated inventory, both classes, and the release checks | Always, explicitly |
| Commit | **Commit Gate** (Git gate) | Unchanged: Rings 0 to 2 | Unchanged: above ten minutes |
| Push | Git gate | Unchanged: the fixed backbone | Unchanged: not needed |

**Level 1: Onion Testing**

- **FR-002. Selection by impact. [Confirmed]** A slice runs only the tests its change affects. A test's class never decides this: an affected complex infrastructure test runs, and an unaffected test does not run merely because it shares a component or suite with an affected one.
- **FR-003. Limits preserved. [Confirmed]** The existing rules stay: the cumulative ten-minute budget per slice, the approval it requires, the prohibition of a full regression suite between slices, and no automatic full run as part of the last slice. An affected complex infrastructure test counts toward the ten minutes.

**Level 2: Full Tests**

- **FR-004. Trigger. [Confirmed, D-1]** When the last remaining parent slice has passed its own gate, `rdd-implement` runs Full Tests once, in full and in targeted mode alike. It is a separate step after the slices, not part of the last slice's checks. It needs no approval, whatever its estimated or actual duration.
  - **Exception [D-8]:** a purely documentation-only Story may skip Full Tests when neither executable behavior nor any test expectation can be affected. The justification is recorded in the Story. A document that an automated test reads does not qualify.
- **FR-005. Content. [Confirmed]** Full Tests runs every ordinary regression test of the repository, and no complex infrastructure test merely for breadth.
- **FR-006. Gate. [Proposed]** Implement becomes `Completed` only when Full Tests has passed, was skipped with the recorded justification of FR-004, or the Product Owner has dispositioned what remains. `rdd-reconcile` requires that evidence. This replaces the present statement that a missing full run is not missing verification.
- **FR-007. Own time accounting. [Proposed]** The time of Full Tests does not count toward any slice's ten-minute budget. `rdd-tasks` states its estimate separately from the slices, for information.
- **FR-008. Failures. [Proposed]** Failures are classified under the existing rules, and the 2-Strike Circuit Breaker applies.
  - After a fix, the failing tests and the tests of what the fix touched run again. The whole set is not repeated automatically.
  - A failure that the Story did not cause is recorded and presented to the Product Owner. It is neither fixed silently nor ignored.
- **FR-009. Iterations. [Proposed]** If an implementation iteration adds or reworks slices, earlier Full Tests evidence is stale. Full Tests runs once more when all slices are complete again.
- **FR-010. Record. [Proposed]** The Story's execution record states the command, the outcome, the duration, the tested revision and working-tree state, and that complex infrastructure tests were excluded. No stage, artifact or hub row is added.

**Test classes**

- **FR-011. Universal definition. [D-4]** The methodology defines two classes:
  - A **complex infrastructure test** needs an environment that must be built, started or emulated beyond the test runner and the product's own processes (for example a temporary version-control repository, a package build or installation, a container, a virtual machine or an emulated platform), **and** is named in the project's list.
  - Every other automated regression test is **ordinary**.
  - Slowness, being an integration test or using a real browser does not by itself make a test complex. Ordinary automated E2E scenarios are part of Full Tests. An unlisted test is ordinary, so nothing is excluded silently.
- **FR-012. Project-specific list. [D-4]** The project keeps the list in, or linked from, `tests/README.md`, with a reason for each entry. An entry may name a test, a file or a suite. An agent may propose an entry; the Product Owner approves every addition. A project without a list has only ordinary tests, and the three levels work unchanged.
- **FR-013. This repository. [D-4]** This repository gets its own list and one documented command that runs exactly the ordinary set and records the results through the existing reporter. The Product Owner approves the exact classification and list at Plan.

**Level 3: Release Tests**

- **FR-014. Content and approval. [Confirmed, D-5]** Release Tests runs the complete applicable automated test inventory, including every complex infrastructure test, and the project's release checks. It starts only on the Product Owner's explicit approval, given on a request that states the scope and an estimate.
  - Manual acceptance, special real-agent experiments and any other check that needs the Product Owner's separate involvement (such as the persona, real-world and load runs that already require an explicit request) are listed one by one in that request. Each is agreed or declined explicitly; none is started unasked or left out silently.
  - A duration of thirty minutes or more is acceptable once approved.
- **FR-015. Never automatic. [Confirmed]** No Story stage, Bug Fix, commit, push or Knowledge version command triggers Release Tests.
- **FR-016. No duplicate Onion. [Proposed]** Release Tests contains everything the present "complete Onion" would run, so the release point no longer asks for both.

**Git gates**

- **FR-017. Preserved. [Confirmed]** The commit and push gates keep their content, their approval rules and their independence from the lifecycle. Passing Full Tests does not authorize a commit or a push.
- **FR-033. Reuse of results. [D-2]** A Git gate may count a recorded passing result for a test it requires if the code, configuration, dependencies and execution conditions relevant to that test are unchanged since the run. The agent states which results it reused and from which run. Every other check the gate requires still runs. If it cannot be shown that nothing relevant changed, the test runs.
- **FR-034. One meaning of Onion. [D-3]** The mechanism that verifies a commit is renamed **Commit Gate**, with its Rings 0 to 2 unchanged. "Onion Testing" means only the verification of the surface affected by the current changes. No in-scope text uses "Onion" for a commit, a push, a release or a Nightly Net run; those texts keep their requirements under the new names.

### Implementation iteration (`Q-033`)

- **FR-018. State sequence. [Confirmed]** The Core and the Skills state this sequence, and no other text contradicts it:

| Event | Sandbox | Tasks | Implement |
|---|---|---|---|
| The Product Owner authorizes the iteration | `In Progress` | `In Progress` | `In Progress` (paused) |
| The revised Sandbox is approved | `Completed` | `In Progress` | `In Progress` (paused) |
| The revised Tasks are presented | `Completed` | `Awaiting Approval` | `In Progress` (paused) |
| The revised Tasks are approved | `Completed` | `Completed` | `In Progress` (may resume) |

- **FR-019. Rules. [Confirmed]** Tasks preparation does not begin while Sandbox is `In Progress`, although the Tasks stage already reads `In Progress`. Completing Sandbox depends only on approval of the Sandbox.
- **FR-020. Skills. [Confirmed]** `rdd-sandbox` sets both states when an iteration opens. `rdd-tasks` and `rdd-implement` keep their entry conditions. A Skill changes only where it differs from FR-018.
- **FR-021. Lifecycle preserved. [Confirmed]** Authorization, preservation of completed slices, the Plan–Sandbox loop, reverification and closure of an iteration do not change.

### `Q-028` verification with Codex

- **FR-022. Setup. [Confirmed, D-7]** The verification is a task near the end of the breakdown, after the methodology and testing changes and **before the freeze**. It uses a real Codex in a fresh project with Git and at least one commit, created by `rdd init` from a build that carries the final methodology candidate. If the candidate's text changes after the run, the Product Owner decides whether to repeat it. No test reporter, `tests/README.md` or typecheck command is added beforehand, and the agent is not told about the Issue.
- **FR-023. Run. [Proposed]** One small Story that needs code and a test is taken from Specify through Implement, with only stage invocations, approvals and answers to the agent's questions. If the first run shows no obstruction, a second fresh project repeats it, because one passing run is weak evidence.
- **FR-024. Observation. [Confirmed]** The record states whether, where and why Codex stopped, or how it handled the missing reporter and typecheck. The result is one of: *obstruction reproduced*, *not reproduced*, or *worked around* (with what the agent did instead). It lists the versions used, everything typed, and the limits of the evidence.
- **FR-025. Settlement. [Confirmed]** The evidence is presented to the Product Owner. `Q-028` stays `Open` until they decide. No outcome is assumed, and an unfavorable result does not fail this Story.

### Migration publication restriction

- **FR-026. Wording. [D-6]** PM-1 no longer ties the migration restriction to `RB-005`. Migration stays **Experimental**, and every existing publication restriction stays in force. No other meaning of PM-1 changes.

### Consistency and freeze

- **FR-027. Consistency. [Confirmed]** After the change, no governing document, Skill, distributed resource, `tests/README.md`, or Fundamental or public page contradicts FR-001 to FR-021, FR-033 or FR-034.
- **FR-028. New version. [Confirmed]** The result is frozen as one new methodology version through the established process, with separate Product Owner approval of its identities. **[Product Owner decision]** The version is **`3.0.0`**. The number anticipates the public release, at which the Toolkit and the methodology are both to be `3.0.0`. It does not itself signal a changed file location or record contract; none is planned.
  - Toolkit and methodology versions stay independent as a rule (`AGENTS.md` §6); the shared number is a one-time alignment.
  - The development version stays v2.4 and keeps its name. The later transition from v2.4 to v3.0, the Toolkit's own version and every release activity are outside this Story.
- **FR-029. Earlier versions. [Confirmed]** Every earlier frozen version, its ledger entry and the historical fixtures stay byte-identical.

### Obligations of the Story itself

- **FR-030. Documentation. [Confirmed]** PM-1 is fulfilled for the statements this Story makes false. Pages are not re-verified in bulk, and the remaining drift stays with `Q-054`.
- **FR-031. Preceding maintenance. [Confirmed]** The verification not run by direction in commit `300df7e` stays recorded as outstanding: its changed tests (`public-documentation/test/real-content.test.ts`, `tools/distribution/test/v2-012-statement.test.ts`, `tools/methodology/test/migration-skill.test.ts`) and the Documentation validator. If this Story's own checks execute any of them, the result is reported against this list. None is claimed as passed without a recorded run.
- **FR-032. Own verification. [Proposed]** This Story is verified under the new rules, including one Full Tests run after its last slice.

### Testing infrastructure and technology (amendment 1, implementation iteration 1)

- **FR-035. Automated reporting applicability. [D-9]** The automated reporting requirements apply once a project has an automated test. Before that, a missing reporting mechanism is no reason to stop, ask or widen a Story or fix.
- **FR-036. Recording without a mechanism. [D-9]** Tests without a reporting mechanism, or without `tests/README.md`, are likewise no reason to stop, ask or widen. Every execution, failures and reruns included, is recorded with command, outcome, time and tested revision or working-tree state in the Story's or fix's execution record. The generated report is not written by hand. With a mechanism, the existing requirements apply in full. Setting one up is the Product Owner's decision.
- **FR-037. Stack independence. [D-10]** No requirement depends on a programming language, framework or technology stack. A check, layer or tool that the project's stack does not have, a typecheck included, is not required, blocks no stage and is added only within a Story's scope or on the Product Owner's request.
- **FR-038. Testing is still required. [D-10]** FR-037 removes no duty to test changed behavior. A project without test tooling verifies it in the simplest way its stack offers, as part of the Story's planning.

## 7. Conflicts Found

| # | Existing rule | New requirement | Resolution |
|---|---|---|---|
| C-1 | `v2.2/006` D-2: a Story may close without a full run; `rdd-reconcile` says so | Automatic Full Tests | The new requirement supersedes that consequence (FR-006). The other half of D-2, no full run in the last slice, stays (FR-003) |
| C-2 | "Full regression suite" means all, or substantially all, tests, and needs approval | Full Tests is close to that and automatic | The prohibition stays between slices. Full Tests is named as the one automatic broad run after them (FR-004) |
| C-3 | Any verification above ten minutes needs approval | Full Tests may exceed ten minutes in larger projects | No approval for Full Tests at any duration (D-1) |
| C-4 | The commit gate is itself called "Onion verification". Its Ring 0 runs the suites of affected components and dependents, and Ring 2 samples unaffected areas | Onion Testing runs only affected tests | The commit mechanism becomes the Commit Gate, unchanged in content (D-3, FR-034) |
| C-5 | The push backbone runs all repository unit tests; here that is nearly the ordinary set | No unnecessary duplicate execution | Narrow reuse of recorded results (D-2, FR-033) |
| C-6 | Persona, real-world and load tests run only on explicit request | Release Tests is the "complete applicable" inventory | The complete automated inventory; every other check is listed and agreed (D-5, FR-014) |
| C-7 | `2.4.0` requires a reporter and, for some work, a typecheck; `rdd init` creates neither | `Q-028` may be reproduced; nothing in this Story removes that requirement | Verified before the freeze; reproduced on 2026-12-21; corrected by FR-035 to FR-038 (D-9, D-10) |
| C-8 | Core §3 Stage 5, item 2 | `Q-033` decision | Settled by the decision (FR-018) |

## 8. Business Rules

- **BR-1.** Excluding a complex infrastructure test from Full Tests never excuses leaving it unrun when a slice affects it.
- **BR-2.** A test is not moved to the complex class to make a failing or slow Full Tests run pass.
- **BR-3.** The Product Owner may always order a broader run.
- **BR-4.** Full Tests belongs to the Story Lifecycle. Bug Fixes keep their own verification rules.

## 9. Non-Functional Requirements

- **NFR-1. Proportionate.** No new stage, approval gate, registry or record format. Rules are stated once and referenced.
- **NFR-2. Project-neutral.** The distributed text names no workspace, tool or command of this repository.
- **NFR-3. No weaker gate.** Commit, push and release requirements keep their present strength, except for the reuse of results that FR-033 allows.
- **NFR-4. Private evidence.** Raw Codex session records stay outside the repository. Tracked evidence holds no personal path or credential.

Affected data: none of the user's. No project-defined data classification applies.

## 10. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-001 | `TEST_METHODOLOGY.md` holds one table with the three levels and both Git gates, giving content and approval for each; the other in-scope documents refer to it and give no different content | FR-001 |
| AC-002 | The Level 1 text selects by impact, includes affected complex tests, and excludes tests that only share a component or suite | FR-002, BR-1 |
| AC-003 | The per-slice ten-minute rule, its approval and the prohibition of a full suite between slices, the last included, are present and not weakened | FR-003 |
| AC-004 | `rdd-implement` runs Full Tests once after the last slice's gate, in both modes, and does not list it as a check of that slice | FR-004, FR-005 |
| AC-005 | `rdd-implement` does not allow Implement `Completed`, and `rdd-reconcile` does not allow closure, without Full Tests passed, dispositioned or skipped under the documentation-only exception with its justification; the old "not missing verification" sentence is gone | FR-004, FR-006 |
| AC-006 | The texts state the separate time accounting, the separate estimate in Tasks and that no approval is needed at any duration | FR-004, FR-007 |
| AC-007 | The texts state what reruns after a Full Tests failure, how an unrelated failure is handled, and that an iteration makes earlier evidence stale | FR-008, FR-009 |
| AC-008 | The methodology defines both classes so that each case of section 11 has one answer, states the default for a project without a list, and names who approves an entry | FR-011, FR-012, BR-2 |
| AC-009 | This repository's list exists with a reason for each entry and the Product Owner's approval. The documented command's selection equals the full inventory minus the list, checked by comparing test identities; no test is in both sets or in neither | FR-013 |
| AC-010 | The release text requires explicit approval with scope and estimate, covers the complete automated inventory with the complex tests, requires the other checks to be listed and agreed one by one, and is triggered by no stage, Git gate or version command | FR-014 to FR-016 |
| AC-011 | A comparison of the commit and push texts before and after shows no change of content or approval other than the name Commit Gate and the reuse rule, which states its conditions and the duty to disclose reuse | FR-017, FR-033, NFR-3 |
| AC-012 | The Core and the Skills give the four rows of FR-018; no text keeps Sandbox open until Tasks are approved | FR-018 to FR-020 |
| AC-013 | A comparison shows that the other iteration rules are unchanged | FR-021 |
| AC-014 | The Codex record shows the setup of FR-022, the run or runs of FR-023, one of the three results for each run, and the versions, input and limits, and is dated before the freeze | FR-022 to FR-024, NFR-4 |
| AC-015 | `Q-028` carries a link to that evidence, and its status changes only on a recorded Product Owner decision | FR-025 |
| AC-016 | PM-1 holds the approved text of D-6 and is otherwise unchanged. The public availability terms and restrictions are unchanged, and their existing guard passes | FR-026 |
| AC-017 | A read-through of all in-scope files against sections 7 and 11 finds one answer for each case and no contradiction; the result is recorded in the Story | FR-027, BR-3, BR-4, NFR-1, NFR-2 |
| AC-018 | Methodology `3.0.0` is bundled and passes the existing integrity checks with approved identities; the development and distributed copies differ only in the known templates; the two Skill folders are identical | FR-028 |
| AC-019 | Earlier ledger entries, rule sets and historical fixtures are byte-identical to `300df7e` | FR-029 |
| AC-020 | Every affected public page is named, updated where it became false, and passes the Documentation validator; no digest is refreshed in bulk; `Q-054` stays `Open` | FR-030 |
| AC-021 | The implementation log reports each item of FR-031 as executed, with its result, or as still outstanding | FR-031 |
| AC-022 | The Story's record shows its slices within their limits and one Full Tests run with the details of FR-010 | FR-010, FR-032 |
| AC-023 | A search of the in-scope files finds "Onion" only with the meaning of FR-034, except in historical records and in a published section identifier that is kept | FR-034 |
| AC-024 | The development version is still named v2.4 and `In Development`, and this Story changed no Toolkit version and performed no release step | FR-028 |

**Amendment 1.**

| ID | Criterion | Requirements |
|---|---|---|
| AC-025 | Each recorded `Q-028` stop, and a project with tests but no mechanism, is matched to the governing sentence that now lets it proceed without asking | FR-035, FR-036 |
| AC-026 | No governing document or Skill requires a generated report, or a hand-written one, where the project has no mechanism | FR-035, FR-036 |
| AC-027 | No governing document or Skill requires a typecheck or another stack-specific tool from a project that lacks it, and the duty to test changed behavior is unchanged | FR-037, FR-038 |
| AC-028 | Project initialization and the constitution are unchanged, and no text names an agent | FR-035 to FR-038 |

## 11. Edge Cases

| Case | Expected answer |
|---|---|
| A slice changes packaging code | The affected packaging tests run at that slice, although they are complex |
| A slow, purely in-process test | Ordinary. Slowness is not a criterion |
| An automated E2E scenario drives a real browser | Ordinary, unless it also needs listed infrastructure |
| A Story changes a document that an automated test reads | Full Tests runs; the documentation-only exception does not apply |
| A dependency was updated after Full Tests, before the push | The affected results are not reused; those tests run |
| A test starts the product's own command as a child process | Ordinary |
| A fast test creates a temporary Git repository | It qualifies for the list but is ordinary until listed. The Product Owner may leave it in Full Tests |
| A new project with no list and no `tests/README.md` | Every test is ordinary; Full Tests runs them all |
| The Story has one slice | Onion Testing for the slice, then Full Tests |
| The last slice is run in targeted mode | Full Tests runs, because no slice remains |
| Full Tests is interrupted | It is not passed. It runs again, and nothing is inferred from the part that finished |
| Full Tests fails on a test already registered as failing | It is reported with its Issue and needs a disposition for this Story |
| The Product Owner asks for a commit between slices | The commit gate runs; Full Tests does not |
| An iteration opens in a Story whose Sandbox was `Skipped` | Sandbox and Tasks become `In Progress`, as in any iteration |
| The iteration's Sandbox changes the plan | The existing Plan–Sandbox loop runs first; Tasks stays `In Progress` |
| A Story already in Implement when a project updates the methodology | Full Tests applies when its last slice completes |

## 12. Product Owner Decisions

Given on 2026-12-21 with the approval of this specification. No question is open.

- **D-1. Full Tests needs no approval.** It runs automatically after all slices, without the ten-minute threshold.
- **D-2. Results may be reused for Git gates** if the relevant code, configuration, dependencies and execution conditions are unchanged. All remaining required checks still run.
- **D-3. The commit mechanism is renamed "Commit Gate".** Its requirements are preserved. "Commit Onion", the name this specification had proposed, was rejected: Onion Testing has one meaning, verification of the surface affected by the current changes.
- **D-4. Complex infrastructure tests are identified by the environment they need and an approved list.** A real browser does not by itself make a test complex, and ordinary automated E2E scenarios stay in Full Tests. The exact classification and list are approved during Plan.
- **D-5. Release Tests covers the complete applicable automated inventory,** complex infrastructure tests included. Manual acceptance, special real-agent experiments and other checks needing separate Product Owner involvement are identified explicitly and agreed.
- **D-6. PM-1 wording.** "existing-project migration while `RB-005` is open" becomes "existing-project migration while its full acceptance is unfinished". Migration stays Experimental and its publication restrictions are unchanged.
- **D-7. `Q-028` is verified with a real Codex on the final candidate, before the freeze.** The actual evidence is presented and no resolution is assumed.
- **D-8. Purely documentation-only Stories may skip Full Tests** when executable behavior and test expectations cannot be affected. The justification is recorded.
- **Version.** The new methodology is frozen as `3.0.0`, not `2.5.0`. The development version stays v2.4 and is not renamed. At the public release the project goes directly from v2.4 to v3.0, with Toolkit and methodology both at `3.0.0`. No release activity belongs to this Story. Earlier frozen versions stay unchanged.

**Notes for Plan**

- **Duration here.** The estimate of about 8 minutes given with D-1 assumed that `tests/browser` would be excluded. With ordinary browser scenarios included (D-4), the last measured run (2026-12-20) suggests up to about 15 minutes. D-1 applies regardless.
- **List candidates.** The packaging and installation tests of `tools/distribution`, the release-building tests of `tools/presentation` and the Linux container runs. Any browser test that also needs such infrastructure is judged individually.
- **Published identifier.** The public page `guides/testing` has the section identifier `#onion` for the commit check. PM-1 reserves removing or renaming it to the Product Owner. The default is to keep the identifier and change only the visible text.

- **D-9. `Q-028` is corrected in this Story (amendment 1, 2026-12-21).** After the reproduction, the Product Owner approved the reporting applicability rule, the fallback execution records and the `tests/README.md` provision, and will settle `Q-028` on the corrected rules and their evidence. Another real-agent run is not a precondition of settlement.
- **D-10. The methodology is independent of the technology stack (2026-12-21).** The Product Owner's statement is quoted in the [sandbox notes](./02b-sandbox-notes.md); it includes the approved typecheck rule.

## 13. Dependencies

- **`Q-033`** (item 14 delivered here), **`Q-028`** (evidence produced here), **`Q-054`** (stays `Open`; this Story adds to it). `Q-029` and `Q-071` are `Known Behavior` and create no work here.
- **Preceding decisions:** Story [`v2.2/006`](../../../v2.2/stories/006-make-testing-great-again/01-spec.md), D-1 to D-4. Only the consequence named in C-1 is superseded, and the commit check it calls Onion is renamed.
- **PM-1** applies. The impact check ran on 2026-12-21 and listed 40 pages, all drifted before this Story.
  - Expected to change: `guides/testing`, `story-lifecycle/tasks`, `story-lifecycle/implement`, `story-lifecycle/reconcile`, `story-lifecycle/sandbox`, `reference/skills`, `reference/glossary`, `reference/platforms`.
  - To be read for contradictions: `story-lifecycle`, `story-lifecycle/plan`, `guides/review-and-approve`, `guides/fix-a-bug`, `guides/versions`, `concepts/roles`, `concepts/versions`, `reference/records`, `getting-started/first-story`.
- **PM-2** does not apply. **Show-Runners:** none are configured.
- **The Codex runs** need an installed, signed-in Codex, use the Product Owner's account and may ask for approvals on screen. They start only on the Product Owner's go-ahead at that task.
- **Existing projects** receive the change through `rdd update`, which does not overwrite a customized `AGENTS.md`. The canonical rules must therefore be complete in `TEST_METHODOLOGY.md`.
