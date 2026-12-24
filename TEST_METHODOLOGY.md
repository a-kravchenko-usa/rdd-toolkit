# Test Methodology & QA Governance

This document governs testing decisions and verification across the repository, including the Story planning and implementation gates and Bug Fix verification. The test infrastructure entry point, where the project has one, describes how the repository implements these rules. [Testing infrastructure](tests/README.md)

**Stack independence.** These rules do not depend on a programming language, framework or technology stack. Each is met with the project's own stack and tooling. A check, layer or tool named here that the stack does not have, such as a typecheck, a linter, component tests or a simulator or device run, is not required: its absence blocks no stage, and a Story adds one only if that is in its scope or the Product Owner asks. This never removes the duty to test changed behavior. Where the project has no test tooling yet, the Story's plan verifies that behavior in the simplest way its stack offers, as part of ordinary planning and not as a prerequisite.

---

## 1. The Test Pyramid Gate (Surface-Area Classification)

Before designing any tests during `/rdd-plan`, classify the story's surface area and assign only the required verification layers:

| Story Surface Area | Required Test Layers | E2E / Simulator Budget |
| :--- | :--- | :--- |
| **Pure Engine / Domain / Backend Utility** (e.g., domain calculations, data transformations, validation, interfaces without UI changes) | Typecheck, Unit tests, Integration / Guard tests | **0 E2E / Simulator scenarios allowed.** |
| **UI Component / Isolated Visual Polish** (e.g., button styling, layout tweak with no multi-screen journey change) | Typecheck, Unit tests, Component tests | **0–1 E2E / Simulator scenario** (only if interaction flow changed). |
| **User-Facing Feature / Multi-Step Flow** (e.g., a new user workflow, synchronization UX, multi-step configuration) | Typecheck, Unit tests, Component tests, applicable end-to-end flows | **3 to 6 deterministic scenarios** (strictly bounded). |

### Behavioral coverage and discovery

Test every new or modified behavioral rule for both accepted and rejected conditions where they apply. Use the appropriate unit, integration, guard, component or E2E layer. This requirement fits within the approved Story E2E budgets in Sections 1 and 2.

Every new ordinary automated test must be discoverable by its runner and participate in the applicable gates. Verify discovery where a test is added or moved. Only explicitly authorized specialized exclusions apply. Keep tests in their gates and preserve their assertions when diagnosing failures.

---

## 2. The 3–6 Scenario Budget (for User-Facing Features)

When a Story is classified as a User-Facing Feature / Multi-Step Flow, act as a **Technical QA Lead** during `/rdd-plan` and design **3 to 6 deterministic behavioral scenarios** in `02-plan.md` (or update existing scenario documents). Never write just 1 happy-path test, and never exceed 6 scenarios per story.

Distribute the budget across these four buckets. The 3–6 budget applies to the entire Story, not each parent slice. For isolated UI changes, retain the 0–1 budget in Section 1; for non-UI work, retain the zero E2E budget. When mobile or persistence is touched in a user-facing feature, include the required Offline / Cross-Cutting scenario within the same budget:

1. **Happy Path (1–2 scenarios):** Complete end-to-end user journey from entry point to verifiable outcome (e.g., *Create a record → complete the workflow → verify the final result*).
2. **State & Rule Edge Cases (1–2 scenarios):** Domain-specific rules, state transitions, or recovery flows (e.g., *Undo an action or recover from an interrupted transition*).
3. **Offline / Cross-Cutting Condition (1 scenario, required if mobile or persistence is touched):** Explicit state interruption (e.g., *Interrupt connectivity or execution → resume → verify required state and recovery behavior*).
4. **Negative / Guard Case (1 scenario):** Invalid user input or blocked state handled gracefully without crashing (e.g., *Attempt an operation with missing required input or an invalid state transition*).

---

## 3. Scenario Format: Behavioral Contracts (Not Code Scripts)

During `/rdd-plan`, the proposed implementation may not exist yet. Planned test scenarios in `02-plan.md` must be written as **deterministic behavioral contracts**—never raw executable test scripts, and never vague goals.

Every scenario must use this exact structure:

```markdown
### SC-<NNN>: <Concise Title> [<Bucket: Happy Path | Edge Case | Offline | Guard>]
- **Target Surface:** Applicable interface, platform or delivery surface
- **Precondition:** Exact initial state (e.g., *Authorized user at entry point, no existing records*).
- **Steps:**
  1. <Explicit user action / intent>
  2. <Explicit user action / intent>
  3. <Explicit user action / intent>
- **Expected Result (Pass/Fail Oracle):** Exact observable outputs, UI state, or persisted state that proves the scenario passed.
```

Assign stable Story-local identifiers (`SC-001`, `SC-002`, ...). Preserve existing identifiers during plan refinement; allocate new identifiers without reusing retired ones. Use these identifiers in `/rdd-tasks`, `/rdd-implement`, and `/rdd-reconcile` to trace planned scenarios to verification evidence. A Story-local scenario identifier is not a globally unique executable test identity.

---

## 4. The Hard Execution Lock (During `/rdd-implement` and `/rdd-fix`)

To prevent runaway interactive verification loops and token exhaustion during `/rdd-implement`, the AI agent is bound by these strict execution rules:

**Parent-Slice Gate:** During `/rdd-tasks`, map the approved scenario IDs, unit/component tests, and guard checks to the parent slices that unlock them. During `/rdd-implement`, complete all sub-slices of a parent before running its required verification. Do not run E2E suites or Showrunner reviews between sub-slices. Execute the mapped checks, within the limits of *Parent Slice verification* (Section 5), and record actual evidence before marking the parent complete; satisfy applicable review decisions under the development methodology.

1. **No Exploratory Tapping:** The agent is **strictly forbidden** from freely navigating or tapping around interactive test environments outside the approved steps in `02-plan.md`. The narrowly scoped exception for standalone Bug Fix investigation below does not extend to the Story Lifecycle.
2. **Script Translation Only:** For E2E verification, the agent may only translate the approved behavioral scenarios from `02-plan.md` into deterministic test files (e.g., project-supported deterministic test scripts) and execute those specific files.
3. **The 2-Strike Circuit Breaker:** For a failing test during Implement, allow at most two failed attempts, including simulator/browser tests:
   * **Attempt 1:** Inspect logs/screenshots, classify the failure under Section 6, fix the underlying code or selector bug where appropriate, and re-run that single failing test.
   * **Attempt 2:** If it fails a second time, **stop immediately**. Do not loop or improvise workarounds. Report the failure trace, available evidence/state, and root-cause hypothesis to the user.

Persist failed-attempt counts and evidence in the Story execution record (using `03-implementation-log.md` when needed). Resuming a session or invoking `/rdd-implement` again does not reset the circuit breaker. Do not bypass the stop by switching agents or execution commands; obtain Product Owner direction before further attempts. Nightly Net is a separate mode, not an exception to the Implement limit.

**Bug Fixes:** Standalone Bug Fixes (`/rdd-fix`) follow the principle *freedom of investigation, discipline of verification*. Story testing rules are unchanged.

* **Investigation:** Exploratory testing is permitted during standalone defect investigation, within the affected scope. Agents may explore relevant screens, alternative interaction sequences, boundary conditions and investigative hypotheses. A Direct Fix needs no investigation documentation.
* **Verification:** After correction, reproducible deterministic verification is required, derived from the defect reproduction, the established expected behavior and regression risks, and scaled by Sections 1 and 5. A fix has no Parent-Slice Gate, planned `SC-*` scenarios or Full Tests. Test the corrected behavior for accepted and rejected conditions under Section 1's behavioral coverage rule. Additional exploratory verification is permitted.
* **2-Strike Circuit Breaker:** The limit counts failed correction and verification attempts, not unsuccessful investigative hypotheses. A Documented Fix persists failed-attempt counts and evidence in its workspace. A Direct Fix that reaches the limit stops for Product Owner direction; it does not automatically create documentation or register an Issue. Restarting a session, switching agents or invoking `/rdd-fix` again does not reset the circuit breaker; a resumed Direct Fix determines earlier failed attempts from the recorded test results (Section 8).

---

## 5. Test Execution Gates

### Verification by lifecycle point

Three levels of testing and two Git gates verify the work. This table is the one statement of what runs when and who approves it.

| Point | What runs | Product Owner approval |
|---|---|---|
| **Each Parent Slice** | **Onion Testing:** the tests the slice's change affects, of either class | Before any full regression suite, and when the slice's verification is estimated to exceed, or has exceeded, ten minutes in total |
| **All Parent Slices complete** | **Full Tests:** the complete ordinary regression set, once | Not needed, at any duration |
| **Before a product release** | **Release Tests:** the complete applicable automated test inventory, of both classes, and the release checks | Always, explicitly, for a stated scope and estimate |
| **Commit** | The **Commit Gate**, Rings 0 to 2, for the change being committed | Before a run estimated to exceed ten minutes |
| **Push** | The fixed backbone under *Local development and pre-push* | Not needed for the backbone |

The Git gates are independent of the levels. Completing a slice or passing Full Tests neither requires nor authorizes a commit or a push, and a commit or push made between slices runs its own checks. The Product Owner may always order a broader run.

### Test classes

- A **complex infrastructure test** needs an environment that must be built, started or emulated beyond the test runner and the product's own processes, for example a temporary version-control repository, a package build or installation, a container, a virtual machine or an emulated platform, **and** is named in the project's list.
- Every other automated regression test is **ordinary**. Ordinary automated E2E scenarios are part of Full Tests.

The required environment decides, never the duration: a slow test is not complex for being slow, and a fast one that needs such an environment qualifies. Being an integration test or using a real browser does not by itself make a test complex.

The project keeps the list in `tests/README.md`, or links it from there, with a reason for each entry. An entry names a test, a file or a suite. An agent may propose an entry; the Product Owner approves every addition. A test is never listed to make a failing or slow run pass. An unlisted test is ordinary, so a project without a list has only ordinary tests and the three levels apply unchanged.

The class decides only what Full Tests leaves out. It never excuses leaving an affected test unrun at a slice.

### Parent Slice verification

Onion Testing verifies a Parent Slice: start at the change and grow outward only as far as its effects reach. A slice's checks are:

- static checks, such as typecheck and lint, for the affected components and their dependents;
- the unit, component, integration and guard tests of either class that exercise the behavior the slice changes, including direct consumers of a contract it changes;
- the `SC-*` scenarios the slice unlocks, and any product obligation due at the slice.

Impact alone selects the tests. An affected complex infrastructure test runs and counts toward the ten minutes; an unaffected test does not run merely because it shares a component or suite with an affected one. Depending on a changed component is not by itself a reason to run the dependent's whole suite, and running a whole component suite needs a stated reason. Regression samples belong to the commit. A narrow gate never excuses an untested change: if a behavior the slice changes has no test, write it.

- **Minimum and maximum.** The approved checks are both. If the change reaches a surface the mapping missed, add the specific tests for that surface and record what was added and why. After a failure, rerun the failing tests and the tests of what the fix touched; a failure does not justify a full run.
- **Full regression suite.** This is a run of all, or substantially all, tests of the repository or of the product, whatever command, selector or split into parts produces it. Between Parent Slices, the last one included, it is prohibited without the Product Owner's prior approval, however short it is. If a change can affect every test, such as a change to build or test configuration, name the risk and ask. Full Tests is the one automatic broad run. It follows the last slice and is not one of its checks.
- **Ten minutes.** The estimate covers the slice's whole verification, not each command. Above ten minutes, ask first and state what would run, why, the estimate and a narrower alternative. Without a basis for an estimate, say so and start with the narrowest checks. A command that runs unexpectedly long may finish, and its duration counts. Once the time spent on the slice exceeds ten minutes, start no further verification of it, reruns included, without approval; report what passed, what remains and the estimate for the rest.
- **Approval.** It covers only the run it names. Approval of `03-tasks.md` covers a full or over-ten-minute run only if that run was presented separately, with its reason and estimate, when the approval was requested.

### Full Tests

When the last remaining Parent Slice has passed its own gate, run every ordinary regression test of the repository once, and no complex infrastructure test merely for breadth. This is a separate step after the slices. It needs no approval, whatever its estimated or actual duration, and its time counts toward no slice's ten minutes.

- **Exception.** A purely documentation-only Story may skip Full Tests when neither executable behavior nor any test expectation can be affected. Record the justification in the Story. A document that an automated test reads does not qualify.
- **Failures.** Classify them under Section 6; the 2-Strike Circuit Breaker applies. After a fix, rerun the failing tests and the tests of what the fix touched, not the whole set. A failure the Story did not cause, including one already registered, is recorded and presented to the Product Owner for a disposition. It is neither fixed silently nor ignored.
- **Gate.** Implement is complete only when Full Tests has passed, was skipped under the exception, or the Product Owner has dispositioned what remains. An interrupted run has not passed: run it again and infer nothing from the part that finished.
- **Iterations.** An implementation iteration that adds or reworks slices makes earlier evidence stale. Full Tests runs once more when all slices are complete again.
- **Record.** The Story's execution record states the command, the outcome, the duration, the tested revision and working-tree state, and that complex infrastructure tests were excluded.

### Local development and pre-push

- While implementing, verify only the affected surface and the approved Story verification plan. Keep the Parent-Slice Gate and execution limits in Section 4 and *Parent Slice verification* above. For a small change that warrants device verification, use one or two relevant device flows and report the results. Additional device flows require an approved verification plan or an explicit Product Owner request.
- Before committing, run the Commit Gate. Before a push with relevant code changes, run all repository unit tests, unit and component tests for affected workspaces, and the approved smoke journeys. Include workspace dependents and declared extra file-read dependencies in affected selection. Documentation-only pushes are exempt when their changes cannot affect executable behavior. Never bypass the mandatory local gate. Keep it short and bounded to this backbone.
- **Reuse of results.** A commit or push gate may count a recorded passing result for a test it requires if the code, configuration, dependencies and execution conditions relevant to that test are unchanged since that run. State which results are reused and from which run. Every other check the gate requires still runs. If it cannot be shown that nothing relevant changed, run the test.
- Never run planned-only commands. Never edit code during a long test run or restart it without Product Owner authorization. Stop only processes belonging to that run.

**Computer load.** Test runs never take the whole computer unless the Product Owner allows it for that run. Before the first run, check the number of processor cores and limit the test runner so that at least two stay free, or one on a computer with four or fewer. Use fewer when other work or another agent is active on the same computer. Keep the limit in the project's test configuration where the runner supports it. Never run several heavy suites at the same time, and run tests that measure time alone. Machines used only for continuous integration are exempt.

### Commit Gate

The three rings below are the Commit Gate. A Parent Slice takes from Rings 0 and 1 only what *Parent Slice verification* names, and nothing from Ring 2.

1. **Ring 0** verifies the baseline of affected workspaces and dependents, including typechecking and the applicable unit and component tests.
2. **Ring 1** verifies the functionality directly affected by the change.
3. **Ring 2** uses bounded, rotating regression samples across other relevant cross-component areas.

Choose coverage according to the scope and potential impact of the change. After a real bug fix, rerun the failing tests and widen verification to the functionality the fix affects and relevant neighbors. When a regression sample exposes a real bug, fix and reverify it and widen the sample as appropriate. Stop widening once verification passes without new failures, subject to the applicable circuit breaker. Ask the Product Owner before a Commit Gate run estimated to exceed ten minutes.

### Smoke set

Smoke tests must be fast, reliable and stable through ordinary UI changes. Each test represents an essential user journey. The Product Owner approves every selection, addition, removal or replacement. Report repeated flakiness for repair or replacement. Keep the existing smoke set until the Product Owner approves a change.

### Continuous integration

Ordinary development-branch pushes rely on the mandatory local gate. Where CI is configured, test workflows may also be available by manual dispatch. On the project-designated integration branch, automatic deployment and distributable builds require the same successful repository-wide unit gate for the exact revision being built or deployed. A failed, cancelled or incomplete gate blocks those automatic paths. Keep this automatic gate limited to unit tests across applicable components. The project defines the CI provider, branch and workflow wiring.

### Nightly Net

Run Nightly Net only on explicit Product Owner request. Use the changes since the last relevant Net as the scope and add one regression sample from each cross-component part. A full Net is a separate request and covers every applicable product or component suite and each cross-component part separately. Run sequentially at normal priority with one worker. Honor the requested stop time. For a dirty tree, establish with the Product Owner how to isolate the day's work before starting.

Classify failures between parts. Allow at most three attempts per failing test and leave remaining failures and product decisions for the Product Owner. Verify fixes with the Commit Gate and commit each fix separately. Record selection misses and commit map corrections separately. Run one final combined Commit Gate run over the night's fixes, with the usual budget and approval rules. Nightly Net never pushes. Persona, dedicated real-world, and device-flow runs require explicit inclusion by the Product Owner. The morning report contract is in Section 8.4.

### Release Tests and specialized execution

Release Tests verifies an actual product release. It runs the complete applicable automated test inventory, every complex infrastructure test included, and the project's release checks. That contains everything the Commit Gate would run, so the two are not run separately for a release.

- **Approval.** It starts only on the Product Owner's explicit approval, given on a request that states the scope and an estimate. Thirty minutes or more is acceptable once approved.
- **Other checks.** The request lists, one by one, manual acceptance, special real-agent experiments and every other check that needs the Product Owner's separate involvement, such as persona, real-world, load and capacity runs. Each is agreed or declined explicitly. None is started unasked or left out silently.
- **Never automatic.** No Story stage, Bug Fix, commit, push or Knowledge version command triggers it. Section 7 governs the Knowledge commands.

- Persona and dedicated real-world validation suites are outside routine automatic gates and run only on explicit Product Owner request. Ordinary automated journey tests remain part of their normal suites.
- Load and capacity tests are outside routine gates and require explicit Product Owner authorization.

## 6. Failure Handling

Sort a failure before changing code:

1. **Flaky:** actual evidence shows the test failed and then passed in isolation at normal priority with no intervening code change. Record failure context, rerun evidence and any suspected cause in [the flaky registry](tests/status/FLAKY.md). Handle confirmed flakiness as separate work. Avoid speculative changes to suppress a failure.
2. **Out-of-date test:** update the expectation only when an approved behavior change makes it stale. Escalate ambiguity about intended behavior to the Product Owner.
3. **Real bug:** fix the app, rerun the failed tests and widen to the touched feature and neighbors, within the limits of the current point (Section 5).

Do not delete, skip, or weaken a test to make a gate pass. Diagnostic reruns and retries remain subject to the applicable circuit breaker; classification does not grant additional attempts. Record failed attempts as well as successful reruns through the reporting mechanism.

## 7. Release Readiness

The release process separates verification, delivery and any external publication work:

- Where automated verification deployments exist, deploy affected components only after the gate in Section 5; apply approved health checks and rollback rules.
- Production deployment or external publication is explicitly authorized after the approved verification gate passes.
- Where persistent schema changes apply, follow approved compatibility, backup, migration and rollback requirements before replacing running components.
- External submissions, legal facts, secrets and account setup remain manual where they require human authority, money or a secret.
- Release Blocker settlement requires the Product Owner to accept appropriate verification evidence within the applicable version, or the agreed forward resolution propagation in the development methodology. Release, publication, installation, or delivery is not a condition of settlement.

The actual product release and its readiness decisions remain the responsibility of the human team. `/rdd-register-version` and `/rdd-release-version` are Knowledge lifecycle commands, not test or deployment commands. They must not run tests, regenerate `tests/status/TEST-STATUS.md`, or reassess completed work. Preserve recorded Story test evidence during migration. Open Issues and Release Blockers do not prevent recording an already performed release through `/rdd-release-version`.

---

## 8. Test Status & Reporting

### 8.1. Purpose & Ownership

- **Applicability.** The automated reporting requirements of Section 8 apply once a project has an automated test. Before that, a missing reporting mechanism is never a reason to stop, ask or widen a Story or fix.
- **Before a mechanism exists.** Tests without a reporting mechanism, or without `tests/README.md`, are likewise no reason to stop, ask or widen a Story or fix. Run them with the project's own commands and record every execution, failures and reruns included, with command, outcome, time and tested revision or working-tree state, in the Story's or fix's execution record (for a Direct Fix, its report). Do not write `TEST-STATUS.md` by hand. Until then, this record satisfies every rule or Skill that names the reporting mechanism or `tests/README.md`. Once the project has a mechanism, Section 8 applies in full. The Product Owner decides when to set one up.
- `tests/status/TEST-STATUS.md` is a Git-tracked, automatically generated record of the latest actual test execution results. It is independent of Story and version lifecycle status.
- Before selecting tests, inspect existing execution evidence for the affected tests and suites. Use Progressive Context Loading to retrieve only the relevant sections of the report or entries in the result data.
- Update automated records through the reporting mechanism after actual executions, including failed attempts and reruns. A push that ran no tests supplies no new execution record. Preserve CI evidence for the revision it ran. Prevent report publication from triggering a recursive push, test and report cycle.
- Only the reporting mechanism may generate or update automated results, subject to faithful Git merge conflict resolution under Section 8.3. Record actual manual verification separately in `tests/status/TEST-STATUS-by-hand.md` with its outcome and execution context. Keep plans and coverage gaps distinct from execution evidence.
- Preserve historical Story verification evidence separately in the Story execution record. A later result in `tests/status/TEST-STATUS.md` does not rewrite the evidence used to complete an earlier Story.

### 8.2. Reporting Contract

For each executable test, record at least its stable, repository-wide test identity, actual latest execution outcome, execution timestamp (with timezone), and the identity of the tested commit. Distinguish execution against uncommitted changes from execution of an exact committed revision; do not attribute uncommitted work to an unchanged commit as if it were identical.

- Use stable identities that distinguish applications, test suites and individual tests, including platform variants where applicable. Story-local `SC-*` identifiers alone are insufficient.
- Update only results for tests actually executed. Preserve the last recorded result, timestamp and revision for all tests not executed in the current run.
- Record failures as failures. Do not mark skipped, unexecuted or interrupted tests as passed. Never infer a result from a plan, task checkbox, Story status or version status.
- The report represents the latest known execution per test, not proof that the entire current repository revision has passed all tests. Keep results tied to the revision actually tested.
- Keep the generated output deterministic and suitable for Git merging. The concrete runner adapters, report layout and publication mechanism belong to the test infrastructure implementation and must satisfy this contract.

### 8.3. Parallel Development & Git Merge Conflicts

- Multiple developers or AI agents may execute tests independently on the same or different computers and branches. Merge conflicts in `tests/status/TEST-STATUS.md` may therefore occur.
- Resolving these conflicts is permitted and does not constitute unauthorized manual editing of test results.
- Merge records for different test identities without losing results. For the same test identity, retain the result of the later actual execution, together with its original timestamp and tested revision. Do not select a result merely because its branch was pushed or merged later, or because it passed.
- If execution ordering or identity is ambiguous, consult actual runner evidence; do not invent an ordering or result. Escalate unresolved ambiguity rather than silently discarding evidence.
- Never fabricate results, change execution timestamps, or attribute results to a different commit during conflict resolution. A successful result from either branch does not prove that the merged code passes.
- Preserve unrelated records during concurrent publication and conflict resolution. Automatic report publication must not cause a recursive push/test/report loop.

### 8.4. Nightly Net morning report

Record the report in `tests/status/net/<date>.md` and keep it with the final local Nightly Net commit. A session following Nightly Net reads the latest relevant report. Include the starting commit and tested working-tree state, the parts actually executed with outcomes and durations, fixes and their local commits, the final combined verification outcome, unresolved failures and Product Owner decisions, confirmed flaky tests, and Commit Gate selection misses with their map corrections. Preserve the record of interrupted work and the stop time when applicable.
