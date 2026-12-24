Testing in an RDD project is governed by its testing methodology, `TEST_METHODOLOGY.md`. This guide covers what is tested at each point of the work: at each parent slice, once after the last one, before a commit, before a push and before a product release. It also covers the smoke set, continuous integration, failures, Nightly Net and recording results. How a Story's stages choose and run tests is described on their own pages, listed in the table below. What this guide says the agent does is what the methodology instructs it to do; the same rules apply when you run the tests yourself.

## Before you begin {#before}

- **Your own stack.** The testing rules depend on no programming language, framework or technology stack, and the methodology prescribes no test tools. A check, layer or tool that your stack does not have, such as a typecheck, a linter, component tests or a simulator run, is not required: its absence blocks no stage, and a Story adds one only if that is in its scope or you ask. Changed behavior is still tested. Where a project has no test tooling yet, the Story's plan verifies that behavior in the simplest way the stack offers.
- **Your project's own test setup.** The methodology gives two places a role: `tests/README.md` describes the project's test commands and infrastructure, and a reporting mechanism writes the results to `tests/status/TEST-STATUS.md`. The Toolkit creates neither and provides no test runner or reporting mechanism; see [Project structure](/docs/reference/project-structure/#your-code). Work can start without them: see [Before a reporting mechanism exists](#status).
- **The recorded results.** Before selecting tests, look at the latest recorded results of the tests and suites the change affects.

## Where testing happens in RDD {#overview}

| When | What applies | Described on |
|---|---|---|
| Planning a Story | The Test Pyramid Gate: test layers and a scenario budget by the kind of change; scenarios as behavioral contracts | [Plan](/docs/story-lifecycle/plan/#test-pyramid) |
| Implementing a Story | The Parent-Slice Gate, no exploratory tapping, the 2-Strike Circuit Breaker | [Implement](/docs/story-lifecycle/implement/#verification) |
| Fixing a bug | Free investigation, deterministic verification, the 2-Strike Circuit Breaker | [Fix a bug](/docs/guides/fix-a-bug/#verify) |
| Each parent slice of a Story | Onion Testing: the tests the slice's change affects | [Verification during a Story](#parent-slice) |
| All parent slices of a Story complete | Full Tests | [Full Tests](#full-tests) |
| Before a commit | The Commit Gate, in three rings | [Before a commit](#onion) |
| Before a push | A fixed backbone of tests | [Before a push](#push) |
| On the integration branch | A repository-wide unit gate before automatic deployment | [Continuous integration](#ci) |
| On request | Nightly Net | [Nightly Net](#nightly-net) |
| Before an actual product release | Release Tests | [Releases](#release-checks) |

Three rules apply everywhere:

- **Accept and refuse.** Every new or changed behavioral rule is tested both where it should accept and where it should refuse, at the appropriate layer.
- **Discoverable tests.** Every new ordinary automated test is found by its runner and takes part in the applicable gates. Where a test is added or moved, its discovery is checked.
- **Only real commands.** A command that is planned but does not exist yet is never run.

**Computer load.** In methodology 3.1.0, which is **In development** and in no released version yet, test runs leave part of your computer free unless you allow more for that run. The agent checks the number of processor cores before the first run and limits the test runner so that at least two stay free, or one on a computer with four or fewer, and more when other work is active. The limit is kept in the project's test configuration where the runner supports it. Several heavy suites never run at the same time, and tests that measure time run alone. Machines used only for continuous integration are exempt.

While implementing, verify only the affected part and what the approved plan requires. For a small change that warrants a device check, run one or two relevant device flows and report the results; more need an approved verification plan or the Product Owner's explicit request.

## Verification during a Story {#parent-slice}

Three levels of testing and two Git gates verify the work:

| Point | What runs | Product Owner approval |
|---|---|---|
| Each parent slice | **Onion Testing:** the tests the slice's change affects, [ordinary or complex](#test-classes) | Before any full regression suite, and when the slice's verification is estimated to exceed, or has exceeded, ten minutes in total |
| All parent slices complete | **[Full Tests](#full-tests):** the complete ordinary regression set, once | Not needed, at any duration |
| Before a product release | **[Release Tests](#release-checks):** the complete applicable automated test inventory and the release checks | Always, explicitly, for a stated scope and estimate |
| Commit | The **[Commit Gate](#onion)**, rings 0 to 2, for the change being committed | Before a run estimated to exceed ten minutes |
| Push | The [fixed backbone](#push) | Not needed for the backbone |

The two Git gates are independent of the three levels. Completing a slice or passing Full Tests neither requires nor authorizes a commit or a push, and a commit or push made between slices runs its own checks. You may always order a broader run.

Onion Testing starts at the change and grows outward only as far as its effects reach. A slice's checks are static checks, such as typecheck and lint, for the affected components and their dependents; the tests of the behavior the slice changes, including direct consumers of a contract it changes; and the scenarios and obligations due at the slice. Depending on a changed component is not by itself a reason to run the dependent's whole suite, running a whole component suite needs a stated reason, and regression samples belong to the commit. A changed behavior that has no test gets one.

- **Minimum and maximum.** The approved checks are both. A surface the plan missed gets its specific tests, recorded with the reason. After a failure, only the failing tests and the tests of what the fix touched run again.
- **No full regression suite between slices,** the last slice included, without your prior approval, however short it is. It means all or substantially all tests of the repository or product, whatever command or split into parts produces it. Full Tests is the one automatic broad run, and it follows the last slice. If a change can affect every test, such as a change to the build or test configuration, the agent names the risk and asks.
- **Ten minutes** is the limit for the slice's whole verification, not for each command. When the estimate is higher, the agent asks first and states what would run, why, the estimate and a narrower alternative. Without a basis for an estimate, it says so and starts with the narrowest checks. A command that runs unexpectedly long may finish, and its duration counts. Once the time spent on the slice exceeds ten minutes, no further verification of it starts without your approval, reruns included.
- **Approval covers only the run it names.** Approving the task list covers a full or over-ten-minute run only if the agent presented that run separately, with its reason and estimate.

### Full Tests {#full-tests}

When the last remaining parent slice has passed its own gate, every [ordinary](#test-classes) regression test of the repository runs once, as a separate step. It needs no approval, however long it takes, and its time counts toward no slice's ten minutes.

- **Documentation-only Stories** may skip it when neither executable behavior nor any test expectation can be affected. A document that an automated test reads does not qualify. The reason is recorded in the Story.
- **Failures** are classified as described [below](#failures), under the limit of two failed attempts. After a fix, the failing tests and the tests of what the fix touched run again, not the whole set. A failure the Story did not cause is recorded and presented to you for a decision; it is neither fixed silently nor ignored.
- **Implement is complete only** when Full Tests has passed, was skipped for the reason above, or you have decided what to do about what remains. An interrupted run has not passed and is run again.
- **The Story records** the command, the outcome, the duration, the tested revision and the state of the working tree, and that complex infrastructure tests were excluded.
- **An implementation iteration** that adds or reworks slices makes earlier results stale, so Full Tests runs once more when all slices are complete again.

### Ordinary and complex infrastructure tests {#test-classes}

A **complex infrastructure test** needs an environment that must be built, started or emulated beyond the test runner and the product's own processes, such as a temporary version-control repository, a package build or installation, a container, a virtual machine or an emulated platform, **and** is named in your project's list in `tests/README.md`, or linked from there, with a reason. Every other automated test is **ordinary**, end-to-end scenarios included.

The environment decides, never the duration: a slow test is not complex for being slow, and being an integration test or using a real browser does not by itself make a test complex. An agent may propose an entry, and the Product Owner approves every addition; a test is never listed to make a failing or slow run pass. A project without a list has only ordinary tests. The class decides only what Full Tests leaves out: an affected complex test still runs at its parent slice and counts toward its ten minutes.

## Before a commit: the Commit Gate {#onion}

The **Commit Gate** is the verification of a change before it is committed. It has three rings, which grow outward from the change:

1. Run **ring 0**: the baseline of the affected workspaces and their dependents, including typechecking and the applicable unit and component tests.
2. Run **ring 1**: the functionality the change affects directly.
3. Run **ring 2**: bounded regression samples, rotated between runs, from other relevant areas across components.

A [parent slice](#parent-slice) uses only the checks of rings 0 and 1 that its own rules name, and nothing from ring 2.

Choose the coverage by the scope and possible impact of the change. When a run exposes a real bug, fix it, run the failing tests again and widen the verification to the functionality the fix touches and its neighbors. Stop widening once verification passes without new failures, within the limit of failed attempts that applies.

A Commit Gate run estimated to take more than ten minutes needs the Product Owner's approval before it starts. Once a long run has started, code is not edited during it, the run is not restarted without the Product Owner's authorization, and only processes that belong to it are stopped. A recorded passing result can count for a test the gate requires, under the conditions given in [Before a push](#push).

## Before a push {#push}

Before a push with relevant code changes, run:

1. all of the repository's unit tests;
2. the unit and component tests of the affected workspaces, including their dependents and declared extra file-read dependencies;
3. the approved smoke journeys.

The methodology does not allow this mandatory local gate to be bypassed, and keeps it short. A push that changes only documentation that cannot affect executable behavior is exempt. No agent command commits or pushes on its own: that needs your explicit authorization. A Nightly Net you request commits its fixes locally and never pushes; see [Nightly Net](#nightly-net).

**Reusing recorded results.** The Commit Gate and the push gate may count a recorded passing result for a test it requires if the code, configuration, dependencies and execution conditions relevant to that test are unchanged since that run. The agent states which results it reuses and from which run, and every other required check still runs. If it cannot be shown that nothing relevant changed, the test runs again.

## The smoke set {#smoke}

The smoke set is a small number of tests, each standing for an essential user journey. They must be fast, reliable and stable through ordinary changes to the interface.

- The Product Owner approves every selection, addition, removal or replacement of a smoke test.
- Repeated flakiness of a smoke test is reported, so that the test is repaired or replaced.
- The existing set stays as it is until the Product Owner approves a change.

## Continuous integration {#ci}

- **Development branches** rely on the mandatory local gate before a push. Where continuous integration is configured, test workflows may also be started by hand.
- **The integration branch** your project designates: automatic deployment and distributable builds need the repository-wide unit tests to pass for the exact revision being built or deployed. A failed, cancelled or incomplete run blocks them. This automatic gate is kept to unit tests.

Your project chooses the CI provider, the branch and the workflows. The Toolkit installs no CI configuration.

## When a test fails {#failures}

1. **Classify the failure before changing code:**
   - **Flaky:** the evidence shows that the test failed and then passed when run in isolation, at normal priority, with no code change in between. Record the failure, the rerun and any suspected cause in `tests/status/FLAKY.md`, and handle the flakiness as separate work, without speculative changes to hide it.
   - **Out of date:** an approved change of behavior made the test's expectation wrong. Update the expectation only then; if the intended behavior is unclear, ask the Product Owner.
   - **Real bug:** fix the code, run the failed tests again, and widen to the affected feature and its neighbors.
2. **Fix within the limit of attempts.** Classifying a failure grants no extra attempts. The limit is two failed attempts during Implement and during a fix, and three during a Nightly Net.
3. **Record every attempt,** failed attempts and reruns included, through the reporting mechanism; see [Recording results](#status).

A test is never deleted, skipped or weakened to make a gate pass. When the limit is reached during Implement, the agent stops and reports to you; see [When a check fails](/docs/story-lifecycle/implement/#circuit-breaker).

## Nightly Net {#nightly-net}

A Nightly Net is a broader verification run that ends at a requested stop time and leaves a morning report. It runs only when the Product Owner requests it explicitly.

1. Request it explicitly, with a stop time; ask for a full Net if you want one. Its scope is the changes since the last relevant Net, plus one regression sample from each part of the product that spans components. A full Net, covering every applicable suite and each such part separately, is a separate request.
2. If the working tree has uncommitted changes, agree with the Product Owner first how the day's work is kept separate.
3. Read the morning report in `tests/status/net/<date>.md`.

During the run, under the methodology:

- Tests run one after another, at normal priority, with one worker, and the requested stop time is honored.
- Failures are classified between the parts. A failing test gets at most three attempts; remaining failures and product decisions are left for the Product Owner.
- Each fix is verified with the [Commit Gate](#onion) and committed separately, in a local commit, as part of the Net you requested. Selection misses are recorded, and corrections to the test selection are committed separately. One final combined Commit Gate run covers the night's fixes, under the usual time limit and approval.
- A Nightly Net never pushes. Persona, dedicated real-world and device-flow runs are included only when the Product Owner says so.

The morning report states the starting commit and the state of the working tree, the parts run with their outcomes and durations, the fixes and their local commits, the final combined result, unresolved failures and decisions for the Product Owner, confirmed flaky tests, and selection misses with their corrections. An interrupted run is recorded with its stop time. The report is kept with the final local commit of the Net.

## Recording results {#status}

**Before a reporting mechanism exists.** The rules about automated reporting apply once a project has an automated test. A missing reporting mechanism or `tests/README.md` is never a reason to stop, ask you or widen a Story or fix. Until your project has a mechanism:

- tests run with the project's own commands;
- every run, failures and reruns included, is recorded with its command, outcome, time and tested revision or working-tree state, in the Story's or fix's record. For a fix without working documents, that is its report;
- `TEST-STATUS.md` is not written by hand.

You decide when to set up a mechanism. From then on, everything below applies.

**With a reporting mechanism,** results are recorded in two files:

| File | What it records | Written by |
|---|---|---|
| `tests/status/TEST-STATUS.md` | The latest actual execution result of each automated test, in a file tracked in Git | The project's reporting mechanism only |
| `tests/status/TEST-STATUS-by-hand.md` | Actual manual verification, with its outcome and the context in which it was done | By hand, separately from the generated results |

For each test, `TEST-STATUS.md` records at least a stable identity that is unique in the repository, the latest outcome, the time of the run with its time zone, and the commit tested. Under the methodology:

- **Only real runs count.** Only tests that actually ran are updated; the others keep their last result. A failure is recorded as a failure. A skipped, unexecuted or interrupted test is never recorded as passed, and a result is never inferred from a plan, a checkbox or a Story's status.
- **Uncommitted work is marked as such.** A run against uncommitted changes is not attributed to an unchanged commit.
- **It is not a certificate.** The file shows the latest known result of each test, not proof that the whole current revision passes.
- **Stories keep their own evidence.** The evidence used to complete a Story stays in the Story; a later result in `TEST-STATUS.md` does not rewrite it.
- **Keep it current.** Keep the generated results current and commit them with the work when your project requires it.

When several people or agents run tests on different branches, `TEST-STATUS.md` can have merge conflicts. Resolving them is allowed: keep the records of different tests, and for the same test keep the result of the later actual run, with its original time and revision. Do not choose a result because its branch was merged later or because it passed, and never invent a result or a time. If the order is unclear, consult the runner's evidence, and escalate what stays unclear.

The version commands `/rdd-register-version`, `/rdd-release-version` and `/rdd-rename-version` are instructed not to run tests or regenerate `TEST-STATUS.md`; see [Register and release versions](/docs/guides/versions/).

## Releases {#release-checks}

**Release Tests** verifies an actual product release. It runs the complete applicable automated test inventory, every [complex infrastructure test](#test-classes) included, and your project's release checks. That contains everything the Commit Gate would run, so the two are not run separately for a release.

- **Approval.** It starts only on your explicit approval, given on a request that states the scope and an estimate.
- **Other checks.** The request lists, one by one, every other check that needs your separate involvement, such as manual acceptance, special real-agent experiments, and persona, real-world, load and capacity runs. You agree to or decline each. None is started unasked or left out silently.
- **Never automatic.** No Story stage, fix, commit, push or version command starts it.

This is a different thing from recording a release with `/rdd-release-version`, which runs no tests; see [Register and release versions](/docs/guides/versions/#release).

Further rules for a release:

- **Deployment** to automated verification environments, where your project has them, happens only after the applicable gate passes, with the approved health checks and rollback rules. Production deployment or other publication needs explicit authorization after the approved verification passes.
- **Persistent data** with a changed schema follows the approved compatibility, backup, migration and rollback steps before running components are replaced.
- **Manual steps stay manual** where they need human authority, money or a secret: external submissions, legal facts, secrets and account setup.
- **Specialized tests** run only on explicit request: persona and dedicated real-world validation on the Product Owner's request, load and capacity tests with the Product Owner's authorization.
- **A Release Blocker** is settled only when the Product Owner accepts appropriate verification evidence within the applicable version, or through the forward resolution of a recorded release. Release, publication, installation or delivery is not a condition; see [Issues and Release Blockers](/docs/concepts/issues-and-blockers/#release-blockers).

## Next steps {#next}

- [Plan](/docs/story-lifecycle/plan/#scenarios): how test scenarios are written.
- [Implement](/docs/story-lifecycle/implement/): the Parent-Slice Gate and the 2-Strike Circuit Breaker.
- [Fix a bug](/docs/guides/fix-a-bug/): verification of a fix.
- [Run work in parallel](/docs/guides/parallel-work/): several branches and agents at once.
- [Roles and decisions](/docs/concepts/roles/#reserved): the testing decisions reserved to the Product Owner.
